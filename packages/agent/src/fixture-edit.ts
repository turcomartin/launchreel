// The fixture agent for the feed formats (montage, dump): fixed rules, no LLM. For tests and for
// runs with no agent. It is NOT the product: it fills the segments in the order of the files.
import { pickColors, type Capture } from '@launchreel/capture';
import { editLayout, type EditSpec, type Format } from '@launchreel/reel-template/edit-spec';
import type { DirectorCard } from './types';
import { validateSpec } from './validate';

const short = (s: string, max: number) => (s.length <= max ? s : undefined);

export function fixtureEditCards(c: Capture, format: Format): [DirectorCard, DirectorCard] {
  const brand = c.brand.name;
  const line = c.userLines?.[0] ?? c.texts.h1[0] ?? brand;
  const look = format === 'dump' ? 'Photos drop on a stack, one per beat, over a blurred copy of the same photo.' : 'Each picture fills the screen and changes on the beat, with huge white words on top.';
  const base = { SOUND: 'A light groove from the first beat, a short build, then one hit and the full groove.', NEVER: 'words that the user did not give, a blank first frame, other brands' };
  return [
    { id: 'A', title: 'The hook first', IDEA: `This film is about one line of ${brand} that a stranger reads in 1 second: "${line}"`, FEELING: 'curious, then sure', IMAGE: `The strongest picture of ${brand} is on screen in frame 0 with the hook on it. ${look}`, ARC: '0-2 s the hook, 2-5 s build, about 5 s the hit, then fast to the end card in the last 2 s', MOOD: 'bold, bright, fast', ...base },
    { id: 'B', title: 'Everything, fast', IDEA: `This film is about how much there is to see of ${brand} in a few seconds, more than one look can hold.`, FEELING: 'energy, appetite', IMAGE: `All the pictures of ${brand} go past fast. ${look}`, ARC: '0-1 s the hook, 1-4 s fast cuts, about 4 s the hit, then the best pictures and the end card in the last 2 s', MOOD: 'busy, alive, direct', ...base },
  ];
}

export function fixtureEdit(c: Capture, card: DirectorCard, format: Format): { spec: EditSpec; shotList: string } {
  const media = c.media ?? [];
  if (media.length < 2) throw new Error(`fixture: the "${format}" format needs 2 files of the user or more`);
  const bpm = format === 'dump' ? 100 : 120;
  const beat = 60 / bpm;
  const lines = (c.userLines?.length ? c.userLines : [...c.texts.h1, ...c.texts.h2]).filter((l) => l.length <= 32);
  const colors = pickColors(c.colors.candidates);
  // The hook: the first clip at its best moment, or the first photo. Then each other file. Then more moments of the clips.
  const hero = media.find((m) => m.kind === 'clip') ?? media[0];
  type Slot = { media: string; start?: number; beats: number };
  const fits = (m: (typeof media)[number], start: number, beats: number) => m.kind !== 'clip' || start + beats * beat <= (m.durationSec ?? 0);
  const slots: Slot[] = [];
  const add = (m: (typeof media)[number], start: number, beats: number) => {
    while (beats > 1 && !fits(m, start, beats)) beats--;
    if (!fits(m, start, beats)) start = 0;
    if (fits(m, start, beats)) slots.push({ media: m.file, ...(m.kind === 'clip' ? { start } : {}), beats });
  };
  add(hero, hero.moments?.[0] ?? 0, 4);
  const each = format === 'dump' ? 3 : card.id === 'B' ? 1 : 2;
  for (const m of media.filter((x) => x !== hero)) add(m, m.moments?.[0] ?? 0, m.kind === 'clip' ? 2 : each);
  for (const m of media.filter((x) => x.kind === 'clip')) for (const t of (m.moments ?? []).slice(1, 3)) if (slots.length < 12) add(m, t, 2);
  while (slots.length < 3) add(media[slots.length % media.length], 0, 2);
  // The hit: the first cut at 2 s or later. A segment with text gets 2 beats or more.
  let hitSegment = 1, tsec = 0;
  for (const [i, s] of slots.entries()) {
    if (i > 0 && tsec >= 2 && hitSegment === 1) hitSegment = i;
    tsec += s.beats * beat;
  }
  if (hitSegment === 1 && slots[0].beats * beat < 1.5) slots[0].beats = Math.ceil(1.5 / beat);
  const segments: EditSpec['segments'] = slots.map((s) => ({ ...s }));
  const text = (i: number, t: string | undefined, pos?: 'top' | 'bottom') => {
    if (!t || !segments[i]) return;
    segments[i].beats = Math.max(segments[i].beats, Math.ceil(0.9 / beat));
    segments[i].text = t;
    if (pos) segments[i].pos = pos;
  };
  text(0, lines[0] ?? short(c.brand.name, 32));
  text(hitSegment, lines[1], 'bottom');
  if (segments.length - 1 > hitSegment) text(segments.length - 1, lines[2]);
  // A longer text segment can make a clip too short for its segment: start it earlier.
  for (const g of segments) {
    const m = media.find((x) => x.file === g.media);
    if (m?.kind === 'clip' && (g.start ?? 0) + g.beats * beat > (m.durationSec ?? 0)) g.start = Math.max(0, Math.floor(((m.durationSec ?? 0) - g.beats * beat) * 10) / 10);
  }
  const draft: EditSpec = {
    version: 2,
    format: format === 'dump' ? 'dump' : 'montage',
    brand: { name: c.brand.name.slice(0, 40), ...(c.logo ? { logo: c.logo.file, logoBg: c.logo.bg } : {}) },
    colors: { primary: colors.primary, accent: colors.accent },
    bpm,
    type: card.id === 'A' ? 'bold' : 'caption',
    segments,
    end: { title: c.brand.name.slice(0, 40), beats: 4 },
    sound: { hitSegment },
  };
  const v = validateSpec(draft, c, format);
  if (!v.spec) throw new Error(`fixture edit spec is not valid:\n- ${v.problems.join('\n- ')}`);
  const L = editLayout(draft);
  const rows = draft.segments.map((g, i) => `| ${L.segments[i].startSec.toFixed(2)} | ${g.media}${g.start ? ` from ${g.start} s` : ''} | ${g.text ?? ''} | ${i === hitSegment ? 'THE hit, full groove' : i < hitSegment ? 'light groove' : 'full groove'} |`);
  const shotList = ['| Start (s) | Picture | On screen | Music |', '| --- | --- | --- | --- |', ...rows, `| ${(L.endFrom / 30).toFixed(2)} | End card | ${draft.end.title} | Final chord |`].join('\n');
  return { spec: draft, shotList };
}
