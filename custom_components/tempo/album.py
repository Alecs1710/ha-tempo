"""Album colors. One cover cache per hub and one playback clock per effect."""
from __future__ import annotations

import asyncio
import colorsys
from io import BytesIO
import logging
import random
import time

from PIL import Image

ID = "album_colors"
EFFECT = {"id": ID, "name": "Album colors", "lights": "color", "album": True, "frames": []}
SLOTS = 8  # turns in one round of the cover's colours
HOLD = 8.0  # seconds on each colour at speed 1
DIM = 0.3  # the darkest cover colour still gives this share of the set brightness
WHITE = (35.0, 12.0, 100.0)  # white on the cover: a warm white
MIN_SHARE = 0.02  # white or black filling less of the cover than this is left out
MAX_DARK = 2  # black on the cover: at most this many turns of the main colour, dimmed
VARY = (6.0, 8.0, 12.0)  # each turn strays this far from the cover's colour (hue °, saturation, brightness)
FADE = 1.5  # seconds from one colour to the next
_LOGGER = logging.getLogger(__name__)


def palette(data: bytes):
    with Image.open(BytesIO(data)) as image:
        image.thumbnail((160, 160))
        rgb_image = image.convert("RGB")
        indexed = rgb_image.quantize(colors=12)
        colors = indexed.getpalette()
        ranked = [(i, colors[i*3:i*3+3], n) for n, i in sorted(indexed.getcolors(), reverse=True)]
        pixels = list(rgb_image.getdata())
    width, height = indexed.size
    total = len(pixels)
    tinted = lambda c: max(c) - min(c) >= 0.3 * max(c)
    clusters = {}
    for n, i in enumerate(indexed.tobytes()):
        clusters.setdefault(i, []).append(n)
    # Colours: tinted clusters, not near-black or near-white (muted browns and skin count). Near-identical ones are
    # one colour. White and grey play as a white at their own brightness (keeping a faint tint if they have one),
    # black as a dim turn of the main colour. These are counted pixel by pixel: a thin white title blends into
    # the black around it when the cover is reduced to 12 colours.
    groups, kinds = {}, {}  # colour -> [pixels, rgb]
    for i, rgb, _ in ranked:
        if max(rgb) <= 38 or min(rgb) >= 225 or not tinted(rgb):
            continue
        h, s, v = colorsys.rgb_to_hsv(*(v/255 for v in rgb))
        color = (round(h*360, 1), round(s*100, 1), round(v*100, 1))
        near = min(groups, key=lambda kept: apart(color, kept), default=None)
        if near is not None and apart(color, near) < 20:
            groups[near][0].extend(clusters[i])
        elif len(groups) < SLOTS:
            groups[color] = [list(clusters[i]), rgb]
    neutral = {"white": [], "grey": [], "dark": []}
    for n, c in enumerate(pixels):
        if max(c) <= 38:
            neutral["dark"].append(n)
        elif min(c) >= 190 or (max(c) >= 190 and not tinted(c)):
            neutral["white"].append(n)
        elif not tinted(c):
            neutral["grey"].append(n)
    mean = lambda found: [round(sum(pixels[n][k] for n in found) / len(found)) for k in range(3)]
    for kind in ("white", "grey"):
        found = neutral[kind]
        if len(found) >= MIN_SHARE * total:
            rgb = mean(found)
            h, s, v = colorsys.rgb_to_hsv(*(v/255 for v in rgb))
            hue = WHITE[:2] if s < 0.05 else (round(h*360, 1), round(min(s*100, 20), 1))
            color = (*hue, 100.0 if kind == "white" else round(v*100, 1))
            groups[color], kinds[color] = [found, rgb], kind
    main = max(groups, key=lambda c: len(groups[c][0]), default=None)
    darks = neutral["dark"]
    if darks and (len(darks) >= MIN_SHARE * total or not groups):
        dark = (*(main or WHITE)[:2], 0.0)
        groups[dark], kinds[dark] = [darks, mean(darks)], "dark"
    if len(groups) == 1:  # one colour only: it plays in a light and a dark shade
        (color, (found, rgb)), = groups.items()
        shade = (*color[:2], round(color[2] * 0.5, 1) if color[2] else 50.0)
        groups[shade], kinds[shade] = [found[: max(1, len(found) // 3)], rgb], kinds.get(color, "color")
    # Black does not crowd the colours out: they share the turns among themselves, then black takes its own
    # (at most MAX_DARK, a mostly black cover would leave the light nearly off) from the colours with the most.
    dark = next((c for c in groups if kinds.get(c) == "dark"), None)
    slots = shares({color: len(found) for color, (found, _) in groups.items() if color != dark})
    if dark:
        turns = min(MAX_DARK, max(1, round(len(groups[dark][0]) * SLOTS / total)))
        for _ in range(turns):  # each from whichever colour has the most turns then
            top = max(slots, key=lambda c: (slots[c], -len(groups[c][0])), default=None)  # tie: the smaller colour
            if top is not None and slots[top] < 2:
                break
            if top is not None:
                slots[top] -= 1
            slots[dark] = slots.get(dark, 0) + 1

    samples = []
    for color in around(list(slots)):
        found, rgb = groups[color]
        x, y = densest(found, width, height)
        samples.append({"x": (x + .5) / width, "y": (y + .5) / height,
                        "hex": "#" + bytes(rgb).hex(), "hs": list(color[:2]), "v": color[2], "kind": kinds.get(color, "color"),
                        "share": round(len(found) * 100 / total, 1), "slots": slots[color]})
    return samples


def densest(found, width, height, r=4):
    """The pixel of these where they lie thickest (most of them within r pixels): a spot that is clearly this colour."""
    mask = bytearray(width * height)
    for n in found:
        mask[n] = 1
    sums = [[0] * (width + 1) for _ in range(height + 1)]  # summed-area table
    for y in range(height):
        row, above, run = sums[y + 1], sums[y], 0
        for x in range(width):
            run += mask[y * width + x]
            row[x + 1] = above[x + 1] + run
    def around_(n):
        x, y = n % width, n // width
        x0, y0, x1, y1 = max(0, x - r), max(0, y - r), min(width, x + r + 1), min(height, y + r + 1)
        return sums[y1][x1] - sums[y0][x1] - sums[y1][x0] + sums[y0][x0]
    best = max(found, key=around_)
    return best % width, best // width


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


def shuffled(order, last=None):
    """The same turns in a random order, never one colour twice in a row while another is left
    (and not starting on the colour the last round ended on)."""
    ok = lambda o: all(a != b for a, b in zip([last, *o], o))
    for _ in range(500):  # 8 turns: a fitting order turns up quickly whenever one exists
        out = random.sample(order, len(order))
        if ok(out):
            return out
    left, out = {n: order.count(n) for n in set(order)}, []  # none exists: the colour with most turns left, apart when it can be
    while left:
        n = max(left, key=lambda c: (c != last, left[c], random.random()))
        out.append(n)
        last = n
        left[n] -= 1
        if not left[n]:
            del left[n]
    return out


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
    def __init__(self, hub, source, player, shuffle=False):
        self.hub, self.source, self.player, self.shuffle = hub, source, player, shuffle
        self.key = None
        self.samples_seen = None  # the cover's colours as read, to tell a new cover from a reshuffled round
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
            changed = self.key != (status, key) or self.samples_seen != samples
            if changed or now >= self.deadline:
                break
            await asyncio.sleep(min(0.5, self.deadline - now))
        cycling = status == "playing" and len(colors) > 1
        index = 0 if changed or not cycling else self.index + self.player.direction
        if self.shuffle and cycling and (changed or index % len(order) == 0):  # a new round in a new order
            order = shuffled(order, self.order[(index - 1) % len(self.order)] if self.order and not changed else None)
            colors = [[*samples[n]["hs"], samples[n]["v"]] for n in order]
        elif self.shuffle and not changed:
            order, colors = self.order, self.colors
        self.key, self.colors, self.samples, self.order, self.samples_seen = (status, key), colors, samples, order, samples
        self.index = index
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
        return self.look_at(self.current(offset) if self.colors else 0, vary=True)

    def look_at(self, index, vary=False):
        look = {**self.player.base, "on": True}
        if self.colors:
            look.pop("color_temp_kelvin", None)
            look.pop("effect", None)
            color = self.colors[index]
            if vary and any(VARY):  # never quite the same twice, so even a long run of one colour lives
                h, s, v = (*color, 100)[:3]
                color = [round((h + random.uniform(-VARY[0], VARY[0])) % 360, 1),
                         round(min(100, max(0, s + random.uniform(-VARY[1], VARY[1]))), 1),
                         round(min(100, max(0, v + random.uniform(-VARY[2], VARY[2]))), 1)]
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
