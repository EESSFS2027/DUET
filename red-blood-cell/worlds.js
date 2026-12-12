// worlds.js: props, flat (one base colour + one shade step, hard glow rings). Each draws into the current target.

// ---------- a background cell (marrow, crowd): round, a blue nucleus ----------
function bodyCell(p, x, y, r, col = C.mint, colD = C.mintD, nucK = 1) {
  shaded(p, 'circle', { cx: r1(x), cy: r1(y), r: r1(r) }, col, colD, r * 0.1, r * 0.1);
  if (nucK > 0) el('circle', { cx: r1(x + r * 0.15), cy: r1(y + r * 0.12), r: r1(r * 0.38 * nucK), fill: C.blueD }, p);
}
// a red cell seen in the crowd (no face): disc or edge-on
function rbc(p, x, y, r, tilt = 0, ox = 1) {
  const [b, d] = cellCols({ ox }), ry = r * Math.max(0.28, Math.abs(Math.cos(tilt)));
  el('ellipse', { cx: r1(x + r * 0.08), cy: r1(y + r * 0.08), rx: r1(r), ry: r1(ry), fill: d }, p);
  el('ellipse', { cx: r1(x), cy: r1(y), rx: r1(r), ry: r1(ry), fill: b }, p);
  if (ry > r * 0.5) el('ellipse', { cx: r1(x), cy: r1(y), rx: r1(r * 0.45), ry: r1(ry * 0.45), fill: d }, p);
}
// ---------- bone marrow: a crowd of developing cells (seeded), drifting gently ----------
const MARROW = (() => { const R = rng(12), o = []; for (let i = 0; i < 46; i++) o.push({ x: -200 + R() * (W + 400), y: -200 + R() * (H + 400), r: 40 + R() * 60, k: R(), ph: R() * 7 }); return o; })();
function marrow(p, tt, o = {}) {
  el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: C.n2 }, p);
  // spongy bone struts (cream) across the back
  const R = rng(4);
  for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * H, a = R() * Math.PI; el('rect', { x: r1(x - 300), y: r1(y - 22), width: 600, height: 44, rx: 22, fill: C.n3, transform: `rotate(${r1(a * 57)} ${r1(x)} ${r1(y)})` }, p); }
  for (const q of MARROW) {
    const x = q.x + 14 * Math.sin(tt * 0.4 + q.ph), y = q.y + 12 * Math.sin(tt * 0.33 + q.ph * 1.3);
    if (o.avoid && Math.hypot(x - o.avoid[0], y - o.avoid[1]) < o.avoid[2]) continue;
    if (q.k < 0.45) bodyCell(p, x, y, q.r, C.mint, C.mintD);
    else if (q.k < 0.7) bodyCell(p, x, y, q.r * 0.8, C.creamD, mixHex(C.creamD, C.mist, .5));
    else rbc(p, x, y, q.r * 0.55, q.ph, 1);
  }
}
// ---------- a bone, cut open (the hook's outer world) ----------
function bone(p, cx, cy, s) {
  const G = g(p, { transform: `translate(${cx},${cy}) rotate(-28) scale(${s})` });
  const shaft = 'M-520,-70L520,-70L520,70L-520,70Z';
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) el('circle', { cx: sx * 560, cy: sy * 70, r: 120, fill: C.creamD }, G);
  el('path', { d: shaft, fill: C.creamD }, G);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) el('circle', { cx: sx * 560 - 6, cy: sy * 70 - 6, r: 114, fill: C.cream }, G);
  el('rect', { x: -526, y: -76, width: 1052, height: 140, fill: C.cream }, G);
  // the cut: marrow inside
  el('rect', { x: -360, y: -44, width: 720, height: 88, rx: 44, fill: C.coralD }, G);
  for (let i = 0; i < 14; i++) el('circle', { cx: -330 + i * 50, cy: (i % 2 ? 14 : -12), r: 16, fill: C.coral }, G);
  return G;
}
// ---------- a blood vessel, horizontal: walls, plasma current, a crowd of cells ----------
const FLOW = (() => { const R = rng(21), o = []; for (let i = 0; i < 34; i++) o.push({ x: R() * 2600, y: R(), r: 34 + R() * 16, tilt: R() * 6, sp: 0.8 + R() * 0.5 }); return o; })();
function vessel(p, tt, y0, y1, speed = 260, o = {}) {
  el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: o.out || C.night }, p);
  el('rect', { x: -400, y: y0 - 60, width: W + 800, height: y1 - y0 + 120, fill: C.coralD }, p);
  el('rect', { x: -400, y: y0 - 60, width: W + 800, height: 22, fill: C.coral }, p);
  el('rect', { x: -400, y: y0, width: W + 800, height: y1 - y0, fill: C.n2 }, p);
  for (let i = 0; i < 9; i++) {   // current lines
    const y = y0 + (y1 - y0) * (i + 0.5) / 9, off = ((tt * speed * 1.3 + i * 170) % 600);
    for (let x = -600 + off; x < W + 200; x += 600) el('rect', { x: r1(x), y: r1(y - 2), width: 140, height: 4, rx: 2, fill: C.n3 }, p);
  }
  if (o.crowd !== false) for (const q of FLOW) {
    const x = ((q.x + tt * speed * q.sp) % 2600) - 340, y = y0 + 40 + (y1 - y0 - 80) * q.y;
    if (o.avoid && Math.hypot(x - o.avoid[0], y - o.avoid[1]) < o.avoid[2]) continue;
    rbc(p, x, y, q.r * (o.cellK || 1), q.tilt + tt * 0.6 * q.sp, o.ox == null ? 1 : o.ox);
  }
}
// ---------- the heart, front view, four chambers ----------
function heart(p, cx, cy, s, beat = 0, o = {}) {
  const k = 1 - 0.08 * beat, G = g(p, { transform: `translate(${cx},${cy}) scale(${(s * k).toFixed(4)})` });
  const shape = 'M0,330C-260,170 -360,-20 -300,-160C-240,-290 -80,-300 0,-190C80,-300 240,-290 300,-160C360,-20 260,170 0,330Z';
  // great vessels
  el('rect', { x: -40, y: -330, width: 110, height: 200, rx: 50, fill: C.coralD }, G);   // aorta stub
  el('path', { d: 'M30,-300Q30,-380 150,-380L260,-380', fill: 'none', stroke: C.coralD, 'stroke-width': 90, 'stroke-linecap': 'round' }, G);
  el('path', { d: 'M-60,-230Q-120,-330 -250,-330', fill: 'none', stroke: C.blueD, 'stroke-width': 70, 'stroke-linecap': 'round' }, G);   // pulmonary artery (oxygen-poor side)
  shaded(G, 'path', { d: shape }, C.coral, C.coralD, 14, 12);
  // chambers: right side (viewer's left) in blue = oxygen-poor, left side coral = oxygen-rich
  el('path', { d: 'M-20,-150C-120,-260 -250,-230 -260,-130C-265,-60 -200,-30 -20,-40Z', fill: o.rHi ? C.blue : C.blueD }, G);
  el('path', { d: 'M-20,-10L-230,-10C-210,110 -120,200 -20,260Z', fill: o.rHi ? C.blue : C.blueD }, G);
  el('path', { d: 'M20,-150C120,-260 250,-230 260,-130C265,-60 200,-30 20,-40Z', fill: o.lHi ? C.sun : C.coralD }, G);
  el('path', { d: 'M20,-10L230,-10C210,110 120,200 20,260Z', fill: o.lHi ? C.sun : C.coralD }, G);
  return G;
}
const heartPt = (cx, cy, s, side, lower) => [cx + s * (side === 'R' ? -130 : 130), cy + s * (lower ? 100 : -110)];
// ---------- lungs: air sacs (alveoli) with a capillary wrapping them, O2 inside ----------
const SACS = [[520, 420, 210], [880, 330, 190], [1240, 420, 200], [700, 760, 180], [1080, 760, 185]];
function alveoli(p, tt, o = {}) {
  el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: C.n2 }, p);
  for (const [x, y, r] of SACS) { halo(p, x, y, r + 10, r + 24); el('circle', { cx: x, cy: y, r, fill: C.mint }, p); el('circle', { cx: x, cy: y, r: r - 18, fill: C.n3 }, p); }
  // O2 molecules floating inside the sacs
  const R = rng(9);
  SACS.forEach(([x, y, r], si) => { for (let i = 0; i < 6; i++) { const a = R() * 6.28 + tt * (0.3 + R() * 0.3), d = (r - 60) * R(); o2mol(p, x + Math.cos(a) * d, y + Math.sin(a) * d, 26, a); } });
}
function o2mol(p, x, y, s, rot = 0) { const c = Math.cos(rot) * s * 0.32, sN = Math.sin(rot) * s * 0.32; for (const k of [-1, 1]) shaded(p, 'circle', { cx: r1(x + c * k), cy: r1(y + sN * k), r: r1(s * 0.36) }, C.cream, C.creamD, s * 0.05, s * 0.05); }
// the capillary path in the lungs (a wavy tube through the gaps between sacs)
const LUNG_PATH = [[-200, 600], [300, 600], [700, 560], [1060, 580], [1500, 600], [2200, 560]];
function pathAt(P, u) { const n = P.length - 1, f = Math.max(0, Math.min(0.9999, u)) * n, i = Math.floor(f), k = f - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; }
function tube(p, P, w, col = C.coralD, inner = C.n2) {
  const d = 'M' + P.map(q => `${r1(q[0])},${r1(q[1])}`).join('L');
  el('path', { d, fill: 'none', stroke: col, 'stroke-width': w + 24, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, p);
  el('path', { d, fill: 'none', stroke: inner, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, p);
}
// ---------- a branching vessel tree (narrowing to the right) ----------
function vesselTree(p) {
  el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: C.night }, p);
  const br = (x, y, a, w, n) => {
    if (n === 0 || w < 6) return;
    const L = 260 - (5 - n) * 30, x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
    el('path', { d: `M${r1(x)},${r1(y)}L${r1(x2)},${r1(y2)}`, stroke: C.coralD, 'stroke-width': r1(w + 10), 'stroke-linecap': 'round' }, p);
    el('path', { d: `M${r1(x)},${r1(y)}L${r1(x2)},${r1(y2)}`, stroke: C.coral, 'stroke-width': r1(w), 'stroke-linecap': 'round' }, p);
    br(x2, y2, a - 0.42, w * 0.62, n - 1); br(x2, y2, a + 0.42, w * 0.62, n - 1);
  };
  br(-60, 540, 0, 150, 6);
}
// ---------- a neuron (brain cell): mint body, dendrites, blue nucleus ----------
function neuron(p, x, y, s, rot = 0, glow = 0) {
  const G = g(p, { transform: `translate(${r1(x)},${r1(y)}) rotate(${r1(rot)})` });
  if (glow > 0) el('circle', { r: r1(s * (0.6 + 0.25 * glow)), fill: C.n3 }, G);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.3, L = s * (0.7 + 0.3 * ((i * 7) % 3) / 2); el('path', { d: `M0,0Q${r1(Math.cos(a + 0.3) * L * 0.6)},${r1(Math.sin(a + 0.3) * L * 0.6)} ${r1(Math.cos(a) * L)},${r1(Math.sin(a) * L)}`, fill: 'none', stroke: C.mintD, 'stroke-width': r1(s * 0.07), 'stroke-linecap': 'round' }, G); }
  shaded(G, 'circle', { cx: 0, cy: 0, r: s * 0.32 }, C.mint, C.mintD, s * 0.04, s * 0.04);
  el('circle', { cx: r1(s * 0.05), cy: r1(s * 0.05), r: r1(s * 0.12), fill: C.blueD }, G);
}
// ---------- the body map: a silhouette with the circulation loop ----------
const BODY = { x: 960, y: 560, s: 1 };
const LOOP = [[960, 430], [1010, 360], [1080, 330], [1040, 280], [960, 250], [960, 140], [960, 250], [880, 280], [860, 360], [940, 430], [960, 470], [1030, 520], [1060, 600], [1000, 640], [960, 760], [960, 900], [940, 760], [900, 600], [880, 520], [940, 470], [960, 430]];
function bodyMap(p, o = {}) {
  const G = g(p);
  el('circle', { cx: 960, cy: 150, r: 78, fill: C.n3 }, G);
  el('rect', { x: 935, y: 210, width: 50, height: 60, fill: C.n3 }, G);
  el('rect', { x: 820, y: 250, width: 280, height: 420, rx: 90, fill: C.n3 }, G);
  for (const sx of [-1, 1]) el('rect', { x: 960 + sx * 165 - 30, y: 270, width: 60, height: 380, rx: 30, fill: C.n3, transform: `rotate(${sx * -10} ${960 + sx * 165} 270)` }, G);
  for (const sx of [-1, 1]) el('rect', { x: 960 + sx * 65 - 40, y: 600, width: 80, height: 420, rx: 40, fill: C.n3 }, G);
  // organs
  for (const sx of [-1, 1]) el('ellipse', { cx: 960 + sx * 75, cy: 360, rx: 58, ry: 90, fill: o.lungHi ? C.mint : C.mintD }, G);
  el('path', { d: 'M960,470C920,445 905,415 925,400C940,390 955,398 960,410C965,398 980,390 995,400C1015,415 1000,445 960,470Z', fill: C.coral }, G);
  el('circle', { cx: 960, cy: 140, r: 46, fill: o.brainHi ? C.cream : C.creamD }, G);
  el('ellipse', { cx: 1050, cy: 560, rx: 30, ry: 44, fill: o.spleenHi ? C.coral : C.coralD, transform: 'rotate(20 1050 560)' }, G);   // spleen (viewer's right = body's left)
  for (const sx of [-1, 1]) el('rect', { x: 960 + sx * 65 - 12, y: 700, width: 24, height: 160, rx: 12, fill: o.boneHi ? C.cream : C.n2 }, G);   // thigh bones (marrow)
  // the loop
  const d = 'M' + LOOP.map(q => `${q[0]},${q[1]}`).join('L');
  el('path', { d, fill: 'none', stroke: C.coralD, 'stroke-width': 7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': '2 14' }, G);
  return G;
}
// ---------- the spleen's filter: a wall of slits ----------
const SLITS = [200, 380, 560, 740, 920];
function spleenWall(p, x, w = 90) {
  el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: C.n2 }, p);
  // red pulp (coral blobs) behind
  const R = rng(15); for (let i = 0; i < 26; i++) el('circle', { cx: r1(R() * W), cy: r1(R() * H), r: r1(30 + R() * 50), fill: C.n3 }, p);
  // the wall: tall pillars with narrow gaps
  const ys = [-80].concat(SLITS).concat([H + 80]);
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i] + 22, b = ys[i + 1] - 22;
    shaded(p, 'rect', { x: x - w / 2, y: a, width: w, height: b - a, rx: 24 }, C.mist, mixHex(C.mist, C.n3, 0.5), 8, 6);
  }
}
// ---------- the macrophage: a big blob with pseudopods ----------
function macrophage(p, x, y, s, tt, open = 0, eye = true) {
  const pts = polar(x, y, 16, a => s * (1 + 0.1 * Math.sin(a * 3 + tt * 1.7) + 0.08 * Math.sin(a * 5 - tt * 1.2) + 0.35 * open * Math.pow(Math.max(0, Math.cos(a - Math.PI)), 6)));
  const d = blobPath(pts);
  el('path', { d, fill: mixHex(C.blueD, C.night, .2), transform: `translate(${r1(s * 0.06)},${r1(s * 0.06)})` }, p);
  el('path', { d, fill: C.blue }, p);
  el('circle', { cx: r1(x + s * 0.25), cy: r1(y + s * 0.15), r: r1(s * 0.3), fill: C.blueD }, p);
  for (let i = 0; i < 5; i++) el('circle', { cx: r1(x - s * 0.3 + i * s * 0.14), cy: r1(y - s * 0.45 + (i % 2) * s * 0.12), r: r1(s * 0.05), fill: C.mist }, p);
  if (eye) { el('circle', { cx: r1(x - s * 0.1), cy: r1(y - s * 0.05), r: r1(s * 0.12), fill: C.cream }, p); el('circle', { cx: r1(x - s * 0.15), cy: r1(y - s * 0.05), r: r1(s * 0.06), fill: C.night }, p); }
}
// ---------- iron (Fe) and its carrier ----------
function iron(p, x, y, r, label = true) {
  halo(p, x, y, r * 1.35, r * 1.7);
  shaded(p, 'circle', { cx: r1(x), cy: r1(y), r: r1(r) }, C.sun, C.sunD, r * 0.12, r * 0.12);
  if (label && r > 14) text(p, r1(x), r1(y + r * 0.32), 'Fe', { 'font-size': r1(r * 0.85), 'font-weight': 700, fill: C.night, 'text-anchor': 'middle', 'data-noread': 1 });
}
function carrier(p, x, y, s, open = 0.3) {   // transferrin: a little two-lobed blue carrier
  for (const sx of [-1, 1]) shaded(p, 'circle', { cx: r1(x + sx * s * 0.42), cy: r1(y), r: r1(s * 0.55) }, C.mint, C.mintD, s * 0.06, s * 0.06);
  void open;
}
// ---------- small CTA props ----------
function virus(p, x, y, r) {
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; el('path', { d: `M${r1(x + Math.cos(a) * r)},${r1(y + Math.sin(a) * r)}L${r1(x + Math.cos(a) * r * 1.35)},${r1(y + Math.sin(a) * r * 1.35)}`, stroke: C.mintD, 'stroke-width': r1(r * 0.09), 'stroke-linecap': 'round' }, p); el('circle', { cx: r1(x + Math.cos(a) * r * 1.38), cy: r1(y + Math.sin(a) * r * 1.38), r: r1(r * 0.12), fill: C.mint }, p); }
  shaded(p, 'circle', { cx: x, cy: y, r }, C.mint, C.mintD, r * 0.1, r * 0.1);
  for (const [dx, dy] of [[-0.3, -0.2], [0.25, 0.3], [0.2, -0.35]]) el('circle', { cx: r1(x + dx * r), cy: r1(y + dy * r), r: r1(r * 0.13), fill: C.mintD }, p);
}
function waterMol(p, x, y, s) {
  for (const a of [-0.9, 0.9]) shaded(p, 'circle', { cx: r1(x + Math.sin(a) * s * 0.62), cy: r1(y + Math.cos(a) * s * 0.42), r: r1(s * 0.26) }, C.cream, C.creamD, s * 0.04, s * 0.04);
  shaded(p, 'circle', { cx: x, cy: r1(y - s * 0.05), r: r1(s * 0.42) }, C.blue, C.blueD, s * 0.07, s * 0.07);
}
function bolt(p, x, y, s, col = C.sun) {
  el('path', { d: `M${r1(x + s * 0.1)},${r1(y - s * 0.5)}L${r1(x - s * 0.25)},${r1(y + s * 0.05)}L${r1(x + s * 0.02)},${r1(y + s * 0.05)}L${r1(x - s * 0.1)},${r1(y + s * 0.5)}L${r1(x + s * 0.28)},${r1(y - s * 0.1)}L${r1(x + s * 0.0)},${r1(y - s * 0.1)}Z`, fill: col }, p);
}
function bubble(p, x, y, s, k) {
  if (k <= 0) return;
  const G = g(p, { transform: `translate(${r1(x)},${r1(y)}) scale(${k.toFixed(3)})` });
  el('rect', { x: -s * 0.6, y: -s * 0.4, width: s * 1.2, height: s * 0.72, rx: s * 0.22, fill: C.cream }, G);
  el('path', { d: `M${-s * 0.25},${s * 0.3}l${-s * 0.12},${s * 0.25}l${s * 0.34},${-s * 0.25}z`, fill: C.cream }, G);
  for (const dx of [-0.25, 0, 0.25]) el('circle', { cx: r1(dx * s), cy: r1(-s * 0.04), r: r1(s * 0.07), fill: C.night }, G);
}
function person(p, x, y, s, col = C.coral, o = {}) {
  const k = o.k == null ? 1 : o.k; if (k <= 0.01) return;
  const G = g(p, { transform: `translate(${r1(x)},${r1(y)}) scale(${k.toFixed(3)})` });
  el('circle', { cx: 0, cy: -s * 0.78, r: s * 0.16, fill: C.cream }, G);
  shaded(G, 'rect', { x: -s * 0.2, y: -s * 0.58, width: s * 0.4, height: s * 0.58, rx: s * 0.17 }, col, o.colD || C.coralD, s * 0.05, s * 0.04);
}
// three life vignettes for the porthole: run, sleep, laugh
function vignette(p, kind, cx, cy, R, tt) {
  el('rect', { x: cx - R, y: cy - R, width: 2 * R, height: 2 * R, fill: kind === 'sleep' ? C.night : C.blue }, p);
  el('rect', { x: cx - R, y: cy + R * 0.45, width: 2 * R, height: R, fill: kind === 'sleep' ? C.n3 : C.mint }, p);
  if (kind === 'run') {
    const b = Math.abs(Math.sin(tt * 9)) * R * 0.06, x = cx, y = cy + R * 0.2 - b;
    for (const [ph, col] of [[0, C.coralD], [Math.PI, C.coral]]) { const a = Math.sin(tt * 9 + ph) * 0.7; el('path', { d: `M${r1(x)},${r1(y)}L${r1(x + Math.sin(a) * R * 0.3)},${r1(y + Math.cos(a) * R * 0.3)}`, stroke: col, 'stroke-width': r1(R * 0.09), 'stroke-linecap': 'round' }, p); }
    person(p, x, y + R * 0.02, R * 0.55, C.coral);
    for (let i = 0; i < 3; i++) el('rect', { x: r1(cx - R * 0.75), y: r1(cy - R * 0.2 + i * R * 0.15), width: r1(R * 0.25), height: 5, rx: 2.5, fill: C.cream }, p);
  } else if (kind === 'sleep') {
    el('circle', { cx: cx + R * 0.45, cy: cy - R * 0.45, r: R * 0.15, fill: C.cream }, p); el('circle', { cx: cx + R * 0.52, cy: cy - R * 0.5, r: R * 0.13, fill: C.night }, p);
    el('rect', { x: cx - R * 0.7, y: cy + R * 0.15, width: R * 1.3, height: R * 0.2, rx: R * 0.06, fill: C.creamD }, p);
    el('circle', { cx: cx - R * 0.5, cy: cy + R * 0.06, r: R * 0.13, fill: C.cream }, p);
    el('rect', { x: cx - R * 0.35, y: cy + R * 0.02, width: R * 0.9, height: R * 0.16, rx: R * 0.08, fill: C.blue }, p);
    for (let i = 0; i < 3; i++) { const u = ((tt * 0.6 + i / 3) % 1); text(p, r1(cx - R * 0.4 + u * R * 0.4), r1(cy - R * 0.15 - u * R * 0.5), 'z', { 'font-size': r1(R * (0.12 + 0.1 * u)), 'font-weight': 700, fill: C.mist, 'data-noread': 1 }); }
  } else {
    person(p, cx - R * 0.3, cy + R * 0.45, R * 0.6, C.coral);
    person(p, cx + R * 0.32, cy + R * 0.45, R * 0.55, C.sunD, { colD: C.coralD });
    el('rect', { x: cx - R * 0.6, y: cy + R * 0.42, width: R * 1.2, height: R * 0.08, rx: 4, fill: C.creamD }, p);
    const h = 0.5 + 0.5 * Math.sin(tt * 10);
    for (const sx of [-1, 1]) el('path', { d: `M${r1(cx + sx * R * 0.3 - R * 0.06)},${r1(cy - R * 0.25)}q${r1(R * 0.06)},${r1(R * 0.04 + R * 0.03 * h)} ${r1(R * 0.12)},0`, fill: 'none', stroke: C.night, 'stroke-width': 4, 'stroke-linecap': 'round' }, p);
  }
}
// a thick hair strand (true-size comparison)
function hair(p, x0, x1, yc, w) {
  el('rect', { x: x0, y: r1(yc - w / 2), width: x1 - x0, height: r1(w), fill: C.creamD }, p);
  el('rect', { x: x0, y: r1(yc - w / 2), width: x1 - x0, height: r1(w * 0.55), fill: mixHex(C.creamD, C.cream, .5) }, p);
  for (let x = x0 + 40; x < x1; x += 130) el('path', { d: `M${x},${r1(yc - w / 2)}l60,${r1(w * 0.25)}l-60,${r1(w * 0.25)}`, fill: 'none', stroke: C.creamD, 'stroke-width': 4 }, p);
}
