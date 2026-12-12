// Queue handlers: one per state. pg-boss gives a job; an Effect program does the work.
// Each handler moves the job state, runs a stage, saves the job folder and sends the next job.
import { Cause, Effect, Exit, Layer, Option } from 'effect';
import { QUEUES, boss, type Job, type JobState } from '@launchreel/db';
import { dataDir, getStorage } from '@launchreel/storage';
import { JobNotReady, type StageError } from './errors';
import { Agent, JobFiles, JobLog, Jobs, Settings, WorkerLive } from './services';
import { recordChoice, stageCapture, stageCards, stageCritique, stageRender, stageScript } from './stages';

type Boss = Awaited<ReturnType<typeof boss>>;
type Base = Layer.Success<typeof WorkerLive>;
type StageBody = (job: Job, dir: string) => Effect.Effect<void, StageError, Base | JobLog>;

/** Job log for the queue: console + the job_events table. */
const queueJobLog = (job: Job, state: JobState) =>
  Layer.effect(
    JobLog,
    Effect.gen(function* () {
      const jobs = yield* Jobs;
      return {
        info: (m: string) =>
          Effect.sync(() => console.log(`[${job.id.slice(0, 8)}] ${m}`)).pipe(
            Effect.andThen(jobs.event(job.id, state, m)),
            Effect.catch(() => Effect.void),
          ),
      };
    }),
  );

/**
 * One stage run: state move, job folder, body, save. On a failure:
 * - a retryable error with attempts left: fail the pg-boss job, so pg-boss runs it again (durable);
 * - else: state `error`, a message for the customer, an email.
 */
const runStage = (state: JobState, body: StageBody, jobId: string, attempt: { count: number; limit: number }) =>
  Effect.gen(function* () {
    const jobs = yield* Jobs;
    const files = yield* JobFiles;
    const job = yield* jobs.get(jobId);
    if (!job) return 'skipped' as const;
    if (!(yield* jobs.move(job.id, state, `Started: ${state}`))) {
      yield* Effect.sync(() => console.log(`[${job.id.slice(0, 8)}] skip: the job is in state ${job.state}, not ready for ${state}`));
      return 'skipped' as const;
    }
    const work = Effect.gen(function* () {
      const dir = yield* files.open(job.id);
      yield* body(job, dir);
      yield* files.save(job.id);
    }).pipe(Effect.provide(queueJobLog(job, state)));

    return yield* work.pipe(
      Effect.as('done' as const),
      Effect.catch((err: StageError) =>
        Effect.gen(function* () {
          if (err.retryable && attempt.count < attempt.limit) {
            yield* jobs.event(job.id, state, `Failed, will retry: ${err.message.split('\n')[0]}`);
            return yield* err; // pg-boss sees a failed job and retries it
          }
          yield* Effect.sync(() => console.error(`[${job.id.slice(0, 8)}] ${state} failed: ${err.message}`));
          yield* jobs.move(job.id, 'error', `Failed: ${err.message.slice(0, 2000)}`, { error: err.forCustomer });
          yield* jobs.notify(job, 'error', 'We could not make your reel', `${err.forCustomer}\n\n${jobs.url(job.id)}`);
          return 'failed' as const;
        }),
      ),
    );
  });

const stages: ReadonlyArray<{ queue: string; state: JobState; body: StageBody }> = [
  {
    queue: QUEUES.capture,
    state: 'capturing',
    body: (job, dir) =>
      Effect.gen(function* () {
        const jobs = yield* Jobs;
        const c = yield* stageCapture(dir, job.url);
        yield* jobs.sql('update jobs set brand = $2 where id = $1', [job.id, c.brand.name]);
        yield* jobs.enqueue(QUEUES.cards, job.id);
      }),
  },
  {
    queue: QUEUES.cards,
    state: 'drafting_cards',
    body: (job, dir) =>
      Effect.gen(function* () {
        const jobs = yield* Jobs;
        const agent = yield* Agent;
        const settings = yield* Settings;
        const r = yield* stageCards(dir);
        yield* jobs.cost(job.id, r.usage);
        yield* jobs.sql('delete from cards where job_id = $1', [job.id]);
        yield* Effect.forEach(r.cards, (c) => jobs.sql('insert into cards (job_id, id, title, body) values ($1, $2, $3, $4)', [job.id, c.id, c.title, JSON.stringify(c)]), { discard: true });
        yield* jobs.sql('update jobs set agent_engine = $2 where id = $1', [job.id, agent.name]);
        yield* jobs.move(job.id, 'awaiting_choice', 'Two ideas are ready. Waiting for the customer.');
        yield* jobs.notify(job, 'choose', 'Choose the idea for your reel', `We wrote 2 ideas for the reel of ${job.url}.\nChoose one here:\n${jobs.url(job.id)}\n\nA: ${r.cards[0].title}\nB: ${r.cards[1].title}`);
        yield* jobs.enqueue(QUEUES.remind, job.id, { startAfterSec: settings.remindAfterSec, retryLimit: 0 });
        yield* jobs.enqueue(QUEUES.expire, job.id, { startAfterSec: settings.expireAfterSec, retryLimit: 0 });
      }),
  },
  {
    queue: QUEUES.script,
    state: 'scripting',
    body: (job, dir) =>
      Effect.gen(function* () {
        const jobs = yield* Jobs;
        if (!job.card_choice || !job.choice_words || !job.chosen_at) return yield* new JobNotReady({ why: 'the job has no card choice' });
        yield* recordChoice(dir, job.card_choice, job.choice_words, job.chosen_at.toISOString().slice(0, 10));
        const r = yield* stageScript(dir);
        yield* jobs.cost(job.id, r.usage);
        yield* jobs.sql('update jobs set spec = $2, shot_list = $3 where id = $1', [job.id, JSON.stringify(r.spec), r.shotList]);
        yield* jobs.enqueue(QUEUES.critique, job.id);
      }),
  },
  {
    queue: QUEUES.critique,
    state: 'critiquing',
    body: (job, dir) =>
      Effect.gen(function* () {
        const jobs = yield* Jobs;
        const r = yield* stageCritique(dir);
        yield* jobs.cost(job.id, r.usage, r.previzSeconds);
        yield* jobs.sql('update jobs set spec = $2, fixes = $3 where id = $1', [job.id, JSON.stringify(r.spec), JSON.stringify(r.fixes)]);
        yield* jobs.enqueue(QUEUES.render, job.id);
      }),
  },
  {
    queue: QUEUES.render,
    state: 'rendering',
    body: (job, dir) =>
      Effect.gen(function* () {
        const jobs = yield* Jobs;
        const files = yield* JobFiles;
        const { retentionDays } = yield* Settings;
        const r = yield* stageRender(dir);
        const key = yield* files.publishVideo(job.id, r.file);
        yield* jobs.sql('insert into assets (job_id, kind, key) values ($1, $2, $3)', [job.id, 'reel', key]);
        yield* jobs.cost(job.id, {}, r.seconds);
        yield* jobs.move(job.id, 'done', 'The reel is ready.', { video_key: key }, { probe: r.probe, audioWarnings: r.audioWarnings });
        yield* jobs.notify(job, 'ready', 'Your reel is ready', `Your reel of ${job.url} is ready.\nDownload it here (the files are deleted after ${retentionDays} days):\n${jobs.url(job.id)}`);
      }),
  },
];

const remind = (jobId: string) =>
  Effect.gen(function* () {
    const jobs = yield* Jobs;
    const job = yield* jobs.get(jobId);
    if (job?.state !== 'awaiting_choice' || job.card_choice) return;
    yield* jobs.notify(job, 'reminder', 'Your reel waits for your choice', `Choose 1 of the 2 ideas and we make the reel:\n${jobs.url(job.id)}`);
    yield* jobs.event(job.id, job.state, 'Reminder sent.');
  });

const expire = (jobId: string) =>
  Effect.gen(function* () {
    const jobs = yield* Jobs;
    const { expireAfterSec } = yield* Settings;
    const job = yield* jobs.get(jobId);
    if (job?.state !== 'awaiting_choice' || job.card_choice) return;
    yield* jobs.move(job.id, 'expired', `No choice in ${expireAfterSec / 86400} days.`);
  });

/** Daily: delete the files of old jobs, old sessions and old login links. */
export const cleanup = Effect.gen(function* () {
  const jobs = yield* Jobs;
  const files = yield* JobFiles;
  const { retentionDays } = yield* Settings;
  const old = yield* jobs.sql(`select id from jobs where files_deleted_at is null and finished_at < now() - ($1 || ' days')::interval`, [String(retentionDays)]);
  yield* Effect.forEach(
    old,
    (row) =>
      Effect.gen(function* () {
        const id = String(row.id);
        yield* files.remove(id);
        yield* jobs.sql('update jobs set files_deleted_at = now(), video_key = null where id = $1', [id]);
        yield* jobs.event(id, 'cleanup', `Files deleted after ${retentionDays} days.`);
      }),
    { discard: true },
  );
  yield* jobs.sql('delete from sessions where expires_at < now()');
  yield* jobs.sql(`delete from login_tokens where expires_at < now() - interval '1 day'`);
  return old.length;
});

/**
 * Start the pg-boss workers. The services are built once, in the scope of the caller,
 * and shared by all jobs. Returns `run`: it runs an Effect with those services as a Promise.
 */
export const startWorker = Effect.gen(function* () {
  const b: Boss = yield* Effect.promise(() => boss());
  const context = yield* Layer.build(WorkerLive);
  const agent = yield* Agent.pipe(Effect.provide(context));
  /** For pg-boss: success resolves, a failure rejects (pg-boss then retries the job). */
  const run = <A, E>(eff: Effect.Effect<A, E, Base>): Promise<A> =>
    Effect.runPromiseExit(eff.pipe(Effect.provide(context))).then((exit) => {
      if (Exit.isSuccess(exit)) return exit.value;
      const typed = Cause.findErrorOption(exit.cause);
      throw Option.isSome(typed) && typed.value instanceof Error ? typed.value : new Error(Cause.pretty(exit.cause));
    });

  for (const s of stages) {
    yield* Effect.promise(() =>
      b.work<{ jobId: string }>(s.queue, { includeMetadata: true, batchSize: 1, pollingIntervalSeconds: 1 }, async ([j]) => {
        // includeMetadata: true adds these fields (the generic argument hides them from the type).
        const meta = j as unknown as { retryCount: number; retryLimit: number };
        await run(runStage(s.state, s.body, j.data.jobId, { count: meta.retryCount, limit: meta.retryLimit }));
      }),
    );
  }
  yield* Effect.promise(() => b.work<{ jobId: string }>(QUEUES.remind, ([j]) => run(remind(j.data.jobId))));
  yield* Effect.promise(() => b.work<{ jobId: string }>(QUEUES.expire, ([j]) => run(expire(j.data.jobId))));
  yield* Effect.promise(() => b.work(QUEUES.cleanup, () => run(cleanup).then((n) => console.log(`cleanup: files of ${n} old jobs deleted`))));
  yield* Effect.promise(() => b.schedule(QUEUES.cleanup, '17 4 * * *'));
  yield* Effect.sync(() => console.log(`worker: ready (agent: ${agent.name}, storage: ${getStorage().kind}, data: ${dataDir()})`));
  return { run };
});
