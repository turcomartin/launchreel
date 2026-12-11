import { NextResponse } from 'next/server';
import { customerStep, getJob } from '@launchreel/db';
import { currentUser } from '@/lib/auth';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const job = user && /^[0-9a-f-]{36}$/.test(id) ? await getJob(id) : undefined;
  if (!user || !job || (job.user_id !== user.id && !user.is_admin)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json({ id: job.id, state: job.state, step: customerStep(job.state).step, updatedAt: job.updated_at }, { headers: { 'cache-control': 'no-store' } });
}
