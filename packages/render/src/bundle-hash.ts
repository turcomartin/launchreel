// The Remotion bundle is built once and reused. It must be built again when the template changes,
// or a render uses old template code with no error.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const walk = (dir: string): string[] =>
  !fs.existsSync(dir)
    ? []
    : fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
        .sort();

/** A hash of the template source: the content of src/ and package.json, the names and sizes of public/. */
export function templateHash(templateDir: string): string {
  const h = crypto.createHash('sha256');
  for (const f of [...walk(path.join(templateDir, 'src')), path.join(templateDir, 'package.json')]) {
    if (!fs.existsSync(f)) continue;
    h.update(path.relative(templateDir, f)).update('\0').update(fs.readFileSync(f)).update('\0');
  }
  for (const f of walk(path.join(templateDir, 'public'))) h.update(path.relative(templateDir, f)).update(`\0${fs.statSync(f).size}\0`);
  return h.digest('hex');
}

export const HASH_FILE = '.template-hash';

/** True if the bundle in bundleDir was built from the template as it is now. */
export function bundleIsCurrent(bundleDir: string, templateDir: string): boolean {
  const marker = path.join(bundleDir, 'index.html');
  const file = path.join(bundleDir, HASH_FILE);
  if (!fs.existsSync(marker) || !fs.existsSync(file)) return false;
  return fs.readFileSync(file, 'utf8').trim() === templateHash(templateDir);
}

export function writeBundleHash(bundleDir: string, templateDir: string): void {
  fs.writeFileSync(path.join(bundleDir, HASH_FILE), templateHash(templateDir));
}
