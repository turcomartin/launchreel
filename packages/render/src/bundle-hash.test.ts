// A change in the template source makes the bundle old, so the render builds it again.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { bundleIsCurrent, writeBundleHash } from './bundle-hash';

const setup = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-hash-'));
  const tpl = path.join(root, 'tpl');
  const out = path.join(root, 'bundle');
  fs.mkdirSync(path.join(tpl, 'src'), { recursive: true });
  fs.mkdirSync(out);
  fs.writeFileSync(path.join(tpl, 'src', 'moves.tsx'), 'export const a = 1;');
  fs.writeFileSync(path.join(out, 'index.html'), '<html></html>');
  return { tpl, out };
};

test('a bundle with no hash file is not current', () => {
  const { tpl, out } = setup();
  assert.equal(bundleIsCurrent(out, tpl), false);
});

test('a bundle is current after its hash is written, and old after a source change', () => {
  const { tpl, out } = setup();
  writeBundleHash(out, tpl);
  assert.equal(bundleIsCurrent(out, tpl), true);
  fs.writeFileSync(path.join(tpl, 'src', 'moves.tsx'), 'export const a = 2;');
  assert.equal(bundleIsCurrent(out, tpl), false);
});

test('a new source file makes the bundle old', () => {
  const { tpl, out } = setup();
  writeBundleHash(out, tpl);
  fs.writeFileSync(path.join(tpl, 'src', 'new.ts'), '');
  assert.equal(bundleIsCurrent(out, tpl), false);
});
