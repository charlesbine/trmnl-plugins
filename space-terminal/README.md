# Space Terminal

A grounded 2175 Solar System spaceport terminal on TRMNL e-paper (**The Kármán Network**). Track live planetary ephemerides, check your gate, scan a moon, read daily dispatches from across the Solar System, inspect monochrome fleet dossiers, or cycle through 41 archival station plates. Pick one of ten screens in the Private Plugin settings, or choose **Daily Rotation** to cycle through them by UTC date.

![Station Plate on TRMNL X showing Valhalla Drydock Orbital Slipway 02 above Callisto](docs/screenshots/station-plate-x-landscape.png)

**Station Plate.** Cycles across 41 curated high-contrast monochrome photographs — 16 orbital & planetary exteriors plus 25 interior vistas and slice-of-life plates from Earth LEO, Luna, Mars, Mercury, Venus, Ceres, Pallas, Europa, Ganymede, Callisto, Enceladus, Titan, and 42 AU — served on demand from GitHub Raw and dithered cleanly for 1-bit (with a selective black-floor LUT that keeps space voids solid black) and 4-bit e-ink.

## All ten screens

| | |
| --- | --- |
| ![Solar Map on TRMNL X showing 2175 planetary positions, active flip-and-burn track, light-time delays, and Saturn exclusion advisory](docs/screenshots/solar-map-x-landscape.png) | ![Mission brief with the Lantern orbital ferry, live heliocentric transfer starmap, and vessel gauges](docs/screenshots/mission-brief.png) |
| **Solar Map.** Full-page real-time heliocentric orrery solving JPL Standish J2000 Keplerian elements at the exact UTC display timestamp for all eight planets plus Ceres (`MER`–`NEP`, `CER`, asteroid belt, and Relay `R04`), overlaid with the active flip-and-burn track, real Euclidean light-time delays, and chapter advisories. | **Mission Brief.** Twelve fleet classes across four 2175 shipyards (*Tharsis Dynamics*, *Kármán Heavy*, *Ceres Beltworks*, *Valhalla Marine*) with monochrome vessel plates, vector silhouette fallback, live real-time heliocentric transfer starmap, and vessel gauges. |
| ![Mission Log showing an inverted dark-mode Fleet Comms sitrep from MNS-44 Halberd](docs/screenshots/mission-log-fleet.png) | ![Station Plate on OG 1-bit e-paper showing Valhalla Orbital Slipway 02](docs/screenshots/station-plate.png) |
| **Mission Log.** Thirty handcrafted dispatches in five distinct visual styles (*Solar Wire* broadsheet, *Fleet Comms* dark-mode military flash, *Array Record* observatory index, *Vidmail* boxed light-delay envelope, *Vessel Log* hull-stamped logbook) synchronized to a 6-chapter, 42-day story cycle. | **Station Plate.** Full-frame archival monochrome photography with plate ID, telemetry caption, and status indicator across all 41 station exteriors and interior vistas. |
| ![Surface Survey of Titan showing contour lines, graticule crosshairs, elevation slice profile, and marked survey sites](docs/screenshots/surface-survey.png) | ![Docking Clearance with crisp facility-matched vector schematic for Cycler Meridian](docs/screenshots/docking-clearance.png) |
| **Surface Survey.** Twelve procedural landform families across Europa, Luna, Mars, and Titan with marching-squares contours, survey graticule, shaded slopes, live elevation slice profile, and marked landing sites. | **Docking Clearance.** Four facility-matched vector schematics (spin-ring Highport, counter-rotating Cycler drums, flat-top Carrier deck bays, and twin octagonal planetary landing pads) with approach telemetry, bearing, and inverted traffic-hold badges. |
| ![Signal Intercept showing an SOS distress beacon at 121.500 MHz](docs/screenshots/signal-intercept.png) | ![Boarding Pass with route from Galileo Domes to Conamara Station, gate, seat, and barcode](docs/screenshots/boarding-pass.png) |
| **Signal Intercept.** Six procedural waveforms including 1420.406 MHz bursts, pulse trains, chirps, quiet scans, and an SOS distress beacon. | **Boarding Pass.** Daily passenger, 16-port Solar System route, cabin class, gate, seat, and decorative barcode seeded from the UTC date. Boarding opens 30 minutes before departure. |
| ![Transfer board with times, gates, and connection statuses across the Kármán Network](docs/screenshots/departure-board.png) | ![Critical system status for KS-0412 Lantern with six meters and two telemetry charts](docs/screenshots/system-status.png) |
| **Departure Board.** Switches among departures, arrivals, and transfers across the Kármán Network with chapter-aware traffic notices. | **System Status.** Vessel-attributed telemetry with six subsystem meters, three operating states, six core temperature trends, and radiation bars. |

## Full screen and mashups

All ten presets support full screen, horizontal half, vertical half, and quadrant in both landscape and portrait orientations on OG (800 × 480, 1-bit) and TRMNL X (1872 × 1404, 4-bit). Wide slots set readouts beside diagrams; tall slots stack them and expand `Mission Log` to full dispatch copy in portrait full-screen and larger vertical slots (`≥ 560px` tall), while tighter mashup slots display a clamped excerpt so copy never clips. The narrowest signal layouts split the waveform into two successive views, and tall survey panels rotate the contour map to keep both sites in view. If the selected preset has missing or invalid primary data, all four layouts fall back to "Terminal data unavailable."

In full-screen landscape, System Status stacks the core temperature and radiation
charts at full width on X. OG shows the two charts side by side. A missing
trend displays “Trend unavailable” alongside the current sensor reading.

![Operation Icewatch on TRMNL X, with the Lantern lifting-body ferry above the live heliocentric transfer and vessel status panels](docs/screenshots/mission-brief-x-landscape.png)

## How it works

1. A [Node.js transform](serverless.mjs) runs inside TRMNL (using `strategy: static` with `static_data: '{}'` and `serverless_language: node`, which invokes `src/transform.js` locally without external HTTP polling) and generates the selected screen from the UTC date, sharing a unified 2175 Solar System canon ([world.mjs](world.mjs), [fleet.mjs](fleet.mjs), [ephemeris.mjs](ephemeris.mjs), [screens.mjs](screens.mjs), [expansion.mjs](expansion.mjs), [terrain.mjs](terrain.mjs)).
2. TRMNL merges the JSON into [Liquid templates](src/full.liquid) and [shared markup](src/shared.liquid). Shared CSS handles container-query layouts and [Departure Mono](https://github.com/rektdeckard/departure-mono) typography (by Helena Zhang, SIL Open Font License).
3. Monochrome station and vessel plates live under [artwork/](artwork/) (see [artwork/PROMPTS.md](artwork/PROMPTS.md) for the generation pipeline and prompts, and [artwork/roster.html](artwork/roster.html) for the interactive visual browser) and load on demand via GitHub Raw with graceful vector/SVG offline fallbacks.

## Hosted setup

1. From the plugin directory, package the layouts, settings, and Node bundle:

   ```sh
   mkdir -p _build
   (cd src && zip ../_build/space-terminal.zip settings.yml *.liquid transform.js)
   ```

2. In TRMNL, choose **Private Plugins → Import new** and select `_build/space-terminal.zip`.
   [TRMNL import instructions](https://help.trmnl.com/en/articles/10542599-importing-and-exporting-private-plugins)
3. By default, **Daily Rotation** shows a different preset each UTC day across all 10 screens. To pin a single screen, choose it under **Screen**.

## Local development

From the `public-modules/` directory (or parent workspace):

```sh
just lint space-terminal
just test space-terminal
just build space-terminal
```

After editing any `.mjs` generator files, rebuild `src/transform.js` from the plugin directory:

```sh
npx --yes esbuild@0.28.2 serverless.mjs --bundle --platform=node --target=node20 \
  --format=iife --minify --global-name=spaceTerminal \
  '--footer:js=function run(input) { return spaceTerminal.run(input); }' \
  --outfile=src/transform.js
```

Run `just preflight space-terminal --checks-only` from the workspace root to render the checked-in [test scenarios](.preflight.json) across the workspace device matrix.

The module is available under the [MIT license](LICENSE).
