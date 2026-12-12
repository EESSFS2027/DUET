// scenes.js: every section as a pure function of film time t.
// Text rule: every left-column caption of a section goes through caps(), one queue: a caption leaves before the next arrives.
const S_ = id => TLN.S[id], Wd = (...a) => TLN.Wd(...a), Lt = id => TLN.L(id), Le = id => TLN.Le(id);
const bg = (p, col = C.night) => el('rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: col }, p);
const CX = 120, CY = 300;   // the caption slot (tag above, line on the baseline)
// reading time, as readcheck counts it (letters/15 + 1.5 s), plus the fade
const needOf = c => Math.max((c[2] || '').length, (c[3] || '').length) / 15 + 1.7;
function caps(t, list) {
  const L = list.filter(Boolean).map(c => [...c]).sort((a, b) => a[0] - b[0]), END = Math.max(...L.map(c => c[1]));
  // forward: a caption never starts before the last one has gone, and stays up long enough to read
  L.forEach((c, i) => { if (i) c[0] = Math.max(c[0], L[i - 1][1] + 0.45); const nx = L[i + 1]; c[1] = Math.max(c[0] + needOf(c), nx ? Math.min(c[1], nx[0] - 0.45) : c[1]); });
  // backward: nothing outlives the section; a caption that no longer fits is dropped rather than flashed
  let lim = END;
  for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c[1] > lim) { c[1] = lim; c[0] = Math.min(c[0], lim - needOf(c)); } c.ok = c[1] - c[0] >= needOf(c) - 0.01 && c[0] >= list.find(o => o && o[2] === c[2] && o[3] === c[3])[0] - 1.2; if (c.ok) lim = c[0] - 0.45; }
  for (const c of L) if (c.ok) {
    const o = c[4] || {}, y = o.y ?? (o.big ? 330 : CY);
    if (o.plate && t > c[0] - 0.1 && t < c[1] + 0.4) { const k = eo(seg(t, c[0] - 0.1, c[0] + 0.15)) * (1 - eio(seg(t, c[1] + 0.1, c[1] + 0.4))); el('rect', { x: CX - 30, y: y - 74, width: Math.max(c[2].length * 13, c[3].length * 17) + 60, height: 98, rx: 18, fill: C.night, opacity: k.toFixed(3) }); }
    label(svg, t, c[0], c[1], o.x ?? CX, y, c[2], c[3], o);
  }
}
// push transition: world A slides out to the left while B comes in from the right
function slide(p, t, t0, d, A, B) {
  const k = eio(seg(t, t0, t0 + d));
  if (k <= 0) return inG(p, A);
  if (k >= 1) return inG(p, B);
  inG(g(p, { transform: `translate(${r1(-W * k)},0)` }), A);
  inG(g(p, { transform: `translate(${r1(W * (1 - k))},0)` }), B);
  el('rect', { x: r1(W * (1 - k) - 14), y: -50, width: 28, height: H + 100, fill: C.sun }, p);
}
// the slow push every world gets (life in a held frame)
const pushG = (p, t, a, b, z = 0.04) => g(p, { transform: `translate(${W / 2},${H / 2}) scale(${(1 + z * eio(seg(t, a, b))).toFixed(4)}) translate(${-W / 2},${-H / 2})` });
const dayOf = t => kf(t, [[Lt('b15'), 1], [S_('loop').t1, 100], [S_('re2').t1, 110], [Wd('c10', '120', 0, 0.2), 120]]);

// ======================= HOOK: born in the marrow =======================
const HOME = [760, 520];
function hookCell(t) {
  const tB = Wd('h1', 'born', 0, 0.5), tS = Lt('h4');
  const k = backE(seg(t, tB, tB + 0.45), 2.2);
  const P = { look: [kf(t, [[tB + 0.6, 0], [Lt('h2') + 0.2, 1], [Lt('h3') - 0.3, 1], [Lt('h3'), 0]]), 0], lid: blink(t, tB + 1.2) + blink(t, Lt('h3') + 1.6),
    wide: ebump(t, tB + 0.1, tB + 0.2, tB + 0.9, tB + 1.1) + ebump(t, Wd('h2', 'DNA', 0, 0.85), Wd('h2', 'DNA', 0, 0.85) + 0.15, Lt('h3') - 0.2, Lt('h3')),
    tail: eio(seg(t, tS, tS + 0.5)), dir: 0, sq: 0.06 * wob(t, tB + 0.45, 18, 7) - 0.05 * eio(seg(t, tS, tS + 0.4)) };
  return { x: HOME[0] + 10 * Math.sin(t * 2.4), y: HOME[1] + 8 * Math.sin(t * 1.9), s: 380 * k, P };
}
function hookWorld(t) {
  const tS = Lt('h4'), drift = t + 6 * ei(seg(t, tS, S_('hook').t1 + 2));
  marrow(svg, drift, { avoid: [HOME[0], HOME[1], 230] });
  const tB = Wd('h1', 'born', 0, 0.5);
  if (t > tB && t < tB + 1.2) { const u = seg(t, tB, tB + 1.2); for (const [k, col] of [[1, C.sunD], [0.65, C.sun]]) el('circle', { cx: HOME[0], cy: HOME[1], r: r1(60 + 420 * eo(u) * k), fill: 'none', stroke: col, 'stroke-width': r1(16 * (1 - u)) }); }
  // 120-day ring of ticks around the cell, counting down from h3 on
  const rk = eo(seg(t, Lt('h3'), Lt('h3') + 0.6)), left = 120 - 119 * seg(t, Lt('h3') + 0.8, S_('lock').t0 + 4);
  if (rk > 0 && t < S_('lock').t0 + 4) for (let i = 0; i < 120; i++) { if (i / 120 > rk) break; const a = -Math.PI / 2 + i / 120 * 6.283, on = i < left; el('rect', { x: r1(HOME[0] + Math.cos(a) * 250 - 3), y: r1(HOME[1] + Math.sin(a) * 250 - 11), width: 6, height: 22, rx: 3, fill: on ? C.sun : C.n3, transform: `rotate(${r1(a * 57.3 + 90)} ${r1(HOME[0] + Math.cos(a) * 250)} ${r1(HOME[1] + Math.sin(a) * 250)})` }); }
  const G = hookCell(t); if (G.s > 1) guide(svg, G.x, G.y, G.s, G.P);
}
function hookOverlay(t) {
  // three things you don't have: brain, heart, DNA (crossed on their words; DNA crossed dashed first: "soon")
  const items = [['brain', 1240, 'NO BRAIN'], ['heart', 1480, 'NO HEART'], ['DNA', 1720, 'SOON, NO DNA']];
  const out = S_('hook').t1 - 0.6;
  items.forEach(([w, x, lb], i) => {
    const tw = Wd('h2', w, 0, 0.3 + 0.25 * i), k = backE(seg(t, tw - 0.15, tw + 0.2), 2) * (1 - eio(seg(t, out, out + 0.35)));
    if (k <= 0.01) return;
    const y = 470, G = g(svg, { transform: `translate(${x},${y}) scale(${k.toFixed(3)})` });
    el('circle', { r: 95, fill: C.n3 }, G);
    if (i === 0) { el('path', { d: blobPath(polar(0, 0, 10, a => 58 * (1 + 0.08 * Math.sin(a * 6)))), fill: C.creamD }, G); el('path', { d: 'M0,-50L0,50', stroke: C.mist, 'stroke-width': 6 }, G); }
    if (i === 1) el('path', { d: 'M0,52C-70,10 -70,-50 -32,-55C-15,-57 -4,-46 0,-36C4,-46 15,-57 32,-55C70,-50 70,10 0,52Z', fill: C.coral }, G);
    if (i === 2) for (let j = 0; j < 9; j++) { const y2 = -56 + j * 14, a = Math.sin(j * 0.8) * 34; el('rect', { x: r1(-Math.abs(a)), y: r1(y2 - 3), width: r1(2 * Math.abs(a) + 1), height: 6, rx: 3, fill: C.mist }, G); for (const sx of [-1, 1]) el('circle', { cx: r1(sx * a), cy: r1(y2), r: 9, fill: sx > 0 ? C.blue : C.mint }, G); }
    const xk = eio(seg(t, i === 2 ? Wd('h2', 'lose', 0, 0.75) : tw + 0.15, (i === 2 ? Wd('h2', 'lose', 0, 0.75) : tw + 0.15) + 0.25)), a = 70 * xk;
    if (i === 2 && t > tw && xk < 1) el('path', { d: 'M-70,-70L70,70M70,-70L-70,70', stroke: C.coral, 'stroke-width': 10, 'stroke-dasharray': '6 14', 'stroke-linecap': 'round' }, G);
    if (xk > 0) el('path', { d: `M${-a},${-a}L${a},${a}M${a},${-a}L${-a},${a}`, stroke: C.coral, 'stroke-width': 14, 'stroke-linecap': 'round' }, G);
    wipeText(svg, x, y + 150, lb, { 'font-size': 17, 'font-weight': 600, fill: C.sun, 'letter-spacing': 3, 'text-anchor': 'middle' }, eo(seg(t, tw + 0.1, tw + 0.4)) * (1 - eio(seg(t, out, out + 0.3))), 22);
  });
  caps(t, [
    [Wd('h1', 'bone', 0, 0.8), Lt('h3') - 0.2, 'BONE MARROW', 'inside a human bone'],
    [Wd('h3', '120', 0, 0.5), Lt('h4') + 0.6, 'TIME LEFT', '120 days', { big: true }],
    [Wd('h4', 'stop', 0, 0.8), S_('hook').t1 - 0.4, 'AND', 'you cannot stop moving'],
  ]);
}

// ======================= LOCK-IN: who you are, true size, the map =======================
const HAIR = { x0: 1060, x1: 1900, w: 0 };
function sizeWorld(t) {   // the cell next to a human hair, both at the same scale (hair ≈ 10× wider)
  bg();
  const k2 = Lt('k2'), hk = eo(seg(t, Wd('k2', 'hair', 0, 0.45) - 0.4, Wd('k2', 'hair', 0, 0.45) + 0.4));
  if (hk > 0) { const x0 = lerp(W + 40, 1000, hk); el('rect', { x: r1(x0), y: -50, width: 840, height: H + 100, fill: C.creamD }); el('rect', { x: r1(x0), y: -50, width: 470, height: H + 100, fill: mixHex(C.creamD, C.cream, .55) }); for (let y = -40; y < H; y += 150) el('path', { d: `M${r1(x0)},${y}l90,40l-90,40`, fill: 'none', stroke: C.creamD, 'stroke-width': 5 }); }
  const s = lerp(380, 200, eio(seg(t, k2 - 0.2, k2 + 0.8)));
  guide(svg, lerp(HOME[0], 640, eio(seg(t, k2 - 0.2, k2 + 0.8))), 520, s, { look: [hk, 0], wide: ebump(t, Wd('k2', 'hair', 0, 0.45), Wd('k2', 'hair', 0, 0.45) + 0.2, Wd('k2', 'hair', 0, 0.45) + 1.2, Wd('k2', 'hair', 0, 0.45) + 1.5), smile: ebump(t, Lt('k1') + 0.6, Lt('k1') + 0.9, k2 - 0.3, k2) });
  return { s };
}
function sizeOverlay(t) {
  const th = Wd('k2', 'hair', 0, 0.45);
  ringAt(svg, t, th + 0.2, 640, 520, 95, 'YOU', 'about 7.5 µm across', 640, 780, 'middle', Lt('k3') - 0.1);
  if (t > th + 0.6 && t < Lt('k3') - 0.1) wipeText(svg, 1430, 860, 'A HUMAN HAIR · ABOUT 75 µm', { 'font-size': 17, 'font-weight': 600, fill: C.night, 'letter-spacing': 3, 'text-anchor': 'middle' }, eo(seg(t, th + 0.6, th + 0.9)) * (1 - eio(seg(t, Lt('k3') - 0.4, Lt('k3') - 0.1))), 22);
  caps(t, [
    [Lt('k1') + 0.3, Lt('k2') - 0.1, 'FOR FIVE MINUTES, YOU ARE A', 'Red blood cell', { big: true }],
    [Wd('k2', 'survival', 0, 0.6), Lt('k3') - 0.1, 'SHOWN SIDE BY SIDE', 'at the same scale', { y: 220 }],
  ]);
}
function mapWorld(t, o = {}) { bg(); return bodyMap(svg, o); }
function loopDot(t, t0, laps, dur, col = C.coral, r = 13) {   // a dot running the circulation loop
  const u = ((seg(t, t0, t0 + dur) * laps) % 1), P = LOOP, n = P.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const x = lerp(P[i][0], P[i + 1][0], k), y = lerp(P[i][1], P[i + 1][1], k);
  el('circle', { cx: r1(x), cy: r1(y), r: r + 6, fill: C.night }); el('circle', { cx: r1(x), cy: r1(y), r, fill: col });
  return [x, y];
}
function lockMap(t) {
  mapWorld(t, { lungHi: t > Wd('k3', 'heart', 0, 0.2) });
  loopDot(t, Lt('k3'), 2, Le('k3') - Lt('k3') + 1, C.coral);
}
function lockMapOverlay(t) {
  const tk4 = Lt('k4');
  ringAt(svg, t, Wd('k3', 'heart', 0, 0.25), 960, 432, 40, 'THE HEART', 'you pass it every lap', 1300, 400, 'start', tk4 - 0.1);
  ringAt(svg, t, Wd('k4', 'destroy', 0, 0.85), 1050, 560, 52, 'THE SPLEEN', 'waiting for you', 1300, 620, 'start');
  caps(t, [
    [Lt('k3') + 0.3, tk4 - 0.1, 'YOUR ROUTE', 'heart, lungs, every organ'],
    [tk4 + 0.3, S_('lock').t1, 'IN THE END', 'this body will destroy you'],
  ]);
}

// ======================= BIRTH: the cell matures =======================
const BC = [760, 540];
function birthCell(t) {
  const tE = Wd('a4', 'eject', 0, 0.2), tM = Lt('a5'), tH = Wd('a7', 'hemoglobin', 0, 0.55);
  const P = { young: 1 - eio(seg(t, tH - 0.3, Lt('a8') + 0.4)), nuc: 1 - eio(seg(t, tE + 0.15, tE + 0.3)), mito: 1 - eio(seg(t, tM + 0.4, tM + 0.9)),
    look: [kf(t, [[Lt('a4'), 0], [tE + 0.3, 0.9], [tE + 1.4, 0.9], [tE + 1.7, 0]]), 0], wide: ebump(t, Lt('a3'), Lt('a3') + 0.2, tE - 0.1, tE + 0.1) + ebump(t, tE + 0.2, tE + 0.3, tE + 1, tE + 1.2),
    sq: 0.14 * wob(t, tE + 0.15, 18, 6), lid: blink(t, Lt('a2') + 1) + blink(t, Lt('a6') + 1.4), smile: ebump(t, Lt('a6') + 0.5, Lt('a6') + 0.8, Lt('a7') - 0.2, Lt('a7')) + ebump(t, Lt('a9'), Lt('a9') + 0.3, S_('birth').t1, S_('birth').t1 + 0.4), o2: 0, ox: 1 };
  return { x: BC[0], y: BC[1] + 6 * Math.sin(t * 1.7), s: 520, P };
}
function birthWorld(t) {
  marrow(svg, t, { avoid: [BC[0], BC[1], 300] });
  const G = birthCell(t), tE = Wd('a4', 'eject', 0, 0.2), tM = Lt('a5');
  // the ejected nucleus drifts away to the right
  if (t > tE + 0.15) { const u = eo(seg(t, tE + 0.15, tE + 1.4)); shaded(svg, 'circle', { cx: r1(BC[0] + 83 + 560 * u), cy: r1(BC[1] + 73 - 160 * u), r: 78 }, C.blue, C.blueD, 10, 10); }
  // mitochondria leave (three beans fly out)
  if (t > tM + 0.4 && t < tM + 2.5) { const u = eo(seg(t, tM + 0.4, tM + 2.2)); [[-0.24, 0.12, 30], [-0.05, 0.28, -20], [0.27, -0.12, 60]].forEach(([mx, my, ma], i) => { const x = BC[0] + mx * 520 + (mx < 0 ? -1 : 1) * 500 * u, y = BC[1] + my * 520 + (my < 0 ? -1 : 1) * 300 * u; if (x < -100 || x > W + 100) return; const Gm = g(svg, { transform: `translate(${r1(x)},${r1(y)}) rotate(${ma + 200 * u})` }); el('rect', { x: -31, y: -16, width: 62, height: 32, rx: 16, fill: C.mint }, Gm); }); }
  guide(svg, G.x, G.y, G.s, G.P);
  // the side view, for "a depression on either side"
  const sk = backE(seg(t, Lt('a8') + 0.2, Lt('a8') + 0.6), 2) * (1 - eio(seg(t, Lt('a9'), Lt('a9') + 0.3)));
  if (sk > 0.01) { const G2 = g(svg, { transform: `translate(1480,560) scale(${sk.toFixed(3)}) translate(-1480,-560)` }); el('circle', { cx: 1480, cy: 560, r: 210, fill: C.n3 }, G2); cellSide(G2, 1480, 560, 420, eio(seg(t, Lt('a8') + 0.4, Lt('a8') + 1.6))); }
  // haemoglobin close-up (a little window)
  const hk = backE(seg(t, Wd('a7', 'hemoglobin', 0, 0.55), Wd('a7', 'hemoglobin', 0, 0.55) + 0.4), 2) * (1 - eio(seg(t, Lt('a8') - 0.1, Lt('a8') + 0.2)));
  if (hk > 0.01) {
    const x = 1480, y = 520, G2 = g(svg, { transform: `translate(${x},${y}) scale(${hk.toFixed(3)}) translate(${-x},${-y})` });
    el('circle', { cx: x, cy: y, r: 230, fill: C.n3 }, G2);
    [[-55, -50, C.coral, C.coralD], [55, -50, C.coralD, mixHex(C.coralD, C.night, .3)], [-55, 55, C.coralD, mixHex(C.coralD, C.night, .3)], [55, 55, C.coral, C.coralD]].forEach(([dx, dy, c1, c2]) => { shaded(G2, 'circle', { cx: x + dx, cy: y + dy, r: 78 }, c1, c2, 8, 8); });
    for (const [dx, dy] of [[-55, -50], [55, -50], [-55, 55], [55, 55]]) iron(G2, x + dx, y + dy, 20, false);
  }
}
function birthOverlay(t) {
  const tE = Wd('a4', 'eject', 0, 0.2), tH = Wd('a7', 'hemoglobin', 0, 0.55);
  if (t > tE + 0.5 && t < Lt('a5') + 0.3) { const u = eo(seg(t, tE + 0.15, tE + 1.4)); ringAt(svg, t, tE + 1.2, BC[0] + 83 + 560 * u, BC[1] + 73 - 160 * u, 92, 'NUCLEUS', 'most of your DNA', 1560, 760, 'middle', Lt('a5') + 0.3); }
  ringAt(svg, t, tH + 0.3, 1480, 520, 240, 'HAEMOGLOBIN', 'holds oxygen on its iron', 1480, 200, 'middle', Lt('a8') - 0.1);
  ringAt(svg, t, Lt('a8') + 0.5, 1480, 560, 220, 'SEEN FROM THE SIDE', 'dipped on both sides', 1480, 200, 'middle', Lt('a9'));
  caps(t, [
    [Lt('a1') + 0.2, Lt('a2') + 0.4, 'WHERE YOU BEGIN', 'Bone marrow'],
    [Wd('a2', 'purpose', 0, 0.7), Lt('a3') + 0.4, 'ONE PURPOSE', 'carry oxygen'],
    [Lt('a5') + 0.3, Lt('a6') - 0.1, 'ALSO GONE', 'your mitochondria'],
    [Lt('a6') + 0.3, Lt('a7') - 0.1, 'MOST CELLS', 'cannot live without these'],
    [Lt('a7') + 0.4, Lt('a8') - 0.1, 'MORE ROOM FOR', 'haemoglobin'],
    [Lt('a8') + 0.4, Lt('a9') - 0.1, 'YOUR NEW SHAPE', 'a flexible disc'],
    [Lt('a9') + 0.2, S_('birth').t1 - 0.05, 'READY FOR', 'the bloodstream'],
  ]);
}

// ======================= FLOW: the bloodstream, then the right heart =======================
const VY = [330, 830];
function flowCell(t) { return { x: 700 + 20 * Math.sin(t * 1.3), y: 580 + 14 * Math.sin(t * 2.1), s: 260, P: { tail: 0.8, dir: 0, look: [kf(t, [[Lt('a11'), 0.8], [Lt('a11') + 0.4, -0.8], [Lt('a11') + 1.6, -0.8], [Lt('a11') + 2, 0.8]]), 0], wide: ebump(t, Lt('a10'), Lt('a10') + 0.2, Lt('a10') + 0.8, Lt('a10') + 1.0), smile: ebump(t, Lt('a11') + 2.2, Lt('a11') + 2.5, Lt('a12') - 0.4, Lt('a12')), lid: blink(t, Lt('a10') + 2) } }; }
function flowWorld(t) { vessel(svg, t, VY[0], VY[1], 300, { avoid: [700, 580, 180] }); const G = flowCell(t); guide(svg, G.x, G.y, G.s, G.P); }
const HC = [960, 560, 1.25];
function heartCellPos(t, side, t0, tBeat, tOut, outTo) {   // enters the upper chamber, drops to the lower one, launched on the beat
  const up = heartPt(HC[0], HC[1], HC[2], side, false), lo = heartPt(HC[0], HC[1], HC[2], side, true);
  const enter = side === 'R' ? [up[0] - 500, up[1] - 300] : [up[0] + 500, up[1] - 300];
  let x, y;
  if (t < tBeat - 0.4) { const u = eio(seg(t, t0, t0 + 1.0)), v = eio(seg(t, t0 + 1.2, tBeat - 0.5)); x = lerp(lerp(enter[0], up[0], u), lo[0], v); y = lerp(lerp(enter[1], up[1], u), lo[1], v); }
  else { const v = ei(seg(t, tBeat + 0.05, tOut)); x = lerp(lo[0], outTo[0], v); y = lerp(lo[1], outTo[1], v); }
  return [x, y];
}
function heartWorld(t, side, t0, tBeat, tOut, outTo, ox) {
  bg();
  const beat = ebump(t, tBeat, tBeat + 0.08, tBeat + 0.25, tBeat + 0.6);
  heart(svg, HC[0], HC[1], HC[2], beat, { rHi: side === 'R' && t > t0, lHi: side === 'L' && t > t0 });
  const [x, y] = heartCellPos(t, side, t0, tBeat, tOut, outTo);
  guide(svg, x, y, 140, { ox, o2: ox, tail: t > tBeat ? 1 : 0.3, dir: Math.atan2(outTo[1] - y, outTo[0] - x) * 57.3, wide: ebump(t, tBeat, tBeat + 0.1, tBeat + 0.5, tBeat + 0.8), sq: 0.15 * wob(t, tBeat, 20, 7) });
}
function flowOverlay(t) {
  caps(t, [
    [Wd('a10', 'plasma', 0, 0.85) - 0.2, Lt('a11') - 0.1, 'PLASMA', 'the liquid part of blood', { y: 220 }],
    [Wd('a11', 'millions', 0, 0.1), Lt('a12') - 0.3, 'AROUND YOU', 'millions of red cells', { y: 220 }],
  ]);
}
function rheartOverlay(t) {
  caps(t, [
    [Lt('a12') + 0.6, Lt('a14') - 0.1, 'THE RIGHT SIDE', 'oxygen-poor blood comes in'],
    [Lt('a14') + 0.1, S_('flow').t1 - 0.05, 'LAUNCHED', 'toward the lungs'],
  ]);
}

// ======================= REHOOK 1: the oxygen isn't for you =======================
function re1World(t) {
  bg();
  const R = rng(5);
  for (let i = 0; i < 14; i++) { const y = 120 + R() * 840, sp = 60 + R() * 80, x = ((R() * 2400 + t * sp) % 2400) - 240; o2mol(svg, x, y, 30 + R() * 12, t * (0.5 + R())); }
  const r = S_('re1'), P = { o2: 1, look: [kf(t, [[r.t0, 0], [Lt('r1') + 0.2, -0.8], [Lt('r1') + 0.9, -0.8], [Lt('r1') + 1.2, 0.8], [Lt('r2') + 0.6, 0.8], [Lt('r2') + 0.9, 0]]), 0], wide: ebump(t, Lt('r1'), Lt('r1') + 0.2, Lt('r2'), Lt('r2') + 0.3), lid: blink(t, Lt('r2') + 3.5) };
  el('circle', { cx: 760, cy: 540, r: 330, fill: C.n2 });
  guide(svg, 760, 540 + 6 * Math.sin(t * 1.6), 560, P);
  // the mitochondrion you no longer have, crossed
  const mk = backE(seg(t, Wd('r2', 'mitochondrial', 0, 0.7) - 0.2, Wd('r2', 'mitochondrial', 0, 0.7) + 0.2), 2) * (1 - eio(seg(t, r.t1 - 0.6, r.t1 - 0.3)));
  if (mk > 0.01) { const G = g(svg, { transform: `translate(1480,520) scale(${mk.toFixed(3)})` }); el('circle', { r: 160, fill: C.n3 }, G); el('rect', { x: -110, y: -55, width: 220, height: 110, rx: 55, fill: C.mint }, G); el('path', { d: 'M-80,0q20,-30 40,0t40,0t40,0', fill: 'none', stroke: C.mintD, 'stroke-width': 10 }, G); const xk = eio(seg(t, Wd('r2', 'mitochondrial', 0, 0.7) + 0.3, Wd('r2', 'mitochondrial', 0, 0.7) + 0.55)), a = 120 * xk; if (xk > 0) el('path', { d: `M${-a},${-a}L${a},${a}M${a},${-a}L${-a},${a}`, stroke: C.coral, 'stroke-width': 18, 'stroke-linecap': 'round' }, G); }
}
function re1Overlay(t) {
  caps(t, [
    [Lt('r1') + 0.3, Lt('r2') + 1.2, 'STRANGE BUT TRUE', 'you carry oxygen…'],
    [Lt('r2') + 1.6, S_('re1').t1, '…BUT YOUR OWN ENERGY', 'comes from sugar, without it'],
  ]);
  if (t > Wd('r2', 'mitochondrial', 0, 0.7) && t < S_('re1').t1) wipeText(svg, 1480, 760, 'NO MITOCHONDRIA', { 'font-size': 17, 'font-weight': 600, fill: C.sun, 'letter-spacing': 3, 'text-anchor': 'middle' }, eo(seg(t, Wd('r2', 'mitochondrial', 0, 0.7) + 0.3, Wd('r2', 'mitochondrial', 0, 0.7) + 0.6)) * (1 - eio(seg(t, S_('re1').t1 - 0.6, S_('re1').t1 - 0.3))), 22);
}

// ======================= LUNGS: loading oxygen =======================
function lungCell(t) {
  const s = S_('lungs'), tA = Wd('b2', 'attach', 0, 0.7), u = kf(t, [[s.t0, 0.02], [tA - 0.5, 0.42], [Le('b3') + 0.2, 0.5], [s.t1 + 0.6, 0.98]]);
  const ld = eio(seg(t, Lt('b2'), tA + 0.6));
  const [x, y] = pathAt(LUNG_PATH, u);
  return { x, y, s: 170, P: { ox: ld, o2: ld, tail: 0.5, dir: 0, look: [0.3, -0.7], smile: eio(seg(t, Lt('b3'), Lt('b3') + 0.3)), wide: ebump(t, Lt('b2'), Lt('b2') + 0.2, tA, tA + 0.3) } };
}
function lungWorld(t) {
  alveoli(svg, t);
  tube(svg, LUNG_PATH, 150, C.coralD, C.n2);
  const G = lungCell(t), tA = Wd('b2', 'attach', 0, 0.7);
  // O2 crossing from the two nearest sacs into the cell
  const u = seg(t, Lt('b2') - 0.2, tA + 0.4);
  if (u > 0 && u < 1) for (let i = 0; i < 8; i++) { const sac = SACS[i % 2 ? 2 : 1], v = clamp(u * 1.6 - i * 0.08); if (v <= 0 || v >= 1) continue; o2mol(svg, lerp(sac[0] + (i - 4) * 18, G.x, eio(v)), lerp(sac[1] + 40, G.y, eio(v)), 28, i); }
  guide(svg, G.x, G.y, G.s, G.P);
}
function lungOverlay(t) {
  ringAt(svg, t, Wd('b1', 'air', 0, 0.75), SACS[1][0], SACS[1][1], 200, 'AN AIR SAC', 'alveolus', SACS[1][0] + 260, 140, 'start', Wd('b2', 'attach', 0, 0.7));
  caps(t, [
    [Lt('b1') + 0.4, Lt('b2') - 0.1, 'THE LUNGS', 'capillaries round air sacs', { y: 1080 - 200, tagCol: C.sun }],
    [Wd('b2', 'attach', 0, 0.7), Lt('b3') - 0.1, 'OXYGEN', 'binds to your haemoglobin', { y: 880 }],
    [Lt('b3') + 0.1, S_('lungs').t1 - 0.05, 'BRIGHT RED NOW', 'fully loaded', { y: 880 }],
  ]);
}

// ======================= TO THE BRAIN: the left heart, the tree, the capillary =======================
function treeWorld(t) {
  const a = Lt('b6'), b = Lt('b7') - 0.2, z = Math.exp(Math.log(2.4) * eio(seg(t, a, b)));
  const G = g(null, { transform: camTf({ z, C: [lerp(700, 860, eio(seg(t, a, b))), 540] }) });
  inG(G, () => vesselTree(svg));
  guide(svg, 760, 560, 150, { ox: 1, o2: 1, tail: 1, dir: 0, look: [1, 0] });
}
const CAP = [470, 640];   // capillary walls (interior 170 px; the cell disc is ~250 px → it must squeeze)
function capCell(t, sec) {
  const old = sec === 'loop';
  if (!old) {
    const tS = Lt('b8'), tR = Lt('b10'), tD = Wd('b11', 'darker', 0, 0.6);
    const x = kf(t, [[Lt('b7'), 380], [tS - 0.2, 560], [tS + 1.6, 1000], [tR, 1060], [Lt('b12') + 1, 1140], [S_('brain').t1 + 0.6, 1500]]);
    const pin = eio(seg(t, tS - 0.3, tS + 0.3)), out = ox => ox;
    const dl = eio(seg(t, tR + 0.4, tD));
    return { x, y: 555, s: 300, P: { pinch: pin, bend: pin * 0.8, dir: 0, ox: 1 - dl, o2: 1 - dl * 0.75, tail: 0.4, look: [kf(t, [[tR, 1], [tR + 0.3, 0.2], [tR + 2.5, 0.2], [tR + 2.8, 1]]), kf(t, [[tR, 0], [tR + 0.3, -0.8], [tR + 1.3, -0.8], [tR + 1.6, 0.8], [tR + 2.5, 0.8], [tR + 2.8, 0]])], smile: ebump(t, Lt('b12'), Lt('b12') + 0.3, S_('brain').t1, S_('brain').t1 + 0.4), wide: ebump(t, Lt('b7'), Lt('b7') + 0.2, tS, tS + 0.3), lid: 0.3 * ebump(t, tS + 0.2, tS + 0.4, tS + 1.4, tS + 1.6) } };
  }
  const t0 = Lt('b19'), x = kf(t, [[t0 - 0.5, 360], [t0 + 1.0, 520], [t0 + 3.5, 600], [S_('loop').t1 + 0.6, 680]]);
  return { x, y: 555 + 10 * wob(t, t0 + 1, 10, 2), s: 300, P: { pinch: eio(seg(t, t0 + 0.6, t0 + 1.2)) * 0.7, bend: 0.4, age: 1, ox: 0.5, o2: 0.5, dir: 0, lid: 0.35, sq: 0.06 * Math.sin(t * 9) * seg(t, t0 + 1, t0 + 3) } };
}
function capWorld(t, sec = 'brain') {
  bg();
  // neurons outside the capillary (brain section only)
  if (sec === 'brain') { const tR = Lt('b10'), gk = eo(seg(t, tR + 0.4, Wd('b11', 'darker', 0, 0.6))); [[880, 230, 0], [1180, 250, 40], [1480, 220, -20], [1000, 880, 15], [1340, 870, 60]].forEach(([x, y, r], i) => neuron(svg, x, y, 150, r, gk)); }
  vessel(svg, t, CAP[0], CAP[1], 120, { crowd: false, out: C.night });
  const G = capCell(t, sec);
  // oxygen leaving to the neurons
  if (sec === 'brain') { const tR = Lt('b10'), u = seg(t, tR + 0.4, Wd('b11', 'darker', 0, 0.6) + 0.4); if (u > 0 && u < 1) [[880, 230], [1180, 250], [1480, 220], [1000, 880], [1340, 870]].forEach(([nx, ny], i) => { const v = clamp(u * 1.4 - i * 0.1); if (v > 0 && v < 1) o2mol(svg, lerp(G.x, nx, eio(v)), lerp(G.y, ny, eio(v)), 30, i + t); }); }
  guide(svg, G.x, G.y, G.s, G.P);
}
function capOverlay(t) {
  // size marks on the right: capillary vs you
  const k = eo(seg(t, Wd('b7', 'passage', 0, 0.4), Wd('b7', 'passage', 0, 0.4) + 0.3)) * (1 - eio(seg(t, Lt('b9') + 1.2, Lt('b9') + 1.5)));
  if (k > 0) { el('rect', { x: 1720, y: CAP[0], width: 6, height: CAP[1] - CAP[0], fill: C.sun }); wipeText(svg, 1700, CAP[0] + 100, '5 µm', { 'font-size': 32, 'font-weight': 600, fill: C.cream, 'text-anchor': 'end' }, k, 44); }
  caps(t, [
    [Lt('b6') + 0.2, Lt('b7') - 0.1, 'THE VESSELS', 'get narrower and narrower', { plate: true }],
    [Wd('b7', 'passage', 0, 0.4), Lt('b8') - 0.1, 'A CAPILLARY · ABOUT 5 µm', 'narrower than you (7.5 µm)'],
    [Lt('b8') + 0.2, Lt('b9') - 0.1, 'YOU', 'bend, twist and squeeze'],
    [Lt('b9') + 0.2, Lt('b10') - 0.1, 'THE TRICK', 'a flexible membrane'],
    [Lt('b10') + 0.2, Lt('b11') - 0.1, 'BRAIN CELLS', 'always using oxygen'],
    [Lt('b11') + 0.2, Lt('b12') - 0.1, 'OXYGEN-POOR', 'a darker red'],
    [Lt('b12') + 0.1, S_('brain').t1 - 0.05, 'DONE', 'delivery complete'],
  ]);
}
function lheartOverlay(t) {
  caps(t, [
    [Lt('b4') + 0.3, Lt('b5') - 0.2, 'THE LEFT SIDE', 'into the aorta'],
    [Lt('b5') + 0.1, Lt('b6') - 0.1, 'THIS TIME', 'toward the brain'],
  ]);
}

// ======================= LOOP: days pass, you age =======================
const PORT = [1440, 420, 250];
function loopWorld(t) {
  bg();
  const G = g(null, { transform: 'translate(-380,0)' });
  inG(G, () => { bodyMap(svg, {}); const s = S_('loop'), laps = 2 + 6 * seg(t, Lt('b15'), Lt('b18')), u = seg(t, Lt('b14'), Lt('b18')); loopDot(t, Lt('b14'), 9, Lt('b18') - Lt('b14'), u > 0 && (u * 9) % 1 < 0.5 ? C.coral : RED_DARK(), 14); void laps; });
  // porthole: what your human does meanwhile
  const pk = eo(seg(t, Lt('b16') - 0.2, Lt('b16') + 0.3)) * (1 - eio(seg(t, Lt('b17') + 1.2, Lt('b17') + 1.6)));
  if (pk > 0) {
    const [cx, cy, R0] = PORT, R = R0 * pk; halo(svg, cx, cy, R + 14, R + 30);
    const cl = circleClip(svg, cx, cy, R), tw = [Wd('b16', 'runs', 0, 0.2), Wd('b16', 'sleep', 0, 0.5), Wd('b16', 'laugh', 0, 0.8)];
    const kind = t < tw[1] - 0.3 ? 'run' : t < tw[2] - 0.4 ? 'sleep' : 'laugh';
    vignette(cl, kind, cx, cy, R0, t);
    el('circle', { cx, cy, r: r1(R), fill: 'none', stroke: C.cream, 'stroke-width': 10 });
  }
}
function loopOverlay(t) {
  const dk = eo(seg(t, Lt('b15'), Lt('b15') + 0.4)) * (1 - eio(seg(t, S_('re2').t1 - 0.4, S_('re2').t1)));
  caps(t, [
    [Lt('b13') + 0.1, Lt('b14') - 0.1, 'NO TIME', 'to rest'],
    [Lt('b14') + 0.3, Lt('b15') - 0.1, 'ONE LAP', 'about a minute'],
    [Lt('b17') + 0.1, Lt('b18') - 0.2, 'YOUR HUMAN', 'never notices'],
  ]);
  return dk;
}
function ageWorld(t) {   // b18: close on the cell as it wears out
  bg(); vessel(svg, t, VY[0], VY[1], 160, { avoid: [760, 580, 200], ox: 0.6 });
  guide(svg, 760, 580, 300, { age: eio(seg(t, Lt('b18'), Lt('b18') + 2.5)), ox: 0.6, o2: 0.5, lid: 0.3 * seg(t, Lt('b18'), Lt('b18') + 2), tail: 0.4 });
}
function ageOverlay(t) {
  caps(t, [
    [Lt('b18') + 0.4, Lt('b19') - 0.1, 'EVERY LAP', 'you get a little older', { y: 210 }],
    [Lt('b19') + 0.3, S_('loop').t1 - 0.05, 'A WORN MEMBRANE', 'squeezing gets harder', { y: 210 }],
  ]);
}

// ======================= REHOOK 2 + SPLEEN =======================
function re2World(t) {
  bg();
  const sk = eo(seg(t, Lt('s3'), Lt('s3') + 0.8));
  if (sk > 0) {   // the spleen slides in from the right
    const x = lerp(W + 400, 1450, sk), G = g(svg, { transform: `translate(${r1(x)},540) rotate(-20)` });
    halo(G, 0, 0, 330, 380);
    shaded(G, 'path', { d: 'M-200,-260C60,-330 300,-180 280,60C260,280 40,330 -140,250C-60,120 -60,-60 -200,-260Z' }, C.coralD, mixHex(C.coralD, C.night, .35), 18, 16);
  }
  guide(svg, lerp(760, 640, sk), 540, 420, { age: 1, ox: 0.5, o2: 0.4, look: [kf(t, [[Lt('s3'), 0], [Lt('s3') + 0.4, 1]]), 0], wide: ebump(t, Lt('s3') + 0.3, Lt('s3') + 0.5, S_('re2').t1, S_('re2').t1 + 0.3), lid: 0.25 + blink(t, Lt('s1') + 1.4) * 0.6 });
}
function re2Overlay(t) {
  ringAt(svg, t, Lt('s3') + 0.9, 1450, 540, 330, 'THE SPLEEN', 'waiting', 1450, 110, 'middle');
  caps(t, [
    [Lt('s1') + 0.2, Lt('s2') - 0.1, 'MONTHS', 'of keeping this human alive'],
    [Lt('s2') + 0.2, Lt('s3') + 0.6, 'NOW', 'you are the problem'],
  ]);
}
const SX = 1180, SLOT = 560;   // the wall and the slit we try
function healthyCells(t, t0) {   // bright cells passing through the slits, squeezing as they cross the wall
  for (let i = 0; i < 10; i++) {
    const y = SLITS[i % 5], ph = hash1(i * 3.7) * 5, x = ((t - t0) * 260 + ph * 300 + i * 220) % 1800 - 200;
    if (y === SLOT && x < SX + 120) continue;
    const d = Math.abs(x - SX), pin = clamp(1 - d / 90);
    const G = g(svg, { transform: `translate(${r1(x)},${y}) scale(${(1 + 0.3 * pin).toFixed(3)},${(1 - 0.6 * pin).toFixed(3)})` });
    rbc(G, 0, 0, 52, 0.2, 1);
  }
}
function spleenCell(t) {
  const tT = Lt('c4'), tS = Lt('c6'), tEng = Wd('c9', 'engulfs', 0, 0.6);
  const x = kf(t, [[S_('spleen').t0, 300], [tT, 700], [tT + 1.2, SX - 160], [tS, SX - 140]]) + 10 * wob(t, Lt('c5') + 0.6, 14, 2) - 14 * ebump(t, tS, tS + 0.1, tS + 0.2, tS + 0.5);
  return { x, y: SLOT, s: 260, P: { age: 1, ox: 0.5, o2: 0.4, pinch: 0.45 * eio(seg(t, tT + 0.6, tT + 1.2)), bend: 0.3, dir: 0, look: [kf(t, [[Lt('c7'), 0.8], [Lt('c7') + 0.4, -1]]), 0], wide: ebump(t, tS, tS + 0.2, Lt('c8') + 0.5, Lt('c8') + 0.8) + ebump(t, Lt('c8'), Lt('c8') + 0.2, tEng, tEng + 0.2), lid: eio(seg(t, Lt('c10'), Lt('c10') + 1.5)), sq: 0.08 * wob(t, tS, 18, 5) } };
}
function spleenWorld(t) {
  spleenWall(svg, SX);
  healthyCells(t, S_('spleen').t0);
  const G = spleenCell(t), tEng = Wd('c9', 'engulfs', 0, 0.6);
  const mx = kf(t, [[Lt('c7') - 0.3, -300], [Lt('c8'), 340], [tEng - 0.3, 600], [tEng + 0.5, G.x - 30]]), my = SLOT + 20;
  if (t < tEng + 0.35) guide(svg, G.x, G.y, G.s, G.P);
  if (t > Lt('c7') - 0.4) {
    macrophage(svg, mx, my, 300, t, ebump(t, tEng - 0.6, tEng - 0.2, tEng + 0.1, tEng + 0.5), t < tEng + 0.3);
    if (t >= tEng + 0.35) {   // inside: the cell in a bubble
      el('circle', { cx: r1(mx + 20), cy: r1(my), r: 130, fill: mixHex(C.blue, C.cream, .35) });
      guide(svg, mx + 20, my, 190, G.P);
    }
  }
}
function spleenOverlay(t) {
  ringAt(svg, t, Wd('c7', 'macrophage', 0, 0.7) - 0.4, kf(t, [[Lt('c7') - 0.3, -300], [Lt('c8'), 340]]), SLOT + 20, 320, 'MACROPHAGE', 'an immune cell that cleans up', 380, 1000 - 90, 'middle', Lt('c8') + 0.2);
  caps(t, [
    [Lt('c1') + 0.2, Lt('c2') + 0.6, 'THE SPLEEN', 'an inspection system'],
    [Lt('c3') + 0.2, Lt('c4') - 0.1, 'HEALTHY CELLS', 'bend and pass the slits'],
    [Lt('c5') + 0.2, Lt('c6') - 0.1, 'AN AGEING MEMBRANE', 'too stiff to fit'],
    [Lt('c6') + 0.1, Lt('c7') - 0.2, 'YOU ARE', 'Trapped', { big: true }],
    [Wd('c10', '120', 0, 0.2), S_('spleen').t1 - 0.05, 'AFTER ABOUT', '120 days', { big: true }],
  ]);
}

// ======================= IRON: what survives =======================
const PH = [960, 520, 330];   // the bubble inside the macrophage
function ironWorld(t) {
  bg(svg, C.blue);
  el('circle', { cx: PH[0], cy: PH[1], r: PH[2] + 30, fill: C.blueD });
  el('circle', { cx: PH[0], cy: PH[1], r: PH[2], fill: mixHex(C.blue, C.cream, .35) });
  const tB = Wd('c12', 'broken', 0, 0.6), bk = eio(seg(t, tB, tB + 1.0)), tOut = Lt('c13');
  // four haemoglobin molecules breaking apart; iron (Fe) freed, then carried out
  [[-140, -110], [150, -100], [-130, 140], [140, 130]].forEach(([dx, dy], i) => {
    const cx = PH[0] + dx, cy = PH[1] + dy;
    [[-26, -24], [26, -24], [-26, 26], [26, 26]].forEach(([ex, ey], j) => { const fly = 1 + 1.6 * bk; if (bk < 0.95) shaded(svg, 'circle', { cx: r1(cx + ex * fly), cy: r1(cy + ey * fly), r: r1(36 * (1 - bk * 0.6)) }, C.coralD, mixHex(C.coralD, C.night, .3), 4, 4); });
    const ok = eio(seg(t, tOut + 0.2 + i * 0.15, tOut + 1.6 + i * 0.15)), x = lerp(cx, W + 200, ok), y = lerp(cy, PH[1] - 300 + i * 80, ok);
    if (ok > 0.05) carrier(svg, x - 30, y, 40);
    iron(svg, x, y, 26 + 6 * ebump(t, tB + 0.4, tB + 0.6, tB + 1, tB + 1.4));
  });
}
function ironOverlay(t) {
  caps(t, [
    [Lt('c11') + 0.2, Lt('c12') - 0.1, 'NOT EVERYTHING', 'is destroyed'],
    [Lt('c12') + 0.3, Lt('c13') - 0.1, 'HAEMOGLOBIN', 'broken down'],
    [Lt('c13') + 0.2, Lt('c14') - 0.2, 'IRON (Fe)', 'recovered, carried in the blood'],
  ]);
}
function ironMap(t) {
  mapWorld(t, { boneHi: true, spleenHi: true });
  const u = eio(seg(t, Lt('c14') + 0.2, Le('c14') + 0.4)), x = lerp(1050, 1025, u), y = lerp(560, 780, u);
  iron(svg, x, y, 16, false);
}
function ironMapOverlay(t) { caps(t, [[Lt('c14') + 0.3, S_('iron').t0 + 99, 'BACK TO', 'the bone marrow']].map(c => (c[1] = Lt('c15') - 0.1, c))); }
function rebirthWorld(t) {
  const tI = Lt('c15'), tN = Lt('c18');
  marrow(svg, t, { avoid: [BC[0], BC[1], 300] });
  const m = eio(seg(t, tN, tN + 1.2));
  guide(svg, BC[0], BC[1], 520, { young: 1 - m, nuc: 1 - m, mito: 1 - m, lid: 1 - eio(seg(t, Lt('c17') + 0.5, Lt('c17') + 1.0)), smile: eio(seg(t, tN + 0.6, tN + 1.0)), sq: 0.1 * wob(t, tN, 16, 6), ox: 1 });
  // iron arriving and sinking into the new cell
  for (let i = 0; i < 4; i++) { const u = eio(seg(t, tI + 0.4 + i * 0.3, Lt('c16') + 0.6 + i * 0.3)); if (u >= 1) continue; iron(svg, lerp(W + 100, BC[0] + (i - 1.5) * 60, u), lerp(200 + i * 60, BC[1] - 40 + (i % 2) * 70, u), 24); }
}
function rebirthOverlay(t) {
  caps(t, [
    [Lt('c15') + 0.2, Lt('c16') + 0.1, 'A NEW CELL', 'forming in the marrow'],
    [Lt('c16') + 0.6, Lt('c17') - 0.1, 'IT NEEDS IRON', 'for its haemoglobin'],
    [Lt('c17') + 0.4, Lt('c18') - 0.1, 'PART OF YOU', 'becomes part of it'],
  ]);
}
function launchOverlay(t) { caps(t, [[Lt('c20') + 0.1, S_('iron').t1 - 0.05, 'THE JOURNEY', 'begins again']]); }

// ======================= CLOSE =======================
function closeWorld(t) {
  const s = S_('close');
  vessel(svg, t, VY[0], VY[1], 200, { crowd: true });
  // new (mint-tagged) cells come in from the left; old dark ones peel off to the right
  const nk = seg(t, Lt('y2'), Lt('y2') + 3), ok = seg(t, Lt('y3'), Lt('y3') + 3);
  if (nk > 0 && nk < 1) for (let i = 0; i < 3; i++) { const x = lerp(-150, 900, nk) - i * 180, y = 470 + i * 120; rbc(svg, x, y, 52, 0.3 + i, 1); el('circle', { cx: r1(x), cy: r1(y - 70), r: 12, fill: C.mint }); }
  if (ok > 0 && ok < 1) for (let i = 0; i < 3; i++) { const x = lerp(1000, 2100, ok) + i * 180, y = 470 + i * 120; rbc(svg, x, y, 52, 0.3 + i, 0); }
}
function closeOverlay(t) {
  const s = S_('close'), n = Math.round(2.4e6 * t / 1e6) * 1e6;   // about 2.4 million new red cells a second (adult average)
  const k = eo(seg(t, Lt('y1') + 0.3, Lt('y1') + 0.7)) * (1 - eio(seg(t, Lt('y2') + 1.4, Lt('y2') + 1.8)));
  if (k > 0) { el('rect', { x: 90, y: 60, width: 860, height: 220, rx: 22, fill: C.night }); wipeText(svg, CX, 120, 'NEW RED BLOOD CELLS MADE IN YOU SINCE THIS VIDEO STARTED', { 'font-size': 16, 'font-weight': 600, fill: C.sun, 'letter-spacing': 2.5, 'data-noread': 1 }, k, 22); wipeText(svg, CX, 230, n.toLocaleString('en-US'), { 'font-size': 92, 'font-weight': 700, fill: C.cream, 'data-noread': 1 }, k, 100); }
  caps(t, [
    [Lt('y2') + 2.0, Lt('y4') - 0.1, 'RIGHT NOW', 'some begin, some finish', { y: 200 }],
  ]);
}
function closeMapOverlay(t) { caps(t, [[Lt('y4') + 0.6, S_('close').t1 - 0.05, 'ALL YOUR LIFE', 'inside you']]); }

// ======================= CTA =======================
const CTA = [{ x: 480, y: 400, nm: 'A virus' }, { x: 960, y: 360, nm: 'A water molecule' }, { x: 1440, y: 400, nm: 'A lightning bolt' }];
function ctaWorld(t) {
  bg(); starField(svg, 51, 90);
  const tw = [Wd('z1', 'virus', 0, 0.6), Wd('z1', 'water', 0, 0.75), Wd('z1', 'lightning', 0, 0.9)], out = Le('z3') + 0.6;
  CTA.forEach((c, i) => {
    const k = backE(seg(t, tw[i] - 0.1, tw[i] + 0.3), 2) * (1 - eio(seg(t, out + i * 0.08, out + 0.4 + i * 0.08)));
    if (k <= 0.01) return;
    const G = g(svg, { transform: `translate(${c.x},${c.y}) scale(${k.toFixed(3)}) translate(${-c.x},${-c.y})` });
    halo(G, c.x, c.y, 130, 160);
    if (i === 0) virus(G, c.x, c.y, 70); else if (i === 1) waterMol(G, c.x, c.y, 150); else bolt(G, c.x, c.y, 180);
    ringAt(svg, t, tw[i] + 0.1, c.x, c.y, 120, String(i + 1), c.nm, c.x, c.y + 230, 'middle', out);
  });
}
function ctaOverlay(t) {
  const out = Le('z3') + 0.6, tw = [Wd('z1', 'virus', 0, 0.6), Wd('z1', 'water', 0, 0.75), Wd('z1', 'lightning', 0, 0.9)];
  const sh = eio(seg(t, out + 0.9, out + 2.2)), x = 960, y = lerp(820, 560, sh), s = lerp(170, 12, sh);
  bubble(svg, x + 160, y - 110, 110, backE(seg(t, Lt('z2') + 0.1, Lt('z2') + 0.4), 2) * (1 - eio(seg(t, Le('z3') + 0.5, Le('z3') + 0.8))));
  for (let i = 0; i < 9; i++) { const u = seg(t, out + i * 0.16, out + i * 0.16 + 0.9); if (u > 0 && u < 1) el('circle', { cx: 960, cy: 560, r: r1(20 + 1300 * ei(u)), fill: 'none', stroke: C.sun, 'stroke-width': r1(6 * (1 - u) + 2) }); }
  const lx = kf(t, [[tw[0], 0], [tw[0] + 0.2, -0.9], [tw[1], -0.9], [tw[1] + 0.2, 0], [tw[2], 0], [tw[2] + 0.2, 0.9], [Lt('z2'), 0.9], [Lt('z2') + 0.2, 0]]);
  guide(svg, x, y, s, { look: [lx, -0.6 * (1 - eio(seg(t, Lt('z2'), Lt('z2') + 0.2)))], smile: eio(seg(t, Lt('z3'), Lt('z3') + 0.2)), lid: blink(t, Lt('z3') + 1.0) });
}

// ======================= the film =======================
function eAt(t) {
  const S = TLN.S;
  if (!SH.eKeys) SH.eKeys = [[S.hook.t0, -4.1], [Lt('k2') - 0.2, -4.1], [Lt('k3') - 0.2, -3.9], [Lt('k3') + 1.0, 0.2], [S.birth.t0, 0.2], [S.birth.t0 + 1.4, -4.2], [S.flow.t0, -4.2], [S.flow.t0 + 0.5, -3.4], [Lt('a12') - 0.2, -3.4], [Lt('a12') + 0.6, -1.0], [S.re1.t0, -1.0], [S.re1.t0 + 0.6, -4.6],
    [S.lungs.t0, -4.6], [S.lungs.t0 + 0.6, -3.5], [S.brain.t0, -3.5], [S.brain.t0 + 0.6, -1.0], [Lt('b5') - 0.2, -1.0], [Lt('b5') + 0.6, 0.2], [Lt('b6') - 0.2, 0.2], [Lt('b6') + 0.4, -2.0], [Lt('b7') - 0.2, -4.4], [S.loop.t0, -4.4], [S.loop.t0 + 0.6, 0.2], [Lt('b18') - 0.4, 0.2], [Lt('b18') + 0.4, -4.4],
    [S.spleen.t0, -4.4], [S.spleen.t0 + 1, -4.0], [S.iron.t0, -4.0], [S.iron.t0 + 1, -8.0], [Lt('c14') - 0.2, -8.0], [Lt('c14') + 0.4, 0.2], [Lt('c15') - 0.2, 0.2], [Lt('c15') + 0.4, -4.2], [S.close.t0, -4.2], [S.close.t0 + 0.6, -3.4], [Lt('y4'), -3.4], [Lt('y4') + 1.2, 0.2]];
  return kf(t, SH.eKeys);
}
const SH = {};
function film(t) {
  const S = TLN.S, root = g();
  let plate = false, inst = true, days = 0;
  if (t < S.lock.t0) { inG(pushG(root, t, 0, S.lock.t0), () => hookWorld(t)); inG(root, () => hookOverlay(t)); }
  else if (t < S.birth.t0) {
    const kp = 1 - seg(t, Lt('k3') - 0.2, Lt('k3') + 1.0);   // pull back from the cell + hair to the whole body
    if (t < Lt('k3') - 0.2) inG(root, () => { sizeWorld(t); sizeOverlay(t); });
    else if (kp > 0) nest(root, eio(kp), [1120, 400], 10, () => lockMap(t), () => sizeWorld(Lt('k3') - 0.2));
    else inG(root, () => { lockMap(t); lockMapOverlay(t); });
    if (t > Lt('k3') - 0.2) inG(root, () => lockMapOverlay(t));
  } else if (t < S.flow.t0) {
    const kd = seg(t, S.birth.t0, S.birth.t0 + 1.4);
    if (kd < 1) nest(root, eio(kd), [1025, 780], 26, () => lockMap(S.birth.t0), () => birthWorld(t), C.n2);
    else inG(root, () => birthWorld(t));
    inG(root, () => birthOverlay(t));
  } else if (t < S.re1.t0) {
    const tH = Lt('a12') - 0.3, launchTo = [-200, -200];
    const H = () => heartWorld(t, 'R', Lt('a12'), Wd('a13', 'contract', 0, 0.7), Lt('a14') + 0.9, heartPt(HC[0], HC[1], HC[2], 'R', false).map((v, i) => i ? v - 500 : v - 500), 0);
    if (t < S.flow.t0 + 0.8) slide(root, t, S.flow.t0 - 0.2, 0.8, () => birthWorld(t), () => flowWorld(t));
    else slide(root, t, tH, 0.8, () => flowWorld(t), H);
    inG(root, () => { if (t < tH + 0.4) flowOverlay(t); else rheartOverlay(t); });
    void launchTo;
  } else if (t < S.lungs.t0) {
    slide(root, t, S.re1.t0 - 0.1, 0.7, () => heartWorld(t, 'R', Lt('a12'), Wd('a13', 'contract', 0, 0.7), Lt('a14') + 0.9, [HC[0] - 660, HC[1] - 640], 0), () => re1World(t));
    inG(root, () => re1Overlay(t));
  } else if (t < S.brain.t0) {
    slide(root, t, S.lungs.t0 - 0.1, 0.8, () => re1World(t), () => lungWorld(t));
    inG(root, () => lungOverlay(t));
  } else if (t < S.loop.t0) {
    const tB = Wd('b4', 'contraction', 0, 0.6), LH = () => heartWorld(t, 'L', Lt('b4'), tB, Lt('b5') - 0.2, [HC[0] + 250, HC[1] - 900], 1);
    if (t < Lt('b5') - 0.3) slide(root, t, S.brain.t0 - 0.1, 0.8, () => lungWorld(t), LH);
    else if (t < Lt('b6') - 0.3) slide(root, t, Lt('b5') - 0.3, 0.7, LH, () => { mapWorld(t, { brainHi: true }); const u = eio(seg(t, Lt('b5'), Le('b5') + 0.3)); el('circle', { cx: 960, cy: r1(lerp(432, 150, u)), r: 14, fill: C.coral }); });
    else if (t < Lt('b7') - 0.3) slide(root, t, Lt('b6') - 0.3, 0.7, () => mapWorld(t, { brainHi: true }), () => treeWorld(t));
    else slide(root, t, Lt('b7') - 0.3, 0.7, () => treeWorld(t), () => capWorld(t));
    inG(root, () => { if (t < Lt('b6')) lheartOverlay(t); else capOverlay(t); });
  } else if (t < S.re2.t0) {
    if (t < Lt('b18') - 0.3) slide(root, t, S.loop.t0 - 0.1, 0.7, () => capWorld(t), () => loopWorld(t));
    else if (t < Lt('b19') - 0.3) slide(root, t, Lt('b18') - 0.3, 0.7, () => loopWorld(t), () => ageWorld(t));
    else slide(root, t, Lt('b19') - 0.3, 0.7, () => ageWorld(t), () => capWorld(t, 'loop'));
    inG(root, () => { if (t < Lt('b18') - 0.3) days = loopOverlay(t); else { days = 1; ageOverlay(t); } });
    plate = true;
  } else if (t < S.spleen.t0) {
    slide(root, t, S.re2.t0 - 0.1, 0.7, () => capWorld(t, 'loop'), () => re2World(t));
    inG(root, () => re2Overlay(t)); days = 1;
  } else if (t < S.iron.t0) {
    const kd = seg(t, S.spleen.t0, S.spleen.t0 + 1.4);
    if (kd < 1) nest(root, eio(kd), [1450, 540], 40, () => re2World(S.spleen.t0), () => spleenWorld(t), C.n2);
    else inG(root, () => spleenWorld(t));
    inG(root, () => spleenOverlay(t)); days = 1 - eio(seg(t, S.spleen.t1 - 0.6, S.spleen.t1 - 0.2));
  } else if (t < S.close.t0) {
    const tM = Lt('c14') - 0.3, tR = Lt('c15') - 0.3, tL = Lt('c19') - 0.3;
    if (t < tM) { const kd = seg(t, S.iron.t0, S.iron.t0 + 1.2); if (kd < 1) nest(root, eio(kd), [960, 560], 30, () => spleenWorld(S.iron.t0), () => ironWorld(t), C.blue); else inG(root, () => ironWorld(t)); inG(root, () => ironOverlay(t)); }
    else if (t < tR) { slide(root, t, tM, 0.7, () => ironWorld(t), () => ironMap(t)); inG(root, () => ironMapOverlay(t)); }
    else if (t < tL) { slide(root, t, tR, 0.7, () => ironMap(t), () => rebirthWorld(t)); inG(root, () => rebirthOverlay(t)); }
    else {
      const tB = Wd('c19', 'contracts', 0, 0.7);
      if (t < Lt('c20') - 0.2) slide(root, t, tL, 0.6, () => rebirthWorld(t), () => heartWorld(t, 'L', tL, tB, Lt('c20') + 0.6, [HC[0] + 250, HC[1] - 900], 1));
      else slide(root, t, Lt('c20') - 0.2, 0.6, () => heartWorld(t, 'L', tL, tB, Lt('c20') + 0.6, [HC[0] + 250, HC[1] - 900], 1), () => flowWorld(t));
      inG(root, () => launchOverlay(t));
    }
  } else if (t < S.cta.t0) {
    const tP = Lt('y4'), kp = 1 - seg(t, tP, tP + 1.6);
    if (t < tP) { inG(root, () => closeWorld(t)); inG(root, () => closeOverlay(t)); }
    else if (kp > 0) nest(root, eio(kp), [1120, 420], 10, () => { mapWorld(t, { lungHi: true, brainHi: true }); loopDot(t, tP, 3, 6); }, () => closeWorld(t));
    else inG(root, () => { mapWorld(t, { lungHi: true, brainHi: true }); loopDot(t, tP, 3, 6); });
    if (t >= tP) inG(root, () => closeMapOverlay(t));
    plate = true;
  } else { inG(root, () => { ctaWorld(t); ctaOverlay(t); }); inst = false; }
  if (days > 0) yearsReadout(root, t, dayOf(t), days);
  if (inst) instrument(root, t, eAt(t), { plate: true });
  subtitles(root, t, true);
}

// ---------- sound events and the score grid ----------
function filmEvents() {
  const S = TLN.S, ev = [], E = (t, type, o = {}) => { if (t >= 0 && t < TLN.DUR) ev.push({ t: +t.toFixed(4), type, ...o }); };
  E(Wd('h1', 'born', 0, 0.5), 'birth');
  ['brain', 'heart', 'DNA'].forEach((w, i) => E(Wd('h2', w, 0, 0.3 + 0.25 * i) + 0.15, 'cross', { i }));
  E(Lt('h3'), 'ticks', { d: 0.6 }); E(Lt('h4'), 'whoosh', { d: 0.8 });
  E(Wd('k2', 'hair', 0, 0.45) - 0.4, 'push', { d: 0.8 }); E(Wd('k2', 'hair', 0, 0.45) + 0.2, 'lock');
  E(Lt('k3') - 0.2, 'pull', { d: 1.2 }); E(Lt('k3'), 'dots', { d: Le('k3') - Lt('k3'), n: 16 }); E(Wd('k3', 'heart', 0, 0.25), 'lock'); E(Wd('k4', 'destroy', 0, 0.85), 'lock', { dark: 1 });
  E(S.birth.t0, 'dive', { d: 1.4 });
  E(Wd('a4', 'eject', 0, 0.2) + 0.15, 'pop'); E(Lt('a5') + 0.4, 'whoosh', { d: 0.6 }); E(Wd('a7', 'hemoglobin', 0, 0.55), 'fill', { d: 1.2 }); E(Lt('a8') + 0.2, 'morph', { d: 1.4 }); E(Lt('a8') + 0.5, 'lock');
  E(S.flow.t0 - 0.2, 'slide', { d: 0.8 }); E(S.flow.t0 + 0.4, 'stream', { d: Lt('a12') - S.flow.t0 });
  E(Lt('a12') - 0.3, 'slide', { d: 0.8 }); E(Wd('a13', 'contract', 0, 0.7), 'beat'); E(Wd('a13', 'contract', 0, 0.7) + 0.05, 'zip');
  E(S.re1.t0 - 0.1, 'slide', { d: 0.7 }); E(S.re1.t0 + 0.6, 'silence', { d: 1.0, kind: 'near' }); E(Wd('r2', 'mitochondrial', 0, 0.7) + 0.3, 'cross');
  E(S.lungs.t0 - 0.1, 'slide', { d: 0.8 }); E(Wd('b1', 'air', 0, 0.75), 'lock'); E(Lt('b2'), 'load', { d: Wd('b2', 'attach', 0, 0.7) + 0.6 - Lt('b2') }); E(Lt('b3'), 'full');
  E(S.brain.t0 - 0.1, 'slide', { d: 0.8 }); E(Wd('b4', 'contraction', 0, 0.6), 'beat'); E(Lt('b5') - 0.3, 'slide', { d: 0.7 }); E(Lt('b6') - 0.3, 'slide', { d: 0.7 }); E(Lt('b6'), 'push', { d: Lt('b7') - Lt('b6') });
  E(Lt('b7') - 0.3, 'slide', { d: 0.7 }); E(Lt('b8') - 0.2, 'squeeze', { d: 1.6 }); E(Lt('b10') + 0.4, 'unload', { d: Wd('b11', 'darker', 0, 0.6) - Lt('b10') }); E(Lt('b12'), 'full');
  E(S.loop.t0 - 0.1, 'slide', { d: 0.7 }); E(Lt('b14'), 'laps', { d: Lt('b18') - Lt('b14') }); E(Lt('b15'), 'count', { d: S.loop.t1 - Lt('b15') });
  E(Lt('b16') - 0.2, 'iris'); E(Wd('b16', 'runs', 0, 0.2), 'steps', { d: 1.6 }); E(Wd('b16', 'sleep', 0, 0.5), 'snore'); E(Wd('b16', 'laugh', 0, 0.8), 'giggle'); E(Lt('b17') + 1.2, 'iris', { close: 1 });
  E(Lt('b18') - 0.3, 'slide', { d: 0.7 }); E(Lt('b18') + 0.3, 'creak', { d: 2.0 }); E(Lt('b19') - 0.3, 'slide', { d: 0.7 }); E(Lt('b19') + 1.0, 'squeeze', { d: 2.4, old: 1 });
  E(S.re2.t0 - 0.1, 'slide', { d: 0.7 }); E(S.re2.t0 + 0.6, 'silence', { d: 0.9, kind: 'near' }); E(Lt('s3'), 'whoosh', { d: 0.8 }); E(Lt('s3') + 0.9, 'lock', { dark: 1 });
  E(S.spleen.t0, 'dive', { d: 1.4 }); E(Lt('c4') + 0.6, 'squeeze', { d: 1.0, old: 1 }); E(Lt('c6'), 'stuck'); E(Wd('c7', 'macrophage', 0, 0.7) - 0.4, 'lock', { dark: 1 }); E(Lt('c7') - 0.3, 'ooze', { d: 2.5 });
  E(Wd('c9', 'engulfs', 0, 0.6) - 0.4, 'silence', { d: 0.35, kind: 'near' }); E(Wd('c9', 'engulfs', 0, 0.6), 'gulp'); E(Wd('c10', '120', 0, 0.2), 'end');
  E(S.iron.t0, 'dive', { d: 1.2 }); E(Wd('c12', 'broken', 0, 0.6), 'break'); E(Lt('c13') + 0.2, 'ironping', { d: 1.2 });
  E(Lt('c14') - 0.3, 'slide', { d: 0.7 }); E(Lt('c15') - 0.3, 'slide', { d: 0.7 }); E(Lt('c16') + 0.6, 'ironping', { d: 1.0 }); E(Lt('c18'), 'birth');
  E(Lt('c19') - 0.3, 'slide', { d: 0.6 }); E(Wd('c19', 'contracts', 0, 0.7), 'beat'); E(Lt('c20') - 0.2, 'slide', { d: 0.6 }); E(Lt('c20'), 'zip');
  E(Lt('y1') + 0.3, 'count', { d: Lt('y2') + 1.4 - Lt('y1') }); E(Lt('y4'), 'pull', { d: 1.6 });
  [Wd('z1', 'virus', 0, 0.6), Wd('z1', 'water', 0, 0.75), Wd('z1', 'lightning', 0, 0.9)].forEach((tw, i) => E(tw + 0.1, 'lock', { i }));
  E(Lt('z2') + 0.1, 'pop'); E(Le('z3') + 0.6, 'rings', { d: 2.2 });
  for (const v of TLN.vo) E(v.t, 'vo', { id: v.id, d: v.d });
  return ev.sort((a, b) => a.t - b.t);
}
function timelineJSON() {
  const S = TLN.S;
  return { bpm: BPM, dur: TLN.DUR, secs: Object.fromEntries(Object.keys(S).map(k => [k, [S[k].t0, S[k].t1]])),
    K: { born: Wd('h1', 'born', 0, 0.5), eject: Wd('a4', 'eject', 0, 0.2) + 0.15, heart1: Wd('a13', 'contract', 0, 0.7), full: Lt('b3'), heart2: Wd('b4', 'contraction', 0, 0.6), squeeze: Lt('b8'), delivered: Lt('b12'), trapped: Lt('c6'), engulf: Wd('c9', 'engulfs', 0, 0.6), end: Wd('c10', '120', 0, 0.2), newcell: Lt('c18'), heart3: Wd('c19', 'contracts', 0, 0.7), mapPull: Lt('y4'), rings: Le('z3') + 0.6 },
    vo: TLN.vo.map(v => ({ id: v.id, t: v.t, d: v.d })) };
}
