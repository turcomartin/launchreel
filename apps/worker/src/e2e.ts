// End-to-end run of one URL.
//
//   pnpm e2e <url> [--card A|B] [--out <folder>]     the stages in this process, no database
//   pnpm e2e <url> --queue [--card A|B]              through Postgres + pg-boss + the worker handlers
//
// Local fixture site:  node scripts/serve-fixture.mjs  then
//   CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/
import fs from 'node:fs/promises';
import path from 'node:path';
import { Cause, Effect, Exit, Layer } from 'effect';
import { REPO_ROOT } from '@launchreel/render';
import { Agent, AgentLive, SettingsLive, StudioLive, consoleJobLog, step } from './services';
import { recordChoice, stageCapture, stageCards, stageCritique, stageRender, stageScript } from './stages';

const argv = process.argv.slice(2);
const flag = (name: string) => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv[i + 1];
};
const url = argv.find((a) => /^https?:\/\//.test(a));
if (!url) {
  console.error('usage: pnpm e2e <url> [--card A|B] [--out <folder>] [--queue]');
  process.exit(2);
}
const cardId = (flag('--card') ?? 'A') as 'A' | 'B';
const t0 = Date.now();
const stamp = () => `[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s]`;
const say = (m: string) => Effect.sync(() => console.log(`${stamp()} ${m}`));

/** The stages in this process. No database, no queue: only the services the stages ask for. */
const direct = Effect.gen(function* () {
  const jobDir = path.resolve(flag('--out') ?? path.join(REPO_ROOT, '.data/e2e', new Date().toISOString().replace(/[:.]/g, '-')));
  yield* step('make the job folder', () => fs.mkdir(jobDir, { recursive: true }));
  yield* say(`job folder: ${jobDir}; agent: ${(yield* Agent).name}`);
  yield* say('state: capturing');
  yield* stageCapture(jobDir, url);
  yield* say('state: drafting_cards');
  yield* stageCards(jobDir);
  yield* say(`state: awaiting_choice -> this script chooses card ${cardId} (on the web, the customer does)`);
  yield* recordChoice(jobDir, cardId, `e2e test run chose idea ${cardId}`, new Date().toISOString().slice(0, 10));
  yield* say('state: scripting');
  yield* stageScript(jobDir);
  yield* say('state: critiquing');
  const c = yield* stageCritique(jobDir);
  yield* Effect.forEach(c.fixes, (f) => say(`  fix [${f.role}] ${f.issue} -> ${f.change}`), { discard: true });
  yield* say('state: rendering');
  const r = yield* stageRender(jobDir);
  yield* say(`state: done -> ${r.file}`);
  return 'done';
}).pipe(Effect.provide(Layer.mergeAll(SettingsLive, AgentLive, StudioLive, consoleJobLog(stamp))));

const program = argv.includes('--queue') ? (await import('./e2e-queue')).runQueueE2E(url, cardId, (m) => console.log(`${stamp()} ${m}`)) : direct;

const exit = await Effect.runPromiseExit(program);
if (Exit.isFailure(exit)) {
  console.error(`${stamp()} FAILED\n${Cause.pretty(exit.cause)}`);
  process.exit(1);
}
process.exit(exit.value === 'done' ? 0 : 1);
