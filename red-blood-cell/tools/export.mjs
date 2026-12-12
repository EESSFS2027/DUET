// Exports events.json (sound events), timeline.json (score grid), out/srt.json (subtitles).
// Usage (from $LIB): node <project>/tools/export.mjs <project>
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const P = path.resolve(process.argv[2]);
const LIB = process.env.LIB || process.cwd();
const { openDemo, closeServer } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);
const { browser, page } = await openDemo(P, {});
const r = await page.evaluate(() => ({ dur: window.DUR, ev: window.EV, subs: window.SUBS, tl: window.TIMELINE }));
fs.mkdirSync(path.join(P, 'out'), { recursive: true });
fs.writeFileSync(path.join(P, 'events.json'), JSON.stringify({ dur: r.dur, ev: r.ev }));
fs.writeFileSync(path.join(P, 'timeline.json'), JSON.stringify(r.tl, null, 1));
fs.writeFileSync(path.join(P, 'out/srt.json'), JSON.stringify(r.subs, null, 1));
console.log('events', r.ev.length, 'dur', r.dur);
await browser.close(); closeServer();
