// Render many stills with one bundle. Usage: node scripts/stills.mjs out/stills 45 135 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [outDir, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const B = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const lang = process.env.LANG_ID === 'es' ? 'es' : 'en';
const inputProps = { music: false, lang };
const composition = await selectComposition({ serveUrl, id: lang === 'es' ? 'ReelES' : 'Reel', inputProps, browserExecutable: B });
for (const f of frames) {
  await renderStill({ serveUrl, composition, frame: Number(f), output: `${outDir}/f${String(f).padStart(4, '0')}.png`, inputProps, browserExecutable: B, scale: 0.5 });
}
console.log('stills done');
