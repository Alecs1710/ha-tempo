# Changelog

## 1.5.1

- **A mirror bond plays Album colors in unison.** Spread (on by default) gave each light its own colour even in mirror mode. Mirror now always keeps all lights on the same colour; for a colour per light, choose another bond mode with Spread on.

## 1.5.0

- **Back goes one level out.** From a bond, an effect or a calibration it goes to its list, and from a list or tab to the page you were on before Tempo. It no longer walks through the items and tabs you had open. The browser's Back, the phone's and the arrow at the top all do the same.

## 1.4.1

- **Candle no longer flashes the colour from before.** On colour bulbs an effect's white tones (Candle) are sent as colours, so the bulb stays in colour mode: some bulbs started every white fade from the last colour they held, an album's blue, say.

## 1.4.0

- **Shuffle for Album colors.** A new effect direction, for lights and bonds: each round of the 8 turns plays in a new order, each colour still as often as it fills the cover, never the same colour twice in a row while another is left.

## 1.3.1

- **The Album colors tab's numbers add up.** Each colour's share is of the whole cover, and grey now counts: it plays as a white at its own brightness, so a black and white cover moves between white, grey and a dim turn instead of only white and black.
- **Each spot on the cover is where its colour lies thickest**, not the middle of everywhere it appears.
- Black takes its turns from the colours with the most, the smaller one on a tie, so the main colour keeps its lead.

## 1.3.0

- **Album colors always plays at least two colours.** A cover of a single colour plays it in a light and a dark shade.
- **White and black on the cover count.** White plays as a white turn (keeping a faint tint if it has one), black as a dim turn of the main colour, at most 2 of the 8, so a mostly black cover does not leave the light nearly off. A thin white title counts too.
- **Each turn strays a little from the cover's colour** (hue, saturation and brightness), so even several turns of one colour in a row keep moving. The Album colors tab shows the cover's own colours.

## 1.2.0

- **Album colors plays each colour as long as it fills the cover.** A round has 8 turns, shared out by how much of the cover each colour covers: the main colour plays several turns in a row, a small accent once or not at all.
- **Muted colours count.** Browns and skin tones were taken for grey and left out; any colour with a clear tint now counts, only grey, near-black and near-white are left out.
- **The Album colors tab shows each colour's share of the cover and its turns.**

## 1.1.1

- **Album colors changes on covers of a single colour too.** Light and dark shades of one colour now count as different colours, so a cover in browns, say, moves between a dark and a light brown instead of staying on one.

## 1.1.0

- **See where Album colors finds each colour.** The new tab marks the spots on the cover and shows the colour and brightness sent to each light, including any calibration. It highlights the colours playing now.

## 1.0.3

- **Album colors dims on dark colours (trial).** A dark colour on the cover is a dimmer light, never below 30 % of the brightness you set; bright colours keep it.

## 1.0.2

- **Album colors stays inside the cover's colours.** A fade between two of them goes straight from one to the other, where the light can (xy colour), instead of round the colour wheel: yellow to blue no longer passes through green.
- **Album colors holds each colour, then changes in a short fade** (8 s per colour at speed 1, 1.5 s fade), instead of fading all the time, which showed the bulb's steps.
- **Album colors walks through similar colours in turn** and leaves out near-duplicates, so each change is a small one.

## 1.0.1

- **Companion is imported once it has been removed, not while it is still installed.** Its files stay after it is removed, so whatever you change in Companion until then (a bond, an effect, calibration) comes along. Until then Tempo waits, with a notice under Repairs.
- **Album colors no longer starts over every few minutes.** Home Assistant renews the access token in the cover's address regularly; that is no longer taken for a new song.

## 1.0.0

- First standalone release of Tempo with wrapper lights, bonds, calibration, editable effects, archived light settings and dashboard controls.
- Album colors follows media artwork, holds the dominant colour on pause and restores the previous look between sessions.
- One-time import from Companion with a dashboard migration notice and a Repairs issue while Companion is present.
- Preserves effect playback across late device reports and power cycles.
