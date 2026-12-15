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

test('a clip and the card frames are valid', () => {
  const ok = structuredClone(SAMPLE_SPEC);
  ok.scenes.phone = { headline: 'Made by hand.', shot: 'media-1.mp4', scroll: 0, frame: 'card', start: 1.5 };
  ok.scenes.desktop = { headline: 'Every detail.', frame: 'card', cards: [{ src: 'media-2.jpg', label: 'The oven' }, { src: 'media-3.mp4', label: 'The dough', start: 2 }] };
  assert.equal(ReelSpec.safeParse(ok).success, true);
});

test('"start" on a picture fails, and a video that is not .mp4 fails', () => {
  const a = structuredClone(SAMPLE_SPEC);
  a.scenes.phone.start = 1;
  assert.equal(ReelSpec.safeParse(a).success, false);
  const b = structuredClone(SAMPLE_SPEC);
  b.scenes.phone.shot = 'clip.mov';
  assert.equal(ReelSpec.safeParse(b).success, false);
  const c = structuredClone(SAMPLE_SPEC);
  c.brand.logo = 'logo.mp4';
  assert.equal(ReelSpec.safeParse(c).success, false);
});
