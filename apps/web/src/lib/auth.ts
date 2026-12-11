// Login by magic link. No passwords. Only the SHA-256 of each token is in the database.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { enqueueWaitingJobs, newToken, one, q, sha256, type User } from '@launchreel/db';
import { publicUrl, sendEmail } from '@launchreel/db/mail';

const COOKIE = 'lr_session';
const SESSION_DAYS = 30;
const LINK_MINUTES = 30;

export const normalizeEmail = (raw: string) => raw.trim().toLowerCase();
export const validEmail = (e: string) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const adminEmails = () => (process.env.ADMIN_EMAILS ?? '').split(',').map(normalizeEmail).filter(Boolean);

export async function findOrCreateUser(email: string, acceptedTerms: boolean): Promise<User> {
  const admin = adminEmails().includes(email);
  return (await one<User>(
    `insert into users (email, is_admin, accepted_terms_at) values ($1, $2, case when $3 then now() end)
     on conflict (email) do update set is_admin = users.is_admin or excluded.is_admin, accepted_terms_at = coalesce(users.accepted_terms_at, excluded.accepted_terms_at)
     returning *`,
    [email, admin, acceptedTerms],
  ))!;
}

/** Only relative paths inside the app. Stops open redirects. */
export const safeNext = (next: string | null | undefined) => (next && /^\/[\w\-/]*$/.test(next) && !next.startsWith('//') ? next : '/dashboard');

export async function sendLoginLink(user: User, next: string, jobId?: string) {
  const token = newToken();
  await q(`insert into login_tokens (token_hash, user_id, next_path, expires_at) values ($1, $2, $3, now() + ($4 || ' minutes')::interval)`, [sha256(token), user.id, safeNext(next), String(LINK_MINUTES)]);
  const link = `${publicUrl()}/auth/verify?token=${token}`;
  await sendEmail(user.email, 'login', 'Your launchreel link', `Open this link to continue. It works once, for ${LINK_MINUTES} minutes.\n\n${link}\n\nIf you did not ask for it, ignore this email.`, jobId);
}

/** Uses a login token once. Returns the user and where to go, or null. */
export async function consumeLoginToken(token: string): Promise<{ user: User; next: string } | null> {
  const row = await one<{ user_id: string; next_path: string | null }>(`update login_tokens set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning user_id, next_path`, [sha256(token)]);
  if (!row) return null;
  const user = await one<User>('select * from users where id = $1', [row.user_id]);
  if (!user || user.blocked) return null;
  await enqueueWaitingJobs(user.id); // the email is confirmed: the waiting jobs can start
  return { user, next: safeNext(row.next_path) };
}

export async function startSession(userId: string) {
  const token = newToken();
  await q(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)`, [sha256(token), userId, String(SESSION_DAYS)]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_DAYS * 86400 });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q('delete from sessions where token_hash = $1', [sha256(token)]);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = await one<User>(`select u.* from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [sha256(token)]);
  return user && !user.blocked ? user : null;
}

export async function requireUser(next: string): Promise<User> {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser('/admin');
  if (!user.is_admin) redirect('/dashboard');
  return user;
}
