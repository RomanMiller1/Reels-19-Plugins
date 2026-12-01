// Renders one still per beat (0.5 s after its start) into out/stills, or specific frames:
//   node scripts/stills.mjs            → all beats
//   node scripts/stills.mjs 120 455    → given frames (out/stills/f0120.png …)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const tl = JSON.parse(fs.readFileSync('src/timeline.json', 'utf8'));
// keep in sync with LAYOUT_V3 in src/timeline.ts
const V3 = {B16: 'FULLFACE', B19: 'CARD', B20: 'FULLFACE'};
for (const b of tl.beats) b.layout = V3[b.id] ?? b.layout;
const browserExecutable = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const outDir = path.resolve('out/stills');
fs.mkdirSync(outDir, {recursive: true});

const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const comp = await selectComposition({serveUrl, id: 'Reel', browserExecutable});
const args = process.argv.slice(2).map(Number);
const jobs = args.length
  ? args.map((f) => ({f, name: `f${String(f).padStart(4, '0')}.png`}))
  : tl.beats.map((b) => ({f: b.from + 15, name: `${b.id}_${b.layout}_f${b.from + 15}.png`}));
for (const j of jobs) {
  await renderStill({composition: comp, serveUrl, frame: j.f, output: path.join(outDir, j.name), browserExecutable, imageFormat: 'png'});
  console.log('still', j.name);
}
if (!args.length) {
  const cover = await selectComposition({serveUrl, id: 'Cover', browserExecutable});
  await renderStill({composition: cover, serveUrl, frame: 0, output: path.resolve('out/cover.png'), browserExecutable, imageFormat: 'png'});
  console.log('cover');
}
