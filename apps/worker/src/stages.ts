// The pipeline stages, as Effect programs. Each stage works on one job folder and has no
// database code, so the same code runs in the worker (with the queue) and in `pnpm e2e`.
// The error type of each stage lists what can go wrong. The services come from a Layer.
import fs from 'node:fs/promises';
import path from 'node:path';
import { Effect } from 'effect';
import { CardPair, DirectorCard, cardToMarkdown, critiqueBrief } from '@launchreel/agent';
import type { Capture } from '@launchreel/capture';
import { formatOf, isEdit, parseSpec, specCuts, specDuration, specHit, type Format } from '@launchreel/reel-template/edit-spec';
import { deliveryProblems } from '@launchreel/render';
import { DeliveryFailed } from './errors';
import { Agent, JobLog, Studio, step } from './services';

const readJson = <T>(f: string) => step(`read ${path.basename(f)}`, async () => JSON.parse(await fs.readFile(f, 'utf8')) as T);
const writeJson = (f: string, v: unknown) => step(`write ${path.basename(f)}`, () => fs.writeFile(f, JSON.stringify(v, null, 2)));
const writeText = (f: string, s: string) => step(`write ${path.basename(f)}`, () => fs.writeFile(f, s));

const loadCapture = (dir: string) => readJson<Capture>(path.join(dir, 'capture.json'));
const loadSpec = (dir: string) => readJson<unknown>(path.join(dir, 'spec.json')).pipe(Effect.flatMap((raw) => step('parse spec.json', async () => parseSpec(raw))));
const loadCards = (dir: string) => readJson<unknown>(path.join(dir, 'cards.json')).pipe(Effect.flatMap((raw) => step('parse cards.json', async () => CardPair.parse(raw))));
const loadChosen = (dir: string) => readJson<unknown>(path.join(dir, 'card.json')).pipe(Effect.flatMap((raw) => step('parse card.json', async () => DirectorCard.parse(raw))));

/** 1. Capture: Playwright, no LLM. */
export const stageCapture = Effect.fn('stageCapture')(function* (jobDir: string, url: string) {
  const c = yield* (yield* Studio).capture(url, jobDir);
  yield* (yield* JobLog).info(`capture: "${c.brand.name}", ${c.shots.desktop.length} desktop shots, logo ${c.logo ? 'yes' : 'no'}, ${c.blockedRequests} blocked requests`);
  return c;
});

/** 1b. Materials: photos and clips of the user, with or without a site. ffmpeg and sharp, no LLM. */
export const stageMaterials = Effect.fn('stageMaterials')(function* (jobDir: string, srcDir: string, withSite: boolean) {
  const base = withSite ? yield* loadCapture(jobDir) : undefined;
  return yield* (yield* Studio).ingest(srcDir, jobDir, base);
});

/** 2. Ideas: the agent writes 2 Director's cards. */
export const stageCards = Effect.fn('stageCards')(function* (jobDir: string, format: Format = 'keynote') {
  const agent = yield* Agent;
  const cap = yield* loadCapture(jobDir);
  const r = yield* step('agent: cards', () => agent.draftCards({ jobDir, capture: cap, format }));
  yield* writeJson(path.join(jobDir, 'cards.json'), r.cards);
  yield* (yield* JobLog).info(`cards: A "${r.cards[0].title}", B "${r.cards[1].title}" (${agent.name})`);
  return r;
});

/** 3. Choice: the customer's click. Writes DIRECTOR.md with the approval. */
export const recordChoice = Effect.fn('recordChoice')(function* (jobDir: string, id: 'A' | 'B', words: string, date: string) {
  const card = (yield* loadCards(jobDir)).find((c) => c.id === id)!;
  yield* writeJson(path.join(jobDir, 'card.json'), card);
  yield* writeJson(path.join(jobDir, 'approval.json'), { words, date });
  yield* writeText(path.join(jobDir, 'DIRECTOR.md'), cardToMarkdown(card, { words, date }));
  return card;
});

/** 4. Script: the gate of the skill, then shot list + spec (ReelSpec, or EditSpec for a feed format), then the music from the spec. */
export const stageScript = Effect.fn('stageScript')(function* (jobDir: string, format: Format = 'keynote') {
  const studio = yield* Studio;
  const agent = yield* Agent;
  yield* studio.directorCardGate(jobDir);
  const card = yield* loadChosen(jobDir);
  const cap = yield* loadCapture(jobDir);
  const r = yield* step('agent: spec', () => agent.writeSpec({ jobDir, capture: cap, format }, card));
  yield* writeJson(path.join(jobDir, 'spec.json'), r.spec);
  yield* writeText(path.join(jobDir, 'shotlist.md'), r.shotList);
  yield* studio.composeMusic(r.spec, jobDir);
  yield* (yield* JobLog).info(`script: spec written (${formatOf(r.spec)}), ${isEdit(r.spec) ? `${r.spec.segments.length} segments, ${r.spec.bpm} BPM, ${specDuration(r.spec).toFixed(1)} s` : `${r.spec.scenes.desktop.cards.length} desktop cards`}, hit at ${specHit(r.spec)} s`);
  return r;
});

/** 5. Critique: previz + measurements + one round + fixes to the spec. */
export const stageCritique = Effect.fn('stageCritique')(function* (jobDir: string) {
  const studio = yield* Studio;
  const agent = yield* Agent;
  const log = yield* JobLog;
  yield* studio.directorCardGate(jobDir);
  const card = yield* loadChosen(jobDir);
  const spec = yield* loadSpec(jobDir);
  const cap = yield* loadCapture(jobDir);
  const approval = yield* readJson<{ words: string; date: string }>(path.join(jobDir, 'approval.json'));
  const cdir = path.join(jobDir, 'critique');
  yield* step('reset critique folder', async () => {
    await fs.rm(cdir, { recursive: true, force: true });
    await fs.mkdir(cdir, { recursive: true });
  });

  const previz = path.join(jobDir, 'previz.mp4');
  const pr = yield* studio.renderReel({ spec, jobDir, out: previz, previz: true });
  yield* studio.renderStills({ spec, jobDir, outDir: path.join(cdir, 'stills') });
  yield* studio.contactSheet(previz, path.join(cdir, 'contact.jpg'), specDuration(spec));
  const strips = yield* studio.cutStrips(previz, spec, path.join(cdir, 'cuts'));
  if (!strips.ok) yield* log.info(`cut_strips.py: ${strips.out.trim().split('\n').pop()}`);
  const audio = yield* studio.analyzeAudio(path.join(jobDir, 'music.wav'), spec, cdir);
  yield* studio.qcFrames(previz, cdir);
  yield* writeText(path.join(cdir, 'brief.md'), critiqueBrief(card, spec, approval));
  yield* studio.critiqueInputsGate(['brief.md', 'audio.txt', 'audio.png', 'stills', 'cuts'].map((f) => path.join(cdir, f)));
  yield* log.info(`previz: ${pr.seconds.toFixed(0)} s render; audio ${audio.pass ? 'PASS' : `FAIL (${audio.fails.length})`}, ${audio.warns.length} warnings`);

  const r = yield* step('agent: critique', () => agent.critique({ jobDir, capture: cap, format: formatOf(spec) }, card, spec, { dir: cdir, audioReport: audio.text }));
  yield* writeJson(path.join(cdir, 'fixes.json'), r.fixes);
  yield* writeJson(path.join(jobDir, 'spec.json'), r.spec);
  const times = (x: typeof spec) => JSON.stringify([specCuts(x), specDuration(x), specHit(x), isEdit(x) ? x.bpm : 120]);
  if (times(r.spec) !== times(spec)) {
    yield* studio.composeMusic(r.spec, jobDir); // the music follows the picture
    yield* log.info('critique: the times changed, the music was composed again');
  }
  yield* log.info(`critique: ${r.fixes.length} fixes (${agent.name})`);
  return { ...r, previzSeconds: pr.seconds };
});

/** 6. Render: the final MP4, then the delivery checks of the skill (apple-show-video section 8). */
export const stageRender = Effect.fn('stageRender')(function* (jobDir: string) {
  const studio = yield* Studio;
  yield* studio.directorCardGate(jobDir);
  const spec = yield* loadSpec(jobDir);
  const out = path.join(jobDir, 'reel.mp4');
  const r = yield* studio.renderReel({ spec, jobDir, out });
  const p = yield* studio.probe(out);
  const bad = deliveryProblems(p, spec);
  if (bad.length) return yield* new DeliveryFailed({ problems: bad });
  const audio = yield* studio.analyzeAudio(out, spec, path.join(jobDir, 'final'));
  if (!audio.pass) return yield* new DeliveryFailed({ problems: audio.fails.map((l) => l.trim()) });
  yield* studio.qcFrames(out, path.join(jobDir, 'final'));
  yield* (yield* JobLog).info(`render: ${r.seconds.toFixed(0)} s, ${p.width} x ${p.height}, ${p.fps} fps, ${p.duration.toFixed(2)} s, ${p.vcodec}+${p.acodec}; audio PASS, ${audio.warns.length} warnings`);
  return { file: out, probe: p, seconds: r.seconds, audioWarnings: audio.warns };
});
