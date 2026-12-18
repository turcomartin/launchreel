// The images of a post, in the sizes of a platform: `pnpm stills <job folder> [instagram|linkedin|all]`.
// The job must have a feed format (montage or dump). The images go in <job folder>/stills/<size>.
import fs from 'node:fs/promises';
import path from 'node:path';
import { POST_SIZES, parseSpec, postSizes } from '@launchreel/reel-template/edit-spec';
import { renderCarousel } from '@launchreel/render';

const [arg, platform = 'all'] = process.argv.slice(2);
if (!arg) {
  console.error('Usage: pnpm stills <job folder> [instagram|linkedin|all]');
  process.exit(1);
}
const sizes = postSizes(platform);
const jobDir = path.resolve(process.env.INIT_CWD ?? process.cwd(), arg);
const spec = parseSpec(JSON.parse(await fs.readFile(path.join(jobDir, 'spec.json'), 'utf8')));
for (const name of sizes) {
  const size = POST_SIZES[name];
  const outDir = path.join(jobDir, 'stills', name);
  const files = await renderCarousel({ spec, jobDir, outDir, size, prefix: name });
  console.log(`stills: ${name}, ${files.length} images, ${size.w} x ${size.h} -> ${outDir}`);
}
