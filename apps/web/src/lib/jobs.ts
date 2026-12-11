import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { checkUrl, UrlNotAllowed } from '@launchreel/capture/ssrf';
import { one, type Job, type User } from '@launchreel/db';

export const FREE_REELS = () => Number(process.env.FREE_REELS_PER_USER ?? 2);
const MAX_PER_IP_PER_DAY = () => Number(process.env.MAX_JOBS_PER_IP_PER_DAY ?? 5);

export async function clientIpHash(): Promise<string> {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  return createHash('sha256').update(`${ip}\n${process.env.FILES_SECRET ?? 'dev-only-secret'}`).digest('hex').slice(0, 32);
}

/** Jobs that count against the free quota: all but failed and expired ones. */
export async function usedReels(userId: string): Promise<number> {
  return Number((await one<{ n: string }>(`select count(*) n from jobs where user_id = $1 and state not in ('error', 'expired')`, [userId]))!.n);
}
export const quotaOf = (user: User) => user.free_reels ?? FREE_REELS();

export type NewJobResult = { ok: true; job: Job } | { ok: false; error: string };

export async function createJob(user: User, rawUrl: string): Promise<NewJobResult> {
  let url: URL;
  try {
    url = await checkUrl(rawUrl.includes('://') ? rawUrl : `https://${rawUrl}`, { allowPrivate: process.env.CAPTURE_ALLOW_PRIVATE === '1' });
  } catch (e) {
    return { ok: false, error: e instanceof UrlNotAllowed ? `We cannot use this URL: ${e.reason}.` : 'We cannot use this URL.' };
  }
  if (user.blocked) return { ok: false, error: 'This account is blocked.' };
  if ((await usedReels(user.id)) >= quotaOf(user)) return { ok: false, error: `You used your ${quotaOf(user)} free reels.` };
  const ipHash = await clientIpHash();
  const fromIp = Number((await one<{ n: string }>(`select count(*) n from jobs where ip_hash = $1 and created_at > now() - interval '1 day'`, [ipHash]))!.n);
  if (fromIp >= MAX_PER_IP_PER_DAY()) return { ok: false, error: 'Too many reels from this network today. Try again tomorrow.' };
  const job = (await one<Job>('insert into jobs (user_id, url, ip_hash) values ($1, $2, $3) returning *', [user.id, url.href, ipHash]))!;
  return { ok: true, job };
}
