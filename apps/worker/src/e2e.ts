// End-to-end run of one URL.
//
//   pnpm e2e <url> [--card A|B] [--out <folder>]     the stages in this process, no database
//   pnpm e2e <url> --queue [--card A|B]              through Postgres + pg-boss + the worker handlers
//
// Local fixture site:  node scripts/serve-fixture.mjs  then
//   CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/
import fs from 'node:fs/promises';
import path from 'node:path';
import { makeRunner } from '@launchreel/agent';
import { REPO_ROOT } from '@launchreel/render';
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
const log = (m: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s] ${m}`);

if (argv.includes('--queue')) {
  const { runQueueE2E } = await import('./e2e-queue');
  await runQueueE2E(url, cardId, log);
} else {
  const jobDir = path.resolve(flag('--out') ?? path.join(REPO_ROOT, '.data/e2e', new Date().toISOString().replace(/[:.]/g, '-')));
  await fs.mkdir(jobDir, { recursive: true });
  const runner = await makeRunner();
  log(`job folder: ${jobDir}; agent: ${runner.name}`);
  log('state: capturing');
  await stageCapture(jobDir, url, log);
  log('state: drafting_cards');
  await stageCards(jobDir, runner, log);
  log(`state: awaiting_choice -> this script chooses card ${cardId} (on the web, the customer does)`);
  await recordChoice(jobDir, cardId, `e2e test run chose idea ${cardId}`, new Date().toISOString().slice(0, 10));
  log('state: scripting');
  await stageScript(jobDir, runner, log);
  log('state: critiquing');
  const c = await stageCritique(jobDir, runner, log);
  for (const f of c.fixes) log(`  fix [${f.role}] ${f.issue} -> ${f.change}`);
  log('state: rendering');
  const r = await stageRender(jobDir, log);
  log(`state: done -> ${r.file}`);
}
