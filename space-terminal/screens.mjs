import { createHash } from 'node:crypto';
import { fleet } from './fleet.mjs';
import { expansionScreens } from './expansion.mjs';
import { miniTransfer, solarMap } from './ephemeris.mjs';
import { ARTWORK_BASE, chapterForDay, date2175, missionLogs, ports, stationPlates } from './world.mjs';

export const screenNames = [
  'boarding_pass', 'departure_board', 'system_status', 'mission_brief',
  'docking_clearance', 'signal_intercept', 'surface_survey',
  'mission_log', 'station_plate', 'solar_map',
];

const systemNames = ['LIFE SUPPORT', 'PROPULSION', 'NAVIGATION', 'COMMUNICATION', 'POWER SYSTEMS', 'HULL INTEGRITY'];
const boardModes = [
  { title: 'DEPARTURES', place: 'DESTINATION', time: 'DEPARTING', statuses: ['ON TIME', 'BOARDING', 'ON TIME', 'DELAYED', 'FINAL CALL'] },
  { title: 'ARRIVALS', place: 'ORIGIN', time: 'ARRIVING', statuses: ['ON TIME', 'LANDED', 'ON TIME', 'DELAYED', 'AT GATE'] },
  { title: 'TRANSFERS', place: 'CONNECTION', time: 'DEPARTING', statuses: ['ON TIME', 'CONNECTING', 'ON TIME', 'GATE CHANGE', 'FINAL CALL'] },
];
const temperatureProfiles = {
  STEADY: [0, 2, 1, 3, 1],
  WARMUP: [-16, -12, -7, 3, 15],
  COOLDOWN: [17, 10, 3, -1, -5],
  CYCLING: [-8, 10, -8, 10, -8],
  SURGE: [-5, -2, 21, 9, 14],
  RECOVERY: [16, 21, 8, 3, 0],
};
const operations = ['OP-ARKLIGHT', 'OP-QUIETLINE', 'OP-ICEWATCH', 'OP-DUSTBREAK', 'OP-HARVEST', 'OP-MERIDIAN'];
const objectives = [
  'ESCORT TYCHO MASS-DRIVER CONVOY',
  'AUDIT HUYGENS 1420 ARRAY TAPES',
  'RESUPPLY MARINERIS AQUIFER RIG',
  'SAMPLE CONAMARA SUB-ICE CORE',
];
const pad = value => String(value).padStart(2, '0');

function shuffledPick(items, day, salt) {
  // Visit every item once per shuffled cycle while keeping retries on the same date identical.
  const cycle = Math.floor(day / items.length);
  const index = ((day % items.length) + items.length) % items.length;
  return items.map((item, position) => ({
    item,
    rank: createHash('sha256').update(`${salt}:${cycle}:${position}`).digest().readUInt32BE(0),
  })).sort((left, right) => left.rank - right.rank)[index].item;
}

export function telemetry(date) {
  const stamp = date.toISOString();
  const clock = stamp.slice(11, 19);
  return { clock, stamp: `${date2175(date)} ${clock}`, millis: stamp.slice(20, 23) };
}

function systemStatus(bytes, date, ship) {
  const condition = bytes[16] % 12;
  const suspect = bytes[17] % systemNames.length;
  const auxiliary = (suspect + 1 + bytes[18] % (systemNames.length - 1)) % systemNames.length;
  const systems = systemNames.map((name, index) => {
    const sample = bytes[index + 19];
    let value = 80 + sample % 21;
    if (condition >= 7 && index === suspect) value = condition >= 10 ? 23 + sample % 25 : 51 + sample % 24;
    if (condition >= 10 && index === auxiliary) value = 53 + sample % 23;
    return { name, value, status: value < 50 ? 'CRITICAL' : value < 80 ? 'WARNING' : 'ONLINE', segments: Math.round(value / 10) };
  });
  const warnings = systems.filter(system => system.status !== 'ONLINE').sort((a, b) => a.value - b.value);
  const profile = Object.keys(temperatureProfiles)[condition >= 10 ? 4 + bytes[26] % 2 : bytes[26] % 4];
  const anchors = temperatureProfiles[profile];
  const base = 265 + bytes[28] % 28;
  const temperatures = Array.from({ length: 38 }, (_, index) => {
    const position = index * (anchors.length - 1) / 37;
    const left = Math.floor(position);
    const trend = anchors[left] + ((anchors[left + 1] ?? anchors[left]) - anchors[left]) * (position - left);
    return Math.round(base + trend + bytes[(index + 7) % 32] % 5 - 2);
  });
  const radiation = Array.from({ length: 12 }, (_, index) =>
    5 + bytes[(index + 8) % 32] % (condition >= 10 ? 43 : 24));
  return {
    vessel: `${ship.model} ${ship.name}`,
    systemStatus: condition >= 10 ? 'CRITICAL' : warnings.length ? 'CAUTION' : 'NOMINAL',
    systems, radiation,
    alerts: [
      ...(warnings.length ? warnings.map(system => `${system.name}: ${system.status}`) : ['ALL SYSTEMS NOMINAL']),
      'NEXT DIAGNOSTIC: 15:00 UTC',
    ],
    ...telemetry(date),
    dose: (radiation.at(-1) / 100).toFixed(2),
    temperature_profile: profile,
    temperature: temperatures.at(-1),
    temperature_trace: temperatures.map((value, index) => `${index * 10},${60 - Math.round((value - 240) * 0.67)}`).join(' '),
  };
}

function missionLog(dayNumber, dateLabel, chapter) {
  const entries = missionLogs.filter(entry => entry.chapter === chapter.id);
  const dayInChapter = ((dayNumber % 7) + 7) % 7;
  const cycle = Math.floor(dayNumber / 42);
  const entry = entries[(((dayInChapter + cycle) % entries.length) + entries.length) % entries.length];
  return {
    date_2175: dateLabel,
    chapter_code: chapter.code,
    chapter_name: chapter.name,
    voice: entry.voice,
    tag: entry.tag,
    source: entry.source,
    location: entry.location,
    headline: entry.headline,
    body: entry.body,
    excerpt: entry.excerpt,
    author: entry.author,
    ref: entry.ref,
  };
}

function stationPlate(dayNumber, dateLabel, chapter) {
  const plate = shuffledPick(stationPlates, dayNumber, 'plate');
  return {
    id: plate.id,
    title: plate.title,
    location: plate.location,
    tag: plate.tag,
    camera: plate.camera,
    status: plate.status,
    caption: plate.caption,
    short_caption: plate.short_caption,
    image: `${ARTWORK_BASE}${plate.file}`,
    date_2175: dateLabel,
    chapter_name: chapter.name,
  };
}

export function terminalScreens(date) {
  const day = date.toISOString().slice(0, 10);
  const dayNumber = Math.floor(date.getTime() / 86_400_000);
  const bytes = createHash('sha256').update('terminal:' + day).digest();
  const chapter = chapterForDay(dayNumber);
  const dateLabel = date2175(date);
  const ship = shuffledPick(fleet, dayNumber, 'fleet');
  const objectiveIndex = bytes[24] % objectives.length;
  const mode = boardModes[((dayNumber % boardModes.length) + boardModes.length) % boardModes.length];
  const roster = ports.map((port, index) => ({
    code: port.code, name: port.board, region: port.region, flight: 1100 + index * 37, rank: bytes[index],
  })).sort((left, right) => left.rank - right.rank).slice(0, 5);
  const departures = roster.map(({ code, name, region, flight }, index) => {
    const minute = 360 + index * 90 + bytes[index + 1] % 90;
    const chapterDelay = (
      (chapter.id === 'pallas_slowdown' && region === 'BELT') ||
      (chapter.id === 'saturn_exclusion' && region === 'SATURN') ||
      (chapter.id === 'highport_backlog' && code === 'KHP')
    ) && (bytes[index + 16] % 2 === 0);
    return {
      code, name, flight, time: `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`,
      gate: 'ABCDE'[index] + pad(1 + bytes[index + 6] % 24),
      status: chapterDelay ? 'DELAYED' : mode.statuses[bytes[index + 11] % mode.statuses.length],
    };
  });
  const risk = bytes[29] % 3;
  const fuel = 49 + bytes[28] % 52;
  const gauges = [
    { label: 'FUEL', value: fuel },
    { label: 'O2', value: 69 + bytes[2] % 32 },
    { label: 'POWER', value: 57 + bytes[4] % 44 },
    { label: 'HULL', value: 100 - bytes[5] % (10 + risk * 13) },
  ];
  const destBodies = ['EAR', 'SAT', 'MAR', 'JUP'];
  const transitBodies = ['EAR', 'MAR', 'CER', 'JUP', 'SAT'];
  const destBody = destBodies[objectiveIndex];
  const originPool = transitBodies.filter(code => code !== destBody);
  const originBody = originPool[bytes[15] % originPool.length];
  return {
    rotation: screenNames[((dayNumber % screenNames.length) + screenNames.length) % screenNames.length],
    departure_board: {
      title: mode.title, place_heading: mode.place, time_heading: mode.time,
      subtitle: `KÁRMÁN NETWORK · ${chapter.name}`, destinations: departures,
      telemetry: { ...telemetry(date), temp: `-${160 + bytes[22] % 90}°C`, coordinates: 'R004 P028 Y144' },
    },
    system_status: systemStatus(bytes, date, ship),
    mission_brief: {
      ship,
      gauges,
      missionCode: operations[bytes[23] % operations.length],
      chapter: `${chapter.code} · ${chapter.name}`,
      transfer: miniTransfer(date, originBody, destBody, bytes),
      details: {
        objective: objectives[objectiveIndex], duration: `${12 + bytes[25] % 48} SOLS`,
        crew: `${3 + bytes[26] % 8} SPECIALISTS`, cargo: `${30 + bytes[27] % 90} METRIC TONS`,
        fuel: `${fuel}% CAPACITY`, risk: ['LOW', 'MODERATE', 'HIGH'][risk],
      },
    },
    mission_log: missionLog(dayNumber, dateLabel, chapter),
    station_plate: stationPlate(dayNumber, dateLabel, chapter),
    solar_map: solarMap(date, dateLabel, chapter, ship, originBody, destBody, bytes),
    ...expansionScreens(bytes, ship, [1, 3, 2, 0][objectiveIndex]),
  };
}
