# Space Terminal

A fictional spaceport on TRMNL e-paper. Check your gate, scan a moon, or tune
into a distress beacon. Pick one of seven screens in the Private Plugin
settings, or choose **Daily Rotation** to cycle through them by UTC date.

![Surface Survey of Luna showing two impact craters, shaded rims, and two marked survey sites](docs/screenshots/surface-survey-twin-impacts.png)

**Surface Survey.** Explore twelve landform families across Europa, Luna, Mars,
and Titan. Contours show elevation, and shaded slopes and site markers help
read the terrain.

## The other six screens

| | |
| --- | --- |
| ![Mission brief with the Nursery spacecraft, orbital transfer diagram, and vessel gauges](docs/screenshots/mission-brief.png) | ![Signal Intercept showing an SOS distress beacon at 121.500 MHz](docs/screenshots/signal-intercept.png) |
| **Mission Brief.** Twelve ship silhouettes cycle through seeded missions with changing fuel, oxygen, power, and hull readings. | **Signal Intercept.** Six procedural waveforms include chirps, pulse trains, quiet scans, and an SOS distress beacon. |
| ![Docking Clearance with the assigned landing pad marked on the approach to Luna City](docs/screenshots/docking-clearance.png) | ![Boarding Pass with the route from Enceladus to Alpha Centauri, gate, seat, and a barcode](docs/screenshots/boarding-pass.png) |
| **Docking Clearance.** Approach one of seven destinations. A bracket on the camera image marks the assigned pad, collar, or hangar. | **Boarding Pass.** The day's passenger, route, gate, seat, and decorative barcode come from the date seed. Boarding starts 30 minutes before departure. |
| ![Transfer board with times, gates, and connection statuses](docs/screenshots/departure-board.png) | ![Critical system status with six meters and two telemetry charts](docs/screenshots/system-status.png) |
| **Departure Board.** Switches among departures, arrivals, and transfers, each with its own status vocabulary. | **System Status.** Six subsystem meters, three operating states, and six temperature trends. |

### Docking destinations

Luna City occupies a crater rim. Mars Colony follows terraces cut into a
mesa. Europa Landing spans an ice fissure, and Titan Research serves a
deep-space listening dish. In orbit, the highport assigns one of eight ring
collars. Transfer shuttles can also dock with a rotating colony ark or enter
the open hangars of a shuttle carrier. The day's berth, side and approach
bearing determine the marker on each camera view.

![Four surface approaches and three orbital approaches, cropped from TRMNL X renders with the assigned berths marked](docs/screenshots/docking-destinations.jpg)

## Full screen and mashups

The seven presets support full screen, horizontal half, vertical half, and
quadrant. Wide slots set readouts beside diagrams. Tall slots stack them.
The narrowest signal layouts split the waveform into two successive views, and
tall survey panels rotate the contour map to keep both sites in view. The map
fills its panel when both sites fit. An off-center site switches the panel
to the full map so its marker stays visible. When a signal is acquired near the midpoint, the split moves
so its peak, trough and marker stay together. If the selected preset has no data,
all four layouts show “Terminal data unavailable.” A departure needs a code
and a time to appear on the board. A waveform needs at least two coordinate
pairs to appear on the scope. If no acquisition position falls within its
samples, the scope shows just the waveform. [See a center burst on the OG](docs/screenshots/signal-at-split-og.png).

A Boarding Pass needs its passenger, route, gate, seat and times. Surface
Survey needs at least one contour with a drawable first segment on its
560 × 350 terrain grid and room on the map for its site labels.
The full-size map moves the compass and scale together when a site occupies their corner.
The same checks apply to flat merge data and older `IDX_0`-wrapped payloads.
Map orientation follows the space left after the readings and footer. The
browser tests check the outermost generated site positions and their outlines
against the visible map area.

All seven presets fill the TRMNL X's 1872 × 1404 landscape screen. Mission
Brief gives the ship, readouts, and vessel gauges more room. Surface Survey
puts the readings below a full-width map.
When a mission has no filled ship silhouette, the objective uses that space.

![Operation Nova on TRMNL X, with the Faraday spacecraft above the orbital transfer and vessel status panels](docs/screenshots/mission-brief-x-landscape.png)

[The same mission in the previous 5:3 layout](docs/screenshots/mission-brief-x-before.png)

| TRMNL X full screen, portrait | TRMNL X quadrant, landscape |
| --- | --- |
| ![Surface Survey filling a TRMNL X portrait screen](docs/screenshots/surface-survey-x-portrait.png) | ![Docking Clearance on the TRMNL X showing a shuttle carrier and its assigned hangar](docs/screenshots/docking-clearance-x-quadrant.png) |
| **Horizontal half, landscape** | **Vertical half, landscape** |
| ![Boarding Pass across a wide TRMNL X half slot](docs/screenshots/boarding-pass-x-half-horizontal.png) | ![Mission Brief in a tall TRMNL X half slot](docs/screenshots/mission-brief-x-half-vertical.png) |

These are local renders. The first seven previews are 800 × 480.
The [OG portrait quadrant](docs/screenshots/boarding-pass-og-portrait-quadrant.png)
shows the 1-bit Boarding Pass with both boarding and departure times.
The [Departure Board in the same slot](docs/screenshots/departure-board-og-portrait-quadrant.png)
keeps all five gate codes visible.
Survey maps use black stippling for shaded slopes on 1-bit
displays and up to two gray relief tones on displays that support them. The
daily seed varies the orientation, size, and shape of the terrain within each
landform family. Contour spacing follows the total elevation range.

## How it works

1. A [Node.js transform](serverless.mjs) runs inside TRMNL and generates
   the selected screen. The UTC date seeds the artwork and readings, so they
   stay consistent throughout the day. Telemetry timestamps track the refresh.
2. TRMNL merges the JSON into [Liquid templates](src/full.liquid). Shared CSS
   handles layout and Departure Mono typography. SVG draws the diagrams from
   the feed's geometry. [The terrain generator](terrain.mjs) uses marching
   squares to trace contour lines through a seeded heightfield.
3. TRMNL renders the composed screen to a bitmap and delivers it to the device.

The layouts use [Departure Mono](https://github.com/rektdeckard/departure-mono)
by Helena Zhang, distributed under the SIL Open Font License.

## Hosted setup

1. From the plugin directory, package the layouts, settings and Node bundle.

   ```sh
   mkdir -p _build
   (cd src && zip ../_build/space-terminal.zip settings.yml *.liquid transform.js)
   ```

2. In TRMNL, choose **Private Plugins → Import new** and select the ZIP.
   [TRMNL import instructions](https://help.trmnl.com/en/articles/10542599-importing-and-exporting-private-plugins)
3. By default, **Daily Rotation** shows a different preset each UTC day. To stick with
   one preset, choose it under **Screen**. TRMNL uses a 60-minute refresh
   interval. You can add the [plugin icon](docs/icon.png) from the settings page.

The Static strategy runs the bundled Serverless Node function on each refresh.
On the first refresh the function generates the day's preset from the UTC date
and the selected screen. Setup requires no API key, saved state or separate JSON
server. TRMNL documents Static among the strategies that run a Serverless
function in its [Saved State prerequisites and troubleshooting](https://help.trmnl.com/en/articles/16777795-saved-state).

## Local development

From the parent `trmnl-plugins` workspace, run:

```sh
node --test space-terminal/tests/generator_test.js
just lint space-terminal
just build space-terminal
```

After editing the generator, rebuild the single file used by TRMNL from the
plugin directory. Keep it with the source so the CLI and CI can test it directly.

```sh
npx --yes esbuild@0.28.2 serverless.mjs --bundle --platform=node --target=node20 \
  --format=iife --global-name=spaceTerminal \
  '--footer:js=function run(input) { return spaceTerminal.run(input); }' \
  --outfile=src/transform.js
```

Build output goes to `space-terminal/_build/`.

The docking photographs live in [artwork/docking](artwork/docking). After
editing one, run `python3 build_docking_art.py` from the plugin directory
with ImageMagick and `avifenc` installed. The script embeds larger grayscale
images in the full-screen template and smaller ones in shared markup. It
checks the [100 KB import limit per file](https://help.trmnl.com/en/articles/10542599-importing-and-exporting-private-plugins).
The camera images load directly from the imported markup.
For a different resolution, pass dimensions to the renderer:

```sh
./bin/plugin space-terminal build --png --width 1872 --height 1404
```

Run `just preflight space-terminal --checks-only` to render the checked-in
[test scenarios](.preflight.json) in the workspace device matrix. Each fixes the
clock and selects a preset so it exercises the shipped transform. The command prints
the path to its HTML report. Use `just preflight space-terminal` for the full
source and screenshot review.

The module is available under the [MIT license](LICENSE).
