import { redirect } from 'next/navigation';
import { currentUser, safeNext } from '@/lib/auth';
import { requestLogin } from '../actions';

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (await currentUser()) redirect(safeNext(sp.next));
  return (
    <section className="hero">
      <h2>Log in</h2>
      <p className="muted">We send a link to your email. No password.</p>
      {sp.error ? (
        <p className="error" role="alert">
          {sp.error}
        </p>
      ) : null}
      <form action={requestLogin} className="stack" style={{ marginTop: 16 }}>
        <input type="hidden" name="next" value={safeNext(sp.next)} />
        <label>
          Your email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <div>
          <button type="submit">Send the link</button>
        </div>
      </form>
    </section>
  );
}
