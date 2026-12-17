"""One-time, read-only import of Companion files, before either hub starts."""
from __future__ import annotations

import json
import logging
from pathlib import Path
import re
import shutil

import yaml

_LOGGER = logging.getLogger(__name__)


def import_files(root: Path):
    storage = root / ".storage"
    storage.mkdir(exist_ok=True)
    done = storage / "tempo.imported"
    pending = storage / "tempo.importing"
    effects = root / "tempo" / "effects"
    if done.exists():
        return None

    def load(path):
        return json.loads(path.read_text(encoding="utf-8")).get("data") if path.exists() else None

    def write(path, data):
        temp = path.with_suffix(path.suffix + ".tmp")
        temp.write_text(json.dumps(data), encoding="utf-8")
        temp.replace(path)

    if not pending.exists():
        existing = [load(storage / f"tempo.{k}") for k in ("lights", "bonds2", "bonds", "archive")]
        if any(data and any(data.values()) for data in existing) or any(effects.glob("*")):
            write(done, {"skipped": True})
            return None
        write(pending, {})

    mapping = {}

    def convert(value):
        if isinstance(value, dict):
            return {convert(k): convert(v) for k, v in value.items()}
        if isinstance(value, list):
            return [convert(v) for v in value]
        if isinstance(value, str) and re.fullmatch(r"light\.\w+_companion", value):
            mapping[value] = value.removesuffix("_companion") + "_tempo"
            return mapping[value]
        return value

    lights = load(storage / "companion.lights") or {}
    archive = load(storage / "companion.archive") or {}
    if archive:
        lights.setdefault("archive", {}).update(archive.get("entries", archive))
    bonds = load(storage / "companion.bonds2")
    if bonds is None:
        legacy = load(storage / "companion.bonds") or {}
        definitions = {}
        for file in (root / "companion" / "bonds").glob("*.yaml"):
            item = yaml.safe_load(file.read_text(encoding="utf-8")) or {}
            definitions[item.get("id", file.stem)] = item
        bonds = {"bonds": {k: {**v, "settings": v.get("settings", definitions.get(k, {}))}
                           for k, v in legacy.get("bonds", legacy).items()
                           if isinstance(v, dict) and len(v.get("members", [])) >= 2}}
    for key, version, data in (("lights", 1, lights), ("bonds2", 2, bonds)):
        if data and (key == "lights" or data.get("bonds")):
            write(storage / f"tempo.{key}", {"key": f"tempo.{key}", "version": version,
                                           "minor_version": 1, "data": convert(data)})
    source = root / "companion" / "effects"
    if source.is_dir():
        for file in source.rglob("*"):
            if file.is_file() and not file.is_symlink():
                dest = effects / file.relative_to(source)
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(file, dest)
    count = len(list(effects.glob("*.yaml")))
    summary = {"lights": len(lights.get("known", {})), "archive": len(lights.get("archive", {})),
               "bonds": len(bonds.get("bonds", {})), "effects": count}
    for original in lights.get("known", {}):
        if original.startswith("light.") and not original.endswith("_companion"):
            convert(original + "_companion")
    write(pending, summary)
    pending.replace(done)
    if lights or bonds.get("bonds") or count:
        _LOGGER.info("Imported Companion data into Tempo: %s", summary)
        return mapping
    return None


def clash(hass):
    return ("companion" in hass.data or "companion" in hass.config.components or
            any(e.disabled_by is None for e in hass.config_entries.async_entries("companion")))


async def blocked(hass):
    from homeassistant.components import persistent_notification
    from homeassistant.helpers import entity_registry as er, issue_registry as ir

    if clash(hass):
        # Import only once Companion is gone: its files stay after it is removed, and anything changed in it
        # until then (a bond, an effect, calibration) comes along.
        ir.async_create_issue(hass, "tempo", "companion", is_fixable=False,
                              severity=ir.IssueSeverity.WARNING, translation_key="companion")
        return True
    mapping = await hass.async_add_executor_job(import_files, Path(hass.config.path()))
    if mapping is not None:
        for entry in er.async_get(hass).entities.values():
            if entry.platform == "companion" and entry.domain == "light" and entry.unique_id.startswith("light_light."):
                mapping[entry.entity_id] = entry.unique_id[6:] + "_tempo"
        message = "Tempo imported Companion. Update dashboard references.\n\n"
        message += "\n".join(f"- `{old}` → `{new}`" for old, new in sorted(mapping.items()))
        persistent_notification.async_create(hass, message, title="Tempo", notification_id="tempo_import")
    ir.async_delete_issue(hass, "tempo", "companion")
    return False
