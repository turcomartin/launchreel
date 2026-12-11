// `pnpm e2e <url> --queue`: one job through Postgres, pg-boss and the real worker handlers.
// The script plays the customer: it makes the job, waits for the 2 ideas, chooses one.
import { QUEUES, closeDb, enqueue, getJob, jobCards, jobEvents, one, q } from '@launchreel/db';
import { buildBundle } from '@launchreel/render';
import { downloadLink, startWorker } from './handlers';
import type { Log } from './stages';

export async function runQueueE2E(url: string, cardId: 'A' | 'B', log: Log) {
  await buildBundle();
  await startWorker();
  const user = (await one<{ id: string }>(`insert into users (email, accepted_terms_at) values ('e2e@launchreel.test', now()) on conflict (email) do update set email = excluded.email returning id`))!;
  const job = (await one<{ id: string }>('insert into jobs (user_id, url, enqueued_at) values ($1, $2, now()) returning id', [user.id, url]))!;
  await enqueue(QUEUES.capture, { jobId: job.id });
  log(`job ${job.id} is in the queue`);

  let last = '';
  let chose = false;
  for (;;) {
    await new Promise((r) => setTimeout(r, 1000));
    const j = (await getJob(job.id))!;
    if (j.state !== last) {
      log(`state: ${j.state}`);
      last = j.state;
    }
    if (j.state === 'awaiting_choice' && !chose) {
      const cards = await jobCards(job.id);
      log(`ideas: ${cards.map((c) => `${c.id} "${c.title}"`).join(', ')} -> choosing ${cardId}`);
      // The same update the web makes when the customer clicks.
      await q(`update jobs set card_choice = $2, choice_words = $3, chosen_at = now() where id = $1 and state = 'awaiting_choice' and card_choice is null`, [job.id, cardId, `I choose idea ${cardId}: ${cards.find((c) => c.id === cardId)!.title}`]);
      await enqueue(QUEUES.script, { jobId: job.id });
      chose = true;
    }
    if (j.state === 'done' || j.state === 'error' || j.state === 'expired') {
      for (const e of await jobEvents(job.id)) log(`  event [${e.state}] ${e.message.split('\n')[0]}`);
      const emails = await q<{ kind: string; subject: string }>('select kind, subject from emails where job_id = $1 order by id', [job.id]);
      log(`emails in the outbox: ${emails.map((e) => e.kind).join(', ')}`);
      if (j.state === 'done') log(`done: cost $${j.cost_usd}, agent ${j.agent_seconds} s, render ${j.render_seconds} s\n  ${await downloadLink(j)}`);
      await closeDb();
      process.exit(j.state === 'done' ? 0 : 1);
    }
  }
}
