// Paths on the command line resolve from the folder of the user, not from apps/worker.
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { userPath } from './cli-path';

test('a relative path resolves from INIT_CWD', () => {
  assert.equal(userPath('.launchreel/profile/taste.json', { INIT_CWD: '/repo' }), path.resolve('/repo/.launchreel/profile/taste.json'));
});

test('an absolute path stays the same', () => {
  assert.equal(userPath('/tmp/x.json', { INIT_CWD: '/repo' }), '/tmp/x.json');
});

test('with no INIT_CWD, a relative path resolves from the current folder', () => {
  assert.equal(userPath('a/b', {}), path.resolve(process.cwd(), 'a/b'));
});
