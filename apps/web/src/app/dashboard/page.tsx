import Link from 'next/link';
import { q, type Job } from '@launchreel/db';
import { requireUser } from '@/lib/auth';
import { quotaOf, usedReels } from '@/lib/jobs';
import { stateLabel } from '@/lib/labels';

export default async function Dashboard() {
  const user = await requireUser('/dashboard');
  const jobs = await q<Job>('select * from jobs where user_id = $1 order by created_at desc limit 100', [user.id]);
  const used = await usedReels(user.id);
  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', margin: '24px 0' }}>
        <h2 style={{ margin: 0 }}>My reels</h2>
        <span className="muted small">
          {used} of {quotaOf(user)} free reels used
        </span>
      </div>
      {jobs.length === 0 ? (
        <div className="panel">
          <p>No reels yet.</p>
          <Link className="btn" href="/">
            Make my first reel
          </Link>
        </div>
      ) : (
        <div className="panel scroll">
          <table>
            <thead>
              <tr>
                <th>Site</th>
                <th>State</th>
                <th>Made</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td>
                    <b>{j.brand ?? new URL(j.url).hostname}</b>
                    <div className="muted small">{j.url}</div>
                  </td>
                  <td>
                    <span className={`tag ${j.state}`}>{stateLabel(j.state)}</span>
                  </td>
                  <td className="muted">{j.created_at.toISOString().slice(0, 10)}</td>
                  <td>
                    <Link className="btn small ghost" href={`/jobs/${j.id}`}>
                      {j.state === 'awaiting_choice' ? 'Choose' : 'Open'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ marginTop: 20 }}>
        <Link className="btn ghost" href="/">
          New reel
        </Link>
      </p>
    </>
  );
}
