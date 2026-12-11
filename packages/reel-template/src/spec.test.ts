import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ReelSpec, SAMPLE_SPEC, luminance, visibleOnBlack } from './spec';

test('the sample spec is valid', () => {
  assert.equal(ReelSpec.safeParse(SAMPLE_SPEC).success, true);
});

test('a cut that is off the beat fails', () => {
  const bad = { ...SAMPLE_SPEC, timeline: { ...SAMPLE_SPEC.timeline, statement: 5.3 } };
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('a scene shorter than 2 s fails', () => {
  const bad = { ...SAMPLE_SPEC, timeline: { ...SAMPLE_SPEC.timeline, desktop: 16.5 } };
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('the hit must be on the phone scene', () => {
  const bad = { ...SAMPLE_SPEC, sound: { hit: 9 } };
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('a path in a file name fails', () => {
  const bad = structuredClone(SAMPLE_SPEC);
  bad.scenes.phone.shot = '../../etc/passwd.png';
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('a long text fails', () => {
  const bad = structuredClone(SAMPLE_SPEC);
  bad.scenes.statement.lineA = 'x'.repeat(31);
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('a dark brand color is lifted for the black background', () => {
  assert.ok(luminance(visibleOnBlack('#0a1a2f')) >= 0.16);
  assert.equal(visibleOnBlack('#4e70ff'), '#4e70ff');
});
