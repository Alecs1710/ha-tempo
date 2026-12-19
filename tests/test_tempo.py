import asyncio
import hashlib
from io import BytesIO
import json
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace as NS
import unittest
from unittest.mock import AsyncMock, Mock, patch

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "custom_components" / "tempo"
sys.path.insert(0, str(ROOT))
import album
import effects
import migration


def cover(first="red"):
    image = Image.new("RGB", (100, 100), "gray")
    for x, color, width in [(0, first, 62), (62, "blue", 38)]:
        image.paste(color, (x, 0, x + width, 100))
    stream = BytesIO()
    image.save(stream, "PNG")
    return stream.getvalue()


def _png(image):
    stream = BytesIO()
    image.save(stream, "PNG")
    return stream.getvalue()


class Album(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        # Exact colours (variation has its own test), also in the copy the package modules import.
        for module in [m for name, m in list(sys.modules.items()) if name.endswith("album") and hasattr(m, "VARY")]:
            patcher = patch.object(module, "VARY", (0, 0, 0))
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_greys_shares_and_spots(self):
        # Black and white with grey: grey counts as a dimmer white, shares are of the whole cover, black is capped.
        image = Image.new("RGB", (100, 100), (10, 10, 10))
        image.paste((128, 128, 128), (0, 0, 30, 100))
        image.paste((240, 240, 240), (30, 0, 40, 100))
        got = {c["kind"]: c for c in album.palette(_png(image))}
        self.assertEqual({k: (c["share"], c["slots"]) for k, c in got.items()},
                         {"dark": (60.0, 2), "grey": (30.0, 4), "white": (10.0, 2)})
        self.assertLess(got["grey"]["v"], 60)
        # Each spot is where its colour lies thickest: a red block, not the middle of red specks around it.
        image = Image.new("RGB", (100, 100), (0, 0, 200))
        image.paste((220, 0, 0), (70, 70, 90, 90))
        for x in range(0, 60, 12):
            image.putpixel((x, 5), (220, 0, 0))
        red, = [c for c in album.palette(_png(image)) if c["hs"][0] < 10]
        self.assertTrue(0.7 <= red["x"] <= 0.9 and 0.7 <= red["y"] <= 0.9)

    def test_shuffled(self):
        for _ in range(200):
            order = album.shuffled([0] * 4 + [1] * 2 + [2] + [3], last=0)
            self.assertEqual(sorted(order), [0] * 4 + [1] * 2 + [2] + [3])  # same turns per colour
            self.assertNotEqual(order[0], 0)  # not the colour the last round ended on
            self.assertTrue(all(a != b for a, b in zip(order, order[1:])))  # never twice in a row
        self.assertEqual(album.shuffled([0] * 7 + [1]).count(0), 7)  # repeats only when nothing else is left

    async def test_shuffle_reorders_each_round(self):
        state = NS(state="playing", attributes={"entity_picture": "/proxy", "media_title": "A"})
        hass = NS(states={"media_player.a": state}, async_add_executor_job=asyncio.to_thread)
        hub = NS(hass=hass, covers=album.Covers(hass), pace=0.5)
        player = effects.Player(album.EFFECT, {"on": True, "brightness": 100}, speed=2)
        play = album.Playback(hub, "media_player.a", player, shuffle=True)
        image = AsyncMock(return_value=(cover(), "image/png"))
        rounds = []
        with patch.object(album, "entity", return_value=NS(async_get_media_image=image)):
            for _ in range(8 * 6):
                play.deadline = 0
                await play.next()
                if play.index % 8 == 0:
                    rounds.append(list(play.order))
        self.assertTrue(all(sorted(r) == [0] * 5 + [1] * 3 for r in rounds))
        self.assertGreater(len({tuple(r) for r in rounds}), 1)
        image.assert_awaited_once()

    def test_turns_vary_a_little(self):
        play = album.Playback(None, None, NS(base={"on": True, "brightness": 200}, direction=1))
        play.key, play.colors, play.order = ("playing", None), [[100, 50, 50]], [0]
        with patch.object(album, "VARY", (6, 8, 12)):
            looks = [play.look() for _ in range(20)]
        hues = {l["hs_color"][0] for l in looks}
        self.assertGreater(len(hues), 1)
        self.assertTrue(all(94 <= h <= 106 for h in hues))
        self.assertEqual(play.look_at(0)["hs_color"], [100, 50])  # what the panel shows: the cover's own

    def test_black_white_and_a_single_colour(self):
        def kinds(image):
            stream = BytesIO()
            image.save(stream, "PNG")
            return [(c["kind"], c["slots"]) for c in album.palette(stream.getvalue())]

        # Mostly black, red and a white band half its size: black is capped and does not crowd the others out.
        image = Image.new("RGB", (100, 100), (8, 8, 8))
        image.paste((150, 5, 10), (0, 0, 20, 100))
        image.paste((240, 240, 240), (20, 0, 30, 100))
        got = dict(kinds(image))
        self.assertEqual((got["dark"], got["white"], got["color"], sum(got.values())), (2, 3, 3, 8))
        # One colour and nothing else: a light and a dark shade of it.
        self.assertEqual([k for k, _ in kinds(Image.new("RGB", (10, 10), (150, 5, 10)))], ["color", "color"])

    def test_prominence_and_fallback(self):
        self.assertEqual([[*c["hs"], c["v"]] for c in album.palette(cover())], [[0, 100, 100], [240, 100, 100]])
        stream = BytesIO()
        Image.new("RGB", (10, 10), "gray").save(stream, "PNG")
        self.assertEqual([(c["kind"], c["hs"]) for c in album.palette(stream.getvalue())],
                         [("grey", [35, 12]), ("grey", [35, 12])])  # grey only: a warm white, at two levels
        self.assertFalse(effects.fits(album.EFFECT, {"temp": True}))
        self.assertTrue(effects.fits(album.EFFECT, {"color": True}))

    def test_cover_points(self):
        image = Image.new("RGB", (100, 60), "red")
        image.paste("blue", (50, 0, 100, 60))
        stream = BytesIO()
        image.save(stream, "PNG")
        samples = {c["hex"]: c for c in album.palette(stream.getvalue())}
        self.assertLess(samples["#ff0000"]["x"], .5)
        self.assertGreater(samples["#0000ff"]["x"], .5)
        for color, c in samples.items():
            pixel = image.getpixel((int(c["x"] * image.width), int(c["y"] * image.height)))
            self.assertEqual(color, "#" + bytes(pixel).hex())

    def test_palette_steps_and_duplicates(self):
        # Near-identical reds count once; the order walks to the closest colour each time.
        self.assertEqual(album.around([[0, 100], [200, 100], [20, 100], [220, 100]]),
                         [[0, 100], [20, 100], [220, 100], [200, 100]])
        image = Image.new("RGB", (100, 100), (250, 10, 10))
        image.paste((235, 20, 25), (0, 0, 50, 100))
        stream = BytesIO()
        image.save(stream, "PNG")
        self.assertEqual([c["v"] for c in album.palette(stream.getvalue())], [98.0, 49.0])  # one red, two shades

    def test_one_hue_cover_keeps_light_and_dark(self):
        image = Image.new("RGB", (100, 100), (68, 35, 17))
        image.paste((175, 114, 77), (0, 0, 40, 100))
        stream = BytesIO()
        image.save(stream, "PNG")
        self.assertEqual(len(album.palette(stream.getvalue())), 2)

    def test_shares(self):
        self.assertEqual(album.shares({"a": 50, "b": 35, "c": 12, "d": 3}), {"a": 4, "b": 3, "c": 1})
        self.assertEqual(album.shares({"a": 97, "b": 3}), {"a": 7, "b": 1})  # still two colours
        self.assertEqual(album.shares({}), {})

    def test_dark_colours_dim(self):
        play = album.Playback(None, None, NS(base={"on": True, "brightness": 200}, direction=1))
        play.key, play.colors, play.order = ("playing", None), [[0, 100, 100], [240, 100, 20]], [0, 1]
        self.assertEqual(play.look()["brightness"], 200)
        self.assertEqual(play.look(1)["brightness"], round(200 * (0.3 + 0.7 * 0.2)))
        self.assertEqual(play.look(1)["hs_color"], [240, 100])

    def test_straight_fades(self):
        import bond_logic as bl

        caps = {"light": True, "color": True, "xy": True}
        data = bl.command({"on": True, "hs_color": [48, 92], "straight": True}, caps, 1.5)[2]
        self.assertNotIn("hs_color", data)
        self.assertAlmostEqual(data["xy_color"][0], 0.4985, places=2)
        self.assertEqual(bl.command({"on": True, "hs_color": [48, 92]}, caps)[2]["hs_color"], [48, 92])
        self.assertEqual(bl.command({"on": True, "hs_color": [48, 92], "straight": True}, {**caps, "xy": False})[2]["hs_color"], [48, 92])

    def test_effect_whites_stay_in_colour_mode(self):
        import bond_logic as bl
        import effects

        candle = next(e for e in effects.BUILT_IN if e["id"] == "candle")
        look = effects.Player(candle, {"brightness": 200, "hs_color": [230, 80]}, seed=1).next()[0]
        self.assertTrue(look["straight"])
        data = bl.command(look, {"light": True, "dim": True, "color": True, "temp": True, "xy": True})[2]
        self.assertNotIn("color_temp_kelvin", data)  # an IKEA colour bulb would start each fade from the last colour
        self.assertAlmostEqual(data["xy_color"][0], 0.5, delta=0.04)
        self.assertEqual(bl.kelvin_to_xy(2700), [0.4593, 0.4107])
        self.assertIn("color_temp_kelvin", bl.command(look, {"light": True, "dim": True, "temp": True})[2])

    async def test_bond_spread(self):
        from test_bonds import bonds
        from test_lights import AB

        state = NS(state="playing", attributes={"entity_picture": "/proxy"})
        hass = NS(states={"media_player.a": state}, async_add_executor_job=asyncio.to_thread,
                  loop=asyncio.get_running_loop())
        hub = NS(hass=hass, covers=bonds.album.Covers(hass), pace=0.5, plays=lambda *_: True)
        hub.calibration = bonds.cal.Calibration([AB])
        hub.calibrating = set()
        hub.drivers = {}
        hub.driver = lambda e: NS(caps=lambda: {"light": True, "dim": True, "color": True, "xy": e == "light.b"})
        bond = bonds.Bond(NS(hass=hass, hub=hub), "pair", {
            "members": ["light.a", "light.b"], "settings": {"media_player": "media_player.a"}})
        image = AsyncMock(return_value=(cover(), "image/png"))
        with patch.object(bonds.album, "entity", return_value=NS(async_get_media_image=image)):
            for mode, setting, spread in (("independent", True, True), ("wave", True, True), ("independent", False, False), ("mirror", True, False)):
                bond.d.update(mode=mode, effect_spread=setting)
                sent = {}
                ready = asyncio.Event()

                def send(target, look, transition):
                    sent[target] = look["hs_color"]
                    if len(sent) == 2:
                        ready.set()

                bond._send = send
                task = asyncio.create_task(bond._play(album.EFFECT, None))
                bond._fx = [task]
                try:
                    await asyncio.wait_for(ready.wait(), 2)
                    self.assertEqual(sent["light.a"] != sent["light.b"], spread)
                    item, = bonds.album.inspect(hub, [bond])
                    self.assertEqual((item["source"], item["cover"], item["index"]), ("media_player.a", "/proxy", 0))
                    self.assertEqual(item["current"], {"light.a": 0, "light.b": int(spread)})
                    for i, sample in enumerate(item["palette"]):
                        for target in bond.members:
                            look = bond.transform.to_member(bond.playback.look_at(bond.playback.order.index(i)), target)
                            expected = bonds.bl.command(look, hub.driver(target).caps())[2]
                            expected.update(hs_color=look["hs_color"], brightness_pct=round(look["brightness"] * 100 / 255))
                            self.assertEqual(sample["lights"][target], expected)
                    self.assertNotEqual(item["palette"][0]["lights"]["light.b"]["hs_color"], [0, 100])
                finally:
                    task.cancel()
                    await asyncio.gather(task, return_exceptions=True)

    async def test_solo_inspection_while_paused(self):
        from test_bonds import bonds

        attrs = {"media_title": "A", "media_artist": "B", "entity_picture": "/proxy?token=old"}
        hass = NS(states={"media_player.a": NS(state="paused", attributes=attrs)})
        hub = NS(hass=hass, covers=NS(read=AsyncMock(return_value=album.palette(cover()))), pace=.5, calibrating=set())
        play = bonds.album.Playback(hub, "media_player.a", effects.Player(album.EFFECT, {"brightness": 112}))
        driver = NS(playback=play, _fx=asyncio.current_task(), caps=lambda: {"light": True, "dim": True, "color": True})
        hub.drivers = {"light.a": driver}
        hub.driver = hub.drivers.get
        await play.next()
        attrs["entity_picture"] = "/proxy?token=new"
        item, = bonds.album.inspect(hub, [])
        self.assertEqual((item["title"], item["artist"], item["cover"]), ("A", "B", "/proxy?token=new"))
        self.assertEqual(item["current"], {"light.a": 0})
        self.assertEqual(item["palette"][1]["lights"]["light.a"],
                         {"hs_color": [240, 100], "brightness": 112, "brightness_pct": 44})
        self.assertEqual(play.look()["hs_color"], [0, 100])
        driver.playback = None
        self.assertEqual(bonds.album.inspect(hub, []), [])

    async def test_playback(self):
        state = NS(state="playing", attributes={"entity_picture": "/proxy", "media_title": "A"})
        hass = NS(states={"media_player.a": state}, async_add_executor_job=asyncio.to_thread)
        hub = NS(hass=hass, covers=album.Covers(hass), pace=0.5)
        base = {"on": True, "brightness": 100, "color_temp_kelvin": 3000}
        player = effects.Player(album.EFFECT, base, speed=2)
        play = album.Playback(hub, "media_player.a", player)
        image = AsyncMock(return_value=(cover(), "image/png"))
        with patch.object(album, "entity", return_value=NS(async_get_media_image=image)):
            look, duration, fade = await play.next()
            self.assertEqual((look["hs_color"], duration, fade, look["straight"]), ([0, 100], 4, 1, True))
            self.assertEqual(play.look(1)["hs_color"], [240, 100])
            # Red fills 62 % of the cover and blue 38 %: of 8 turns red plays 5, blue 3, each colour's turns together.
            self.assertEqual(play.order, [0] * 5 + [1] * 3)
            self.assertEqual([s["slots"] for s in play.samples], [5, 3])
            for _ in range(5):
                play.deadline = 0
                look, duration, fade = await play.next()
            self.assertEqual((look, duration, fade), (play.look(), 4, 1.5))  # holds, then a short fade
            self.assertEqual(play.look()["hs_color"], [240, 100])
            state.state = "paused"
            await play.next()
            self.assertEqual(play.look(1)["hs_color"], [0, 100])
            image.assert_awaited_once()
            state.attributes["media_title"] = "B"
            image.return_value = (cover("lime"), "image/png")
            look, _, fade = await play.next()
            self.assertEqual((look["hs_color"], fade), ([120, 100], 1))
            for status in ("idle", "off", "unavailable", "playing"):
                play.deadline = 0
                state.state = status
                state.attributes["entity_picture"] = None
                image.return_value = (None, None)
                self.assertEqual((await play.next())[0], base)
            state.attributes["entity_picture"] = "/new"
            image.return_value = (cover(), "image/png")
            self.assertEqual((await play.next())[0]["hs_color"], [0, 100])


class Migration(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.storage = self.root / ".storage"
        self.storage.mkdir()

    def save(self, key, data):
        (self.storage / key).write_text(json.dumps({"data": data}))

    def test_import(self):
        old, new = "light.a_companion", "light.a_tempo"
        self.save("companion.lights", {"known": {"light.a": {}}, "settings": {"no_bonds": [old]},
                                      "archive": {old: {"bond": {"members": [old]}}}})
        self.save("companion.bonds2", {"bonds": {"x": {"members": [old, "light.b"]}}})
        path = self.root / "companion/effects/a.yaml"
        path.parent.mkdir(parents=True)
        path.write_text("name: A")
        before = {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        self.assertEqual(migration.import_files(self.root), {old: new})
        for p, data in before.items():
            self.assertEqual(p.read_bytes(), data)
        for key in ["lights", "bonds2"]:
            data = (self.storage / ("tempo." + key)).read_text()
            self.assertIn(new, data)
            self.assertNotIn(old, data)
        path.write_text("name: B")
        self.assertIsNone(migration.import_files(self.root))
        self.assertEqual((self.root / "tempo/effects/a.yaml").read_text(), "name: A")

    def test_legacy(self):
        self.save("companion.bonds", {"pair": {"members": ["light.a", "light.b"]}})
        path = self.root / "companion/bonds/pair.yaml"
        path.parent.mkdir(parents=True)
        path.write_text("mode: wave")
        migration.import_files(self.root)
        data = json.loads((self.storage / "tempo.bonds2").read_text())
        self.assertEqual(data["data"]["bonds"]["pair"]["settings"]["mode"], "wave")

    def test_existing(self):
        self.save("tempo.lights", {"settings": {"pace": 1}})
        self.save("companion.lights", {"settings": {"pace": 2}})
        self.assertIsNone(migration.import_files(self.root))
        self.assertIn('"pace": 1', (self.storage / "tempo.lights").read_text())

    async def test_clash_and_repairs(self):
        issues, notification = Mock(), Mock()
        hass = NS(config=NS(components={"companion"}, path=lambda: str(self.root)),
                  data={}, async_add_executor_job=asyncio.to_thread, config_entries=NS(async_entries=lambda _: []))
        self.save("companion.lights", {"known": {"light.a": {}}})
        registry = NS(async_get=lambda _: NS(entities={}))
        with patch.dict(sys.modules, {"homeassistant.helpers": NS(issue_registry=issues, entity_registry=registry),
                                      "homeassistant.components": NS(persistent_notification=notification)}):
            self.assertTrue(await migration.blocked(hass))
            issues.async_create_issue.assert_called_once()
            notification.async_create.assert_not_called()  # nothing is imported while Companion is still there
            self.assertFalse((self.storage / "tempo.lights").exists())
            self.save("companion.lights", {"known": {"light.a": {}, "light.b": {}}})  # changed before it was removed
            hass.config.components.clear()
            self.assertFalse(await migration.blocked(hass))
            issues.async_delete_issue.assert_called_once()
            notification.async_create.assert_called_once()
            self.assertIn("light.b_tempo", notification.async_create.call_args.args[1])


class CoverAddress(unittest.TestCase):
    def test_a_new_token_is_the_same_cover(self):
        a = album.picture("/api/media_player_proxy/media_player.pc?token=abc&cache=123")
        self.assertEqual(a, album.picture("/api/media_player_proxy/media_player.pc?token=xyz&cache=123"))
        self.assertNotEqual(a, album.picture("/api/media_player_proxy/media_player.pc?token=xyz&cache=456"))
        self.assertEqual("/api/media_player_proxy/media_player.pc", album.picture("/api/media_player_proxy/media_player.pc?token=abc"))


class Rigo(unittest.TestCase):
    def test_pinned_copy(self):
        folder = ROOT / "frontend/rigo"
        manifest = (folder / "MANIFEST.json").read_text(encoding="utf-8")
        self.assertEqual(hashlib.sha256(manifest.encode()).hexdigest(),
                         "64c5e6e9e3aeffe32cbe96692134603633d0426593c88ae825b6337984971671")
        for key, digest in json.loads(manifest)["files"].items():
            file = ROOT / "rigo.py" if key.startswith("py/") else folder / key
            self.assertEqual(hashlib.sha256(file.read_text(encoding="utf-8").encode()).hexdigest(), digest)
        self.assertIn("./rigo/js/index.js?v=2.0.0", (folder.parent / "tempo-panel.js").read_text(encoding="utf-8"))
