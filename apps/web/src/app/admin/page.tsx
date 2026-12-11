import Link from 'next/link';
import { q, type JobState } from '@launchreel/db';
import { requireAdmin } from '@/lib/auth';
import { FREE_REELS } from '@/lib/jobs';
import { stateLabel } from '@/lib/labels';
import { retryJob, setBlocked, setQuota } from '../actions';

type Row = { id: string; url: string; brand: string | null; state: JobState; email: string; user_id: string; cost_usd: string; agent_seconds: string; render_seconds: string; agent_engine: string | null; created_at: Date; error_event: string | null };

export default async function Admin() {
  const admin = await requireAdmin();
  const [jobs, counts, totals, users, emails] = await Promise.all([
    q<Row>(`select j.id, j.url, j.brand, j.state, j.user_id, u.email, j.cost_usd, j.agent_seconds, j.render_seconds, j.agent_engine, j.created_at,
              (select message from job_events e where e.job_id = j.id and e.state = 'error' order by e.id desc limit 1) error_event
            from jobs j join users u on u.id = j.user_id order by j.created_at desc limit 50`),
    q<{ state: JobState; n: string }>('select state, count(*) n from jobs group by state order by state'),
    q<{ cost: string; render: string; n: string }>(`select coalesce(sum(cost_usd), 0) cost, coalesce(sum(render_seconds), 0) render, count(*) n from jobs where created_at > now() - interval '30 days'`),
    q<{ id: string; email: string; blocked: boolean; is_admin: boolean; free_reels: number | null; jobs: string }>(`select u.id, u.email, u.blocked, u.is_admin, u.free_reels, (select count(*) from jobs j where j.user_id = u.id) jobs from users u order by u.created_at desc limit 50`),
    q<{ id: string; to_email: string; kind: string; subject: string; created_at: Date; sent_at: Date | null; error: string | null }>('select id, to_email, kind, subject, created_at, sent_at, error from emails order by id desc limit 15'),
  ]);
  return (
    <>
      <h2 style={{ marginTop: 24 }}>Admin</h2>
      <div className="grid three">
        <div className="panel">
          <div className="muted small">Jobs, last 30 days</div>
          <div className="stat">{totals[0].n}</div>
        </div>
        <div className="panel">
          <div className="muted small">Agent cost, last 30 days</div>
          <div className="stat">${Number(totals[0].cost).toFixed(2)}</div>
        </div>
        <div className="panel">
          <div className="muted small">Render time, last 30 days</div>
          <div className="stat">{(Number(totals[0].render) / 60).toFixed(0)} min</div>
        </div>
      </div>
      <p className="row" style={{ margin: '16px 0' }}>
        {counts.map((c) => (
          <span key={c.state} className={`tag ${c.state}`}>
            {stateLabel(c.state)}: {c.n}
          </span>
        ))}
      </p>

      <h3>Latest jobs</h3>
      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Site</th>
              <th>Customer</th>
              <th>State</th>
              <th>Agent</th>
              <th>Cost</th>
              <th>Agent s</th>
              <th>Render s</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td>
                  <Link href={`/jobs/${j.id}`}>{j.brand ?? j.url}</Link>
                  <div className="muted small">{j.created_at.toISOString().slice(0, 16).replace('T', ' ')}</div>
                  {j.state === 'error' && j.error_event ? <div className="small" style={{ color: 'var(--bad)' }}>{j.error_event.split('\n')[0].slice(0, 160)}</div> : null}
                </td>
                <td>{j.email}</td>
                <td>
                  <span className={`tag ${j.state}`}>{stateLabel(j.state)}</span>
                </td>
                <td>{j.agent_engine ?? '-'}</td>
                <td>${j.cost_usd}</td>
                <td>{j.agent_seconds}</td>
                <td>{j.render_seconds}</td>
                <td>
                  {j.state === 'error' ? (
                    <form action={retryJob}>
                      <input type="hidden" name="jobId" value={j.id} />
                      <input type="hidden" name="back" value="admin" />
                      <button className="small ghost">Retry</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginTop: 28 }}>Accounts</h3>
      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Jobs</th>
              <th>Free reels</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.email} {u.is_admin ? <span className="tag">admin</span> : null} {u.blocked ? <span className="tag error">blocked</span> : null}
                </td>
                <td>{u.jobs}</td>
                <td>
                  <form action={setQuota} className="row">
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="number" name="quota" min={0} max={1000} defaultValue={u.free_reels ?? FREE_REELS()} style={{ width: 90, padding: '6px 10px' }} aria-label={`Free reels for ${u.email}`} />
                    <button className="small ghost">Save</button>
                  </form>
                </td>
                <td>
                  {u.id !== admin.id ? (
                    <form action={setBlocked}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="blocked" value={u.blocked ? '0' : '1'} />
                      <button className="small ghost">{u.blocked ? 'Unblock' : 'Block'}</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 style={{ marginTop: 28 }}>Email outbox</h3>
      <div className="panel scroll">
        <table>
          <thead>
            <tr>
              <th>To</th>
              <th>Kind</th>
              <th>Subject</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {emails.map((e) => (
              <tr key={e.id}>
                <td>{e.to_email}</td>
                <td>{e.kind}</td>
                <td>{e.subject}</td>
                <td className="muted">{e.error ? `error: ${e.error}` : e.sent_at ? 'sent' : 'not sent (no SMTP_URL)'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
