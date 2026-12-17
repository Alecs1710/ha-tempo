"""Album colors. One cover cache per hub and one playback clock per effect."""
from __future__ import annotations

import asyncio
import colorsys
from io import BytesIO
import logging
import time

from PIL import Image

ID = "album_colors"
EFFECT = {"id": ID, "name": "Album colors", "lights": "color", "album": True, "frames": []}
HOLD = 8.0  # seconds on each colour at speed 1
DIM = 0.3  # the darkest cover colour still gives this share of the set brightness
FADE = 1.5  # seconds from one colour to the next
_LOGGER = logging.getLogger(__name__)


def palette(data: bytes):
    with Image.open(BytesIO(data)) as image:
        image.thumbnail((160, 160))
        indexed = image.convert("RGB").quantize(colors=12)
        colors = indexed.getpalette()
        ranked = [colors[i*3:i*3+3] for _, i in sorted(indexed.getcolors(), reverse=True)]
    vivid = [c for c in ranked if max(c) > 40 and min(c) < 225 and max(c)-min(c) > 32]
    distinct = []
    for h, s, v in (colorsys.rgb_to_hsv(*(v/255 for v in c)) for c in (vivid or ranked)):
        color = [round(h*360, 1), round(s*100, 1), round(v*100, 1)]
        if not any(apart(color, kept) < 20 for kept in distinct):  # near the same colour: one is enough
            distinct.append(color)
        if len(distinct) == 6:
            break
    return around(distinct)


def apart(a, b):
    """How different two colours look: hue degrees, weighted by how coloured they are, plus saturation."""
    hue = abs(a[0] - b[0]) % 360
    return min(hue, 360 - hue) * min(a[1], b[1]) / 100 + abs(a[1] - b[1]) / 2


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
            colors = await self.hub.covers.read(self.source, key) if status else []
            if (status, key) != self.state():
                continue
            now = time.monotonic()
            changed = self.key != (status, key) or self.colors != colors
            if changed or now >= self.deadline:
                break
            await asyncio.sleep(min(0.5, self.deadline - now))
        self.key, self.colors = (status, key), colors
        cycling = status == "playing" and len(colors) > 1
        self.index = 0 if changed or not cycling else self.index + self.player.direction
        # Each colour holds, then a short fade to the next: a fade the whole time shows the bulb's steps.
        duration = max(self.hub.pace, HOLD / self.player.speed) if cycling else 5
        self.deadline = now + duration
        self.player.last = self.look()
        return self.player.last, duration, 1.0 if changed or not cycling else min(FADE, duration / 2)

    def look(self, offset=0):
        look = {**self.player.base, "on": True}
        if self.colors:
            look.pop("color_temp_kelvin", None)
            look.pop("effect", None)
            i = self.index + offset if self.key[0] == "playing" else 0
            color = self.colors[i % len(self.colors)]
            look["hs_color"] = color[:2]
            if len(color) > 2:  # a dark colour on the cover is a dimmer light (never below DIM of the set level)
                level = look.get("brightness") or 255
                look["brightness"] = max(1, round(level * (DIM + (1 - DIM) * color[2] / 100)))
            look["straight"] = True  # fade straight between the cover's colours, not round the colour wheel
        return look
