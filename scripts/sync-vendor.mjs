#!/usr/bin/env node
// Copy skills and assets from turcomartin/video-projects into vendor/video-projects/.
// The source repo is read-only: this script only fetches. It never pushes.
//
//   node scripts/sync-vendor.mjs            copy the commits pinned in vendor.lock.json
//   node scripts/sync-vendor.mjs --update   move each entry to the newest commit of its branch
//   node scripts/sync-vendor.mjs --check    fail if vendor/ does not match the lock file
//
// VENDOR_SOURCE=/path/to/local/clone uses a local clone instead of the network.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCK = path.join(ROOT, 'vendor.lock.json');
const DEST = path.join(ROOT, 'vendor', 'video-projects');
const CACHE = path.join(ROOT, '.cache', 'video-projects.git');
const args = new Set(process.argv.slice(2));

const lock = JSON.parse(fs.readFileSync(LOCK, 'utf8'));
const source = process.env.VENDOR_SOURCE || lock.source;
const git = (a, opts = {}) =>
  execFileSync('git', a, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 30, ...opts });

function ensureCache() {
  if (!fs.existsSync(CACHE)) {
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    git(['init', '--bare', '-q', CACHE]);
  }
}

function fetchCommit(entry) {
  if (args.has('--update')) {
    git(['-C', CACHE, 'fetch', '-q', '--depth', '1', source, entry.branch]);
    entry.commit = git(['-C', CACHE, 'rev-parse', 'FETCH_HEAD']).toString().trim();
    return;
  }
  try {
    git(['-C', CACHE, 'cat-file', '-e', `${entry.commit}^{commit}`], { stdio: 'ignore' });
  } catch {
    try {
      git(['-C', CACHE, 'fetch', '-q', '--depth', '1', source, entry.commit]);
    } catch {
      // Some servers refuse a fetch by SHA. Fetch the branch and check the commit is in it.
      git(['-C', CACHE, 'fetch', '-q', source, entry.branch]);
      git(['-C', CACHE, 'cat-file', '-e', `${entry.commit}^{commit}`]);
    }
  }
}

function hashDir(dir) {
  const h = createHash('sha256');
  const walk = (d) => {
    for (const name of fs.readdirSync(d).sort()) {
      // Python writes these when the pipeline runs the vendored scripts. They are not part of the copy.
      if (name === '__pycache__' || name.endsWith('.pyc')) continue;
      const p = path.join(d, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (name !== 'VENDORED.json') {
        h.update(path.relative(dir, p));
        h.update(fs.readFileSync(p));
      }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return h.digest('hex');
}

if (args.has('--check')) {
  const stamp = path.join(DEST, 'VENDORED.json');
  if (!fs.existsSync(stamp)) {
    console.error('FAIL: vendor/video-projects is missing. Run: pnpm sync-vendor');
    process.exit(1);
  }
  const s = JSON.parse(fs.readFileSync(stamp, 'utf8'));
  const want = JSON.stringify(lock.entries);
  if (JSON.stringify(s.entries) !== want || s.sha256 !== hashDir(DEST)) {
    console.error('FAIL: vendor/video-projects does not match vendor.lock.json (or was edited by hand).');
    process.exit(1);
  }
  console.log('PASS: vendor/video-projects matches vendor.lock.json');
  process.exit(0);
}

ensureCache();
fs.rmSync(DEST, { recursive: true, force: true });
fs.mkdirSync(DEST, { recursive: true });
for (const entry of lock.entries) {
  fetchCommit(entry);
  const tar = git(['-C', CACHE, 'archive', '--format=tar', entry.commit, '--', ...entry.paths]);
  execFileSync('tar', ['-x', '-C', DEST], { input: tar });
  console.log(`${entry.branch}@${entry.commit.slice(0, 10)}: ${entry.paths.length} paths`);
}
if (args.has('--update')) fs.writeFileSync(LOCK, JSON.stringify(lock, null, 2) + '\n');
fs.writeFileSync(
  path.join(DEST, 'VENDORED.json'),
  JSON.stringify(
    { warning: 'Copied by scripts/sync-vendor.mjs. Do not edit by hand.', source: lock.source, entries: lock.entries, sha256: hashDir(DEST) },
    null,
    2,
  ) + '\n',
);
console.log('vendor/video-projects is in sync.');
