import { createHash, randomBytes } from 'node:crypto';
import pg from 'pg';
import { PgBoss } from 'pg-boss';
import { QUEUES, canMove, type JobState } from './states';

export * from './states';

export const databaseUrl = () => process.env.DATABASE_URL || 'postgres://launchreel:launchreel@127.0.0.1:5432/launchreel';

const g = globalThis as { __lrPool?: pg.Pool; __lrBoss?: Promise<PgBoss> };
export function pool(): pg.Pool {
  return (g.__lrPool ??= new pg.Pool({ connectionString: databaseUrl(), max: 10 }));
}
export async function q<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(text, params)).rows;
}
export async function one<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(text, params))[0];
}

/** One pg-boss instance per process. It creates the queues on first use. */
export function boss(): Promise<PgBoss> {
  return (g.__lrBoss ??= (async () => {
    const b = new PgBoss({ connectionString: databaseUrl() });
    b.on('error', (e) => console.error('pg-boss error:', e));
    await b.start();
    for (const name of Object.values(QUEUES)) await b.createQueue(name);
    return b;
  })());
}
export async function enqueue(queue: (typeof QUEUES)[keyof typeof QUEUES], data: { jobId: string }, opts: { startAfterSec?: number; retryLimit?: number } = {}) {
  const b = await boss();
  return b.send(queue, data, {
    retryLimit: opts.retryLimit ?? 1,
    retryDelay: 15,
    expireInSeconds: 30 * 60,
    ...(opts.startAfterSec ? { startAfter: opts.startAfterSec } : {}),
  });
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');

export type User = { id: string; email: string; is_admin: boolean; blocked: boolean; free_reels: number | null; created_at: Date };
export type Job = {
  id: string; user_id: string; url: string; state: JobState; error: string | null; brand: string | null; enqueued_at: Date | null;
  card_choice: 'A' | 'B' | null; choice_words: string | null; chosen_at: Date | null;
  spec: unknown; shot_list: string | null; fixes: unknown; video_key: string | null; agent_engine: string | null;
  cost_usd: string; agent_seconds: string; render_seconds: string;
  created_at: Date; updated_at: Date; finished_at: Date | null; files_deleted_at: Date | null;
};
export type JobEvent = { id: string; job_id: string; at: Date; state: string; message: string; data: unknown };
export type CardRow = { job_id: string; id: 'A' | 'B'; title: string; body: Record<string, string> };

export const getJob = (id: string) => one<Job>('select * from jobs where id = $1', [id]);
export const jobEvents = (id: string) => q<JobEvent>('select * from job_events where job_id = $1 order by id', [id]);
export const jobCards = (id: string) => q<CardRow>('select * from cards where job_id = $1 order by id', [id]);

export async function addEvent(jobId: string, state: string, message: string, data?: unknown) {
  await q('insert into job_events (job_id, state, message, data) values ($1, $2, $3, $4)', [jobId, state, message, data === undefined ? null : JSON.stringify(data)]);
}

/** Move a job to a new state. Returns false (and changes nothing) if the move is not allowed. */
export async function moveJob(jobId: string, to: JobState, message: string, patch: Partial<Record<'error' | 'brand' | 'spec' | 'shot_list' | 'fixes' | 'video_key' | 'agent_engine', unknown>> = {}, data?: unknown): Promise<boolean> {
  const client = await pool().connect();
  try {
    await client.query('begin');
    const cur = (await client.query<{ state: JobState }>('select state from jobs where id = $1 for update', [jobId])).rows[0];
    if (!cur || !canMove(cur.state, to)) {
      await client.query('rollback');
      return false;
    }
    const merged: Record<string, unknown> = { ...patch };
    if (to !== 'error' && !('error' in merged)) merged.error = null;
    const sets = ['state = $2', 'updated_at = now()'];
    const vals: unknown[] = [jobId, to];
    for (const [k, v] of Object.entries(merged)) {
      vals.push((k === 'spec' || k === 'fixes') && v !== null ? JSON.stringify(v) : v);
      sets.push(`${k} = $${vals.length}`);
    }
    if (to === 'done' || to === 'error' || to === 'expired') sets.push('finished_at = now()');
    await client.query(`update jobs set ${sets.join(', ')} where id = $1`, vals);
    await client.query('insert into job_events (job_id, state, message, data) values ($1, $2, $3, $4)', [jobId, to, message, data === undefined ? null : JSON.stringify(data)]);
    await client.query('commit');
    return true;
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}

export async function addCost(jobId: string, u: { costUsd?: number; seconds?: number }, renderSeconds = 0) {
  await q('update jobs set cost_usd = cost_usd + $2, agent_seconds = agent_seconds + $3, render_seconds = render_seconds + $4, updated_at = now() where id = $1', [jobId, u.costUsd ?? 0, u.seconds ?? 0, renderSeconds]);
}

export async function queueEmail(to: string, kind: string, subject: string, body: string, jobId?: string) {
  await q('insert into emails (to_email, kind, subject, body, job_id) values ($1, $2, $3, $4, $5)', [to, kind, subject, body, jobId ?? null]);
}

export async function closeDb() {
  if (g.__lrBoss) await (await g.__lrBoss).stop({ graceful: true, timeout: 5000 }).catch(() => {});
  if (g.__lrPool) await g.__lrPool.end();
  g.__lrBoss = undefined;
  g.__lrPool = undefined;
}

/** Put the confirmed, waiting jobs of a user into the queue. Each job goes in once. */
export async function enqueueWaitingJobs(userId: string): Promise<string[]> {
  const rows = await q<{ id: string }>(`update jobs set enqueued_at = now() where user_id = $1 and state = 'queued' and enqueued_at is null returning id`, [userId]);
  for (const r of rows) {
    await enqueue(QUEUES.capture, { jobId: r.id });
    await addEvent(r.id, 'queued', 'Email confirmed. The job is in the queue.');
  }
  return rows.map((r) => r.id);
}
