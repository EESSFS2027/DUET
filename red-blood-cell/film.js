// film.js: the backbone. Timeline from the voice (sections → line start times snapped to the 90 BPM eighth grid),
// easing, nested worlds (through the ring / pull back), subtitles, the corner instrument (field of view + years), helpers.
// scenes.js draws every section as a pure function of film time.
const S0 = [W / 2, H / 2];
const BPM = 90, BEAT = 60 / BPM, BAR = BEAT * 4, G8 = BEAT / 2;

// ---------- easing (pure functions) ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const eo = k => 1 - Math.pow(1 - clamp(k), 3);
const ei = k => Math.pow(clamp(k), 3);
const backE = (k, s = 1.4) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); };
const spr = (t, t0, w = 16, d = 8) => { const x = t - t0; return x <= 0 ? 0 : 1 - Math.exp(-d * x) * (Math.cos(w * x) + (d / w) * Math.sin(w * x)); };
const wob = (t, t0, w = 12, d = 5) => { const x = t - t0; return x <= 0 ? 0 : Math.exp(-d * x) * Math.sin(w * x); };
const ebump = (t, a, b, c, d) => eio(seg(t, a, b)) * (1 - eio(seg(t, c, d)));
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return lerp(v0, v1, eio((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}
const blink = (t, t0) => eio(seg(t, t0, t0 + 0.07)) * (1 - eio(seg(t, t0 + 0.11, t0 + 0.22)));
const up8 = t => Math.ceil(t / G8 - 1e-9) * G8;
const near16 = t => Math.round(t / (G8 / 2)) * (G8 / 2);
const hash1 = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };

// ---------- timeline ----------
// lead: silence before the first line; gap: between lines; pre: extra pause before a given line; tail: after the last.
const SECS = [
  { id: 'hook', lines: ['h1', 'h2', 'h3', 'h4'], lead: 1.4, gap: 0.6, tail: 1.0 },
  { id: 'lock', lines: ['k1', 'k2', 'k3', 'k4'], lead: 0.4, gap: 0.6, pre: { k4: 0.5 }, tail: 4.0 },
  { id: 'birth', lines: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'], lead: 2.2, gap: 0.6, pre: { a3: 0.4, a4: 0.3, a7: 0.4, a8: 0.4 }, tail: 0.8 },
  { id: 'flow', lines: ['a10', 'a11', 'a12', 'a13', 'a14'], lead: 1.4, gap: 0.6, pre: { a13: 0.5, a14: 0.3 }, tail: 1.2 },
  { id: 're1', lines: ['r1', 'r2'], lead: 1.4, gap: 0.8, tail: 1.2 },
  { id: 'lungs', lines: ['b1', 'b2', 'b3'], lead: 1.8, gap: 0.6, pre: { b3: 0.5 }, tail: 0.6 },
  { id: 'brain', lines: ['b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10', 'b11', 'b12'], lead: 0.6, gap: 0.6, pre: { b6: 0.4, b8: 0.4, b11: 0.4, b12: 0.5 }, tail: 0.8 },
  { id: 'loop', lines: ['b13', 'b14', 'b15', 'b16', 'b17', 'b18', 'b19'], lead: 0.6, gap: 0.6, pre: { b15: 0.6, b17: 0.6, b18: 0.6 }, tail: 1.4 },
  { id: 're2', lines: ['s1', 's2', 's3'], lead: 1.2, gap: 0.7, tail: 2.2 },
  { id: 'spleen', lines: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10'], lead: 1.6, gap: 0.6, pre: { c4: 0.4, c6: 0.6, c8: 0.4, c9: 0.5, c10: 1.0 }, tail: 1.2 },
  { id: 'iron', lines: ['c11', 'c12', 'c13', 'c14', 'c15', 'c16', 'c17', 'c18', 'c19', 'c20'], lead: 1.0, gap: 0.6, pre: { c15: 0.5, c18: 0.6, c19: 0.3, c20: 0.3 }, tail: 1.2 },
  { id: 'close', lines: ['y1', 'y2', 'y3', 'y4'], lead: 1.0, gap: 0.6, pre: { y4: 0.5 }, tail: 2.6 },
  { id: 'cta', lines: ['z1', 'z2', 'z3'], lead: 0.8, gap: 0.6, pre: { z3: 0.5 }, tail: 4.0 },
];
let TLN = null;
function buildTimeline(LINES, dur, words) {
  const S = {}, vo = []; let t = 0;
  const PK = 0.6;   // pacing: all pauses scaled to land the film near 5 minutes
  for (const sc of SECS) {
    const s = { id: sc.id, t0: t };
    let at = t + sc.lead * PK, end = at;
    sc.lines.forEach((id, i) => {
      if (i) at += ((sc.pre && sc.pre[id]) || 0) * PK;
      at = up8(at);
      const d = dur[id] ?? 3, L = LINES.find(l => l.id === id) || { text: id };
      vo.push({ id, t: at, d, text: L.sub || L.text, sec: sc.id });
      end = at + d; at = end + Math.max(0.3, sc.gap * PK);
    });
    s.t1 = up8(end + Math.max(0.6, sc.tail * PK)); S[sc.id] = s; t = s.t1;
  }
  const VOI = Object.fromEntries(vo.map(v => [v.id, v]));
  // word time: start of the nth word beginning with w in a line (whisper timestamps); fb = fraction of the line as a fallback
  const Wd = (id, w, nth = 0, fb = 0.5) => {
    const v = VOI[id]; if (!v) return 0;
    const ws = (words && words[id]) || [], key = w.toLowerCase().replace(/[^a-z0-9]/g, '');
    const hits = ws.filter(x => String(x[0]).toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(key));
    const h = hits[nth];
    return near16(v.t + (h ? Math.max(0, h[1]) : fb * v.d));
  };
  const L = id => VOI[id].t, Le = id => VOI[id].t + VOI[id].d;
  TLN = { S, vo, VOI, Wd, L, Le, DUR: S.cta.t1, words };
  return TLN;
}

// ---------- subtitles: one English line bottom left, sun tick, rising in; long sentences split at "|" on word times ----------
function subCues() {
  const out = [];
  TLN.vo.forEach((v, i) => {
    const parts = v.text.split('|'), ws = (TLN.words && TLN.words[v.id]) || [];
    let starts = [v.t];
    if (parts.length > 1) {
      let wi = 0; const counts = parts.map(p => p.trim().split(/\s+/).length);
      for (let k = 1; k < parts.length; k++) { wi += counts[k - 1]; const w = ws[wi]; starts.push(w ? v.t + w[1] - 0.08 : v.t + v.d * k / parts.length); }
    }
    const next = TLN.vo[i + 1];
    const lineEnd = Math.min(v.t + Math.max(1.8, v.d + 0.6), next ? next.t - 0.1 : 1e9);
    parts.forEach((p, k) => out.push({ t0: +(starts[k] - 0.05).toFixed(3), t1: +(k + 1 < parts.length ? starts[k + 1] - 0.05 : lineEnd).toFixed(3), text: p.trim() }));
  });
  return out;
}
let CUES = null;
function subtitles(p, t, plate) {
  if (/nosub=1/.test(location.search)) return;
  CUES = CUES || subCues();
  const v = CUES.find(q => t >= q.t0 && t < q.t1); if (!v) return;
  const k = eo(seg(t, v.t0, v.t0 + 0.16)), dy = 14 * (1 - k);
  const G = g(p, { 'clip-path': clipOf('rect', { x: 70, y: 950, width: 1300, height: 120 }) });
  const A = { 'data-noread': 1, 'font-size': 36, 'font-weight': 600, fill: C.cream };
  if (plate) el('rect', { x: 76, y: r1(968 + dy), width: r1(measure(v.text, A) + 76), height: 76, rx: 16, fill: C.night }, G);
  el('rect', { x: 96, y: r1(984 + dy), width: 5, height: 44, rx: 2.5, fill: C.sun }, G);
  text(G, 122, r1(1019 + dy), v.text, A);
}

// ---------- text helpers ----------
const MEAS = {};
function measure(str, a) {
  const key = str + JSON.stringify(a);
  if (MEAS[key] == null) { const tx = el('text', { x: 0, y: -999, ...a }); tx.innerHTML = str; MEAS[key] = tx.getComputedTextLength(); tx.remove(); }
  return MEAS[key];
}
function wipeText(p, x, y, str, a, k, h = 60) {
  if (k <= 0) return;
  const w = measure(str, a), x0 = a['text-anchor'] === 'end' ? x - w : a['text-anchor'] === 'middle' ? x - w / 2 : x;
  const G = g(p, { 'clip-path': clipOf('rect', { x: r1(x0 - 8), y: r1(y - h), width: r1((w + 16) * clamp(k)), height: r1(h * 1.45) }) });
  return text(G, x, y, str, a);
}
// tag (small caps, sun or mist) over a cream line; wipes in at t0, out (backwards) at t1
function label(p, t, t0, t1, x, y, tag, line, o = {}) {
  if (t < t0 || t > t1 + 0.4) return;
  const kin = eo(seg(t, t0, t0 + 0.3)), kout = 1 - eio(seg(t, t1, t1 + 0.3)), an = o.anchor || 'start';
  if (tag) wipeText(p, x, y - (o.big ? 74 : 34), tag, { 'font-size': 17, 'font-weight': 600, fill: o.tagCol || C.sun, 'letter-spacing': 3, 'text-anchor': an }, kin * kout, 22);
  if (line) wipeText(p, x, y, line, { 'font-size': o.big ? 92 : (o.size || 32), 'font-weight': o.big ? 700 : 600, fill: o.col || C.cream, 'letter-spacing': o.big ? -1 : 0, 'text-anchor': an }, eo(seg(t, t0 + 0.1, t0 + 0.45)) * kout, o.big ? 100 : 44);
}
// a big word that rises from under its own baseline (spring), drops back out at t1
function riseText(p, t, t0, t1, x, y, str, a) {
  if (t < t0 || t > t1 + 0.4) return;
  const k = spr(t, t0, 15, 7.5), out = eio(seg(t, t1, t1 + 0.35)), fs = a['font-size'] || 96;
  const w = measure(str, a), x0 = a['text-anchor'] === 'end' ? x - w : a['text-anchor'] === 'middle' ? x - w / 2 : x;
  const G = g(p, { 'clip-path': clipOf('rect', { x: r1(x0 - 20), y: r1(y - fs * 1.05), width: r1(w + 40), height: r1(fs * 1.35) }) });
  text(G, x, r1(y + fs * 1.2 * (1 - k) + fs * 1.3 * out), str, a);
}
// leader line from a point to a label anchor, drawn in
function leader(p, t, t0, t1, A, B, col = C.sun) {
  if (t < t0 || t > t1 + 0.3) return;
  const k = eio(seg(t, t0, t0 + 0.3)) * (1 - eio(seg(t, t1, t1 + 0.3)));
  if (k > 0) el('path', { d: `M${r1(A[0])},${r1(A[1])}L${r1(lerp(A[0], B[0], k))},${r1(lerp(A[1], B[1], k))}`, stroke: col, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, p);
}

// ---------- worlds ----------
function inG(parent, fn) { const s0 = svg; svg = parent; try { return fn(); } finally { svg = s0; } }
const circleClip = (p, x, y, r) => g(p, { 'clip-path': clipOf('circle', { cx: r1(x), cy: r1(y), r: r1(Math.max(0.5, r)) }) });
// camera: screen = (p − C)·z + S0
const camTf = cam => `translate(${S0[0]},${S0[1]}) scale(${cam.z.toFixed(5)}) translate(${(-cam.C[0]).toFixed(3)},${(-cam.C[1]).toFixed(3)})`;
const camAtP = (cam, p) => [(p[0] - cam.C[0]) * cam.z + S0[0], (p[1] - cam.C[1]) * cam.z + S0[1]];
// keep world point Q at screen point Sc with zoom z
const camHold = (Q, Sc, z) => ({ z, C: [Q[0] - (Sc[0] - S0[0]) / z, Q[1] - (Sc[1] - S0[1]) / z] });
// nested worlds: k = 0 → the outer world, with the inner world small inside a circle of radius r0 at screen point P;
// k = 1 → the inner world fills the frame. Through the ring = k rising; pull back = k falling. Both draw fns paint full frames.
const RFULL = Math.hypot(W, H) / 2 + 4;
function nest(p, k, P, r0, outer, inner, innerBg = C.night) {
  if (k <= 0) return inG(p, outer);
  if (k >= 1) return inG(p, inner);
  const Z = Math.exp(Math.log(RFULL / r0) * k), q = eio(k), Pc = [lerp(P[0], S0[0], q), lerp(P[1], S0[1], q)];
  inG(g(p, { transform: `translate(${r1(Pc[0])},${r1(Pc[1])}) scale(${Z.toFixed(5)}) translate(${r1(-P[0])},${r1(-P[1])})` }), outer);
  const r = r0 * Z, cl = circleClip(p, Pc[0], Pc[1], r);
  const IG = g(cl, { transform: `translate(${r1(Pc[0])},${r1(Pc[1])}) scale(${(r / RFULL).toFixed(5)}) translate(${-S0[0]},${-S0[1]})` });
  el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: innerBg }, IG);
  inG(IG, inner);
  el('circle', { cx: r1(Pc[0]), cy: r1(Pc[1]), r: r1(r), fill: 'none', stroke: C.sun, 'stroke-width': 4 }, p);
}
// next-stop ring (spring lock, dashed halo, leader, two-line label)
function ringAt(p, t, t0, x, y, r, tag, name, lx, ly, anchor = 'end', tOut = 1e9) {
  if (t < t0 || t >= tOut) return;
  const rr = r + (r * 2.6) * (1 - spr(t, t0, 15, 8.5));
  el('circle', { cx: r1(x), cy: r1(y), r: r1(rr), fill: 'none', stroke: C.sun, 'stroke-width': 4 }, p);
  const ko = eo(seg(t, t0 + 0.08, t0 + 0.32));
  if (ko > 0) el('circle', { cx: r1(x), cy: r1(y), r: r1(rr + 13 * ko), fill: 'none', stroke: C.sun, 'stroke-width': 2.5, 'stroke-dasharray': '3 9', 'stroke-dashoffset': r1(-(t - t0) * 9), 'stroke-linecap': 'round' }, p);
  if (lx == null) return;
  const a = Math.atan2(ly - y, lx - x), x1 = x + Math.cos(a) * (r + 22), y1 = y + Math.sin(a) * (r + 22);
  const ex = lx + (anchor === 'end' ? -30 : anchor === 'start' ? 30 : 0), ey = ly > y ? ly - 46 : ly + 30;
  const kl = eio(seg(t, t0 + 0.32, t0 + 0.62));
  if (kl > 0) el('path', { d: `M${r1(x1)},${r1(y1)}L${r1(lerp(x1, ex, kl))},${r1(lerp(y1, ey, kl))}`, stroke: C.sun, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, p);
  wipeText(p, lx, ly - 18, tag, { 'font-size': 16, 'font-weight': 600, fill: C.sun, 'letter-spacing': 3, 'text-anchor': anchor }, eo(seg(t, t0 + 0.5, t0 + 0.75)), 22);
  wipeText(p, lx, ly + 14, name, { 'font-size': 28, 'font-weight': 600, fill: C.cream, 'text-anchor': anchor }, eo(seg(t, t0 + 0.6, t0 + 0.9)), 36);
}
// dotted sight line from A toward B (screen points)
function dotsAB(p, t, t0, t1, A, B, gap, o = {}) {
  if (t < t0) return;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), d0 = o.d0 || 40, d1 = len - gap, sp = o.sp || 17, rr = o.r || 3.4;
  if (d1 <= d0) return;
  const front = lerp(d0, d1, eio(seg(t, t0, t1)) * 0.85 + seg(t, t0, t1) * 0.15);
  const m = t > t1 && !o.still ? 14 * (t - t1) - 14 * 0.35 * (1 - Math.exp(-(t - t1) / 0.35)) : 0, off = m % sp;
  for (let d = d0 + off - sp; d <= Math.min(front, d1) + 0.01; d += sp) {
    if (d < d0) continue;
    const k = Math.min(backE(clamp((front - d) / 55), 2.2), clamp((d - d0) / sp + (off === 0 ? 1 : 0)), clamp((d1 - d) / sp + 0.02));
    if (k <= 0.02) continue;
    el('circle', { cx: r1(A[0] + (B[0] - A[0]) * d / len), cy: r1(A[1] + (B[1] - A[1]) * d / len), r: r1(rr * k), fill: o.fill || C.sun }, p);
  }
}
function starField(p, seed, n, o = {}) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = -400 + R() * (W + 800), y = -300 + R() * (H + 600), k = R(), rr = k < 0.7 ? 1.4 + R() * 1.4 : 2.6 + R() * 2;
    if (o.avoid && o.avoid(x, y)) continue;
    el('circle', { cx: r1(x), cy: r1(y), r: r1(rr), fill: k < 0.55 ? C.mist : k < 0.85 ? C.cream : C.sun }, p);
  }
}
// a flat arrow (shaft + head), screen coords
function arrow(p, A, B, col, w = 6, k = 1) {
  if (k <= 0) return;
  const Bk = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)], a = Math.atan2(Bk[1] - A[1], Bk[0] - A[0]), hl = w * 3.2;
  const Bs = [Bk[0] - Math.cos(a) * hl * 0.8, Bk[1] - Math.sin(a) * hl * 0.8];
  el('path', { d: `M${r1(A[0])},${r1(A[1])}L${r1(Bs[0])},${r1(Bs[1])}`, stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }, p);
  const l = [Bk[0] - Math.cos(a - 0.5) * hl, Bk[1] - Math.sin(a - 0.5) * hl], r = [Bk[0] - Math.cos(a + 0.5) * hl, Bk[1] - Math.sin(a + 0.5) * hl];
  el('path', { d: `M${r1(Bk[0])},${r1(Bk[1])}L${r1(l[0])},${r1(l[1])}L${r1(r[0])},${r1(r[1])}Z`, fill: col, 'stroke-linejoin': 'round', stroke: col, 'stroke-width': 2 }, p);
}

// ---------- the corner instrument: field of view (log ribbon, 10^12 m … 10^−12 m) and, in the walk, years elapsed ----------
const STOPS = [
  { e: 0.2, glyph: 'person' }, { e: -1.0, glyph: 'heart' }, { e: -2.4, glyph: 'vessel' }, { e: -4.1, glyph: 'cell' }, { e: -5.3, glyph: 'rbc' }, { e: -8.2, glyph: 'molecule' },
];
function fmtM(m) {
  const sig = v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, '');
  if (m >= 1e9) return [sig(m / 1e9), 'million km'];
  if (m >= 1e4) { const v = m / 1e3; return [v >= 10000 ? (Math.round(v / 1000) * 1000).toLocaleString('en-US') : sig(v), 'km']; }
  if (m >= 1) return [sig(m), 'm'];
  if (m >= 0.01) return [sig(m * 100), 'cm'];
  if (m >= 1e-3) return [sig(m * 1000), 'mm'];
  if (m >= 1e-6) return [sig(m * 1e6), 'µm'];
  if (m >= 1e-9) return [sig(m * 1e9), 'nm'];
  return [sig(m * 1e12), 'pm'];
}
function stopGlyph(G, kind, x, y, k, lit) {
  const c = (a, dim) => lit ? a : dim, R = (v) => r1(v * k);
  if (kind === 'orbit') { el('circle', { cx: r1(x), cy: r1(y), r: R(11), fill: 'none', stroke: c(C.mist, C.n3), 'stroke-width': R(2) }, G); el('circle', { cx: r1(x), cy: r1(y), r: R(4.5), fill: c(C.sun, C.mist) }, G); el('circle', { cx: r1(x + 7.8 * k), cy: r1(y - 7.8 * k), r: R(2.8), fill: c(C.blue, C.mist) }, G); }
  else if (kind === 'sun') { el('circle', { cx: r1(x), cy: r1(y), r: R(11), fill: c(C.sun, C.n3) }, G); el('circle', { cx: r1(x), cy: r1(y), r: R(5), fill: c(C.coral, C.mist) }, G); }
  else if (kind === 'earth') { el('circle', { cx: r1(x), cy: r1(y), r: R(11), fill: c(C.blue, C.n3) }, G); el('ellipse', { cx: r1(x - 3 * k), cy: r1(y - 3 * k), rx: R(5), ry: R(4), fill: c(C.mint, C.mist) }, G); }
  else if (kind === 'person') { el('circle', { cx: r1(x), cy: r1(y - 6 * k), r: R(5), fill: c(C.cream, C.mist) }, G); el('rect', { x: r1(x - 7 * k), y: r1(y + 1 * k), width: R(14), height: R(10), rx: R(5), fill: c(C.coral, C.n3) }, G); }
  else if (kind === 'heart') { el('path', { d: `M${r1(x)},${r1(y + 10 * k)}C${r1(x - 16 * k)},${r1(y - 2 * k)} ${r1(x - 9 * k)},${r1(y - 14 * k)} ${r1(x)},${r1(y - 5 * k)}C${r1(x + 9 * k)},${r1(y - 14 * k)} ${r1(x + 16 * k)},${r1(y - 2 * k)} ${r1(x)},${r1(y + 10 * k)}Z`, fill: c(C.coral, C.n3) }, G); }
  else if (kind === 'vessel') { el('rect', { x: r1(x - 12 * k), y: r1(y - 7 * k), width: R(24), height: R(14), rx: R(7), fill: c(C.coralD, C.n3) }, G); el('rect', { x: r1(x - 12 * k), y: r1(y - 3 * k), width: R(24), height: R(6), rx: R(3), fill: c(C.cream, C.mist) }, G); }
  else if (kind === 'rbc') { el('circle', { cx: r1(x), cy: r1(y), r: R(10), fill: c(C.coral, C.n3) }, G); el('circle', { cx: r1(x), cy: r1(y), r: R(4.5), fill: c(C.coralD, C.mist) }, G); }
  else if (kind === 'eye') { el('ellipse', { cx: r1(x), cy: r1(y), rx: R(12), ry: R(7), fill: c(C.cream, C.n3) }, G); el('circle', { cx: r1(x), cy: r1(y), r: R(5), fill: c(C.blue, C.mist) }, G); }
  else if (kind === 'cell') { el('circle', { cx: r1(x), cy: r1(y), r: R(11), fill: c(C.mint, C.n3) }, G); el('circle', { cx: r1(x + 2 * k), cy: r1(y + 2 * k), r: R(4.5), fill: c(C.blue, C.mist) }, G); }
  else if (kind === 'molecule') { el('path', { d: `M${r1(x - 11 * k)},${r1(y + 4 * k)}L${r1(x - 4 * k)},${r1(y - 4 * k)}L${r1(x + 4 * k)},${r1(y + 4 * k)}L${r1(x + 11 * k)},${r1(y - 4 * k)}`, fill: 'none', stroke: c(C.cream, C.mist), 'stroke-width': R(2.5), 'stroke-linejoin': 'round' }, G); for (const dx of [-11, 11]) el('circle', { cx: r1(x + dx * k), cy: r1(y + (dx < 0 ? 4 : -4) * k), r: R(3.5), fill: c(C.coral, C.mist) }, G); }
  else { for (const [dx, dy, col] of [[-6, -3, C.coral], [5, -5, C.coral], [1, 6, C.coral], [-9, 6, C.mist], [10, 4, C.mist]]) el('circle', { cx: r1(x + dx * k), cy: r1(y + dy * k), r: R(col === C.coral ? 4 : 2.5), fill: c(col, C.n3) }, G); }
}
function instrument(p, t, e, o = {}) {
  if (e == null) return;
  const x0 = 1240, L = 560, y = 1000, pos = ex => x0 + (2 - ex) / 12 * L, G = g(p);
  const a = o.alpha == null ? 1 : o.alpha;
  if (o.plate) el('rect', { x: x0 - 26, y: 842, width: L + 52, height: 222, rx: 18, fill: C.night }, G);
  const m = Math.pow(10, e), [num, unit] = fmtM(m);
  text(G, x0, 872, 'FIELD OF VIEW', { 'data-noread': 1, 'font-size': 16, 'font-weight': 600, fill: C.mist, 'letter-spacing': 3 });
  text(G, x0, 926, `${num}<tspan font-size="30" font-weight="500" fill="${C.mist}" dx="10">${unit}</tspan>`, { 'data-noread': 1, 'font-size': 52, 'font-weight': 600, fill: C.cream });
  el('rect', { x: x0, y: y - 5, width: L, height: 10, rx: 5, fill: C.n3 }, G);
  el('rect', { x: x0, y: y - 5, width: r1(clamp(pos(e) - x0, 10, L)), height: 10, rx: 5, fill: C.sun }, G);
  for (let ex = 2; ex >= -10; ex--) if (ex % 2 === 0) el('rect', { x: r1(pos(ex) - 1.5), y: y + 12, width: 3, height: ex % 3 === 0 ? 12 : 7, rx: 1.5, fill: C.n3 }, G);
  for (const [ex, lb] of [[2, '100 m'], [0, '1 m'], [-3, '1 mm'], [-6, '1 µm'], [-9, '1 nm']])
    text(G, r1(pos(ex)), y + 46, lb, { 'data-noread': 1, 'font-size': 16, 'font-weight': 500, fill: C.mist, 'text-anchor': 'middle' });
  let cur = -1, best = 1e9; STOPS.forEach((s, i) => { const d = Math.abs(s.e - e); if (d < best) { best = d; cur = i; } });
  STOPS.forEach((st, i) => {
    const x = pos(st.e), on = i === cur && best < 0.6;
    stopGlyph(G, st.glyph, x, y - 34, on ? 1 : 0.78, on || o.allLit);
    if (on) el('circle', { cx: r1(x), cy: y - 34, r: 21, fill: 'none', stroke: C.sun, 'stroke-width': 3 }, G);
    el('rect', { x: r1(x - 1.5), y: y - 16, width: 3, height: 8, rx: 1.5, fill: on ? C.sun : C.n3 }, G);
  });
  void a;
}
// second readout during the random walk: years elapsed (left of the instrument)
function yearsReadout(p, t, years, k, tag = 'DAYS IN CIRCULATION') {
  if (k <= 0) return;
  const x = 1240, y = 760, G = g(p, { 'clip-path': clipOf('rect', { x: x - 10, y: y - 40, width: r1(600 * k), height: 110 }) });
  el('rect', { x: x - 26, y: y - 42, width: 380, height: 118, rx: 18, fill: C.night }, G);
  text(G, x, y - 8, tag, { 'data-noread': 1, 'font-size': 16, 'font-weight': 600, fill: C.sun, 'letter-spacing': 3 });
  text(G, x, y + 50, Math.round(years).toLocaleString('en-US'), { 'data-noread': 1, 'font-size': 52, 'font-weight': 600, fill: C.cream });
}
