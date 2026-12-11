'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Polls the job state every 3 s and reloads the page data when it changes. */
export function Refresher({ id, state }: { id: string; state: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const r = await fetch(`/api/jobs/${id}`, { cache: 'no-store' });
        if (r.ok && (await r.json()).state !== state) router.refresh();
      } catch {
        // offline: try again on the next tick
      }
    }, 3000);
    return () => clearInterval(t);
  }, [id, state, router]);
  return null;
}
