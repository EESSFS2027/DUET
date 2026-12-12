// sheet.js: the cell's model sheet (?f=sheet)
function sheet() {
  el('rect', { x: 0, y: 0, width: W, height: H, fill: C.night });
  const row = [
    ['oxygen-rich', { o2: 1 }], ['oxygen-poor', { ox: 0, o2: 0.3 }], ['young (nucleus)', { young: 1, nuc: 1, mito: 1 }], ['happy', { smile: 1 }],
    ['surprised', { wide: 1 }], ['squeezing', { pinch: 1, bend: 0.8, dir: 0, tail: 0.6 }], ['old', { age: 1, ox: 0.4 }], ['blink', { lid: 0.9 }],
    ['zoom', { zoom: 1 }], ['dissolve', { dis: 0.5 }],
  ];
  row.forEach(([nm, P], i) => {
    const x = 200 + (i % 5) * 380, y = 300 + Math.floor(i / 5) * 420;
    guide(svg, x, y, 300, P);
    text(svg, x, y + 190, nm, { 'font-size': 26, 'font-weight': 600, fill: C.cream, 'text-anchor': 'middle' });
  });
  cellSide(svg, 1750, 1000, 300);
}
