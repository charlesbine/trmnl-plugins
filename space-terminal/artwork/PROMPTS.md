# Space Terminal — Artwork Generation Prompts & Style Bible

This document records the exact generation tool, visual house style, post-processing pipeline, and prompts used to build the **Space Terminal (2175 — The Kármán Network)** monochrome archive in `artwork/`.

---

## 1. Generation Stack & Pipeline

* **Generator:** Antigravity `image-generator` subagent (Gemini native image generation)
* **Aspect Ratios:** `16:9` landscape for all ships, station exteriors, and interior vistas
* **Source Output:** High-resolution `.jpg` files normalized via ImageMagick (`magick`) into `artwork/ships/`, `artwork/stations/`, and `artwork/vistas/`.

### Normalization Commands

**Stations & Interior Vistas (`1280×720` grayscale):**
```sh
magick input.jpg \
  -resize 1280x720^ -gravity center -extent 1280x720 \
  -colorspace Gray -strip -quality 88 output.jpg
```

**Orbital Ships & Deep-Space Buoys (`1280×720` grayscale with crushed pure `#000000` space void):**
```sh
magick input.jpg \
  -resize 1280x720^ -gravity center -extent 1280x720 \
  -colorspace Gray -level 3%,100% -strip -quality 88 output.jpg
```

*(For images where the generator adds a faint outer border or tiny corner caption, shave/crop first—e.g. `-shave 4%x4%` or `-gravity north -crop 100%x95%+0+0 +repage`—before resizing.)*

---

## 2. Visual House Style ("The Film Stock")

Every prompt shares a strict visual spine so exteriors, interiors, and ships feel photographed on the same monochrome film stock:

1. **Film / Camera Reference:** Archival NASA Hasselblad medium-format orbital photography & 35mm Kodak Tri-X documentary photography (referencing *2001: A Space Odyssey*, *Alien*, *The Expanse*, Syd Mead, Julius Shulman, Bernd & Hilla Becher, Fan Ho, Hiroshi Sugimoto).
2. **Strict Negative Rules:** Pure monochrome grayscale only. **NO** color, **NO** glowing cyberpunk neon, **NO** floating blue holograms, **NO** sci-fi laser beams, **NO** cartoon starfields, **NO** UI overlays/HUDs/text banners/borders.
3. **Lighting:**
   * *Orbital ships & airless exteriors:* Pure pitch-black space background with stark, hard raking directional sunlight from upper left throwing razor-sharp black shadows across mechanical paneling.
   * *Interiors & vistas:* Strong architectural sunlight shafts or practical overhead industrial work lamps, throwing crisp structural shadows that survive 1-bit and 4-bit e-paper dithering.
4. **Human Scale Rule:** In interior vistas and slice-of-life scenes, keep people **distant, silhouetted, from behind, or in candid documentary profile** (no close-up staring faces) so the display stays atmospheric and monumental on a desk.

### Ship Manufacturer Design Languages
* **Tharsis Dynamics *(Mars)*:** Dark matte-gray faceted stealth-composite armor, sharp wedge/dart/polyhedron geometry, recessed point-defense/sensor bays, clean minimal white stencil numbers.
* **Kármán Heavy Industries *(Earth / Luna)*:** Clean white ceramic aerospace fairings & dark thermal tiles (for atmospheric shuttles) or standardized boxy bolted industrial trusses & ribbed biodomes (for heavy civil haulers/tenders).
* **Ceres Beltworks Co-op *(The Belt)*:** Radically asymmetric open-frame skeletal girders, crinkled metallic foil fuel tanks, off-center crane cabs, giant tether reels, field-weldable vacuum grit.
* **Valhalla Marine *(Callisto / Outer System)*:** Heavy Whipple radiation armor, squat quad-pod VTOL dropships, or long-spine deep-space centrifuge architecture with vast flat radiator sails.

---

## 3. Fleet Ship Prompts (`artwork/ships/`)

All 12 ships use `16:9` landscape framing, bow/nose pointing right, aft propulsion pointing left, against pure pitch-black space with upper-left raking sunlight.

### Tharsis Dynamics (Mars)

* **`tharsis-halberd.jpg` (`MNS-44 Halberd` — *Crescent*-class Patrol Corvette)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a fictional Martian military patrol corvette ("MNS-44 Halberd", Crescent-class, built by Tharsis Dynamics). Crisp monochrome documentary photography in the style of archival NASA Hasselblad orbital photography and hard-sci-fi industrial miniatures (The Expanse MCRN aesthetic, Syd Mead, 2001). Pure pitch-black space background, stark hard raking directional sunlight from upper left, 3/4 side-profile elevation, nose pointing right. Thrust-aligned warship (~52m, NO airplane wings), angular faceted stealth-composite armor hull with crisp geometric panel seams and minimal stencil ("MNS-44"), prominent aft magnetic-nozzle fusion torch engine bell with cooling vanes and gimbal struts, angled retractable thermal radiator fins, flush dorsal docking collar, recessed point-defense turret blisters, RCS vernier pods, razor-sharp forward passive sensor mast.

* **`tharsis-kestrel.jpg` (`KS-1701 Kestrel` — *Kestrel*-class Fast Surface-to-Orbit Express Courier)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a fast Martian surface-to-orbit diplomatic & express courier ("KS-1701 Kestrel", built by Tharsis Dynamics). Must NOT look like the white NASA Space Shuttle or a round cylinder; shares Tharsis Dynamics' dark faceted stealth-composite Martian design language. Pure pitch-black space background, stark upper-left raking sunlight, 3/4 side-and-above view nose pointing right. Long razor-sharp dark matte-gray faceted stealth wedge/dart fuselage with dark carbon-tile reentry belly, compact sleek down-canted folding wingtips (hypersonic waverider / XB-70 inspired), two recessed twin-mode engine nacelles blended into aft flanks, narrow recessed armored cockpit slit set well back along sloped spine, flush dorsal docking port, minimal white stencil ("KS-1701").

* **`tharsis-sundog.jpg` (`MR-4001 Sundog` — *Sundog*-class Autonomous Stealth Recon Probe)**
  > High-craft black-and-white hard-sci-fi orbital photograph of an uncrewed autonomous Martian stealth reconnaissance and mapping probe ("MR-4001 Sundog", built by Tharsis Dynamics). Clearly UNCREWED (ZERO cockpit windows, ZERO crew cabins). Pure pitch-black space, stark upper-left sunlight, 3/4 profile pointing right. Compact angular faceted diamond-polyhedron dark stealth-composite core bus, three dramatic swept trapezoidal phased-array radar & thermal radiator blades radiating at sharp geometric angles, forward gimbaled multi-aperture optical/lidar telescope barrel with baffled sun-shroud, slender whip antennae, cold-gas RCS vernier clusters, compact rear ion/micro-torch thruster bell, small stencil ("MR-4001").

### Kármán Heavy Industries (Earth / Luna)

* **`karman-lantern.jpg` (`KS-0412 Lantern` — *Lantern*-class Wingless Lifting-Body Ferry)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a futuristic 2175 surface-to-orbit passenger lifting-body ferry ("KS-0412 Lantern", built by Kármán Heavy Industries). Must NOT look like the NASA Space Shuttle or a conventional winged airplane (NO side wings, NO vertical tail fin). Pure pitch-black space, stark upper-left sunlight, 3/4 side-and-above view nose pointing right. Seamless wide flattened wingless manta-wedge lifting-body (evolved Interstellar Ranger / Syd Mead luxury aero-shell), smooth white ceramic upper carapace curving into wide beveled chines over a dark carbon-tiled flat heatshield belly, flush recessed wrap-around flight-deck windscreen, subtle recessed horizontal band of small passenger cabin windows along the flank, wide linear aerospike engine slot across trailing edge, recessed dorsal orbital docking ring, clean corporate stencil ("KS-0412").

* **`karman-mule.jpg` (`HA-2407 Mule` — *Mule*-class Heavy Bulk Freighter)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a heavy bulk cargo freighter ("HA-2407 Mule", built by Kármán Heavy Industries). The Expanse Canterbury / Alien Nostromo / Maersk container ship in space. Pure pitch-black space, stark upper-left sunlight, 3/4 side profile bow right. Massive boxy utilitarian thrust-aligned freighter with long heavy bolted structural truss spine packed with standardized rectangular intermodal cargo containers and large pressurized spherical water-ice tanks clamped into external bays, chunky armored forward command bridge with narrow observation slits and external catwalks/handrails, twin bulky aft fusion torch bells, flat rectangular radiator panels, weathered stencil ("HA-2407").

* **`karman-nursery.jpg` (`CL-0516 Nursery` — *Nursery*-class Hydroponics & Habitat Tender)**
  > High-craft black-and-white hard-sci-fi orbital photograph of an orbital hydroponics and habitat tender ("CL-0516 Nursery", built by Kármán Heavy Industries). Silent Running Valley Forge evolved into 2175 civil aerospace. Pure pitch-black space, stark upper-left sunlight, 3/4 side-and-above view bow right. Sturdy white-ceramic standardized industrial backbone carrying three prominent faceted geodesic/ribbed greenhouse biodome vaults with protective metal mullions, articulated sun-shutter louvers, and subtle botanical rack structure visible inside; flat white radiator panels, cylindrical water-nutrient tanks beneath spine, forward civil docking hub and bridge ("CL-0516"), aft shrouded civil fusion thrusters.

### Ceres Beltworks Co-op (The Belt)

* **`ceres-anvil.jpg` (`AT-0804 Anvil` — *Anvil*-class Asymmetric Twin-Boom Orbital Tug)**
  > High-craft black-and-white hard-sci-fi orbital photograph of an asymmetric Belter open-frame orbital tug ("AT-0804 Anvil", built by Ceres Beltworks Co-op). NOT a symmetrical tube! Twin-boom open-frame orbital catamaran / gantry tug. Pure pitch-black space, stark upper-left sunlight, 3/4 side-and-above view bow right. Two long parallel heavy open skeletal girder booms framing a hollow central grappling/towing bay with winches, magnetic clamps, and work floodlights; compact boxy off-center pressurized command cab perched asymmetrically on starboard forward shoulder with EVA handrails; mismatched pressurized gas spheres and crinkled thermal-foil tanks slung along port side; two uneven tall radiator fins; compact dual aft tug thruster clusters; rough stencil ("AT-0804").

* **`ceres-icefin.jpg` (`IC-9086 Icefin` — *Icefin*-class Outer-System Runner)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a Belter outer-system courier/runner ("IC-9086 Icefin", built by Ceres Beltworks Co-op). Pure pitch-black space, stark upper-left sunlight, 3/4 side profile bow right. Lean asymmetrical thrust-aligned runner with exposed open-frame skeletal girder spine, bolted cylindrical crew hab module, external spherical cryogenic fuel tanks wrapped in crinkled metallic foil, visible external propellant manifolds, oversized long-burn aft fusion torch nozzle with tall thin lattice-work radiator fins, asymmetric forward sensor boom, grapple/docking claw, floodlight clusters, worn patched panels ("IC-9086").

* **`ceres-spool.jpg` (`TR-7730 Spool` — *Spool*-class Deep-Space Relay & Cable Tender)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a Belter deep-space communications relay & cable-laying tender ("TR-7730 Spool", built by Ceres Beltworks Co-op). Deep-sea fiber-optic cable-laying ship in space. Pure pitch-black space, stark upper-left sunlight, 3/4 side-and-above view bow right. Rugged open-frame welded skeletal hull dominated mid-ship by two massive vertical skeletal industrial spool drums wound with taut metallic relay tether coils, aft/dorsal open bay carrying three detachable relay-buoy parabolic dishes serviced by an articulated skeletal grapple crane arm, boxy weathered forward crew cab with EVA handrails, floodlights, crinkled thermal-foil side pods, bold stencil ("TR-7730"), compact aft thruster cluster with open-lattice radiator fins.

### Valhalla Marine (Callisto)

* **`valhalla-cormorant.jpg` (`DS-2245 Cormorant` — *Cormorant*-class Heavy VTOL Surface-to-Orbit Lander)**
  > High-craft black-and-white hard-sci-fi photograph of a heavy industrial surface-to-orbit VTOL atmospheric/lunar lander ("DS-2245 Cormorant", built by Valhalla Marine). Alien dropship / Apollo LM scaled up to 35m cargo lander. Pure pitch-black space, stark upper-left sunlight, 3/4 side profile bow right. Wide low-slung muscular armored cargo fuselage with four massive outrigger pylons holding gimbaled outboard vertical-thrust VTOL engine nacelles, four heavy articulated hydraulic landing legs with wide circular crater footpads, chunky armored forward cockpit brow over hinged front clamshell cargo ramp, bolted thermal shielding, dorsal orbital docking collar, crisp stencil ("DS-2245").

* **`valhalla-parallax.jpg` (`SV-1138 Parallax` — *Parallax*-class Jovian Survey Ship)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a deep-space Jovian survey vessel ("SV-1138 Parallax", built by Valhalla Marine). Polar research icebreaker meets Cassini/Galileo scaled up. Pure pitch-black space, stark upper-left sunlight, 3/4 side profile bow right. Dense heavily armored cylindrical pressure hull wrapped in layered bolted Whipple radiation-shield panels, prominent dorsal gimbaled synthetic-aperture radar dish, ventral optical/lidar survey turret, deployable forward magnetometer boom, circular docking airlock with ladder, heavy-duty twin outboard armored aft fusion drive pods, crisp stencil ("SV-1138").

* **`valhalla-faraday.jpg` (`XR-1605 Faraday` — *Faraday*-class Long-Spine Centrifuge Explorer)**
  > High-craft black-and-white hard-sci-fi orbital photograph of a long-spine deep-space exploration and centrifuge vessel ("XR-1605 Faraday"). 2001 Discovery One meets interplanetary torch ship. Pure pitch-black space, stark upper-left sunlight, 3/4 side profile bow right. Extremely slender open skeletal central truss spine connecting: (1) forward geometric pressurized command sphere with optical domes, radio dish, and "XR-1605" stencil; (2) prominent large 4-spoked rotating gravity centrifuge ring mid-ship; (3) aft propulsion section with two huge flat trapezoidal thermal radiator wing sails above and below the spine terminating in a single fusion torch bell.

---

## 4. Station & Orbital Exterior Prompts (`artwork/stations/` & `artwork/docking/`)

*(Note: The original 7 plates in `artwork/docking/` — `highport.jpg`, `luna.jpg`, `mars.jpg`, `europa.jpg`, `titan.jpg`, `carrier.jpg`, `ark.jpg` — were generated earlier in the same archival B&W shuttle-approach style.)*

* **`galileo-domes.jpg` (`GAL` — Galileo Domes, Ganymede):** Elevated 3/4 B&W Hasselblad orbital approach of six interconnected ribbed geodesic agricultural domes in a 2×3 cluster on Ganymede's dark-and-bright grooved icy plain, flanked by tilted orbital-sunlight mirror arrays, water-ice silos, and twin octagonal pads, with Jupiter's banded limb rising in a pitch-black starless sky.
* **`occator-hub.jpg` (`OCC` — Occator Hub, Ceres):** Elevated 3/4 B&W orbital approach of Occator Crater on Ceres—bright pale central evaporite salt flat encircled by stepped port bays, heavy docking towers, skeletal cargo cranes, and cantilevered orbital docking booms with moored Belter freighters jutting over the dark asteroid rim.
* **`stickney-tether.jpg` (`STK` — Stickney Tether, Phobos):** Elevated 3/4 B&W orbital approach of Phobos's irregular Stickney Crater bristling with spherical deuterium/water-ice fuel tanks, docking booms, mooring cranes, and a tall tether-anchor tower dropping a taut cable straight down toward the colossal canyon-scarred sunlit limb of Mars.
* **`enceladus-works.jpg` (`ENC` — Enceladus Works, Saturn System):** Elevated 3/4 B&W orbital approach of cylindrical labs, lattice condensation collector towers, spherical storage tanks, and an octagonal pad perched along the rim of a jagged tiger-stripe ice canyon with towering backlit cryogenic plumes erupting beneath Saturn's luminous rings and crescent limb.
* **`kuiper-relay-04.jpg` (`R04` — Kuiper Relay 04, 42 AU):** Minimalist eerie archival B&W photograph of an uncrewed deep-space ELINT buoy hanging alone in vast pitch-black void—fine-mesh parabolic dish aimed outward, slender skeletal truss spine, crinkled thermal-foil avionics drum ("R-04"), laser-comms barrel, RTG tail fins, and whip antennae caught in stark cold raking light.
* **`pallas-yard.jpg` (`PAL` — Pallas Yard, Main Belt):** Elevated 3/4 B&W orbital approach of an asymmetrical Belter shipyard bolted directly onto asteroid Pallas's craggy cliff ridge—overhanging open-truss zero-G ship repair cages with moored freighters/tugs, heavy bridge cranes, corrugated ore hoppers, spherical propellant tanks, and floodlit recessed hangar airlocks.
* **`saturn-ring-skiff.jpg` (`SAT-R` — Saturn Ring Harvesting Drift):** B&W orbital photograph of a small rugged Belter ice-harvesting work skiff with floodlights, articulated grappling arms, and an open mesh basket hauling a massive jagged water-ice boulder through tumbling crystalline ring-ice boulders against Saturn's striped globe and outer rings.
* **`caloris-rail.jpg` (`CAL-R` — Caloris Terminator Rail, Mercury):** Elevated 3/4 B&W documentary photograph of a monumental tracked/rail-mounted solar-shielded ore smelter creeping along massive parallel steel railway tracks across Mercury's cratered plains behind towering angled faceted mirror-plate sunshades, with chimneys and an orbital rocket tucked inside its pitch-black shadow.
* **`aphrodite-aerostat.jpg` (`APH` — Aphrodite Aerostat, Venus 52 km):** Aerial 3/4 B&W Tri-X photograph of three interconnected rigid-ribbed white composite lenticular lifting envelopes linked by lattice steel bridges above an endless sunlit sea of Venusian cloud tops, suspending tiered pressurized lab decks, chemical-scrubber silos, and a cantilevered apron with a winged atmospheric courier.

---

## 5. Interior Vista & Slice-of-Life Prompts (`artwork/vistas/`)

All 25 plates use `16:9` monochrome Tri-X / medium-format architectural or 35mm documentary street photography, with zero close-up staring faces:

* **`tycho-concourse.jpg`:** Brutalist arched lunar passenger concourse, ribbed concrete vault, mid-century bench shadows, two distant silhouetted travelers gazing through towering sloped pressure windows at crater landing pads, a landed spacecraft, and half-Earth in a starless black sky.
* **`tycho-overlook-lounge.jpg`:** Mid-century modernist lunar hotel bar & observation lounge (Saarinen / Julius Shulman vibe), curved brushed-metal bar with hanging glassware, sunlit leather-and-aluminum armchairs, distant guests gazing at lunar mountains and gibbous Earth.
* **`tycho-mass-driver.jpg`:** Bernd & Hilla Becher-style leading-line view looking straight up kilometers of repeating heavy steel electromagnetic accelerator coil rings climbing Tycho's crater wall into pitch-black sky, flanked by regolith smelting silos, cranes, ore haulers, and a concrete bunker.
* **`marineris-mezzanine.jpg`:** Multi-level brutalist terraced Martian civic concourse carved into bedrock, diagonal sunlight through tall angled concrete window ribs, distant silhouetted commuters on upper skybridges overlooking sheer Valles Marineris cliffs, landing aprons, and cliffside cranes.
* **`marineris-tram.jpg`:** Garry Winogrand-style 35mm shot down the aisle of a pressurized aluminum Martian commuter rail car during a dust squall—workers in jackets/coveralls seen from behind/profile against dust-streaked windows showing canyon cliffs and bridge pylons.
* **`marineris-aquifer-hall.jpg`:** Tokyo G-Cans-style subterranean Martian civic water reservoir—soaring raw concrete columns rising from mirror-still dark water, overhead water pipes, recessed illuminated hydroponic filtration terraces along upper gallery walls, two tiny engineers on a central walkway.
* **`tharsis-briefing-hall.jpg`:** Dr. Strangelove / brutalist flight-ops amphitheater looking down tiered concrete desks (five distant uniformed officers seen from behind) toward a steel lectern and a colossal backlit monochrome orbital mechanics plotting board showing Sol, Mars, Belt, Jupiter, Saturn trajectories.
* **`conamara-bridge.jpg`:** Pressurized industrial observation gallery spanning Europa's ice chasm—frost-rimmed armored viewports, analog telemetry racks on the right, grated catwalk, one silhouetted technician seen from behind overlooking fractured Conamara Chaos ice ridges and a huge banded Jupiter crescent.
* **`conamara-drill-cavern.jpg`:** Floodlit subterranean glacial ice cavern beneath Europa—towering vertical steel lattice thermal-melt drill rig lowering a dark cylindrical cryobot into a steaming circular borehole, frost-rimmed catwalks, umbilical cables, two tiny suited technicians on a walkway.
* **`galileo-ag-dome.jpg`:** Cathedral-scale geodesic agricultural dome on Ganymede—foreground steel catwalk overlooking terraced hydroponic crop beds, irrigation gantries, overhead grow-mirror rigs, volumetric shafts of mirrored sunlight in mist, two tiny agronomists below, Jupiter rising outside the glass arch.
* **`occator-noodle-alley.jpg`:** Daido Moriyama / Kowloon-style 35mm street shot down a cramped rock-cut Belter tunnel under bolted steel ribs and overhead conduits—steaming walk-up noodle counter on left, grated upper catwalk on right, Belter dockworkers in coveralls walking candidly between shifts.
* **`occator-exchange.jpg`:** Elevated mezzanine shot over Occator Hub's rock-ribbed Water-Scrip & Freight Exchange floor—towering mechanical split-flap board (`H2O`, `D2`, `ORE`, `SOY`), stenciled water-ice drums, cargo carts, dozens of Belter brokers and dockworkers gesturing over clipboards.
* **`pallas-bay-04.jpg`:** Elevated catwalk shot overlooking soot-streaked Pallas Yard `BAY 04`—weathered Belter tug in tubular scaffolding with open hull hatches and umbilical hoses, overhead crane hoisting a replacement thruster nozzle, tiny vac-suited riggers on oil-streaked deck floor.
* **`highport-concourse.jpg`:** Upward-curving rotating ring concourse of Kármán Highport—brutalist aluminum ribs, mid-century seating, overhead departure gantry, tiny distant travelers with rolling luggage, massive side viewports framing Earth's cloud-swirled limb and a docked ferry.
* **`highport-customs-hall.jpg`:** Brutalist waffle-slab arrivals customs hall—linear ceiling reflections on terrazzo tile, brushed-aluminum booths `01`–`06`, stanchion queues of spacefarers seen from behind/profile with duffels and metal courier cases filing out of circular `AIRLOCK GATE A`.
* **`highport-spoke-shaft.jpg`:** Rodchenko-style vertigo shot looking straight up a 150m radial spoke elevator shaft toward the bright zero-G hub airlock—riveted ring ribs, stenciled `0.8G / 0.6G / 0.4G / 0.2G` gravity markers along the central column, brushed-aluminum lift capsule riding twin magnetic rails.
* **`huygens-control.jpg`:** Dim Cold-War-observatory-style radio control gallery on Titan—tactile analog console with thermos mug, open logbook, coiled patch cables, magnetic tape reels, dual monochrome CRT oscilloscopes, lone parka-clad astronomer seen from behind, tilted rain-beaded windows showing the 110m dish in methane mist.
* **`titan-kraken-pier.jpg`:** Hiroshi Sugimoto / Michael Kenna minimalist landscape—frosted steel lattice cryogenic research pier with sampling pipes, anemometer masts, and a moored amphibious hover-barge extending from a dark pebbly shore into Titan's mirror-flat Kraken Mare beneath misty headlands.
* **`meridian-promenade.jpg`:** Upward-curving 0.4G Spin-Drum Promenade inside Cycler *Meridian*—ribbed steel arches, slatted bench alcoves, hanging greenery along upper balcony, two tiny passengers at the rail, tall hull viewports showing the sunlit external truss spine and second counter-rotating centrifuge drum in deep black space.
* **`valhalla-drydock.jpg`:** Framed from inside Valhalla Drydock's observation blister (silhouetted window mullions, analog crane-control levers, deck railings) looking out at a floodlit steel-truss orbital drydock cage, a mid-refit freighter with exposed ribs, robotic arms, and two tiny tethered EVA welders over Callisto's cratered horizon.
* **`argus-hangar.jpg`:** Looking down the massive ribbed steel hangar bay of Carrier *Argus*—overhead crane (`ARGUS-CARRIER`), tiedown chains on deck tracks, heavy VTOL lander prepped by four tiny vac-suited crew, blinding orbital sunlight pouring through the open square bay mouth past a sunlit planetary limb.
* **`halberd-cic.jpg`:** Tight windowless riveted-steel CIC ops deck of Martian corvette *MNS-44 Halberd*—four gimbaled high-G crash couches with harness straps, tactile switch consoles and pale CRT vector-radar scopes, three stowed EVA helmets on a bulkhead rack, two distant officers seen from behind.
* **`mule-galley.jpg`:** Alien *Nostromo*-style cramped freighter mess aboard `HA-2407 Mule`—bolted aluminum table, two weary coverall-clad crewmembers resting over tin mugs, steaming wall-mounted stainless coffee urn, pinned transit charts, `HA-2407` and `DECK 3 - GALLEY` stenciled beside riveted hatch.
* **`faraday-cupola.jpg`:** Curved geodesic-ribbed forward observatory sphere of *XR-1605 Faraday*—gimbaled optical star-tracker on curved bulkhead, lamp-lit drafting desk with star charts, overhead low-G grab rails, one lone distant navigator gazing through faceted glass into pitch-black outer-system space.
* **`demeter-cylinder.jpg`:** O'Neill Agricultural Cylinder *Demeter* at Earth–Luna L4—raised steel endcap walkway with two silhouetted inspectors looking straight down terraced orchards, irrigation canals, and modular farmhouses curving upside-down overhead around central-axis clouds and three colossal longitudinal skylight windows.
