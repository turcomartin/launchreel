// `pnpm e2e <url> --queue`: one job through Postgres, pg-boss and the real worker handlers.
// The script plays the customer: it makes the job, waits for the 2 ideas, chooses one.
import { Effect, Schedule } from 'effect';
import { QUEUES, closeDb, isFinal, jobCards, jobEvents, one, q, type JobState } from '@launchreel/db';
import { buildBundle } from '@launchreel/render';
import { startWorker } from './handlers';
import { JobFiles, Jobs, step } from './services';

export const runQueueE2E = (url: string, cardId: 'A' | 'B', log: (m: string) => void) =>
  Effect.gen(function* () {
    yield* Effect.addFinalizer(() => Effect.promise(() => closeDb()));
    yield* Effect.promise(() => buildBundle());
    const { run } = yield* startWorker;
    const say = (m: string) => Effect.sync(() => log(m));

    const user = (yield* step('db: test user', () => one<{ id: string }>(`insert into users (email, accepted_terms_at) values ('e2e@launchreel.test', now()) on conflict (email) do update set email = excluded.email returning id`)))!;
    const job = (yield* step('db: test job', () => one<{ id: string }>('insert into jobs (user_id, url, enqueued_at) values ($1, $2, now()) returning id', [user.id, url])))!;
    yield* Effect.promise(() => run(Effect.flatMap(Jobs, (jobs) => jobs.enqueue(QUEUES.capture, job.id))));
    yield* say(`job ${job.id} is in the queue`);

    let last: JobState | '' = '';
    let chose = false;
    /** One look at the job, every second, until a final state. */
    const poll = Effect.gen(function* () {
      const j = (yield* Effect.promise(() => run(Effect.flatMap(Jobs, (jobs) => jobs.get(job.id)))))!;
      if (j.state !== last) {
        yield* say(`state: ${j.state}`);
        last = j.state;
      }
      if (j.state === 'awaiting_choice' && !chose) {
        const cards = yield* step('db: cards', () => jobCards(job.id));
        yield* say(`ideas: ${cards.map((c) => `${c.id} "${c.title}"`).join(', ')} -> choosing ${cardId}`);
        // The same update the web makes when the customer clicks.
        yield* step('db: choose', () => q(`update jobs set card_choice = $2, choice_words = $3, chosen_at = now() where id = $1 and state = 'awaiting_choice' and card_choice is null`, [job.id, cardId, `I choose idea ${cardId}: ${cards.find((c) => c.id === cardId)!.title}`]));
        yield* Effect.promise(() => run(Effect.flatMap(Jobs, (jobs) => jobs.enqueue(QUEUES.script, job.id))));
        chose = true;
      }
      return j;
    });
    const done = yield* poll.pipe(Effect.repeat({ schedule: Schedule.spaced('1 second'), until: (j) => isFinal(j.state) }));

    for (const e of yield* step('db: events', () => jobEvents(job.id))) yield* say(`  event [${e.state}] ${e.message.split('\n')[0]}`);
    const emails = yield* step('db: emails', () => q<{ kind: string }>('select kind from emails where job_id = $1 order by id', [job.id]));
    yield* say(`emails in the outbox: ${emails.map((e) => e.kind).join(', ')}`);
    if (done.state === 'done') {
      const link = yield* Effect.promise(() => run(Effect.flatMap(JobFiles, (f) => f.downloadLink(done))));
      yield* say(`done: cost $${done.cost_usd}, agent ${done.agent_seconds} s, render ${done.render_seconds} s\n  ${link}`);
    }
    return done.state;
  }).pipe(Effect.scoped);
