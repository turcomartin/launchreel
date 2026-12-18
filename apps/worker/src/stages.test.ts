// Stage tests with fake services. No browser, no render, no database: the Layer is replaced.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { Cause, Effect, Exit, Layer, Option } from 'effect';
import { FixtureRunner, cardToMarkdown } from '@launchreel/agent';
import { SAMPLE_SPEC } from '@launchreel/reel-template/spec';
import { GateFailed, MaterialsRejected, UrlRefused } from './errors';
import { Agent, JobLog, Settings, Studio, StudioLive } from './services';
import { stageCapture, stageMaterials, stageRender, stageScript } from './stages';

const notUsed = () => Effect.die('this fake does not implement the call');
const fakeStudio = (over: Partial<Studio['Service']>) =>
  Layer.succeed(Studio, {
    capture: notUsed, ingest: notUsed, directorCardGate: () => Effect.void, critiqueInputsGate: () => Effect.void, composeMusic: notUsed, renderReel: notUsed,
    renderStills: notUsed, contactSheet: notUsed, cutStrips: notUsed, analyzeAudio: notUsed, qcFrames: notUsed, probe: notUsed, ...over,
  } as Studio['Service']);
const lines: string[] = [];
const base = Layer.mergeAll(
  Layer.succeed(JobLog, { info: (m) => Effect.sync(() => void lines.push(m)) }),
  Layer.succeed(Settings, { allowPrivateUrls: false, remindAfterSec: 1, expireAfterSec: 1, retentionDays: 30, linkDays: 7 }),
);
const failure = <A, E>(exit: Exit.Exit<A, E>) => (Exit.isFailure(exit) ? Option.getOrUndefined(Cause.findErrorOption(exit.cause)) : undefined);
const tmp = () => fs.mkdtemp(path.join(os.tmpdir(), 'lr-stage-'));

test('capture: a refused URL is a UrlRefused error that is not retryable', async () => {
  const studio = fakeStudio({ capture: () => Effect.fail(new UrlRefused({ reason: 'private or reserved IP address' })) });
  const exit = await Effect.runPromiseExit(stageCapture('/tmp/none', 'http://10.0.0.1/').pipe(Effect.provide(Layer.mergeAll(base, studio))));
  const err = failure(exit);
  assert.ok(err instanceof UrlRefused);
  assert.equal(err.retryable, false);
  assert.match(err.forCustomer, /private or reserved/);
});

test('script: when the Director card gate fails, the agent is not called', async () => {
  let agentCalls = 0;
  const agent = Layer.succeed(Agent, { ...new FixtureRunner(), name: 'spy', draftCards: notUsed as never, critique: notUsed as never, writeSpec: async () => { agentCalls++; throw new Error('must not run'); } });
  const studio = fakeStudio({ directorCardGate: () => Effect.fail(new GateFailed({ gate: 'director-card', output: 'FAIL: APPROVED_BY_USER' })) });
  const exit = await Effect.runPromiseExit(stageScript(await tmp()).pipe(Effect.provide(Layer.mergeAll(base, studio, agent))));
  assert.ok(failure(exit) instanceof GateFailed);
  assert.equal(agentCalls, 0);
});

test('render: a wrong size fails the delivery check and names the problem', async () => {
  const dir = await tmp();
  await fs.writeFile(path.join(dir, 'spec.json'), JSON.stringify(SAMPLE_SPEC));
  await fs.writeFile(path.join(dir, 'DIRECTOR.md'), cardToMarkdown((await new FixtureRunner().draftCards({ jobDir: dir, capture: { brand: { name: 'Acme' }, texts: { h1: ['One two three four'], h2: [] }, description: '', title: '' } as never })).cards[0]));
  const studio = fakeStudio({
    renderReel: () => Effect.succeed({ out: 'x', frames: 600, seconds: 1, audio: true }),
    probe: () => Effect.succeed({ width: 720, height: 1280, fps: 30, duration: 20, vcodec: 'h264', hasAudio: false }),
  });
  const exit = await Effect.runPromiseExit(stageRender(dir).pipe(Effect.provide(Layer.mergeAll(base, studio))));
  const err = failure(exit);
  assert.equal(err?._tag, 'DeliveryFailed');
  assert.match(err!.message, /720 x 1280/);
  assert.match(err!.message, /no audio stream/);
});

test('materials: a folder that cannot be used is a MaterialsRejected error that is not retryable', async () => {
  const src = await tmp();
  await fs.writeFile(path.join(src, 'notes.txt'), 'no photo here');
  await fs.writeFile(path.join(src, 'brief.json'), JSON.stringify({ name: 'Forno', lines: ['Bread.'] }));
  const exit = await Effect.runPromiseExit(stageMaterials(await tmp(), src, false).pipe(Effect.provide(Layer.mergeAll(base, StudioLive))));
  const err = failure(exit);
  assert.ok(err instanceof MaterialsRejected);
  assert.equal(err.retryable, false);
  assert.match(err.forCustomer, /no photo and no clip/);
});
