// Effect services of the worker. A stage asks for services; a Layer supplies them.
// The libraries below them (capture, render, agent, db, storage) are plain async code:
// each call is wrapped here once, with a typed error.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Context, Effect, Layer, Schedule } from 'effect';
import { makeRunner, type AgentRunner } from '@launchreel/agent';
import { MaterialsRefused, UrlNotAllowed, capture, ingestMaterials, type Capture } from '@launchreel/capture';
import * as db from '@launchreel/db';
import { publicUrl, sendEmail } from '@launchreel/db/mail';
import * as render from '@launchreel/render';
import { dataDir, getStorage, syncDown, syncUp } from '@launchreel/storage';
import { GateFailed, MaterialsRejected, StepFailed, UrlRefused } from './errors';

/** Wrap a promise step. A throw becomes StepFailed with the step name. */
export const step = <A>(name: string, run: () => Promise<A>): Effect.Effect<A, StepFailed> =>
  Effect.tryPromise({ try: run, catch: (cause) => new StepFailed({ step: name, cause }) });

/** Short retry for small network steps (storage, email, database writes after long work). */
const transient = { schedule: Schedule.exponential('500 millis'), times: 3 };

// ---------- settings ----------
export class Settings extends Context.Service<
  Settings,
  { readonly allowPrivateUrls: boolean; readonly remindAfterSec: number; readonly expireAfterSec: number; readonly retentionDays: number; readonly linkDays: number }
>()('launchreel/Settings') {}

export const SettingsLive = Layer.sync(Settings, () => ({
  allowPrivateUrls: process.env.CAPTURE_ALLOW_PRIVATE === '1',
  remindAfterSec: Number(process.env.REMIND_AFTER_HOURS ?? 24) * 3600,
  expireAfterSec: Number(process.env.EXPIRE_AFTER_DAYS ?? 7) * 86400,
  retentionDays: Number(process.env.RETENTION_DAYS ?? 30),
  linkDays: 7,
}));

// ---------- job log ----------
/** One line of progress for a job. The queue layer also writes it to job_events. */
export class JobLog extends Context.Service<JobLog, { readonly info: (message: string) => Effect.Effect<void> }>()('launchreel/JobLog') {}

export const consoleJobLog = (prefix: () => string) => Layer.succeed(JobLog, { info: (m) => Effect.sync(() => console.log(`${prefix()} ${m}`)) });

// ---------- agent ----------
export class Agent extends Context.Service<Agent, AgentRunner>()('launchreel/Agent') {}
export const AgentLive = Layer.effect(Agent, step('agent: start', () => makeRunner()).pipe(Effect.orDie));

// ---------- studio: capture, music, render, measurements, gates ----------
export class Studio extends Context.Service<
  Studio,
  {
    readonly capture: (url: string, jobDir: string) => Effect.Effect<Capture, UrlRefused | StepFailed, Settings | JobLog>;
    /** Photos and clips of the user. `base` is the capture of the site, when there is one. */
    readonly ingest: (srcDir: string, jobDir: string, base?: Capture) => Effect.Effect<Capture, MaterialsRejected | StepFailed, JobLog>;
    readonly directorCardGate: (jobDir: string) => Effect.Effect<void, GateFailed | StepFailed, JobLog>;
    readonly critiqueInputsGate: (files: ReadonlyArray<string>) => Effect.Effect<void, GateFailed | StepFailed, JobLog>;
    readonly composeMusic: (...a: Parameters<typeof render.composeMusic>) => Effect.Effect<Awaited<ReturnType<typeof render.composeMusic>>, StepFailed>;
    readonly renderReel: (o: render.RenderOptions) => Effect.Effect<Awaited<ReturnType<typeof render.renderReel>>, StepFailed>;
    readonly renderStills: (...a: Parameters<typeof render.renderStills>) => Effect.Effect<string[], StepFailed>;
    readonly contactSheet: (...a: Parameters<typeof render.contactSheet>) => Effect.Effect<boolean, StepFailed>;
    readonly cutStrips: (...a: Parameters<typeof render.cutStrips>) => Effect.Effect<{ ok: boolean; out: string }, StepFailed>;
    readonly analyzeAudio: (...a: Parameters<typeof render.analyzeAudio>) => Effect.Effect<render.AudioReport, StepFailed>;
    readonly qcFrames: (...a: Parameters<typeof render.qcFrames>) => Effect.Effect<string, StepFailed>;
    readonly probe: (file: string) => Effect.Effect<render.Probe, StepFailed>;
  }
>()('launchreel/Studio') {}

export const StudioLive = Layer.succeed(Studio, {
  capture: (url, jobDir) =>
    Effect.gen(function* () {
      const settings = yield* Settings;
      const log = yield* JobLog;
      // The capture library logs from inside a promise: collect the lines, write them after.
      const lines: string[] = [];
      const c = yield* Effect.tryPromise({
        try: () => capture(url, jobDir, { allowPrivate: settings.allowPrivateUrls, log: (m) => lines.push(m) }),
        catch: (cause) => (cause instanceof UrlNotAllowed ? new UrlRefused({ reason: cause.reason }) : new StepFailed({ step: 'capture', cause })),
      });
      for (const l of lines) yield* log.info(l);
      return c;
    }),
  ingest: (srcDir, jobDir, base) =>
    Effect.gen(function* () {
      const log = yield* JobLog;
      const lines: string[] = [];
      const c = yield* Effect.tryPromise({
        try: () => ingestMaterials(srcDir, jobDir, { base, log: (m) => lines.push(m) }),
        catch: (cause) => (cause instanceof MaterialsRefused ? new MaterialsRejected({ reason: cause.reason }) : new StepFailed({ step: 'materials', cause })),
      });
      for (const l of lines) yield* log.info(l);
      return c;
    }),
  directorCardGate: (jobDir) =>
    Effect.gen(function* () {
      const g = yield* step('gate: check_director_card.py', () => render.directorCardGate(path.join(jobDir, 'DIRECTOR.md')));
      yield* (yield* JobLog).info(`gate: ${g.out.split('\n')[0].replace(/ \(.*\)\.?$/, '')}`);
      if (!g.pass) return yield* new GateFailed({ gate: 'director-card', output: g.out });
    }),
  critiqueInputsGate: (files) =>
    Effect.gen(function* () {
      const g = yield* step('gate: check_inputs.py', () => render.critiqueInputsGate([...files]));
      yield* (yield* JobLog).info(`critique inputs: ${g.out.split('\n').pop()}`);
      if (!g.pass) return yield* new GateFailed({ gate: 'critique-inputs', output: g.out });
    }),
  composeMusic: (...a) => step('music', () => render.composeMusic(...a)),
  renderReel: (o) => step(o.previz ? 'render: previz' : 'render: final', () => render.renderReel(o)),
  renderStills: (...a) => step('render: stills', () => render.renderStills(...a)),
  contactSheet: (...a) => step('contact sheet', () => render.contactSheet(...a)),
  cutStrips: (...a) => step('cut strips', () => render.cutStrips(...a)),
  analyzeAudio: (...a) => step('analyze audio', () => render.analyzeAudio(...a)),
  qcFrames: (...a) => step('qc frames', () => render.qcFrames(...a)),
  probe: (file) => step('ffprobe', () => render.probe(file)),
});

// ---------- job files: the job folder and its copy in storage ----------
export const jobDirOf = (id: string) => path.join(dataDir(), 'jobs', id);
export const videoKey = (id: string) => `jobs/${id}/reel.mp4`;
const workPrefix = (id: string) => `jobs/${id}/work`;
const skipSync = (rel: string) => rel === 'agent' || rel === 'stems' || rel === 'reel.mp4';

export class JobFiles extends Context.Service<
  JobFiles,
  {
    /** The job folder. If this machine does not have it, it comes from storage. */
    readonly open: (jobId: string) => Effect.Effect<string, StepFailed>;
    readonly save: (jobId: string) => Effect.Effect<void, StepFailed>;
    readonly publishVideo: (jobId: string, file: string) => Effect.Effect<string, StepFailed>;
    readonly remove: (jobId: string) => Effect.Effect<void, StepFailed>;
    readonly downloadLink: (job: db.Job) => Effect.Effect<string, StepFailed, Settings>;
  }
>()('launchreel/JobFiles') {}

export const JobFilesLive = Layer.succeed(JobFiles, {
  open: (id) =>
    step('files: open the job folder', async () => {
      const dir = jobDirOf(id);
      if (!fs.existsSync(dir)) {
        await fsp.mkdir(dir, { recursive: true });
        await syncDown(getStorage(), workPrefix(id), dir);
      }
      return dir;
    }),
  save: (id) => step('files: save the job folder', () => syncUp(getStorage(), jobDirOf(id), workPrefix(id), skipSync)).pipe(Effect.retry(transient), Effect.asVoid),
  publishVideo: (id, file) => step('files: upload the reel', () => getStorage().putFile(videoKey(id), file, 'video/mp4')).pipe(Effect.retry(transient), Effect.as(videoKey(id))),
  remove: (id) =>
    step('files: delete', async () => {
      await getStorage().removePrefix(`jobs/${id}`);
      await fsp.rm(jobDirOf(id), { recursive: true, force: true });
    }),
  downloadLink: (job) =>
    Effect.gen(function* () {
      const { linkDays } = yield* Settings;
      const name = `${(job.brand ?? 'reel').replace(/[^\w-]+/g, '-').toLowerCase()}-launchreel.mp4`;
      return yield* step('files: sign a link', () => getStorage().signedUrl(videoKey(job.id), linkDays * 86400, name));
    }),
});

// ---------- jobs: database rows, queue, email ----------
type Queue = (typeof db.QUEUES)[keyof typeof db.QUEUES];
export class Jobs extends Context.Service<
  Jobs,
  {
    readonly get: (id: string) => Effect.Effect<db.Job | undefined, StepFailed>;
    readonly move: (...a: Parameters<typeof db.moveJob>) => Effect.Effect<boolean, StepFailed>;
    readonly event: (id: string, state: string, message: string) => Effect.Effect<void, StepFailed>;
    readonly cost: (...a: Parameters<typeof db.addCost>) => Effect.Effect<void, StepFailed>;
    readonly sql: (text: string, params?: unknown[]) => Effect.Effect<ReadonlyArray<Record<string, unknown>>, StepFailed>;
    readonly enqueue: (queue: Queue, jobId: string, opts?: { startAfterSec?: number; retryLimit?: number }) => Effect.Effect<void, StepFailed>;
    /** Email to the owner of the job. A failed send does not fail the stage. */
    readonly notify: (job: db.Job, kind: string, subject: string, body: string) => Effect.Effect<void>;
    readonly url: (id: string) => string;
  }
>()('launchreel/Jobs') {}

export const JobsLive = Layer.succeed(Jobs, {
  get: (id) => step('db: get job', () => db.getJob(id)),
  move: (...a) => step('db: move job', () => db.moveJob(...a)).pipe(Effect.retry(transient)),
  event: (id, state, message) => step('db: event', () => db.addEvent(id, state, message)),
  cost: (...a) => step('db: cost', () => db.addCost(...a)),
  sql: (text, params) => step('db: query', () => db.q(text, params)).pipe(Effect.retry(transient)),
  enqueue: (queue, jobId, opts) => step(`queue: send ${queue}`, () => db.enqueue(queue, { jobId }, opts)).pipe(Effect.retry(transient), Effect.asVoid),
  notify: (job, kind, subject, body) =>
    step('email', async () => {
      const user = await db.one<db.User>('select * from users where id = $1', [job.user_id]);
      if (user) await sendEmail(user.email, kind, subject, body, job.id);
    }).pipe(
      Effect.retry(transient),
      Effect.catch((e) => Effect.sync(() => console.error(`[${job.id.slice(0, 8)}] ${e.message}`))),
    ),
  url: (id) => `${publicUrl()}/jobs/${id}`,
});

/** Everything a stage needs, but JobLog (the caller chooses where the lines go). */
export const WorkerLive = Layer.mergeAll(SettingsLive, AgentLive, StudioLive, JobFilesLive, JobsLive);
