// thumb.js: the thumbnail (?f=thumb), 1920×1080, exported at 1280×720. Text: "POV: You're a Red Blood Cell" only.
function thumb() {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: C.night });
  // a vessel running across the right half, crowded with cells; our cell big in front
  const G = g(null, { transform: 'translate(900,0)' });
  inG(G, () => vessel(svg, 3, 250, 900, 0, { avoid: [560, 560, 300] }));
  el('rect', { x: 0, y: 0, width: 960, height: H, fill: C.night });
  el('rect', { x: 940, y: 0, width: 22, height: H, fill: C.sun });
  guide(svg, 1460, 560, 520, { ox: 1, o2: 0.6, look: [-0.4, 0.1], wide: 0.5, smile: 0.4 });
  // text, left
  text(svg, 110, 330, 'POV:', { 'font-size': 150, 'font-weight': 700, fill: C.sun, 'data-noread': 1 });
  text(svg, 110, 520, 'You\'re a', { 'font-size': 150, 'font-weight': 700, fill: C.cream, 'letter-spacing': -3, 'data-noread': 1 });
  text(svg, 110, 700, 'Red Blood', { 'font-size': 150, 'font-weight': 700, fill: C.coral, 'letter-spacing': -3, 'data-noread': 1 });
  text(svg, 110, 880, 'Cell', { 'font-size': 150, 'font-weight': 700, fill: C.coral, 'letter-spacing': -3, 'data-noread': 1 });
  el('rect', { x: 116, y: 920, width: 330, height: 16, rx: 8, fill: C.sun });
}
