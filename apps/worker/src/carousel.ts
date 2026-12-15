// A carousel from the spec of a job: `pnpm carousel <job folder>`. The job must have a feed format
// (montage or dump). The images go in <job folder>/carousel.
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseSpec } from '@launchreel/reel-template/edit-spec';
import { renderCarousel } from '@launchreel/render';

const arg = process.argv[2];
if (!arg) {
  console.error('Usage: pnpm carousel <job folder>');
  process.exit(1);
}
const jobDir = path.resolve(process.env.INIT_CWD ?? process.cwd(), arg);
const spec = parseSpec(JSON.parse(await fs.readFile(path.join(jobDir, 'spec.json'), 'utf8')));
const files = await renderCarousel({ spec, jobDir, outDir: path.join(jobDir, 'carousel') });
console.log(`carousel: ${files.length} images, 1080 x 1350 -> ${path.join(jobDir, 'carousel')}`);
