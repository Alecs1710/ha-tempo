# Tempo

Keep Home Assistant devices in sync. Bond lights, calibrate different bulbs by eye, or play an effect on one light or a whole bond. Tempo runs inside Home Assistant.

## Install

1. In HACS, open **Custom repositories** and add `https://github.com/Alecs1710/ha-tempo` as an integration.
2. Download Tempo and restart Home Assistant.
3. Open **Settings → Devices & services → Add integration → Tempo**. Open **Tempo** in the sidebar.

Each eligible light gets a wrapper on the same device. For example, use `light.a_tempo` to control `light.a`. Settings can hide originals, exclude lights from bonds or effects, and adjust command pacing.

## Moving from Companion

Add Tempo while the Companion files are still present. On first setup, if Tempo has no data, it reads the Companion light store (including calibration and removed lights), bonds and effect files. It prefers the current bond store and falls back to legacy state and YAML definitions. Tempo keeps its own copies and records completion in `.storage/tempo.imported`. Later changes in Companion are not synced.

While Companion is present, Tempo stays inactive and raises a Repairs issue. Remove the Companion integration and restart. Plan separately for any other Companion functionality you use. Check the persistent notification and update dashboard and script references from `light.a_companion` to `light.a_tempo`. Verify actual entity IDs if you renamed wrappers or an ID was already taken. Change custom card and feature types to `custom:tempo-lights` and `custom:tempo-bond`.

## Lights and bonds

Choose **Bond** to group entities of one kind. Choose mirror, wave, random delay or independent effects. Leaving restores the previous state by default. Use **Calibration** to match brightness, colour and white tones between bulbs. **Settings → Removed lights** lets you transfer saved settings to a replacement.

Use the Tempo lights dashboard card for one tile per bond. The Tempo bond tile feature lets you join or leave a bond from a light tile.

## Album colors

In **Lights & Bonds**, open the light's effect settings or the bond editor and choose a media player. Select **Album colors** in the wrapper's effects or on the bond page. Colour-capable members cycle through the cover palette. Speed controls the interval and spread offsets members across the palette in every bond mode except mirror, where all lights show the same colour. A paused player holds the dominant colour. Without artwork or active playback, the previous look returns. The effect stays armed until you change mode. Turning lights off pauses playback.

Tempo reads artwork through Home Assistant's media player entity and processes it locally. A player must supply cover bytes. Edited frame effects live in `/config/tempo/effects/`. Album colors is built in and has no YAML file.

## Actions

Use `tempo.bond`, `tempo.unbond`, `tempo.bond_settings`, `tempo.effect_settings` and `tempo.cycle_mode`. For example, set the source and start playback with these actions.

```yaml
- action: tempo.effect_settings
  data:
    entity_id: light.a_tempo
    media_player: media_player.a
    speed: 1
    spread: true
- action: light.turn_on
  target:
    entity_id: light.a_tempo
  data:
    effect: Album colors
```

## Development

Use Python 3.12 or later and Node 22 or later. The panel vendors [Rigo v1.0.0](https://github.com/Alecs1710/ha-rigo/tree/v1.0.0). Run the tests from the repository root.

```sh
python -m pip install pyyaml pillow
python -m unittest discover -s tests
node --test tests/panel/panel.test.mjs
```

A push to main with a new manifest version runs the tests and publishes a GitHub release.
