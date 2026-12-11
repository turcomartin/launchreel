import Link from 'next/link';
import { notFound } from 'next/navigation';
import { customerStep, getJob, isFinal, jobCards, jobEvents } from '@launchreel/db';
import { getStorage } from '@launchreel/storage';
import { requireUser } from '@/lib/auth';
import { CARD_FIELDS, STEP_LABELS, stateLabel } from '@/lib/labels';
import { chooseCard, retryJob } from '../../actions';
import { Refresher } from './refresher';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser(`/jobs/${id}`);
  const job = await getJob(id);
  // The same answer for "no such job" and "not your job".
  if (!job || (job.user_id !== user.id && !user.is_admin)) notFound();
  const step = customerStep(job.state);
  // After the click, the state stays awaiting_choice until the worker takes the job.
  const choosing = job.state === 'awaiting_choice' && !job.card_choice;
  const cards = choosing ? await jobCards(id) : [];
  const waitingEmail = job.state === 'queued' && !job.enqueued_at;
  const name = `${(job.brand ?? 'reel').replace(/[^\w-]+/g, '-').toLowerCase()}-launchreel.mp4`;
  const video = job.state === 'done' && job.video_key ? { play: await getStorage().signedUrl(job.video_key, 3600), download: await getStorage().signedUrl(job.video_key, 3600, name) } : null;
  const events = user.is_admin ? await jobEvents(id) : [];

  return (
    <>
      {!isFinal(job.state) && !choosing ? <Refresher id={id} state={job.state} /> : null}
      <p className="muted small" style={{ marginTop: 24 }}>
        <Link href="/dashboard">My reels</Link> / {job.brand ?? new URL(job.url).hostname}
      </p>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{job.brand ?? job.url}</h2>
        <span className={`tag ${job.state}`}>{stateLabel(job.state)}</span>
      </div>
      <p className="muted small">{job.url}</p>

      {step.index >= 0 ? (
        <ol className="steps" aria-label="Progress">
          {STEP_LABELS.map((l, i) => (
            <li key={l} className={i < step.index || job.state === 'done' ? 'done' : i === step.index ? 'now' : ''} aria-current={i === step.index ? 'step' : undefined}>
              {l}
            </li>
          ))}
        </ol>
      ) : null}

      {waitingEmail ? <p className="note">Open the link in your email to start this reel.</p> : null}
      {['queued', 'capturing', 'drafting_cards'].includes(job.state) && !waitingEmail ? <p className="panel">We look at your site and write 2 ideas. This page updates by itself. We also send you an email.</p> : null}
      {['scripting', 'critiquing'].includes(job.state) ? <p className="panel">We write the script, compose the music and review a draft. This takes a few minutes.</p> : null}
      {job.state === 'rendering' ? <p className="panel">We render your reel. This takes a few minutes. We send you an email when it is ready.</p> : null}

      {job.state === 'awaiting_choice' && !choosing ? <p className="panel">We have your choice. We start the script now.</p> : null}
      {choosing ? (
        <>
          <h2 style={{ marginTop: 8 }}>Choose the idea for your reel</h2>
          <p className="muted">Your choice is final for this reel. We make the film from the idea you choose.</p>
          <div className="grid two">
            {cards.map((c) => (
              <form key={c.id} action={chooseCard} className="panel card">
                <input type="hidden" name="jobId" value={id} />
                <input type="hidden" name="card" value={c.id} />
                <span className="tag">Idea {c.id}</span>
                <h3 style={{ marginTop: 10 }}>{c.title}</h3>
                <dl>
                  {CARD_FIELDS.map(([k, label]) => (
                    <div key={k}>
                      <dt>{label}</dt>
                      <dd>{c.body[k]}</dd>
                    </div>
                  ))}
                </dl>
                <button type="submit">Choose idea {c.id}</button>
              </form>
            ))}
          </div>
        </>
      ) : null}

      {video ? (
        <div className="player">
          <video src={video.play} controls playsInline preload="metadata" />
          <div>
            <h2>Your reel is ready</h2>
            <p className="muted">MP4, 1080 × 1920, 30 fps. The soundtrack is original: you can post it with sound, or mute it and add a trending sound in the app.</p>
            <p>
              <a className="btn" href={video.download}>
                Download the MP4
              </a>
            </p>
            {job.choice_words ? <p className="muted small">{job.choice_words}</p> : null}
            <p className="muted small">We delete the files 30 days after the reel is ready.</p>
          </div>
        </div>
      ) : null}
      {job.state === 'done' && !job.video_key ? <p className="panel">The files of this reel were deleted (30 days after it was ready).</p> : null}

      {job.state === 'error' ? (
        <div className="panel">
          <p className="error" role="alert">
            {job.error ?? 'Something failed.'}
          </p>
          <form action={retryJob} style={{ marginTop: 12 }}>
            <input type="hidden" name="jobId" value={id} />
            <button type="submit">Try again</button>
          </form>
          <p className="muted small">A failed reel does not count against your free reels.</p>
        </div>
      ) : null}
      {job.state === 'expired' ? <p className="panel">This reel expired: no idea was chosen in time. You can start a new one. It does not count against your free reels.</p> : null}

      {user.is_admin ? (
        <details className="panel" style={{ marginTop: 24 }}>
          <summary>Admin: events, cost and fixes</summary>
          <p className="muted small">
            Agent: {job.agent_engine ?? '-'} · cost ${job.cost_usd} · agent {job.agent_seconds} s · render {job.render_seconds} s
          </p>
          {Array.isArray(job.fixes) && job.fixes.length ? <pre className="small muted" style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(job.fixes, null, 2)}</pre> : null}
          <ul className="log">
            {events.map((e) => (
              <li key={e.id}>
                {e.at.toISOString().slice(11, 19)} [{e.state}] {e.message.split('\n')[0]}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}
