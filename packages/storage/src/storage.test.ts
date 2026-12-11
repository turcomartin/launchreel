import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { LocalStorage, signLocal, syncDown, syncUp, verifyLocal } from './index';

test('local storage: put, list, get, sync, remove', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'lr-store-'));
  const s = new LocalStorage(path.join(tmp, 'store'), 'http://localhost:3000');
  const src = path.join(tmp, 'job');
  await fs.mkdir(path.join(src, 'stills'), { recursive: true });
  await fs.writeFile(path.join(src, 'spec.json'), '{}');
  await fs.writeFile(path.join(src, 'stills/a.jpg'), 'x');
  await fs.mkdir(path.join(src, 'agent'), { recursive: true });
  await fs.writeFile(path.join(src, 'agent/skip.txt'), 'x');
  assert.equal(await syncUp(s, src, 'jobs/1/work', (rel) => rel === 'agent'), 2);
  assert.deepEqual(await s.list('jobs/1'), ['jobs/1/work/spec.json', 'jobs/1/work/stills/a.jpg']);
  const back = path.join(tmp, 'back');
  assert.equal(await syncDown(s, 'jobs/1/work', back), 2);
  assert.equal(await fs.readFile(path.join(back, 'stills/a.jpg'), 'utf8'), 'x');
  assert.equal(await s.removePrefix('jobs/1'), 2);
  assert.deepEqual(await s.list('jobs/1'), []);
});

test('local storage: bad keys fail', async () => {
  const s = new LocalStorage('/tmp/x', 'http://localhost:3000');
  await assert.rejects(s.putFile('../etc/passwd', '/dev/null'));
  await assert.rejects(s.putFile('/abs', '/dev/null'));
});

test('signed links: a changed key, a changed time and an old link fail', () => {
  const exp = Math.floor(Date.now() / 1000) + 60;
  const sig = signLocal('jobs/1/reel.mp4', exp);
  assert.equal(verifyLocal('jobs/1/reel.mp4', exp, sig), true);
  assert.equal(verifyLocal('jobs/2/reel.mp4', exp, sig), false);
  assert.equal(verifyLocal('jobs/1/reel.mp4', exp + 1, sig), false);
  const old = Math.floor(Date.now() / 1000) - 5;
  assert.equal(verifyLocal('jobs/1/reel.mp4', old, signLocal('jobs/1/reel.mp4', old)), false);
});
