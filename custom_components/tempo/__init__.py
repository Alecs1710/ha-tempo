from __future__ import annotations

import pathlib

import voluptuous as vol
from homeassistant.components import frontend, websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.loader import async_get_integration

from . import album, migration, rigo
from .bonds import BondError, BondManager
from .lights import LightHub
from .const import BASE_FOLDER, DOMAIN, PANEL_ELEMENT, PANEL_URL_PATH, STATIC_URL

FRONTEND = pathlib.Path(__file__).parent / "frontend"

PLATFORMS = ["light"]


class Tempo:

    def __init__(self, hass: HomeAssistant, version: str) -> None:
        self.hass = hass
        self.version = version
        self.lights = LightHub(hass, pathlib.Path(hass.config.path(BASE_FOLDER)))
        self.bonds = BondManager(hass, pathlib.Path(hass.config.path(BASE_FOLDER)), self.lights)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if await migration.blocked(hass):
        return True
    integration = await async_get_integration(hass, DOMAIN)
    tempo = Tempo(hass, str(integration.version))
    hass.data[DOMAIN] = tempo

    async def component_loaded(event):
        if event.data.get("component") == "companion":
            await hass.config_entries.async_reload(entry.entry_id)

    entry.async_on_unload(hass.bus.async_listen("component_loaded", component_loaded))
    await rigo.async_register_panel(
        hass, folder=FRONTEND, static_url=STATIC_URL, module="tempo-panel.js", url_path=PANEL_URL_PATH,
        element=PANEL_ELEMENT, title="Tempo", icon="mdi:lightbulb-group-outline", config={"version": tempo.version})
    await rigo.async_add_extra_module(hass, folder=FRONTEND, static_url=STATIC_URL, name="tempo-features.js")
    _register_commands(hass)
    _register_services(hass)
    await tempo.lights.async_load()
    await tempo.bonds.async_load()
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if DOMAIN not in hass.data:
        return True
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if DOMAIN in hass.data:
        await hass.data[DOMAIN].bonds.async_unload()
        await hass.data[DOMAIN].lights.async_unload()
    frontend.async_remove_panel(hass, PANEL_URL_PATH)
    hass.data.pop(DOMAIN, None)
    return ok


def _tempo(hass: HomeAssistant) -> Tempo:
    return hass.data[DOMAIN]


@callback
def _register_commands(hass: HomeAssistant) -> None:
    if hass.data.get(f"{DOMAIN}_commands"):
        return
    hass.data[f"{DOMAIN}_commands"] = True
    rigo.register_ws_commands(hass,
        ws_lights, ws_album_inspect, ws_archive_import, ws_archive_delete, ws_bond_create, ws_bond_leave, ws_bond_settings, ws_bond_answer,
        ws_effect_save, ws_effect_delete, ws_effect_try, ws_calibration_show, ws_calibration_save, ws_calibration_pair, ws_calibration_done,
        ws_light_settings, ws_light_effect_settings,
    )


def _originals(hass: HomeAssistant, entity_ids: list[str]) -> list[str]:
    """Tempo lights stand for their original light."""
    c = _tempo(hass)
    by_wrapper = {w.entity_id: real for real, w in c.lights.wrappers.items() if w.entity_id}
    return list(dict.fromkeys(by_wrapper.get(e, e) for e in entity_ids))


@callback
def _register_services(hass: HomeAssistant) -> None:
    """Bonds for scripts, dashboards and voice: bond, unbond, and a bond's settings."""
    if hass.services.has_service(DOMAIN, "bond"):
        return
    from homeassistant.exceptions import HomeAssistantError
    from homeassistant.helpers import config_validation as cv

    from .bonds import SETTINGS

    entities = vol.All(cv.ensure_list, [cv.entity_id])
    settings = {vol.Optional(k): object for k in SETTINGS}

    async def bond(call):
        extra = {k: call.data[k] for k in SETTINGS if k in call.data}
        try:
            keep = _originals(hass, [call.data["keep"]])[0] if call.data.get("keep") else None
            start = _originals(hass, [call.data["start"]])[0] if call.data.get("start") else None
            await _tempo(hass).bonds.bond(_originals(hass, call.data["entity_id"]), extra or None, keep, start)
        except BondError as e:
            raise HomeAssistantError(str(e)) from e

    async def unbond(call):
        await _tempo(hass).bonds.unbond(_originals(hass, call.data["entity_id"]), call.data.get("restore", True))

    async def bond_settings(call):
        m = _tempo(hass).bonds
        extra = {k: call.data[k] for k in SETTINGS if k in call.data}
        for b in {m.bond_of(e) for e in _originals(hass, call.data["entity_id"])} - {None}:
            await m.set_settings(b.id, extra)

    async def cycle_mode(call):
        c = _tempo(hass)
        seen_bonds: set[str] = set()
        direction = -1 if call.data.get("direction") == "previous" else 1
        custom_modes = call.data.get("modes")
        include_native = call.data.get("include_native", True)
        for real in _originals(hass, call.data["entity_id"]):
            b = c.bonds.bond_of(real)
            if b is not None:
                if b.id in seen_bonds:
                    continue
                seen_bonds.add(b.id)
            w = c.lights.wrappers.get(real)
            if w is None:
                continue
            if custom_modes:
                modes = list(custom_modes)
            elif include_native:
                modes = list(w.effect_list)
            else:
                modes = ["None", *c.lights.effect_names(b.members if b is not None else [real])]
            if not modes:
                continue
            current = w.effect or "None"
            if current in modes:
                nxt = modes[(modes.index(current) + direction) % len(modes)]
            else:
                nxt = modes[0] if direction == 1 else modes[-1]
            await w.async_turn_on(effect=nxt)

    async def effect_settings(call):
        c = _tempo(hass)
        seen_bonds: set[str] = set()
        for real in _originals(hass, call.data["entity_id"]):
            b = c.bonds.bond_of(real)
            if b is not None:
                if b.id in seen_bonds:
                    continue
                seen_bonds.add(b.id)
                change: dict = {}
                if "media_player" in call.data:
                    change["media_player"] = call.data["media_player"]
                if "speed" in call.data:
                    change["effect_speed"] = call.data["speed"]
                if "direction" in call.data:
                    change["effect_direction"] = call.data["direction"]
                if "spread" in call.data:
                    change["effect_spread"] = call.data["spread"]
                if change:
                    await c.bonds.set_settings(b.id, change)
            else:
                direction = call.data.get("direction")
                c.lights.set_light_effect_settings(
                    real,
                    media_player=call.data.get("media_player"),
                    speed=call.data.get("speed"),
                    direction=direction if direction in ("forward", "reverse", "shuffle") else None,
                )

    hass.services.async_register(DOMAIN, "bond", bond, vol.Schema({vol.Required("entity_id"): entities, vol.Optional("keep"): cv.entity_id, vol.Optional("start"): cv.entity_id, **settings}))
    hass.services.async_register(DOMAIN, "unbond", unbond, vol.Schema({vol.Required("entity_id"): entities, vol.Optional("restore", default=True): bool}))
    hass.services.async_register(DOMAIN, "bond_settings", bond_settings, vol.Schema({vol.Required("entity_id"): entities, **settings}))
    hass.services.async_register(DOMAIN, "effect_settings", effect_settings, vol.Schema({
        vol.Required("entity_id"): entities,
        vol.Optional("media_player"): str, vol.Optional("speed"): vol.All(vol.Coerce(float), vol.Range(min=0.1, max=10.0)),
        vol.Optional("direction"): vol.In(["forward", "reverse", "alternate", "shuffle"]),
        vol.Optional("spread"): bool,
    }))
    hass.services.async_register(DOMAIN, "cycle_mode", cycle_mode, vol.Schema({
        vol.Required("entity_id"): entities,
        vol.Optional("direction", default="next"): vol.In(["next", "previous"]),
        vol.Optional("include_native", default=True): bool,
        vol.Optional("modes"): vol.All(cv.ensure_list, [cv.string]),
    }))


def _lights_info(hass) -> dict:
    c = _tempo(hass)
    hub = c.lights
    wrappers = {e: w for e, w in sorted(hub.wrappers.items()) if hub.exists(e)}
    lights = sorted({*wrappers, *(m for b in c.bonds.bonds.values() if b.kind == "light" for m in b.members)})
    return {
        "archive": hub.archive.info(),
        "bonds": [b.info() for b in sorted(c.bonds.bonds.values(), key=lambda b: b.name.lower())],
        "effects": sorted(hub.effects.values(), key=lambda e: e["name"].lower()),
        "plays": {e["id"]: [x for x in lights if hub.plays(x, e)] for e in hub.effects.values()},
        "pairs": [{"a": p["a"], "b": p["b"], "color": len(p.get("color") or []), "bright": len(p.get("bright") or []), "white": len(p.get("white") or [])} for p in hub.pairs if hub.exists(p["a"]) and hub.exists(p["b"])],
        "settings": {**hub.settings, **{k: [e for e in hub.settings[k] if hub.exists(e)] for k in ("no_bonds", "no_effects")}},
        "lights": [
            {
                "entity_id": real,
                "tempo": w.entity_id,
                "effect": hub.drivers[real].effect if real in hub.drivers else None,
                "media_player": hub.drivers[real].media_player if real in hub.drivers else "",
                "speed": hub.drivers[real].effect_speed if real in hub.drivers else 1.0,
                "direction": hub.drivers[real].effect_direction if real in hub.drivers else "forward",
            }
            for real, w in wrappers.items()
        ],
    }


@websocket_api.websocket_command({vol.Required("type"): "tempo/album/inspect"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_album_inspect(hass, connection, msg):
    tempo = _tempo(hass)
    connection.send_result(msg["id"], album.inspect(tempo.lights, tempo.bonds.bonds.values()))


@websocket_api.websocket_command({vol.Required("type"): "tempo/lights"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_lights(hass, connection, msg):
    connection.send_result(msg["id"], _lights_info(hass))


@websocket_api.websocket_command({vol.Required("type"): "tempo/archive/import", vol.Required("key"): str, vol.Required("entity_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_archive_import(hass, connection, msg):
    c = _tempo(hass)
    try:
        await c.lights.archive.import_to(msg["key"], _originals(hass, [msg["entity_id"]])[0], c.bonds)
    except (ValueError, BondError) as e:
        connection.send_result(msg["id"], {"ok": False, "problems": [str(e)]})
        return
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/archive/delete", vol.Required("key"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_archive_delete(hass, connection, msg):
    try:
        _tempo(hass).lights.archive.delete(msg["key"])
    except ValueError as e:
        connection.send_result(msg["id"], {"ok": False, "problems": [str(e)]})
        return
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/bonds/create", vol.Required("entity_ids"): [str], vol.Optional("settings"): dict, vol.Optional("keep"): vol.Any(str, None), vol.Optional("start"): vol.Any(str, None)})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_bond_create(hass, connection, msg):
    try:
        keep = _originals(hass, [msg["keep"]])[0] if msg.get("keep") else None
        start = _originals(hass, [msg["start"]])[0] if msg.get("start") else None
        b = await _tempo(hass).bonds.bond(_originals(hass, msg["entity_ids"]), msg.get("settings"), keep, start)
    except BondError as e:
        connection.send_result(msg["id"], {"ok": False, "problems": [str(e)]})
        return
    connection.send_result(msg["id"], {"ok": True, "bond": b.info()})


@websocket_api.websocket_command({vol.Required("type"): "tempo/bonds/leave", vol.Required("entity_ids"): [str], vol.Optional("restore", default=True): bool})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_bond_leave(hass, connection, msg):
    await _tempo(hass).bonds.unbond(_originals(hass, msg["entity_ids"]), msg["restore"])
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/bonds/settings", vol.Required("bond_id"): str, vol.Required("settings"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_bond_settings(hass, connection, msg):
    m = _tempo(hass).bonds
    if msg["bond_id"] not in m.bonds:
        connection.send_error(msg["id"], "not_found", "That bond is gone.")
        return
    connection.send_result(msg["id"], (await m.set_settings(msg["bond_id"], msg["settings"])).info())


@websocket_api.websocket_command({vol.Required("type"): "tempo/effects/save", vol.Required("effect"): dict, vol.Optional("original_id"): vol.Any(str, None)})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_effect_save(hass, connection, msg):
    c = _tempo(hass)
    problems, d = await c.lights.save_effect(msg["effect"], msg.get("original_id"))
    if not problems:
        await c.bonds.lights_changed()
    connection.send_result(msg["id"], {"ok": not problems, "problems": problems, "effect": d})


@websocket_api.websocket_command({vol.Required("type"): "tempo/effects/delete", vol.Required("effect_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_effect_delete(hass, connection, msg):
    await _tempo(hass).lights.delete_effect(msg["effect_id"])
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/effects/try", vol.Required("entity_id"): str, vol.Optional("effect_id"): vol.Any(str, None)})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_effect_try(hass, connection, msg):
    """Run an effect (or stop: no effect_id) on a light, or on its whole bond."""
    c = _tempo(hass)
    real = _originals(hass, [msg["entity_id"]])[0]
    effect = c.lights.effects.get(msg.get("effect_id") or "")
    b = c.bonds.bond_of(real)
    if effect and not any(c.lights.plays(e, effect) for e in (b.members if b is not None else [real])):
        connection.send_result(msg["id"], {"ok": False, "problems": ["This light can't play this effect, or is left out of effects (Settings)."]})
        return
    if b is not None:
        await b.set_look({"on": True, "effect": effect["name"] if effect else "None"}, why="Effect tried in Tempo")
    else:
        d = c.lights.driver(real)
        if effect:
            d.start_effect(effect["id"], {**d.current(), **({"brightness": d.effect_base["brightness"]} if d.effect and d.effect_base.get("brightness") else {}), "on": True})
        elif d.effect:
            d.end_effect({})
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/calibration/show", vol.Required("entity_id"): str, vol.Required("look"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_calibration_show(hass, connection, msg):
    """The calibration screen: exactly this command on this light (its bond and effects leave it alone)."""
    hub = _tempo(hass).lights
    real = _originals(hass, [msg["entity_id"]])[0]
    hub.show_raw(real, {"on": True, **msg["look"]})
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/calibration/save", vol.Required("pair"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_calibration_save(hass, connection, msg):
    c = _tempo(hass)
    p = msg["pair"]
    p["a"], p["b"] = _originals(hass, [p["a"]])[0], _originals(hass, [p["b"]])[0]
    c.lights.save_pair(p)
    c.bonds.recalibrated()
    connection.send_result(msg["id"], _lights_info(hass))


@websocket_api.websocket_command({vol.Required("type"): "tempo/calibration/pair", vol.Required("a"): str, vol.Required("b"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_calibration_pair(hass, connection, msg):
    """A pair's saved samples, seen from a."""
    connection.send_result(msg["id"], {"pair": _tempo(hass).lights.pair(*_originals(hass, [msg["a"], msg["b"]]))})


@websocket_api.websocket_command({vol.Required("type"): "tempo/calibration/done"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_calibration_done(hass, connection, msg):
    """Leave the calibration screen: the lights go back to their bonds."""
    c = _tempo(hass)
    c.lights.calibrating.clear()
    c.bonds.recalibrated()
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "tempo/lights/settings", vol.Required("settings"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_light_settings(hass, connection, msg):
    c = _tempo(hass)
    settings = dict(msg["settings"])
    before = {k: list(c.lights.settings[k]) for k in ("no_bonds", "no_effects")}
    for k in before:
        if isinstance(settings.get(k), list):
            settings[k] = _originals(hass, settings[k])
    await c.lights.set_settings(settings)
    if before != {k: c.lights.settings[k] for k in before}:
        await c.bonds.lights_changed()
    connection.send_result(msg["id"], _lights_info(hass))


@websocket_api.websocket_command({
    vol.Required("type"): "tempo/lights/effect_settings",
    vol.Required("entity_id"): str,
    vol.Optional("media_player"): str, vol.Optional("speed"): vol.All(vol.Coerce(float), vol.Range(min=0.1, max=10.0)),
    vol.Optional("direction"): vol.In(["forward", "reverse", "shuffle"]),
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_light_effect_settings(hass, connection, msg):
    _tempo(hass).lights.set_light_effect_settings(msg["entity_id"], msg.get("speed"), msg.get("direction"), msg.get("media_player"))
    connection.send_result(msg["id"], _lights_info(hass))


@websocket_api.websocket_command({vol.Required("type"): "tempo/bonds/answer", vol.Required("token"): str, vol.Required("choice"): vol.In(["apply", "leave", "undo", "keep"])})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_bond_answer(hass, connection, msg):
    connection.send_result(msg["id"], {"ok": await _tempo(hass).bonds.answer(msg["token"], msg["choice"])})
