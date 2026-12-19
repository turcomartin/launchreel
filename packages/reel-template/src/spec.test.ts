import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_STYLE, ReelSpec, SAMPLE_SPEC, STYLE_OPTIONS, cutTimes, luminance, styleOf, visibleOnBlack } from './spec';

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
  bad.scenes.phone!.shot = '../../etc/passwd.png';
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

test('a spec with no style uses the default moves', () => {
  assert.deepEqual(styleOf(SAMPLE_SPEC), DEFAULT_STYLE);
  assert.equal(DEFAULT_STYLE.text, 'keynote');
  assert.equal(DEFAULT_STYLE.cut, 'fade');
});

test('every style option is valid', () => {
  for (const [key, values] of Object.entries(STYLE_OPTIONS))
    for (const v of values) {
      const s = { ...SAMPLE_SPEC, timeline: { ...SAMPLE_SPEC.timeline }, style: { [key]: v } };
      assert.equal(ReelSpec.safeParse(s).success, true, `${key}: ${v}`);
    }
});

test('an unknown style value or key fails', () => {
  assert.equal(ReelSpec.safeParse({ ...SAMPLE_SPEC, style: { text: 'comic-sans' } }).success, false);
  assert.equal(ReelSpec.safeParse({ ...SAMPLE_SPEC, style: { font: 'x' } }).success, false);
});

test('a word burst with too many words for the statement scene fails', () => {
  const bad = structuredClone(SAMPLE_SPEC);
  bad.style = { statement: 'word-burst' };
  bad.scenes.statement = { lineA: 'a b c d e f g h', lineB: 'i j k l m n o p' }; // 16 words: 5 s > 3 s
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('word-burst-hold is valid and has the same length rule as word-burst', () => {
  const ok = structuredClone(SAMPLE_SPEC);
  ok.style = { statement: 'word-burst-hold' };
  ok.scenes.statement = { lineA: 'a b c', lineB: 'd e' }; // 5 words: 2.25 s <= 3 s
  assert.equal(ReelSpec.safeParse(ok).success, true);
  const bad = structuredClone(ok);
  bad.scenes.statement = { lineA: 'a b c d e f g h', lineB: 'i j k l m n o p' };
  assert.equal(ReelSpec.safeParse(bad).success, false);
});

test('a draw-on point outside the screen fails', () => {
  const bad = structuredClone(SAMPLE_SPEC);
  bad.scenes.phone!.point = { x: 1.2, y: 0.3 };
  assert.equal(ReelSpec.safeParse(bad).success, false);
  bad.scenes.phone!.point = { x: 0.5, y: 0.3, label: 'Start free' };
  assert.equal(ReelSpec.safeParse(bad).success, true);
});

test('a spec with no phone is valid when timeline.phone equals timeline.desktop and the hit is there', () => {
  const ok = structuredClone(SAMPLE_SPEC);
  delete ok.scenes.phone;
  ok.timeline = { ...ok.timeline, phone: ok.timeline.desktop };
  ok.sound = { hit: ok.timeline.desktop };
  assert.equal(ReelSpec.safeParse(ok).success, true);
  assert.deepEqual(cutTimes(ok), [...new Set(cutTimes(ok))]);
});

test('a spec with no phone fails if the phone scene still has time, or with a phone move', () => {
  const bad = structuredClone(SAMPLE_SPEC);
  delete bad.scenes.phone;
  assert.equal(ReelSpec.safeParse(bad).success, false);
  const bad2 = structuredClone(SAMPLE_SPEC);
  delete bad2.scenes.phone;
  bad2.timeline = { ...bad2.timeline, phone: bad2.timeline.desktop };
  bad2.sound = { hit: bad2.timeline.desktop };
  bad2.style = { emphasis: 'punch-in' };
  assert.equal(ReelSpec.safeParse(bad2).success, false);
});
