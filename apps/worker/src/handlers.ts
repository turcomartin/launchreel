// Queue handlers: one per state. Each one moves the job state, runs a stage, saves the job
// folder to storage and puts the next job in the queue.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { makeRunner, type AgentRunner } from '@launchreel/agent';
import { UrlNotAllowed } from '@launchreel/capture';
import { QUEUES, addCost, addEvent, boss, enqueue, getJob, moveJob, one, q, type Job, type JobState, type User } from '@launchreel/db';
import { publicUrl, sendEmail } from '@launchreel/db/mail';
import { dataDir, getStorage, syncDown, syncUp } from '@launchreel/storage';
import { recordChoice, stageCapture, stageCards, stageCritique, stageRender, stageScript, type Log } from './stages';

const REMIND_AFTER_SEC = Number(process.env.REMIND_AFTER_HOURS ?? 24) * 3600;
const EXPIRE_AFTER_SEC = Number(process.env.EXPIRE_AFTER_DAYS ?? 7) * 86400;
const RETENTION_DAYS = Number(process.env.RETENTION_DAYS ?? 30);
const LINK_DAYS = 7;

export const jobDirOf = (id: string) => path.join(dataDir(), 'jobs', id);
const workPrefix = (id: string) => `jobs/${id}/work`;
export const videoKey = (id: string) => `jobs/${id}/reel.mp4`;
const skipSync = (rel: string) => rel === 'agent' || rel === 'stems' || rel === 'reel.mp4';

async function ensureDir(id: string) {
  const dir = jobDirOf(id);
  if (!fs.existsSync(dir)) {
    await fsp.mkdir(dir, { recursive: true });
    await syncDown(getStorage(), workPrefix(id), dir); // another worker (or a restart) made the earlier stages
  }
  return dir;
}
const userOf = (job: Job) => one<User>('select * from users where id = $1', [job.user_id]);
const jobUrl = (id: string) => `${publicUrl()}/jobs/${id}`;

type Ctx = { job: Job; dir: string; log: Log; runner: AgentRunner };

/** Wraps a stage: state move, job folder, retries, error state, error email. */
function stage(queue: string, state: JobState, fn: (c: Ctx) => Promise<void>) {
  return async (b: Awaited<ReturnType<typeof boss>>, runner: AgentRunner) => {
    await b.work<{ jobId: string }>(queue, { includeMetadata: true, batchSize: 1, pollingIntervalSeconds: 1 }, async ([j]) => {
      const job = await getJob(j.data.jobId);
      if (!job) return;
      if (!(await moveJob(job.id, state, `Started: ${state}`))) {
        console.log(`[${job.id.slice(0, 8)}] skip ${queue}: the job is in state ${job.state}`);
        return;
      }
      const log: Log = (m) => {
        console.log(`[${job.id.slice(0, 8)}] ${m}`);
        void addEvent(job.id, state, m).catch(() => {});
      };
      try {
        const dir = await ensureDir(job.id);
        await fn({ job, dir, log, runner });
        await syncUp(getStorage(), dir, workPrefix(job.id), skipSync);
      } catch (e) {
        const err = e as Error;
        // includeMetadata: true adds these fields (the generic argument hides them from the type).
        const meta = j as unknown as { retryCount: number; retryLimit: number };
        const final = err instanceof UrlNotAllowed || meta.retryCount >= meta.retryLimit;
        if (!final) {
          await addEvent(job.id, state, `Failed, will retry: ${err.message.split('\n')[0]}`);
          throw err;
        }
        console.error(`[${job.id.slice(0, 8)}] ${state} failed:`, err);
        const forCustomer = err instanceof UrlNotAllowed ? `We cannot open this URL (${err.reason}).` : 'Something failed while we made your reel. You can try again.';
        await moveJob(job.id, 'error', `Failed: ${err.message.slice(0, 2000)}`, { error: forCustomer });
        const user = await userOf(job);
        if (user) await sendEmail(user.email, 'error', 'We could not make your reel', `${forCustomer}\n\n${jobUrl(job.id)}`, job.id);
      }
    });
  };
}

const handlers = [
  stage(QUEUES.capture, 'capturing', async ({ job, dir, log }) => {
    const c = await stageCapture(dir, job.url, log);
    await q('update jobs set brand = $2 where id = $1', [job.id, c.brand.name]);
    await enqueue(QUEUES.cards, { jobId: job.id });
  }),

  stage(QUEUES.cards, 'drafting_cards', async ({ job, dir, log, runner }) => {
    const r = await stageCards(dir, runner, log);
    await addCost(job.id, r.usage);
    await q('delete from cards where job_id = $1', [job.id]);
    for (const c of r.cards) await q('insert into cards (job_id, id, title, body) values ($1, $2, $3, $4)', [job.id, c.id, c.title, JSON.stringify(c)]);
    await q('update jobs set agent_engine = $2 where id = $1', [job.id, runner.name]);
    await moveJob(job.id, 'awaiting_choice', 'Two ideas are ready. Waiting for the customer.');
    const user = await userOf(job);
    if (user) await sendEmail(user.email, 'choose', 'Choose the idea for your reel', `We wrote 2 ideas for the reel of ${job.url}.\nChoose one here:\n${jobUrl(job.id)}\n\nA: ${r.cards[0].title}\nB: ${r.cards[1].title}`, job.id);
    await enqueue(QUEUES.remind, { jobId: job.id }, { startAfterSec: REMIND_AFTER_SEC, retryLimit: 0 });
    await enqueue(QUEUES.expire, { jobId: job.id }, { startAfterSec: EXPIRE_AFTER_SEC, retryLimit: 0 });
  }),

  stage(QUEUES.script, 'scripting', async ({ job, dir, log, runner }) => {
    if (!job.card_choice || !job.choice_words || !job.chosen_at) throw new Error('the job has no card choice');
    await recordChoice(dir, job.card_choice, job.choice_words, job.chosen_at.toISOString().slice(0, 10));
    const r = await stageScript(dir, runner, log);
    await addCost(job.id, r.usage);
    await q('update jobs set spec = $2, shot_list = $3 where id = $1', [job.id, JSON.stringify(r.spec), r.shotList]);
    await enqueue(QUEUES.critique, { jobId: job.id });
  }),

  stage(QUEUES.critique, 'critiquing', async ({ job, dir, log, runner }) => {
    const r = await stageCritique(dir, runner, log);
    await addCost(job.id, r.usage, r.previzSeconds);
    await q('update jobs set spec = $2, fixes = $3 where id = $1', [job.id, JSON.stringify(r.spec), JSON.stringify(r.fixes)]);
    await enqueue(QUEUES.render, { jobId: job.id });
  }),

  stage(QUEUES.render, 'rendering', async ({ job, dir, log }) => {
    const r = await stageRender(dir, log);
    await getStorage().putFile(videoKey(job.id), r.file, 'video/mp4');
    await q('insert into assets (job_id, kind, key) values ($1, $2, $3)', [job.id, 'reel', videoKey(job.id)]);
    await addCost(job.id, {}, r.seconds);
    await moveJob(job.id, 'done', 'The reel is ready.', { video_key: videoKey(job.id) }, { probe: r.probe, audioWarnings: r.audioWarnings });
    const user = await userOf(job);
    if (user) await sendEmail(user.email, 'ready', 'Your reel is ready', `Your reel of ${job.url} is ready.\nDownload it here (the files are deleted after ${RETENTION_DAYS} days):\n${jobUrl(job.id)}`, job.id);
  }),
];

async function reminders(b: Awaited<ReturnType<typeof boss>>) {
  await b.work<{ jobId: string }>(QUEUES.remind, async ([j]) => {
    const job = await getJob(j.data.jobId);
    if (job?.state !== 'awaiting_choice') return;
    const user = await userOf(job);
    if (user) await sendEmail(user.email, 'reminder', 'Your reel waits for your choice', `Choose 1 of the 2 ideas and we make the reel:\n${jobUrl(job.id)}`, job.id);
    await addEvent(job.id, job.state, 'Reminder sent.');
  });
  await b.work<{ jobId: string }>(QUEUES.expire, async ([j]) => {
    const job = await getJob(j.data.jobId);
    if (job?.state !== 'awaiting_choice') return;
    await moveJob(job.id, 'expired', `No choice in ${EXPIRE_AFTER_SEC / 86400} days.`);
  });
}

/** Daily: delete the files of old jobs, old sessions and old login links. */
export async function cleanup(): Promise<number> {
  const old = await q<{ id: string }>(`select id from jobs where files_deleted_at is null and finished_at < now() - ($1 || ' days')::interval`, [String(RETENTION_DAYS)]);
  for (const { id } of old) {
    await getStorage().removePrefix(`jobs/${id}`);
    await fsp.rm(jobDirOf(id), { recursive: true, force: true });
    await q('update jobs set files_deleted_at = now(), video_key = null where id = $1', [id]);
    await addEvent(id, 'cleanup', `Files deleted after ${RETENTION_DAYS} days.`);
  }
  await q('delete from sessions where expires_at < now()');
  await q(`delete from login_tokens where expires_at < now() - interval '1 day'`);
  return old.length;
}

export async function startWorker() {
  const b = await boss();
  const runner = await makeRunner();
  for (const h of handlers) await h(b, runner);
  await reminders(b);
  await b.work(QUEUES.cleanup, async () => {
    console.log(`cleanup: files of ${await cleanup()} old jobs deleted`);
  });
  await b.schedule(QUEUES.cleanup, '17 4 * * *');
  console.log(`worker: ready (agent: ${runner.name}, storage: ${getStorage().kind}, data: ${dataDir()})`);
  return b;
}

export const downloadLink = (job: Job) => getStorage().signedUrl(videoKey(job.id), LINK_DAYS * 86400, `${(job.brand ?? 'reel').replace(/[^\w-]+/g, '-').toLowerCase()}-launchreel.mp4`);
