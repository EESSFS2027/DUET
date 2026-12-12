// cell.js: "you", the red blood cell. A flat disc with a pale central dip; the style's lens eye sits in the dip.
// Every state is a number so poses blend with easing:
//   rot, look [lx,ly], lid, smile, wide, zoom, sq (squash/stretch), ox 0..1 (oxygen: bright coral → dark red),
//   o2 0..1 (bound oxygen shown as cream pairs round the rim), bend 0..1 (parachute bend when squeezing, trailing side caves in),
//   pinch 0..1 (narrows to fit a capillary), age 0..1 (worn, dented outline), young 0..1 (immature: rounder, paler, no dip),
//   nuc 0..1 (nucleus size), mito 0..1 (mitochondria shown), tail 0..1 + dir (speed lines), dis 0..1 (dissolve into dots).
const clampG = x => Math.max(0, Math.min(1, x)), lerpG = (a, b, k) => a + (b - a) * k;
function mixHex(a, b, k) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerpG(v, pb[i], clampG(k))).toString(16).padStart(2, '0')).join('');
}
// the two reds: oxygen-rich (coral) and oxygen-poor (coral darkened toward night, one step)
const RED_DARK = () => mixHex(C.coralD, C.night, 0.3), RED_DARKD = () => mixHex(C.coralD, C.night, 0.48);
function cellCols(P) {
  const ox = P.ox == null ? 1 : P.ox, yg = clampG(P.young || 0);
  let b = mixHex(RED_DARK(), C.coral, ox), d = mixHex(RED_DARKD(), C.coralD, ox);
  if (yg > 0) { b = mixHex(b, C.creamD, yg * 0.7); d = mixHex(d, C.mist, yg * 0.55); }
  return [b, d];
}
function guideLens(x, y, s, P = {}) { const [lx, ly] = P.look || [0, 0]; return [x + s * lx * 0.06, y + s * ly * 0.05]; }
function guide(p, x, y, s, P = {}) {
  const u = v => v * s, dis = clampG(P.dis || 0), [body, bodyD] = cellCols(P), yg = clampG(P.young || 0);
  const q = P.sq || 0, pin = clampG(P.pinch || 0), kx = (1 + q) * (1 + 0.35 * pin), ky = (1 - q * 0.85) * (1 - 0.5 * pin);
  const G0 = g(p, { transform: `translate(${r1(x)},${r1(y)})` });
  const dir = (P.dir || 0) * Math.PI / 180;
  // speed lines behind
  const tl = clampG(P.tail || 0) * (1 - dis);
  if (tl > 0.02) for (const [o, L] of [[-0.22, 0.5], [0, 0.75], [0.22, 0.45]]) {
    const bx = -Math.cos(dir), by = -Math.sin(dir), nx = -by, ny = bx, a0 = u(0.55), a1 = a0 + u(L) * tl;
    el('path', { d: `M${r1(bx * a0 + nx * u(o))},${r1(by * a0 + ny * u(o))}L${r1(bx * a1 + nx * u(o))},${r1(by * a1 + ny * u(o))}`, stroke: C.cream, 'stroke-width': r1(u(0.04)), 'stroke-linecap': 'round' }, G0);
  }
  if (dis > 0.001) {
    const R = u(0.3 + 0.6 * Math.sqrt(dis)), rr = u(0.05) * (dis < 0.15 ? dis / 0.15 : 1);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; el('circle', { cx: r1(Math.cos(a) * R), cy: r1(Math.sin(a) * R), r: r1(rr), fill: i % 3 ? body : C.sun }, G0); }
    if (dis > 0.999) return G0;
  }
  const sc = 1 - dis;
  const G = g(G0, { transform: `rotate(${r1(P.rot || 0)}) scale(${(kx * sc).toFixed(4)},${(ky * sc).toFixed(4)})` });
  // outline: a polar shape; age dents it, bend caves in the trailing side (relative to dir, in the cell's own frame)
  const R0 = u(0.42), age = clampG(P.age || 0), bend = clampG(P.bend || 0), back = dir + Math.PI - (P.rot || 0) * Math.PI / 180;
  const shape = (rr) => blobPath(polar(0, 0, 28, a => rr * (1 + age * 0.07 * Math.sin(a * 5 + 1.3) + age * 0.05 * Math.sin(a * 9 + 0.4)) * (1 - bend * 0.45 * Math.pow(Math.max(0, Math.cos(a - back)), 2))));
  el('path', { d: shape(R0), fill: bodyD }, G);
  el('path', { d: shape(R0), fill: body, transform: `translate(${r1(-u(0.035))},${r1(-u(0.035))})` }, G);
  // the central dip (fades in as the cell matures)
  const dipK = (1 - yg) * (1 - bend * 0.6);
  if (dipK > 0.02) el('circle', { cx: 0, cy: 0, r: r1(u(0.27) * dipK + u(0.0)), fill: bodyD }, G);
  // bound oxygen: cream pairs round the rim
  const o2 = clampG(P.o2 || 0), n = Math.round(14 * o2);
  for (let i = 0; i < n; i++) {
    const a = i / 14 * Math.PI * 2 + 0.2, r = R0 * 0.8, cx = Math.cos(a) * r, cy = Math.sin(a) * r, t = a + Math.PI / 2;
    for (const k of [-1, 1]) el('circle', { cx: r1(cx + Math.cos(t) * u(0.022) * k), cy: r1(cy + Math.sin(t) * u(0.022) * k), r: r1(u(0.026)), fill: C.cream }, G);
  }
  // immature parts: nucleus (blue) and mitochondria (mint beans)
  const nuc = clampG(P.nuc || 0);
  if (nuc > 0.01) shaded(G, 'circle', { cx: r1(u(0.16)), cy: r1(u(0.14)), r: r1(u(0.15) * nuc) }, C.blue, C.blueD, u(0.02), u(0.02));
  const mito = clampG(P.mito || 0);
  if (mito > 0.01) for (const [mx, my, ma] of [[-0.24, 0.12, 30], [-0.05, 0.28, -20], [0.27, -0.12, 60]]) {
    const Gm = g(G, { transform: `translate(${r1(u(mx))},${r1(u(my))}) rotate(${ma}) scale(${mito.toFixed(3)})` });
    el('rect', { x: r1(-u(0.06)), y: r1(-u(0.03)), width: r1(u(0.12)), height: r1(u(0.06)), rx: r1(u(0.03)), fill: C.mint }, Gm);
    el('path', { d: `M${r1(-u(0.04))},0q${r1(u(0.02))},${r1(-u(0.025))} ${r1(u(0.04))},0t${r1(u(0.04))},0`, fill: 'none', stroke: C.mintD, 'stroke-width': r1(u(0.012)) }, Gm);
  }
  // the lens in the dip
  const [lx, ly] = P.look || [0, 0], fx = u(lx * 0.06), fy = u(ly * 0.05);
  const z = Math.max(0, P.zoom || 0), cx = fx * 0.6, cy = fy * 0.6 - u(0.03) * nuc;
  const Rr = u(0.16), Rg = u(0.125), Rb = Rr * (1 + 0.16 * z);
  if (z > 0.005) el('circle', { cx: r1(cx), cy: r1(cy), r: r1(Rb), fill: C.creamD }, G);
  el('circle', { cx: r1(cx), cy: r1(cy), r: r1(Rr), fill: C.cream }, G);
  el('circle', { cx: r1(cx), cy: r1(cy), r: r1(Rg), fill: C.night }, G);
  const L = g(G, { 'clip-path': clipOf('circle', { cx: r1(cx), cy: r1(cy), r: r1(Rg) }) });
  const sm = clampG(P.smile || 0);
  const ir = u(0.078) * (1 + 0.22 * (P.wide || 0)) * (1 - 0.3 * z) * (1 + 0.22 * sm), ix = cx + fx * 0.5, iy = cy + fy * 0.5 - ir * 0.2 * sm;
  el('circle', { cx: r1(ix), cy: r1(iy), r: r1(ir), fill: C.blue }, L);
  el('circle', { cx: r1(ix), cy: r1(iy), r: r1(ir * (0.46 - 0.1 * z)), fill: C.night }, L);
  if (sm > 0.005) el('circle', { cx: r1(ix), cy: r1(iy + ir * lerpG(2.3, 0.5, sm)), r: r1(ir * lerpG(1.0, 0.92, sm)), fill: C.night }, L);
  if (sm < 0.995) el('circle', { cx: r1(ix - ir * 0.42), cy: r1(iy - ir * 0.46), r: r1(ir * 0.32 * (1 - sm)), fill: C.cream }, L);
  const lid = clampG((P.lid || 0) + 0.35 * age * 0);
  if (lid > 0.005) { const RL = Rg * 1.7; el('circle', { cx: r1(cx), cy: r1(cy - Rg - RL + 2 * Rg * lid), r: r1(RL), fill: bodyD }, L); }
  for (const sx of [-1, 1]) el('ellipse', { cx: r1(cx + sx * u(0.2)), cy: r1(cy + u(0.1) - u(0.02) * sm), rx: r1(u(0.038)), ry: r1(u(0.024)), fill: C.creamD }, G);
  if (sm > 0.005) { const w = u(0.08) * sm, yb = cy + Rr + u(0.025); el('path', { d: `M${r1(cx - w)},${r1(yb - u(0.01))}Q${r1(cx)},${r1(yb + u(0.028) * sm)} ${r1(cx + w)},${r1(yb - u(0.01))}`, fill: 'none', stroke: C.cream, 'stroke-width': r1(u(0.02)), 'stroke-linecap': 'round' }, G); }
  return G0;
}
// the side view (for "a depression on either side"): a dumbbell cross-section
function cellSide(p, x, y, s, k = 1, ox = 1) {
  const [b, d] = cellCols({ ox }), w = s * 0.42, h = s * 0.13 * k + s * 0.06 * (1 - k), m = s * 0.05 * k + s * 0.13 * (1 - k) * 0.5;
  const path = `M${r1(x - w)},${r1(y)}C${r1(x - w)},${r1(y - h * 1.6)} ${r1(x - w * 0.4)},${r1(y - h * 1.5)} ${r1(x)},${r1(y - m)}C${r1(x + w * 0.4)},${r1(y - h * 1.5)} ${r1(x + w)},${r1(y - h * 1.6)} ${r1(x + w)},${r1(y)}C${r1(x + w)},${r1(y + h * 1.6)} ${r1(x + w * 0.4)},${r1(y + h * 1.5)} ${r1(x)},${r1(y + m)}C${r1(x - w * 0.4)},${r1(y + h * 1.5)} ${r1(x - w)},${r1(y + h * 1.6)} ${r1(x - w)},${r1(y)}Z`;
  shaded(p, 'path', { d: path }, b, d, s * 0.015, s * 0.015);
}
