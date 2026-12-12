// Text-overlap check: every <text> on screen (captions, labels, readouts, subtitles), sampled every --step seconds;
// reports pairs whose boxes intersect. Usage (from $LIB): node <project>/tools/overlap.mjs <project> [--step 0.25]
import path from 'path'; import { pathToFileURL } from 'url';
const P = path.resolve(process.argv[2]), args = process.argv.slice(3), STEP = +(args[args.indexOf('--step') + 1] || 0.25) || 0.25;
const LIB = process.env.LIB || process.cwd();
const { openDemo, closeServer } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);
const { browser, page } = await openDemo(P, {});
const hits = await page.evaluate((STEP) => {
  const out = [];
  for (let t = 0; t < window.DUR; t += STEP) {
    window.render(t);
    const bs = [...document.querySelectorAll('text')].map(e => {
      // the visible part only: intersect with the clip rect of a wiping ancestor, if any
      let r = e.getBoundingClientRect(), box = { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
      for (let a = e.parentElement; a && a.tagName !== 'svg'; a = a.parentElement) {
        const cp = a.getAttribute && a.getAttribute('clip-path'); if (!cp) continue;
        const c = document.querySelector(cp.slice(4, -1)); if (!c || !c.firstElementChild) continue;
        const cr = c.firstElementChild.getBoundingClientRect();
        box = { x0: Math.max(box.x0, cr.left), y0: Math.max(box.y0, cr.top), x1: Math.min(box.x1, cr.right), y1: Math.min(box.y1, cr.bottom) };
      }
      return { s: e.textContent, ...box };
    }).filter(b => b.s.trim() && b.x1 - b.x0 > 4 && b.y1 - b.y0 > 4 && b.x1 > 0 && b.x0 < 1920 && b.y1 > 0 && b.y0 < 1080);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j], ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (ox > 3 && oy > 3) out.push([+t.toFixed(2), a.s.slice(0, 40), b.s.slice(0, 40)]);
    }
  }
  return out;
}, STEP);
const seen = new Map();
for (const [t, a, b] of hits) { const k = a + ' ⟂ ' + b; if (!seen.has(k)) seen.set(k, [t, t]); else seen.get(k)[1] = t; }
for (const [k, [a, b]] of seen) console.log(`${a.toFixed(2)}–${b.toFixed(2)}s  ${k}`);
console.log(seen.size ? `${seen.size} overlapping pairs` : 'no overlapping text');
await browser.close(); closeServer();
process.exit(seen.size ? 1 : 0);
