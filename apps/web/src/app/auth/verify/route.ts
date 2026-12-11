import { NextResponse, type NextRequest } from 'next/server';
import { publicUrl } from '@launchreel/db/mail';
import { consumeLoginToken, startSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? '';
  const r = token ? await consumeLoginToken(token) : null;
  if (!r) return NextResponse.redirect(`${publicUrl()}/login?error=${encodeURIComponent('This link is not valid or it is old. Ask for a new one.')}`);
  await startSession(r.user.id);
  return NextResponse.redirect(`${publicUrl()}${r.next}`);
}
