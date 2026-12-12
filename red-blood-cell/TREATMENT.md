# POV: You're a Red Blood Cell: Treatment

Style: Scale Zoom Explainer (`flat-space-explainer`), the same look as episode 1. 1920×1080, 24 fps, about 5:19. The narration is the user's script, read by Microsoft's Ava Multilingual neural voice, with burned-in English subtitles and an original score. The channel's name is spoken once at the end and never shown.

## Three candidate structures
1. **A life story in sections, one world per organ** (marrow, vessel, heart, lungs, capillary, spleen, macrophage), joined by slides and dives through rings. The body map returns as the hub. **Chosen**: it follows the script's chronology and gives every organ its own clear picture.
2. **One continuous zoom on the body map.** Elegant, but the cell would be a dot for most of the film, and it can't show its face.
3. **Split screen: the cell's journey next to the human's day.** Strong for the laps, but too busy under five minutes of narration; used once, as the porthole in the lap montage.

## Beats
Hook (born in marrow, brain/heart/DNA crossed out, 120-tick ring) → lock-in (true size next to a hair, body map, spleen ring) → birth (nucleus ejected, mitochondria leave, haemoglobin fills, side view) → bloodstream and right heart → rehook 1 (near-silence: the oxygen isn't yours) → lungs (O₂ loads, bright red) → left heart, narrowing tree, 5 µm capillary squeeze, neurons take the oxygen → laps on the body map, day counter, porthole (run, sleep, laugh), ageing → rehook 2 (the spleen appears) → spleen slits, stuck, macrophage engulfs, day 120 → iron recycled to the marrow, a new cell opens its eyes, heartbeat launch → close (live counter of cells made since the video started, pull back to the body) → CTA (virus, water molecule, lightning bolt).

## Sound
Score in D Lydian, turning to D minor for ageing and the spleen, back to D for the rebirth. A soft timpani lub-dub is the heart: on every heartbeat cue and under the laps. The ambience is a low blood-flow rumble that swells with each beat. Near-silences at both rehooks and for half a second before the engulf.

## Text on screen
One caption at a time in the left column: every caption goes through one queue, which waits for the previous caption to leave and keeps each one up for its reading time (`caps()` in scenes.js). Checked with the library's `readcheck` (reading time, all pass) and `tools/overlap.mjs` (no text boxes overlap, apart from the corner instrument's own tag and number).

## Not the demo again
| Aspect | Demo (The Long Way Down) | This film | Differs |
|---|---|---|---|
| Structure | six scale levels down | a life story in time: born → working → ageing → destroyed → recycled | yes |
| Opening | full-frame lens blinks, pull back | birth pop in the marrow, the cell's countdown ring | yes |
| Signature shot | true size on a fingertip | the 5 µm squeeze, and the day counter with a porthole | yes |
| Camera path | one way down through rings | hub-and-spoke: body map ↔ organ worlds | yes |
| Score shape | steady build | major → minor → major, heartbeat motif, two near-silences | yes |
| Ending | scale-ribbon summary | live production counter, pull back to the body, three CTA rings | yes |
