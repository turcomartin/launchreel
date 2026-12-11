// The pipeline stages. Each stage works on one job folder and has no database code,
// so the same code runs in the worker (with the queue) and in `pnpm e2e --no-db`.
import fs from 'node:fs/promises';
import path from 'node:path';
import { CardPair, DirectorCard, cardToMarkdown, critiqueBrief, type AgentRunner, type Fix, type Usage } from '@launchreel/agent';
import { capture, type Capture } from '@launchreel/capture';
import { ReelSpec } from '@launchreel/reel-template/spec';
import { analyzeAudio, composeMusic, contactSheet, critiqueInputsGate, cutStrips, deliveryProblems, directorCardGate, probe, qcFrames, renderReel, renderStills, type Probe } from '@launchreel/render';

export type Log = (m: string) => void;
const readJson = async <T>(f: string) => JSON.parse(await fs.readFile(f, 'utf8')) as T;
const writeJson = (f: string, v: unknown) => fs.writeFile(f, JSON.stringify(v, null, 2));

export const loadCapture = (jobDir: string) => readJson<Capture>(path.join(jobDir, 'capture.json'));
export const loadSpec = async (jobDir: string) => ReelSpec.parse(await readJson(path.join(jobDir, 'spec.json')));
export const loadCards = async (jobDir: string) => CardPair.parse(await readJson(path.join(jobDir, 'cards.json')));
export const loadChosen = async (jobDir: string) => DirectorCard.parse(await readJson(path.join(jobDir, 'card.json')));

/** 1. Capture: Playwright, no LLM. */
export async function stageCapture(jobDir: string, url: string, log: Log): Promise<Capture> {
  const c = await capture(url, jobDir, { allowPrivate: process.env.CAPTURE_ALLOW_PRIVATE === '1', log });
  log(`capture: "${c.brand.name}", ${c.shots.desktop.length} desktop shots, logo ${c.logo ? 'yes' : 'no'}, ${c.blockedRequests} blocked requests`);
  return c;
}

/** 2. Ideas: the agent writes 2 Director's cards. */
export async function stageCards(jobDir: string, runner: AgentRunner, log: Log) {
  const r = await runner.draftCards({ jobDir, capture: await loadCapture(jobDir), log });
  await writeJson(path.join(jobDir, 'cards.json'), r.cards);
  log(`cards: A "${r.cards[0].title}", B "${r.cards[1].title}" (${runner.name})`);
  return r;
}

/** 3. Choice: the customer's click. Writes DIRECTOR.md with the approval and runs the gate of the skill. */
export async function recordChoice(jobDir: string, id: 'A' | 'B', words: string, date: string): Promise<DirectorCard> {
  const card = (await loadCards(jobDir)).find((c) => c.id === id)!;
  await writeJson(path.join(jobDir, 'card.json'), card);
  await writeJson(path.join(jobDir, 'approval.json'), { words, date });
  await fs.writeFile(path.join(jobDir, 'DIRECTOR.md'), cardToMarkdown(card, { words, date }));
  return card;
}
export async function gate(jobDir: string, log: Log) {
  const g = await directorCardGate(path.join(jobDir, 'DIRECTOR.md'));
  log(`gate: ${g.out.split('\n')[0]}`);
  if (!g.pass) throw new Error(`Director's card gate failed:\n${g.out}`);
}

/** 4. Script: shot list + ReelSpec, then the music from the spec. */
export async function stageScript(jobDir: string, runner: AgentRunner, log: Log) {
  await gate(jobDir, log);
  const card = await loadChosen(jobDir);
  const r = await runner.writeSpec({ jobDir, capture: await loadCapture(jobDir), log }, card);
  await writeJson(path.join(jobDir, 'spec.json'), r.spec);
  await fs.writeFile(path.join(jobDir, 'shotlist.md'), r.shotList);
  await composeMusic(r.spec, jobDir);
  log(`script: spec written, ${r.spec.scenes.desktop.cards.length} desktop cards, hit at ${r.spec.sound.hit} s`);
  return r;
}

/** 5. Critique: previz + measurements + one round + fixes to the spec. */
export async function stageCritique(jobDir: string, runner: AgentRunner, log: Log): Promise<{ fixes: Fix[]; spec: ReelSpec; usage: Usage; previzSeconds: number }> {
  await gate(jobDir, log);
  const [card, spec, cap] = [await loadChosen(jobDir), await loadSpec(jobDir), await loadCapture(jobDir)];
  const approval = await readJson<{ words: string; date: string }>(path.join(jobDir, 'approval.json'));
  const cdir = path.join(jobDir, 'critique');
  await fs.rm(cdir, { recursive: true, force: true });
  await fs.mkdir(cdir, { recursive: true });
  const previz = path.join(jobDir, 'previz.mp4');
  const pr = await renderReel({ spec, jobDir, out: previz, previz: true });
  await renderStills({ spec, jobDir, outDir: path.join(cdir, 'stills') });
  await contactSheet(previz, path.join(cdir, 'contact.jpg'), spec.durationSec);
  const strips = await cutStrips(previz, spec, path.join(cdir, 'cuts'));
  if (!strips.ok) log(`cut_strips.py: ${strips.out.trim().split('\n').pop()}`);
  const audio = await analyzeAudio(path.join(jobDir, 'music.wav'), spec, cdir);
  await qcFrames(previz, cdir);
  await fs.writeFile(path.join(cdir, 'brief.md'), critiqueBrief(card, spec, approval));
  const inputs = await critiqueInputsGate([path.join(cdir, 'brief.md'), path.join(cdir, 'audio.txt'), path.join(cdir, 'audio.png'), path.join(cdir, 'stills'), path.join(cdir, 'cuts')]);
  log(`critique inputs: ${inputs.out.split('\n').pop()}`);
  if (!inputs.pass) throw new Error(`critique inputs are not complete:\n${inputs.out}`);
  log(`previz: ${pr.seconds.toFixed(0)} s render; audio ${audio.pass ? 'PASS' : `FAIL (${audio.fails.length})`}, ${audio.warns.length} warnings`);

  const r = await runner.critique({ jobDir, capture: cap, log }, card, spec, { dir: cdir, audioReport: audio.text });
  await writeJson(path.join(cdir, 'fixes.json'), r.fixes);
  await writeJson(path.join(jobDir, 'spec.json'), r.spec);
  if (JSON.stringify(r.spec.timeline) !== JSON.stringify(spec.timeline) || r.spec.durationSec !== spec.durationSec) {
    await composeMusic(r.spec, jobDir); // the music follows the picture
    log('critique: the times changed, the music was composed again');
  }
  log(`critique: ${r.fixes.length} fixes (${runner.name})`);
  return { ...r, previzSeconds: pr.seconds };
}

/** 6. Render: the final MP4, then the delivery checks of the skill (apple-show-video section 8). */
export async function stageRender(jobDir: string, log: Log): Promise<{ file: string; probe: Probe; seconds: number; audioWarnings: string[] }> {
  await gate(jobDir, log);
  const spec = await loadSpec(jobDir);
  const out = path.join(jobDir, 'reel.mp4');
  const r = await renderReel({ spec, jobDir, out });
  const p = await probe(out);
  const bad = deliveryProblems(p, spec);
  if (bad.length) throw new Error(`delivery check failed: ${bad.join('; ')}`);
  const audio = await analyzeAudio(out, spec, path.join(jobDir, 'final'));
  if (!audio.pass) throw new Error(`final audio check failed:\n${audio.fails.join('\n')}`);
  await qcFrames(out, path.join(jobDir, 'final'));
  log(`render: ${r.seconds.toFixed(0)} s, ${p.width} x ${p.height}, ${p.fps} fps, ${p.duration.toFixed(2)} s, ${p.vcodec}+${p.acodec}; audio PASS, ${audio.warns.length} warnings`);
  return { file: out, probe: p, seconds: r.seconds, audioWarnings: audio.warns };
}
