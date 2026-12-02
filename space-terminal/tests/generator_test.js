import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { barcodeBars, boardingPass, screenPayload, terminalPayload } from '../generator.mjs';
import { screenNames } from '../screens.mjs';
import { fleet } from '../fleet.mjs';
import { chapters, stationPlates } from '../world.mjs';

test('the bundled TRMNL transform selects each preset and defaults to Daily Rotation', () => {
  const bundle = readFileSync(new URL('../src/transform.js', import.meta.url), 'utf8');
  const date = new Date('2026-11-14T00:00:00Z');
  const payload = terminalPayload(date);
  const presets = [...screenNames, 'rotation', 'unknown', undefined];
  const inputs = presets.map(terminal_screen => ({ trmnl: { plugin_settings: { custom_fields_values: { terminal_screen } } } }));
  const execution = spawnSync(process.execPath, ['-e', `
    const inputs = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
    const NativeDate = Date;
    globalThis.Date = class extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [${date.getTime()}])); }
    };
    ${bundle}
    console.log(JSON.stringify([...inputs.map(run), run(null), run()]));
  `], { input: JSON.stringify([...inputs, {}]), encoding: 'utf8' });
  assert.equal(execution.status, 0, execution.stderr);
  const expected = [...presets, undefined].map(preset => screenPayload(payload, preset) ?? screenPayload(payload, 'rotation'));
  const rotation = screenPayload(payload, 'rotation');
  assert.deepEqual(JSON.parse(execution.stdout), [...expected, rotation, rotation]);
});

test('a fleet cycle visits every distinct hull once and is stable during the day', () => {
  const epochDay = 20_000 - 20_000 % fleet.length;
  const ships = new Set();
  for (let index = 0; index < fleet.length; index++) {
    const date = new Date((epochDay + index) * 86_400_000);
    const ship = terminalPayload(date).mission_brief.ship;
    assert.deepEqual(ship, terminalPayload(new Date(date.getTime() + 43_200_000)).mission_brief.ship);
    assert.ok(ship.manufacturer && ship.drive && ship.image.startsWith('https://'));
    ships.add(ship.model);
  }
  assert.equal(ships.size, fleet.length);
  assert.equal(new Set(fleet.map(ship => ship.hull)).size, fleet.length);
});

test('a station plate cycle visits all 41 plates once and is stable during the day', () => {
  const epochDay = 20_000 - 20_000 % stationPlates.length;
  const plates = new Set();
  for (let index = 0; index < stationPlates.length; index++) {
    const date = new Date((epochDay + index) * 86_400_000);
    const plate = terminalPayload(date).station_plate;
    assert.deepEqual(plate, terminalPayload(new Date(date.getTime() + 43_200_000)).station_plate);
    assert.ok(plate.image.startsWith('https://'));
    plates.add(plate.id);
  }
  assert.equal(plates.size, stationPlates.length);
});

test('a 42-day story cycle visits all six chapters and all five mission log voices', () => {
  const seenChapters = new Set();
  const seenVoices = new Set();
  for (let day = 0; day < 42; day++) {
    const date = new Date(Date.UTC(2026, 9, 1 + day));
    const log = terminalPayload(date).mission_log;
    assert.deepEqual(log, terminalPayload(new Date(date.getTime() + 43_200_000)).mission_log);
    assert.match(log.date_2175, /^2175-\d{2}-\d{2}$/);
    seenChapters.add(log.chapter_code);
    seenVoices.add(log.voice);
  }
  assert.equal(seenChapters.size, chapters.length);
  assert.deepEqual([...seenVoices].sort(), ['ARRAY RECORD', 'FLEET COMMS', 'SOLAR WIRE', 'VESSEL LOG', 'VIDMAIL']);
});

test('ten successive dates rotate through the complete terminal within the polling budget', () => {
  const rotation = new Set();
  for (let day = 1; day <= screenNames.length; day++) {
    const payload = terminalPayload(new Date(Date.UTC(2026, 10, day)));
    rotation.add(payload.rotation);
    assert.equal(payload.departure_board.destinations.length, 5);
    assert.equal(new Set(payload.departure_board.destinations.map(row => row.code)).size, 5);
    const times = payload.departure_board.destinations.map(row => row.time);
    assert.deepEqual(times, [...times].sort());
    assert.equal(payload.system_status.systems.length, 6);
    assert.equal(payload.system_status.radiation.length, 12);
    assert.equal(payload.system_status.vessel, `${payload.mission_brief.ship.model} ${payload.mission_brief.ship.name}`);
    assert.equal(Object.keys(payload.mission_brief.details).length, 6);
    const active = screenPayload(payload, 'rotation');
    assert.equal(active.active_screen, payload.rotation);
    for (const screen of screenNames) {
      const response = screenPayload(payload, screen);
      const key = screen === 'boarding_pass' ? 'ticket' : screen;
      assert.deepEqual(response, { active_screen: screen, [key]: payload[key] });
      assert.ok(Buffer.byteLength(JSON.stringify(response)) < 4096, screen);
    }
  }
  assert.deepEqual([...rotation].sort(), [...screenNames].sort());
});

test('expansion screens use the mission vessel, stable signals, and bounded map markers', () => {
  const date = new Date('2026-11-11T00:00:00Z');
  const payload = terminalPayload(date);
  const { docking_clearance: dock, signal_intercept: signal, surface_survey: survey } = payload;
  assert.equal(dock.vessel, payload.mission_brief.ship.model);
  assert.equal(dock.berth_angle % 30, 0);
  assert.ok(dock.destination.length > 0 && dock.destination.length <= 18);
  assert.deepEqual(signal, terminalPayload(new Date('2026-11-11T23:59:59Z')).signal_intercept);
  assert.equal(signal.trace.split(' ').length, 126);
  assert.ok(survey.contours.filter(Boolean).length >= 10);
  assert.equal(survey.shading.length, 2);
  assert.match(survey.shading[0], /^M.*Z$/);
  assert.ok(survey.interval > 0);
  assert.ok(survey.site_x > 0 && survey.site_x < 560 && survey.site_y > 0 && survey.site_y < 350);
  assert.equal(screenPayload(payload, 'unknown'), null);
});

test('daily telemetry, receiver modes, and terrain vary within the polling budget', () => {
  const boards = new Set();
  const rosters = new Set();
  const states = new Set();
  const temperatures = new Set();
  const gauges = new Set();
  const signals = new Set();
  const sources = new Set();
  const features = new Map();
  for (let day = 1; day <= 90; day++) {
    const payload = terminalPayload(new Date(Date.UTC(2026, 10, day)));
    const { departure_board: board, system_status: status, mission_brief: brief,
      signal_intercept: signal, surface_survey: survey } = payload;
    boards.add(board.title);
    rosters.add(board.destinations.map(row => row.code).join());
    states.add(status.systemStatus);
    temperatures.add(status.temperature_profile);
    assert.equal(Number(status.dose), status.radiation.at(-1) / 100);
    assert.equal(brief.details.fuel, `${brief.gauges[0].value}% CAPACITY`);
    assert.ok(brief.gauges.every(({ value }) => value >= 0 && value <= 100));
    gauges.add(brief.gauges.slice(1).map(({ value }) => value).join());
    signals.add(signal.kind);
    sources.add(signal.source);
    if (signal.distress) assert.equal(signal.source, 'DISTRESS BEACON');
    assert.ok(signal.trace.split(' ').every(point => {
      const y = Number(point.split(',')[1]);
      return y >= 0 && y <= 240;
    }));
    if (!features.has(survey.world)) features.set(survey.world, new Set());
    features.get(survey.world).add(survey.feature);
    assert.ok(Buffer.byteLength(JSON.stringify(screenPayload(payload, 'surface_survey'))) < 4096);
  }
  assert.deepEqual([...boards].sort(), ['ARRIVALS', 'DEPARTURES', 'TRANSFERS']);
  assert.ok(rosters.size > 60);
  assert.deepEqual([...states].sort(), ['CAUTION', 'CRITICAL', 'NOMINAL']);
  assert.equal(temperatures.size, 6);
  assert.ok(gauges.size > 60);
  assert.equal(signals.size, 6);
  assert.ok(sources.size >= 12);
  assert.deepEqual([...features.values()].map(values => values.size), [3, 3, 3, 3]);
});

test('daily rotation visits all seven docking targets with bearings that reach their ports', () => {
  const rotationTargets = new Set();
  const bearingsByTarget = new Map();
  for (let day = 1; day <= 365; day++) {
    const date = new Date(Date.UTC(2026, 0, day));
    const payload = terminalPayload(date);
    const dock = payload.docking_clearance;
    const target = dock.facility ?? dock.destination;
    if (!bearingsByTarget.has(target)) bearingsByTarget.set(target, new Set());
    bearingsByTarget.get(target).add(dock.berth_angle);
    if (payload.rotation === 'docking_clearance') rotationTargets.add(target);
    assert.equal(dock.vessel, payload.mission_brief.ship.model);
    assert.equal(Number(dock.berth.slice(2)), dock.berth_angle / 30 + 1);
    assert.equal(dock.bearing, String(dock.berth_angle).padStart(3, '0') + '°');
    assert.equal(dock.side, dock.berth_angle < 180 ? 'STARBOARD SIDE' : 'PORT SIDE');
    if (dock.kind === 'surface') {
      assert.equal(dock.berth[0], dock.berth_angle < 180 ? 'A' : 'B');
    }
  }
  const expected = {
    'TYCHO PORT · LUNA': [150, 210],
    'MARINERIS · MARS': [150, 210],
    'CONAMARA · EUROPA': [150, 210],
    'HUYGENS · TITAN': [150, 210],
    'CYCLER MERIDIAN': [30, 330],
    'CARRIER ARGUS': [90, 270],
    HIGHPORT: [30, 60, 120, 150, 210, 240, 300, 330],
  };
  assert.deepEqual(rotationTargets, new Set(Object.keys(expected)));
  for (const [target, bearings] of Object.entries(expected)) {
    assert.deepEqual(bearingsByTarget.get(target), new Set(bearings), target);
  }
});

test('survey worlds produce distinct deterministic maps within the polling budget', () => {
  const samples = [
    ['2026-11-12', 'EUROPA'], ['2026-11-15', 'LUNA'],
    ['2026-11-16', 'MARS'], ['2026-11-13', 'TITAN'],
  ];
  const maps = new Set();
  for (const [day, world] of samples) {
    const preview = time => screenPayload(terminalPayload(new Date(day + time)), 'surface_survey');
    const payload = preview('T00:00:00Z');
    const { surface_survey: survey } = payload;
    assert.equal(survey.world, world);
    assert.deepEqual(payload, preview('T23:59:59Z'));
    assert.ok(Buffer.byteLength(JSON.stringify(payload)) < 4096);
    assert.ok(survey.contours.filter(Boolean).length >= 10);
    assert.ok(survey.contours.every(path => !path || path.startsWith('M')));
    assert.equal(survey.shading.length, 2);
    assert.match(survey.shading[0], /^M.*Z$/);
    assert.ok(survey.shading.every(path => !path || /^M.*Z$/.test(path)));
    assert.equal(survey.elevations.length, survey.site_b ? 2 : 1);
    assert.ok(survey.elevations.every(elevation => elevation >= 0 && elevation <= survey.relief));
    if (survey.site_b) {
      assert.ok(survey.site_b.x > survey.site_x + 60);
      assert.ok(survey.site_b.x + 104 < 560 && survey.site_b.y > 39);
    }
    maps.add(survey.contours.join(''));
  }
  assert.equal(maps.size, samples.length);
  assert.ok(terminalPayload(new Date('2026-11-12')).surface_survey.site_b);
  assert.equal(terminalPayload(new Date('2026-11-16')).surface_survey.site_b, undefined);
});

test('a ticket is stable within its UTC date and rotates on the next date', () => {
  const morning = boardingPass(new Date('2026-11-11T00:00:00Z'));
  assert.deepEqual(morning, boardingPass(new Date('2026-11-11T23:59:59Z')));
  const tomorrow = boardingPass(new Date('2026-11-12T00:00:00Z'));
  assert.notEqual(morning.flight, tomorrow.flight);
  assert.notDeepEqual(morning.barcode_bars, tomorrow.barcode_bars);
});

test('a year of tickets has coherent routes, bounded names, times, and in-bounds bars', () => {
  const minutes = (clock) => {
    const [hours, mins] = clock.split(':').map(Number);
    return hours * 60 + mins;
  };
  for (let day = 1; day <= 365; day++) {
    const ticket = boardingPass(new Date(Date.UTC(2026, 0, day)));
    assert.notEqual(ticket.origin_code, ticket.destination_code);
    assert.ok(ticket.origin.length <= 14, ticket.origin);
    assert.ok(ticket.destination.length <= 14, ticket.destination);
    assert.equal(minutes(ticket.departure) - minutes(ticket.boarding), 30);
    assert.equal(ticket.barcode,
      ticket.origin_code + ticket.destination_code + ticket.flight.slice(2) + ticket.seat);
    assert.deepEqual(ticket.barcode_bars, barcodeBars(ticket.barcode, 560));
    let previousEnd = -1;
    for (const { x, width } of ticket.barcode_bars) {
      assert.ok(x > previousEnd && width > 0 && x + width <= 560, ticket.barcode);
      previousEnd = x + width;
    }
  }
});

test('the original Europa ticket retains its barcode rhythm', () => {
  const bars = barcodeBars('KS170120267A12B', 560);
  assert.equal(bars.length, 52);
  assert.deepEqual(bars.slice(0, 3), [{ x: 0, width: 5 }, { x: 8, width: 3 }, { x: 16, width: 8 }]);
  assert.deepEqual(bars.at(-1), { x: 546, width: 5 });
});

test('solar map, brief heliocentric transfer, survey profile, and docking kinds stay deterministic', () => {
  const a = terminalPayload(new Date('2026-11-22T00:00:00Z'));
  const b = terminalPayload(new Date('2026-12-22T00:00:00Z'));
  assert.equal(a.solar_map.bodies.length, 9);
  assert.equal(a.solar_map.light_times.length, 3);
  assert.equal(a.solar_map.epoch_utc, '2026-11-22 00:00 UTC');
  assert.ok(a.solar_map.track_path.startsWith('M'));
  assert.notDeepEqual(
    [a.solar_map.bodies[2].x, a.solar_map.bodies[2].y],
    [b.solar_map.bodies[2].x, b.solar_map.bodies[2].y],
  );
  // Real-time heliocentric equinox/solstice check: Earth is near 180° at March equinox and 90° at Dec solstice.
  const marchEq = terminalPayload(new Date('2026-03-20T15:00:00Z')).solar_map.bodies[2].lon;
  const decSol = terminalPayload(new Date('2026-12-21T21:00:00Z')).solar_map.bodies[2].lon;
  assert.ok(Math.abs(marchEq - 180) <= 2, `Earth March equinox lon=${marchEq}`);
  assert.ok(Math.abs(decSol - 90) <= 2, `Earth Dec solstice lon=${decSol}`);
  assert.equal(a.mission_brief.transfer.bodies.length, 5);
  assert.ok(a.mission_brief.transfer.path.startsWith('M'));
  assert.ok(a.surface_survey.profile.split(' ').length >= 20);
  const kinds = new Set();
  for (let day = 1; day <= 30; day++) {
    kinds.add(terminalPayload(new Date(Date.UTC(2026, 10, day))).docking_clearance.kind);
  }
  assert.deepEqual([...kinds].sort(), ['carrier', 'cycler', 'ring', 'surface']);
});
