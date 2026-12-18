import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carouselSlides, wrap } from './Edit';
import { CHUNK_SEC, EditSpec, POST_SIZES, postSizes, editLayout, wordChunks, formatOf, parseSpec, safeParseSpec, specCuts, specDuration, specFrames, specHit, specKeyFrames, specMediaFiles } from './edit-spec';
import { SAMPLE_EDIT } from './Root';
import { SAMPLE_SPEC } from './spec';

const ok = (s: unknown) => EditSpec.safeParse(s).success;
const edit = (): EditSpec => structuredClone(SAMPLE_EDIT);

test('the sample edit is valid, and each cut is on a beat', () => {
  assert.equal(ok(SAMPLE_EDIT), true);
  const L = editLayout(SAMPLE_EDIT);
  assert.deepEqual(L.segments.map((g) => g.from), [0, 60, 90]); // 120 BPM: 1 beat = 15 frames
  assert.deepEqual([L.endFrom, L.totalFrames, L.durationSec], [120, 180, 6]);
});

test('a tempo that does not divide into frames: each cut is the frame nearest to its beat', () => {
  const s = edit();
  s.bpm = 128;
  s.segments = Array.from({ length: 10 }, (_, i) => ({ media: 'media-1.jpg', beats: 2, ...(i === 0 ? { text: 'From idea' } : {}) }));
  s.sound.hitSegment = 3;
  assert.equal(ok(s), true);
  const L = editLayout(s);
  for (const [i, g] of L.segments.entries()) assert.ok(Math.abs(g.startSec - i * 2 * (60 / 128)) <= 0.5 / 30 + 1e-9);
  assert.equal(L.segments.reduce((n, g) => n + g.frames, 0), L.endFrom); // no gap and no overlap
});

test('frame 0 needs a picture and the hook text', () => {
  const a = edit();
  delete a.segments[0].text;
  assert.equal(ok(a), false);
  const b = edit();
  delete b.segments[0].media;
  assert.equal(ok(b), false);
});

test('length, hit, text time, bpm and file names are checked', () => {
  const short = edit();
  short.segments = short.segments.map((g) => ({ ...g, beats: 1 }));
  assert.equal(ok(short), false); // shorter than 6 s
  const early = edit();
  early.bpm = 140;
  early.segments[0].beats = 2; // the hit at 0.86 s
  early.segments.push({ media: 'media-1.jpg', beats: 8 });
  assert.equal(ok(early), false);
  const late = edit();
  late.sound.hitSegment = 2; // 3 s of 6 s is OK
  assert.equal(ok(late), true);
  late.segments[1].beats = 4; // 4 s of 7 s: later than 70 %
  late.end.beats = 2;
  assert.equal(ok(late), false);
  const fast = edit();
  fast.segments[2].beats = 1; // text for 0.5 s
  fast.segments.push({ media: 'media-1.jpg', beats: 2 });
  assert.equal(ok(fast), false);
  assert.equal(ok({ ...edit(), bpm: 123 }), false);
  const path = edit();
  path.segments[1].media = '../secret.jpg';
  assert.equal(ok(path), false);
  const start = edit();
  start.segments[1].start = 2; // a photo has no start
  assert.equal(ok(start), false);
});

test('one interface for both kinds of spec', () => {
  assert.equal(formatOf(parseSpec(SAMPLE_SPEC)), 'keynote');
  assert.equal(formatOf(parseSpec(SAMPLE_EDIT)), 'montage');
  assert.deepEqual([specDuration(SAMPLE_SPEC), specFrames(SAMPLE_SPEC), specHit(SAMPLE_SPEC)], [20, 600, 8.5]);
  assert.deepEqual([specDuration(SAMPLE_EDIT), specFrames(SAMPLE_EDIT), specHit(SAMPLE_EDIT)], [6, 180, 2]);
  assert.deepEqual(specCuts(SAMPLE_EDIT), [2, 3, 4]);
  assert.deepEqual(specMediaFiles(SAMPLE_EDIT), ['media-1.jpg', 'media-2.jpg', 'media-3.jpg']);
  assert.deepEqual(specKeyFrames(SAMPLE_SPEC).length, 7);
  assert.deepEqual(specKeyFrames(SAMPLE_EDIT).map((k) => k.name), ['first', 'seg0', 'seg1', 'seg2', 'end']);
  assert.match(safeParseSpec({ version: 2 }).problems.join('\n'), /format/);
  assert.match(safeParseSpec({ version: 1 }).problems.join('\n'), /brand/);
});

test('text is broken into lines at spaces', () => {
  assert.deepEqual(wrap('NEXT STOP: CHRISTMAS.', 12), ['NEXT STOP:', 'CHRISTMAS.']);
  assert.deepEqual(wrap('Supercalifragilistic', 12), ['Supercalifragilistic']);
});

test('a carousel has 1 slide for each picture, with the first text of that picture', () => {
  const s = structuredClone(SAMPLE_EDIT);
  s.segments.push({ media: 'media-2.jpg', beats: 2, text: 'Again' }, { beats: 2, text: 'Only text' });
  assert.deepEqual(
    carouselSlides(s).map((x) => [x.media, x.text]),
    [['media-1.jpg', 'From idea'], ['media-2.jpg', 'Again'], ['media-3.jpg', 'to launch.']],
  );
});

test('the type "words": a line is cut in groups of 1 to 3 words, and a group ends at a punctuation mark', () => {
  assert.deepEqual(wordChunks('Most bread is made in 2 hours.'), ['Most bread is', 'made in 2', 'hours.']);
  assert.deepEqual(wordChunks('Flour, water, salt. Nothing more.'), ['Flour,', 'water,', 'salt.', 'Nothing more.']);
  assert.deepEqual(wordChunks('Supercalifragilistic word'), ['Supercalifragilistic', 'word']);
});

test('the type "words": a long line is OK, but it needs time to read', () => {
  const s = edit();
  s.type = 'words';
  s.bpm = 100;
  s.segments = [
    { media: 'media-1.jpg', beats: 4, text: 'Most bread is made in 2 hours.' },
    { media: 'media-2.jpg', beats: 6, text: 'Ours takes 3 days, and you can taste it.' },
    { media: 'media-3.jpg', beats: 4, text: 'Fresh every morning.' },
  ];
  assert.equal(ok(s), true);
  assert.ok(wordChunks(s.segments[1].text!).length * CHUNK_SEC <= 3.6);
  s.segments[1].beats = 2; // 1.2 s for 4 groups
  assert.match(JSON.stringify(EditSpec.safeParse(s).error?.issues), /needs 1.7 s to read \(4 groups of words\)/);
  s.segments[1].beats = 6;
  assert.equal(ok({ ...s, type: 'bold' }), false); // 40 characters in big capitals
  assert.equal(ok({ ...s, format: 'dump' }), false);
});

test('the sizes of a post: by platform, and an unknown platform is an error', () => {
  assert.deepEqual(postSizes('instagram'), ['instagram-portrait', 'instagram-square']);
  assert.deepEqual(postSizes('linkedin'), ['linkedin-portrait', 'linkedin-square', 'linkedin-landscape']);
  assert.equal(postSizes('all').length, Object.keys(POST_SIZES).length);
  assert.throws(() => postSizes('tiktok'), /Unknown platform/);
});
