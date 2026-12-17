"""Album colors. One cover cache per hub and one playback clock per effect."""
from __future__ import annotations

import asyncio
import colorsys
from io import BytesIO
import logging
from statistics import median
import time

from PIL import Image

ID = "album_colors"
EFFECT = {"id": ID, "name": "Album colors", "lights": "color", "album": True, "frames": []}
SLOTS = 8  # turns in one round of the cover's colours
HOLD = 8.0  # seconds on each colour at speed 1
DIM = 0.3  # the darkest cover colour still gives this share of the set brightness
FADE = 1.5  # seconds from one colour to the next
_LOGGER = logging.getLogger(__name__)


def palette(data: bytes):
    with Image.open(BytesIO(data)) as image:
        image.thumbnail((160, 160))
        indexed = image.convert("RGB").quantize(colors=12)
        colors = indexed.getpalette()
        ranked = [(i, colors[i*3:i*3+3], n) for n, i in sorted(indexed.getcolors(), reverse=True)]
    # A colour, not grey, near-black or near-white: muted browns and skin count, as long as they are tinted.
    vivid = [(i, c, n) for i, c, n in ranked if max(c) > 38 and min(c) < 225 and max(c)-min(c) >= 0.3 * max(c)]
    distinct = {}  # colour -> [cluster, rgb, pixels]; a near-identical colour adds its pixels to the one kept
    for i, rgb, n in vivid or ranked:
        h, s, v = colorsys.rgb_to_hsv(*(v/255 for v in rgb))
        color = (round(h*360, 1), round(s*100, 1), round(v*100, 1))
        near = min(distinct, key=lambda kept: apart(color, kept), default=None)
        if near is not None and apart(color, near) < 20:
            distinct[near][2] += n
        elif len(distinct) < SLOTS:
            distinct[color] = [i, rgb, n]
    slots = shares({color: n for color, (_, _, n) in distinct.items()})

    clusters = {distinct[c][0]: [] for c in slots}
    for n, i in enumerate(indexed.tobytes()):
        if i in clusters:
            clusters[i].append((n % indexed.width, n // indexed.width))
    total = sum(n for _, _, n in distinct.values())
    samples = []
    for color in around(list(slots)):
        i, rgb, n = distinct[color]
        points = clusters[i]
        # The centre itself may belong to another colour. Pick a pixel in the cluster.
        cx, cy = median(x for x, _ in points), median(y for _, y in points)
        x, y = min(points, key=lambda p: (p[0]-cx)**2 + (p[1]-cy)**2)
        samples.append({"x": (x + .5) / indexed.width, "y": (y + .5) / indexed.height,
                        "hex": "#" + bytes(rgb).hex(), "hs": list(color[:2]), "v": color[2],
                        "share": round(n * 100 / total, 1), "slots": slots[color]})
    return samples


def shares(pixels):
    """SLOTS turns shared out by how much of the cover each colour fills (largest remainder): a colour that fills
    half the cover plays half the time, a small accent once or not at all. Still two colours if the cover has them."""
    total = sum(pixels.values())
    if not total:
        return {}
    exact = {c: n * SLOTS / total for c, n in pixels.items()}
    slots = {c: int(q) for c, q in exact.items()}
    for c in sorted(exact, key=lambda c: exact[c] - slots[c], reverse=True)[:SLOTS - sum(slots.values())]:
        slots[c] += 1
    ranked = sorted(pixels, key=pixels.get, reverse=True)
    if len(ranked) > 1 and not slots[ranked[1]]:
        slots[ranked[0]] -= 1
        slots[ranked[1]] = 1
    return {c: n for c, n in slots.items() if n}


def apart(a, b):
    """How different two colours look: hue degrees, weighted by how coloured they are, plus saturation and lightness."""
    hue = abs(a[0] - b[0]) % 360
    light = abs(a[2] - b[2]) / 2 if len(a) > 2 and len(b) > 2 else 0  # one hue in light and dark shades: both count
    return min(hue, 360 - hue) * min(a[1], b[1]) / 100 + abs(a[1] - b[1]) / 2 + light


def around(colors):
    """The cover's main colour first, then each time the closest one left, so each change is a small step."""
    if len(colors) < 3:
        return colors
    order, left = colors[:1], colors[1:]
    while left:
        nearest = min(left, key=lambda c: apart(order[-1], c))
        order.append(nearest)
        left.remove(nearest)
    return order


def picture(url):
    """The cover's address without the access token Home Assistant rotates every few minutes (same cover)."""
    if not url or "?" not in url:
        return url
    path, query = url.split("?", 1)
    kept = "&".join(p for p in query.split("&") if not p.startswith("token="))
    return f"{path}?{kept}" if kept else path


def entity(hass, source):
    from homeassistant.components.media_player import DATA_COMPONENT

    component = hass.data.get(DATA_COMPONENT)
    return component.get_entity(source) if component else None


class Covers:
    def __init__(self, hass):
        self.hass = hass
        self.cache = {}
        self.locks = {}

    async def read(self, source, key):
        async with self.locks.setdefault(source, asyncio.Lock()):
            now = time.monotonic()
            cached = self.cache.get(source)
            if cached and cached[0] == key and now < cached[1]:
                return cached[2]
            colors = []
            try:
                player = entity(self.hass, source)
                if player:
                    async with asyncio.timeout(10):
                        data, _ = await player.async_get_media_image()
                    if data:
                        colors = await self.hass.async_add_executor_job(palette, data)
            except Exception:
                _LOGGER.debug("Could not read album cover for %s", source, exc_info=True)
            self.cache[source] = key, now + (300 if colors else 5), colors
            return colors


class Playback:
    def __init__(self, hub, source, player):
        self.hub, self.source, self.player = hub, source, player
        self.key = None
        self.index = 0
        self.samples = []
        self.order = []  # for each turn, which of the cover's colours it plays
        self.colors = []
        self.deadline = 0

    def state(self):
        state = self.hub.hass.states.get(self.source) if self.source else None
        if not state or state.state not in ("playing", "paused"):
            return None, None
        a = state.attributes
        return state.state, (picture(a.get("entity_picture")), a.get("media_title"), a.get("media_content_id"))

    async def next(self):
        while True:
            status, key = self.state()
            samples = await self.hub.covers.read(self.source, key) if status else []
            order = [n for n, c in enumerate(samples) for _ in range(c.get("slots", 1))]
            colors = [[*samples[n]["hs"], samples[n]["v"]] for n in order]
            if (status, key) != self.state():
                continue
            now = time.monotonic()
            changed = self.key != (status, key) or self.colors != colors
            if changed or now >= self.deadline:
                break
            await asyncio.sleep(min(0.5, self.deadline - now))
        self.key, self.colors, self.samples, self.order = (status, key), colors, samples, order
        cycling = status == "playing" and len(colors) > 1
        self.index = 0 if changed or not cycling else self.index + self.player.direction
        # Each colour holds, then a short fade to the next: a fade the whole time shows the bulb's steps.
        duration = max(self.hub.pace, HOLD / self.player.speed) if cycling else 5
        self.deadline = now + duration
        self.player.last = self.look()
        return self.player.last, duration, 1.0 if changed or not cycling else min(FADE, duration / 2)

    def current(self, offset=0):
        """The turn playing now; each offset (the next light of a spread bond) moves on to the next different colour."""
        if self.key[0] != "playing":
            return 0
        size = len(self.colors)
        i = self.index % size
        for _ in range(offset):
            j = i
            while self.order[j % size] == self.order[i] and j - i < size:
                j += 1
            i = j % size
        return i

    def look(self, offset=0):
        return self.look_at(self.current(offset) if self.colors else 0)

    def look_at(self, index):
        look = {**self.player.base, "on": True}
        if self.colors:
            look.pop("color_temp_kelvin", None)
            look.pop("effect", None)
            color = self.colors[index]
            look["hs_color"] = color[:2]
            if len(color) > 2:  # a dark colour on the cover is a dimmer light (never below DIM of the set level)
                level = look.get("brightness") or 255
                look["brightness"] = max(1, round(level * (DIM + (1 - DIM) * color[2] / 100)))
            look["straight"] = True  # fade straight between the cover's colours, not round the colour wheel
        return look

    def inspect(self, targets, bond=None):
        from .bond_logic import command

        state = self.hub.hass.states.get(self.source)
        attrs = state.attributes if state else {}
        samples = self.samples if self.key == self.state() else []
        current = {}
        palette = [{**sample, "lights": {}} for sample in samples]
        for offset, target in enumerate(targets):
            if not samples or target in self.hub.calibrating:
                continue
            caps = self.hub.driver(target).caps()
            current[target] = self.order[self.current(offset if bond and bond.d["effect_spread"] else 0)]
            for i, entry in enumerate(palette):
                look = self.look_at(self.order.index(i))
                if bond:
                    look = bond.transform.to_member(look, target)
                data = command(look, caps)[2]
                if "brightness" in data:
                    data["brightness_pct"] = round(data["brightness"] * 100 / 255)
                entry["lights"][target] = {**data, "hs_color": look["hs_color"]}
        return {"source": self.source, "title": attrs.get("media_title"), "artist": attrs.get("media_artist"),
                "cover": attrs.get("entity_picture"), "bond_id": bond.id if bond else None,
                "targets": targets, "index": self.order[self.current()] if samples else None, "current": current, "palette": palette}


def inspect(hub, bonds):
    items = [d.playback.inspect([e]) for e, d in hub.drivers.items() if d.playback and d._fx and not d._fx.done()]
    items.extend(b.playback.inspect(b.players(EFFECT), b) for b in bonds if b.playback and any(not t.done() for t in b._fx))
    return items
