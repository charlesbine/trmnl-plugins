// Live heliocentric Keplerian orrery using JPL Standish J2000 orbital elements (valid 1800–2050).
// Computes actual real-time planetary longitudes, heliocentric distances, and light-time delays
// at the exact UTC display timestamp for both Solar Map and Mission Brief.

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const CENTURY_MS = 86_400_000 * 36525;
const LIGHT_SEC_PER_AU = 499.004784;

// JPL Standish Table 1 (1800–2050 AD) + 1 Ceres osculating J2000 elements.
// a (AU), e, L (deg), wBar (deg) and century rates (*Dot); optional outer-planet b/c/s/f terms.
export const bodies = [
  {
    code: 'MER', name: 'MERCURY', rFull: 20, rMini: 0,
    a0: 0.38709927, aDot: 0.00000037, e0: 0.20563593, eDot: 0.00001906,
    l0: 252.25032350, lDot: 149472.67411175, w0: 77.45779628, wDot: 0.16047689,
  },
  {
    code: 'VEN', name: 'VENUS', rFull: 36, rMini: 0,
    a0: 0.72333566, aDot: 0.00000390, e0: 0.00677672, eDot: -0.00004107,
    l0: 181.97909950, lDot: 58517.81538729, w0: 131.60246718, wDot: 0.00268329,
  },
  {
    code: 'EAR', name: 'EARTH', rFull: 54, rMini: 16,
    a0: 1.00000261, aDot: 0.00000562, e0: 0.01671123, eDot: -0.00004392,
    l0: 100.46457166, lDot: 35999.37244981, w0: 102.93768193, wDot: 0.32327364,
  },
  {
    code: 'MAR', name: 'MARS', rFull: 72, rMini: 26,
    a0: 1.52371034, aDot: 0.00001847, e0: 0.09339410, eDot: 0.00007882,
    l0: -4.55343205, lDot: 19140.30268499, w0: -23.94362959, wDot: 0.44441088,
  },
  {
    code: 'CER', name: 'CERES', rFull: 94, rMini: 37,
    a0: 2.769165, aDot: 0, e0: 0.075823, eDot: 0,
    l0: 160.797, lDot: 7819.20, w0: 153.903, wDot: 0,
  },
  {
    code: 'JUP', name: 'JUPITER', rFull: 118, rMini: 48,
    a0: 5.20288700, aDot: -0.00011607, e0: 0.04838624, eDot: -0.00013253,
    l0: 34.39644051, lDot: 3034.74612775, w0: 14.72847983, wDot: 0.21252668,
    b: -0.00012452, c: 0.06064060, s: -0.35635438, f: 38.35125000,
  },
  {
    code: 'SAT', name: 'SATURN', rFull: 142, rMini: 59,
    a0: 9.53667594, aDot: -0.00125060, e0: 0.05386179, eDot: -0.00050991,
    l0: 49.95424423, lDot: 1222.49362201, w0: 92.59887831, wDot: -0.41897216,
    b: 0.00025899, c: -0.13434469, s: 0.87320147, f: 38.35125000,
  },
  {
    code: 'URA', name: 'URANUS', rFull: 164, rMini: 0,
    a0: 19.18916464, aDot: -0.00196176, e0: 0.04725744, eDot: -0.00004397,
    l0: 313.23810451, lDot: 428.48202785, w0: 170.95427630, wDot: 0.40805281,
    b: 0.00058331, c: -0.97731848, s: 0.17689245, f: 7.67025000,
  },
  {
    code: 'NEP', name: 'NEPTUNE', rFull: 184, rMini: 0,
    a0: 30.06992276, aDot: 0.00026291, e0: 0.00859048, eDot: 0.00005105,
    l0: -55.12002969, lDot: 218.45945325, w0: 44.96476227, wDot: -0.32241464,
    b: -0.00041348, c: 0.68346318, s: -0.10162547, f: 7.67025000,
  },
];

const portToBody = {
  KHP: 'EAR', TYC: 'EAR', DEM: 'EAR',
  MRN: 'MAR', STK: 'MAR',
  CAL: 'MER', APH: 'VEN',
  OCC: 'CER', PAL: 'CER',
  CON: 'JUP', GAL: 'JUP', VAL: 'JUP',
  ENC: 'SAT', HUY: 'SAT',
  MRD: 'MAR', ARG: 'SAT',
};

export function bodyForPort(code) {
  return portToBody[code] ?? 'EAR';
}

function normDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function solveKepler(mRad, e) {
  let E = mRad + e * Math.sin(mRad);
  for (let i = 0; i < 6; i++) {
    const dE = (E - e * Math.sin(E) - mRad) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

export function bodyPositions(date) {
  const T = (date.getTime() - J2000_MS) / CENTURY_MS;
  return bodies.map(body => {
    const a = body.a0 + body.aDot * T;
    const e = body.e0 + body.eDot * T;
    const L = body.l0 + body.lDot * T;
    const wBar = body.w0 + body.wDot * T;
    let M = L - wBar;
    if (body.b !== undefined) {
      const fT = body.f * T * DEG;
      M += body.b * T * T + body.c * Math.cos(fT) + body.s * Math.sin(fT);
    }
    const mRad = normDeg(M) * DEG;
    const E = solveKepler(mRad, e);
    const cosE = Math.cos(E);
    const sinE = Math.sin(E);
    const nu = Math.atan2(Math.sqrt(1 - e * e) * sinE, cosE - e);
    const r = a * (1 - e * cosE);
    const lon = normDeg(wBar + nu * RAD);
    const rad = lon * DEG;
    return {
      code: body.code,
      name: body.name,
      rFull: body.rFull,
      rMini: body.rMini,
      au: r,
      deg: Math.round(lon * 10) / 10,
      auX: r * Math.cos(rad),
      auY: r * Math.sin(rad),
    };
  });
}

function distanceAU(a, b) {
  return Math.hypot(a.auX - b.auX, a.auY - b.auY);
}

function formatLightTime(au) {
  const totalSec = Math.round(au * LIGHT_SEC_PER_AU);
  const mins = Math.floor(totalSec / 60);
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${String(mins).padStart(2, '0')}m ${secs}s`;
}

function projectPoint(cx, cy, radius, deg) {
  const rad = deg * DEG;
  return {
    x: Math.round(cx + radius * Math.cos(rad)),
    y: Math.round(cy - radius * Math.sin(rad)),
  };
}

function transferArc(cx, cy, fromPt, toPt, maxW = 460, maxH = 400) {
  const midX = (fromPt.x + toPt.x) / 2;
  const midY = (fromPt.y + toPt.y) / 2;
  const dx = toPt.x - fromPt.x;
  const dy = toPt.y - fromPt.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  // Bow gently outward away from Sol so the transfer curve never slashes straight across the Sun.
  let nx = -dy / len;
  let ny = dx / len;
  const outX = midX - cx;
  const outY = midY - cy;
  if (nx * outX + ny * outY < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(34, Math.max(14, len * 0.24));
  const ctrlX = Math.max(4, Math.min(maxW - 4, Math.round(midX + nx * bow)));
  const ctrlY = Math.max(4, Math.min(maxH - 4, Math.round(midY + ny * bow)));
  // Exact quadratic Bezier midpoint at t = 0.5 for the flip-and-burn turnover marker.
  const flipX = Math.round(0.25 * fromPt.x + 0.5 * ctrlX + 0.25 * toPt.x);
  const flipY = Math.round(0.25 * fromPt.y + 0.5 * ctrlY + 0.25 * toPt.y);
  return { ctrlX, ctrlY, flipX, flipY };
}

function boxesOverlap(a, b) {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
}

// Greedy collision-free label placement so real-world planetary conjunctions (e.g. Saturn–Neptune)
// never cause overlapping text labels on any date of the century.
function placeBodyLabels(points, cx, cy, focusCode, obstacles) {
  const placed = [...obstacles];
  const labelW = 28;
  const labelH = 13;

  return points.map(b => {
    const pad = b.code === 'SAT' || b.code === focusCode ? 22 : 10;
    const rightFirst = b.x >= cx;
    const downFirst = b.y >= cy;
    const candidates = [
      ...(rightFirst
        ? [{ dx: pad, dy: 4, anchor: 'start' }, { dx: -pad, dy: 4, anchor: 'end' }]
        : [{ dx: -pad, dy: 4, anchor: 'end' }, { dx: pad, dy: 4, anchor: 'start' }]),
      ...(downFirst
        ? [{ dx: 0, dy: pad + 7, anchor: 'middle' }, { dx: 0, dy: -(pad + 2), anchor: 'middle' }]
        : [{ dx: 0, dy: -(pad + 2), anchor: 'middle' }, { dx: 0, dy: pad + 7, anchor: 'middle' }]),
      { dx: pad, dy: -(pad - 1), anchor: 'start' },
      { dx: -pad, dy: -(pad - 1), anchor: 'end' },
      { dx: pad, dy: pad + 5, anchor: 'start' },
      { dx: -pad, dy: pad + 5, anchor: 'end' },
      { dx: pad + 12, dy: 4, anchor: 'start' },
      { dx: -(pad + 12), dy: 4, anchor: 'end' },
      { dx: 0, dy: pad + 19, anchor: 'middle' },
      { dx: 0, dy: -(pad + 14), anchor: 'middle' },
    ];

    let chosen = candidates[0];
    let chosenBox = null;
    for (const cand of candidates) {
      const lx = b.x + cand.dx;
      const ly = b.y + cand.dy;
      const x1 = cand.anchor === 'start' ? lx - 2 : cand.anchor === 'end' ? lx - labelW - 2 : lx - labelW / 2 - 2;
      const box = { x1, y1: ly - labelH + 1, x2: x1 + labelW + 4, y2: ly + 3 };
      if (box.x1 < 6 || box.x2 > 454 || box.y1 < 6 || box.y2 > 394) continue;
      if (!placed.some(other => boxesOverlap(box, other))) {
        chosen = cand;
        chosenBox = box;
        break;
      }
    }
    const lx = b.x + chosen.dx;
    const ly = b.y + chosen.dy;
    if (chosenBox) {
      placed.push(chosenBox);
    } else {
      const x1 = chosen.anchor === 'start' ? lx - 2 : chosen.anchor === 'end' ? lx - labelW - 2 : lx - labelW / 2 - 2;
      placed.push({ x1, y1: ly - labelH + 1, x2: x1 + labelW + 4, y2: ly + 3 });
    }
    return { ...b, lx, ly, anchor: chosen.anchor };
  });
}

export function miniTransfer(date, originCode, destCode, bytes) {
  const cx = 87;
  const cy = 64;
  const all = bodyPositions(date).filter(b => b.rMini > 0);
  const byCode = Object.fromEntries(all.map(b => [b.code, b]));
  const fromBody = byCode[originCode] ?? byCode.EAR;
  const toBody = byCode[destCode] ?? byCode.MAR;
  const dist = distanceAU(fromBody, toBody);
  const bodiesMini = all.map(b => {
    const pt = projectPoint(cx, cy, b.rMini, b.deg);
    return { code: b.code, r: b.rMini, x: pt.x, y: pt.y, active: b.code === fromBody.code || b.code === toBody.code };
  });
  const fromPt = bodiesMini.find(b => b.code === fromBody.code);
  const toPt = bodiesMini.find(b => b.code === toBody.code);
  const arc = transferArc(cx, cy, fromPt, toPt, 174, 128);
  const accelG = Number((0.2 + (bytes[21] % 4) * 0.1).toFixed(1));
  // Brachistochrone transit estimate: t = 2 * sqrt(d / a)
  const transitDays = Math.max(2, Math.round((2 * Math.sqrt((dist * 1.496e11) / (accelG * 9.81))) / 86400));
  const dv = (2.8 + dist * 1.15 + (bytes[22] % 12) * 0.1).toFixed(1);
  return {
    profile: 'FLIP-AND-BURN',
    from_code: fromBody.code,
    to_code: toBody.code,
    dist_au: `${dist.toFixed(2)} AU`,
    accel: `${accelG.toFixed(1)}G`,
    transit: `${transitDays}D`,
    dv: `${dv} KM/S`,
    burn: `0${2 + bytes[22] % 5}:${String(bytes[20] % 60).padStart(2, '0')}`,
    bodies: bodiesMini,
    path: `M${fromPt.x} ${fromPt.y}Q${arc.ctrlX} ${arc.ctrlY} ${toPt.x} ${toPt.y}`,
    from_x: fromPt.x,
    from_y: fromPt.y,
    to_x: toPt.x,
    to_y: toPt.y,
    flip_x: arc.flipX,
    flip_y: arc.flipY,
  };
}

const chapterMapNotes = {
  nominal_traffic: { alert: 'NONE', label: 'ALL LANES NOMINAL', code: '' },
  pallas_slowdown: { alert: 'BELT', label: 'BELT LOCAL 412 HOLD', code: 'CER' },
  hydrogen_anomaly: { alert: 'RELAY', label: '1420.406 MHZ · BRG 241°', code: 'R04' },
  saturn_exclusion: { alert: 'SATURN', label: 'SATURN EXCLUSION 200K KM', code: 'SAT' },
  highport_backlog: { alert: 'EARTH', label: 'HIGHPORT COLLAR QUEUE', code: 'EAR' },
  relay_intercept: { alert: 'RELAY', label: 'FARADAY + SPOOL @ 42 AU', code: 'R04' },
};

export function solarMap(date, dateLabel, chapter, ship, originCode, destCode, bytes) {
  const cx = 230;
  const cy = 200;
  const all = bodyPositions(date);
  const byCode = Object.fromEntries(all.map(b => [b.code, b]));
  const fromBody = byCode[originCode] ?? byCode.EAR;
  const toBody = byCode[destCode] ?? byCode.JUP;
  const dist = distanceAU(fromBody, toBody);
  const advisory = chapterMapNotes[chapter.id] ?? chapterMapNotes.nominal_traffic;
  const relayPt = projectPoint(cx, cy, 194, 241);

  const rawProjected = all.map(b => {
    const pt = projectPoint(cx, cy, b.rFull, b.deg);
    return {
      code: b.code,
      r: b.rFull,
      x: pt.x,
      y: pt.y,
      lon: Math.round(b.deg),
      ringed: b.code === 'SAT',
    };
  });

  const focusPt = advisory.code === 'R04'
    ? relayPt
    : rawProjected.find(b => b.code === advisory.code) ?? null;

  // Keep labels clear of Sol, planet dots, the exclusion box, R04, and the outer cardinal ticks.
  const obstacles = [
    { x1: cx - 14, y1: cy - 14, x2: cx + 14, y2: cy + 14 },
    { x1: relayPt.x - 8, y1: relayPt.y - 10, x2: relayPt.x + 36, y2: relayPt.y + 10 },
    { x1: 422, y1: 188, x2: 458, y2: 212 }, // 0° tick
    { x1: 212, y1: 0, x2: 248, y2: 18 },    // 90° tick
    { x1: 0, y1: 188, x2: 38, y2: 212 },    // 180° tick
    { x1: 212, y1: 382, x2: 248, y2: 400 }, // 270° tick
    ...rawProjected.map(b => ({ x1: b.x - 7, y1: b.y - 7, x2: b.x + 7, y2: b.y + 7 })),
    ...(focusPt && advisory.alert === 'SATURN'
      ? [{ x1: focusPt.x - 20, y1: focusPt.y - 20, x2: focusPt.x + 20, y2: focusPt.y + 20 }]
      : []),
  ];

  const projected = placeBodyLabels(rawProjected, cx, cy, advisory.code, obstacles);

  const fromPt = projected.find(b => b.code === fromBody.code);
  const toPt = projected.find(b => b.code === toBody.code);
  const arc = transferArc(cx, cy, fromPt, toPt, 460, 400);
  const accelG = Number((0.2 + (bytes[21] % 4) * 0.1).toFixed(1));
  const transitDays = Math.max(2, Math.round((2 * Math.sqrt((dist * 1.496e11) / (accelG * 9.81))) / 86400));
  const iso = date.toISOString();

  // Compute collision-free large endpoint label coordinates for compact 1-bit quadrants & halves.
  const compactBoxes = [
    { x1: cx - 18, y1: cy - 18, x2: cx + 18, y2: cy + 18 },
    { x1: arc.flipX - 10, y1: arc.flipY - 10, x2: arc.flipX + 10, y2: arc.flipY + 10 },
    { x1: fromPt.x - 12, y1: fromPt.y - 12, x2: fromPt.x + 12, y2: fromPt.y + 12 },
    { x1: toPt.x - 12, y1: toPt.y - 12, x2: toPt.x + 12, y2: toPt.y + 12 },
  ];
  const placeCompact = (pt, otherPt) => {
    const labelW = 54;
    const labelH = 24;
    const awayX = pt.x >= otherPt.x ? 1 : -1;
    const awayY = pt.y >= otherPt.y ? 1 : -1;
    const cands = [
      { dx: awayX * 18, dy: 7, anchor: awayX > 0 ? 'start' : 'end' },
      { dx: 0, dy: awayY > 0 ? 30 : -16, anchor: 'middle' },
      { dx: -awayX * 18, dy: 7, anchor: awayX > 0 ? 'end' : 'start' },
      { dx: 0, dy: awayY > 0 ? -16 : 30, anchor: 'middle' },
      { dx: awayX * 22, dy: awayY > 0 ? 24 : -12, anchor: awayX > 0 ? 'start' : 'end' },
      { dx: -awayX * 22, dy: awayY > 0 ? 24 : -12, anchor: awayX > 0 ? 'end' : 'start' },
    ];
    for (const c of cands) {
      const lx = pt.x + c.dx;
      const ly = pt.y + c.dy;
      const x1 = c.anchor === 'start' ? lx - 2 : c.anchor === 'end' ? lx - labelW - 2 : lx - labelW / 2 - 2;
      const box = { x1, y1: ly - labelH + 2, x2: x1 + labelW + 4, y2: ly + 4 };
      if (box.x1 < 34 || box.x2 > 426 || box.y1 < 18 || box.y2 > 382) continue;
      if (!compactBoxes.some(o => boxesOverlap(box, o))) {
        compactBoxes.push(box);
        return { lx, ly, anchor: c.anchor };
      }
    }
    const c = cands[0];
    return { lx: pt.x + c.dx, ly: pt.y + c.dy, anchor: c.anchor };
  };
  const fromCompact = placeCompact(fromPt, toPt);
  const toCompact = placeCompact(toPt, fromPt);

  return {
    epoch_utc: `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`,
    date_2175: dateLabel,
    chapter_code: chapter.code,
    chapter_name: chapter.name,
    vessel: `${ship.model} ${ship.name}`,
    route: `${fromBody.code} → ${toBody.code}`,
    from_code: fromBody.code,
    to_code: toBody.code,
    dist_au: `${dist.toFixed(2)} AU`,
    profile: `${accelG.toFixed(1)}G FLIP-AND-BURN`,
    transit: `${transitDays} SOLS`,
    advisory: advisory.label,
    alert: advisory.alert,
    ...(focusPt ? { focus_x: focusPt.x, focus_y: focusPt.y } : {}),
    relay_x: relayPt.x,
    relay_y: relayPt.y,
    bodies: projected,
    compact_labels: [
      { code: fromBody.code, x: fromCompact.lx, y: fromCompact.ly, anchor: fromCompact.anchor },
      { code: toBody.code, x: toCompact.lx, y: toCompact.ly, anchor: toCompact.anchor },
    ],
    track_path: `M${fromPt.x} ${fromPt.y}Q${arc.ctrlX} ${arc.ctrlY} ${toPt.x} ${toPt.y}`,
    from_x: fromPt.x,
    from_y: fromPt.y,
    to_x: toPt.x,
    to_y: toPt.y,
    flip_x: arc.flipX,
    flip_y: arc.flipY,
    light_times: [
      { pair: 'EAR–MAR', delay: formatLightTime(distanceAU(byCode.EAR, byCode.MAR)) },
      { pair: 'EAR–JUP', delay: formatLightTime(distanceAU(byCode.EAR, byCode.JUP)) },
      { pair: 'EAR–SAT', delay: formatLightTime(distanceAU(byCode.EAR, byCode.SAT)) },
    ],
  };
}
