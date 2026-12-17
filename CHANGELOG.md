# Changelog

## 1.0.1

- **Companion is imported once it has been removed, not while it is still installed.** Its files stay after it is removed, so whatever you change in Companion until then (a bond, an effect, calibration) comes along. Until then Tempo waits, with a notice under Repairs.
- **Album colors no longer starts over every few minutes.** Home Assistant renews the access token in the cover's address regularly; that is no longer taken for a new song.

## 1.0.0

- First standalone release of Tempo with wrapper lights, bonds, calibration, editable effects, archived light settings and dashboard controls.
- Album colors follows media artwork, holds the dominant colour on pause and restores the previous look between sessions.
- One-time import from Companion with a dashboard migration notice and a Repairs issue while Companion is present.
- Preserves effect playback across late device reports and power cycles.
