// End-to-end run of one URL.
//
//   pnpm e2e <url> [--card A|B] [--out <folder>]     the stages in this process, no database
//   AGENT_MODE=session pnpm e2e <url>                the Claude session writes the cards and the spec (no API key).
//                                                    Without --card, the run waits for <job>/agent/choice.json
//   pnpm e2e <url> --queue [--card A|B]              through Postgres + pg-boss + the worker handlers
//   --taste .launchreel/profile/taste.json           path 1: the taste of the user picks the editing moves
//
// Local fixture site:  node scripts/serve-fixture.mjs  then
//   CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/
import fs from 'node:fs/promises';
import path from 'node:path';
import { Cause, Effect, Exit, Layer } from 'effect';
import { Taste, heroMoves, recipe, waitForJson } from '@launchreel/agent';
import { REPO_ROOT } from '@launchreel/render';
import { userPath } from './cli-path';
import { Agent, AgentLive, SettingsLive, StudioLive, consoleJobLog, step } from './services';
import { recordChoice, stageCapture, stageCards, stageCritique, stageRender, stageScript } from './stages';

const argv = process.argv.slice(2);
const flag = (name: string) => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv[i + 1];
};
const url = argv.find((a) => /^https?:\/\//.test(a));
if (!url) {
  console.error('usage: pnpm e2e <url> [--card A|B] [--out <folder>] [--taste <taste.json>] [--queue]');
  process.exit(2);
}
const cardFlag = flag('--card') as 'A' | 'B' | undefined;
const cardId = cardFlag ?? 'A';
const t0 = Date.now();
const stamp = () => `[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s]`;
const say = (m: string) => Effect.sync(() => console.log(`${stamp()} ${m}`));

/** The stages in this process. No database, no queue: only the services the stages ask for. */
const direct = Effect.gen(function* () {
  const out = flag('--out');
  const jobDir = out ? userPath(out) : path.resolve(path.join(REPO_ROOT, '.data/e2e', new Date().toISOString().replace(/[:.]/g, '-')));
  yield* step('make the job folder', () => fs.mkdir(jobDir, { recursive: true }));
  yield* say(`job folder: ${jobDir}; agent: ${(yield* Agent).name}`);
  const tasteArg = flag('--taste');
  const tasteFile = tasteArg ? userPath(tasteArg) : undefined;
  if (tasteFile) {
    // Check the file before the run, then put it in the job. The agent gets RECIPE.md from it.
    const taste = yield* step('read the taste profile', async () => Taste.parse(JSON.parse(await fs.readFile(tasteFile, 'utf8'))));
    yield* step('copy the taste profile into the job', () => fs.writeFile(path.join(jobDir, 'taste.json'), JSON.stringify(taste, null, 2)));
    const r = recipe(taste);
    yield* say(`taste: ${r.mix.map((m) => `${Math.round(m.weight * 100)}% ${m.creator}`).join(', ')}; moves: ${JSON.stringify(r.style)}; hero moves: ${heroMoves(r.style).length}`);
  }
  yield* say('state: capturing');
  yield* stageCapture(jobDir, url);
  yield* say('state: drafting_cards');
  yield* stageCards(jobDir);
  const today = new Date().toISOString().slice(0, 10);
  if ((yield* Agent).name === 'session' && !cardFlag) {
    // The user chooses in the chat. Claude writes the choice with the words of the user.
    const file = path.join(jobDir, 'agent', 'choice.json');
    yield* say(`state: awaiting_choice -> [agent] WAITING for ${file}: {"id": "A" or "B", "words": "<the words of the user>"}. Show cards.json to the user first.`);
    const choice = yield* step('wait for the choice', () =>
      waitForJson(file, (raw) => {
        const c = raw as { id?: unknown; words?: unknown };
        const ok = (c?.id === 'A' || c?.id === 'B') && typeof c.words === 'string' && c.words.trim().length > 0 && !c.words.includes('\n');
        return ok ? { value: { id: c.id as 'A' | 'B', words: (c.words as string).trim() }, problems: [] } : { problems: ['choice.json needs "id" ("A" or "B") and "words" (1 line, not empty)'] };
      }, { timeoutSec: process.env.AGENT_WAIT_SEC ? Number(process.env.AGENT_WAIT_SEC) : 3600 }),
    );
    yield* recordChoice(jobDir, choice.id, choice.words, today);
  } else {
    yield* say(`state: awaiting_choice -> this script chooses card ${cardId} (on the web, the customer does)`);
    yield* recordChoice(jobDir, cardId, `e2e test run chose idea ${cardId}`, today);
  }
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
