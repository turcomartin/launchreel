'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { QUEUES, addEvent, enqueue, enqueueWaitingJobs, getJob, jobCards, moveJob, q } from '@launchreel/db';
import { currentUser, endSession, findOrCreateUser, normalizeEmail, requireAdmin, safeNext, sendLoginLink, validEmail } from '@/lib/auth';
import { createJob } from '@/lib/jobs';

const fail = (path: string, error: string, extra: Record<string, string> = {}): never => redirect(`${path}?${new URLSearchParams({ error, ...extra })}`);

/** Landing form: URL + email. The job starts after the email is confirmed. */
export async function submitUrl(form: FormData) {
  const url = String(form.get('url') ?? '').trim();
  const session = await currentUser();
  const email = session?.email ?? normalizeEmail(String(form.get('email') ?? ''));
  const keep = { url, email: session ? '' : email };
  if (!url) fail('/', 'Enter the URL of your site.', keep);
  if (!validEmail(email)) fail('/', 'Enter a valid email.', keep);
  if (form.get('rights') !== 'on') fail('/', 'Confirm that you have the right to use the content of this site.', keep);
  const user = session ?? (await findOrCreateUser(email, true));
  if (session) await q('update users set accepted_terms_at = coalesce(accepted_terms_at, now()) where id = $1', [user.id]);
  const r = await createJob(user, url);
  if (!r.ok) return fail('/', r.error, keep);
  if (session) {
    await enqueueWaitingJobs(user.id);
    redirect(`/jobs/${r.job.id}`);
  }
  await addEvent(r.job.id, 'queued', 'Waiting for the customer to confirm the email.');
  await sendLoginLink(user, `/jobs/${r.job.id}`, r.job.id);
  redirect(`/check-email?email=${encodeURIComponent(email)}`);
}

export async function requestLogin(form: FormData) {
  const email = normalizeEmail(String(form.get('email') ?? ''));
  const next = safeNext(String(form.get('next') ?? ''));
  if (!validEmail(email)) fail('/login', 'Enter a valid email.', { next });
  // The same answer for a known and an unknown email: the page does not tell who has an account.
  const user = await findOrCreateUser(email, false);
  if (!user.blocked) await sendLoginLink(user, next);
  redirect(`/check-email?email=${encodeURIComponent(email)}`);
}

export async function logout() {
  await endSession();
  redirect('/');
}

/** The customer's click on one of the 2 ideas. This is the approval of the Director's card. */
export async function chooseCard(form: FormData) {
  const jobId = String(form.get('jobId') ?? '');
  const id = String(form.get('card') ?? '');
  const user = await currentUser();
  const job = await getJob(jobId);
  if (!user || !job || job.user_id !== user.id) redirect('/dashboard');
  if (id !== 'A' && id !== 'B') redirect(`/jobs/${jobId}`);
  const card = (await jobCards(jobId)).find((c) => c.id === id);
  if (!card) redirect(`/jobs/${jobId}`);
  const words = `I choose idea ${id}: ${card.title}`;
  const rows = await q(`update jobs set card_choice = $2, choice_words = $3, chosen_at = now(), updated_at = now() where id = $1 and state = 'awaiting_choice' and card_choice is null returning id`, [jobId, id, words]);
  if (rows.length) {
    await addEvent(jobId, 'awaiting_choice', `The customer chose idea ${id}: "${card.title}".`);
    await enqueue(QUEUES.script, { jobId });
  }
  revalidatePath(`/jobs/${jobId}`);
  redirect(`/jobs/${jobId}`);
}

async function restart(jobId: string, why: string) {
  if (!(await moveJob(jobId, 'queued', why))) return;
  await q('update jobs set card_choice = null, choice_words = null, chosen_at = null, enqueued_at = now() where id = $1', [jobId]);
  await enqueue(QUEUES.capture, { jobId });
}

export async function retryJob(form: FormData) {
  const jobId = String(form.get('jobId') ?? '');
  const user = await currentUser();
  const job = await getJob(jobId);
  if (!user || !job || (job.user_id !== user.id && !user.is_admin)) redirect('/dashboard');
  if (job.state === 'error') await restart(jobId, user.is_admin && job.user_id !== user.id ? 'Retry by an admin.' : 'Retry by the customer.');
  redirect(form.get('back') === 'admin' ? '/admin' : `/jobs/${jobId}`);
}

export async function setBlocked(form: FormData) {
  const admin = await requireAdmin();
  const userId = String(form.get('userId') ?? '');
  if (userId !== admin.id) {
    await q('update users set blocked = $2 where id = $1', [userId, form.get('blocked') === '1']);
    if (form.get('blocked') === '1') await q('delete from sessions where user_id = $1', [userId]);
  }
  redirect('/admin');
}

export async function setQuota(form: FormData) {
  await requireAdmin();
  const n = Number(form.get('quota'));
  if (Number.isInteger(n) && n >= 0 && n <= 1000) await q('update users set free_reels = $2 where id = $1', [String(form.get('userId') ?? ''), n]);
  redirect('/admin');
}
