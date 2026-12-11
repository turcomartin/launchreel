import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { FREE_REELS } from '@/lib/jobs';
import { submitUrl } from './actions';

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await currentUser();
  return (
    <>
      <section className="hero">
        <h1>
          Your site.
          <br />
          <span className="grad">A launch reel.</span>
        </h1>
        <p className="lead">Paste the URL of your site or app. Choose 1 of 2 ideas. Get a 20-second vertical reel (1080 × 1920) with an original soundtrack.</p>
        {sp.error ? (
          <p className="error" role="alert">
            {sp.error}
          </p>
        ) : null}
        <form action={submitUrl} className="stack" style={{ marginTop: 16 }}>
          <label>
            URL of your site
            <input type="text" name="url" inputMode="url" autoComplete="url" placeholder="https://your-site.com" defaultValue={sp.url ?? ''} required />
          </label>
          {user ? (
            <p className="muted small">The reel goes to {user.email}.</p>
          ) : (
            <label>
              Your email
              <input type="email" name="email" autoComplete="email" placeholder="you@your-site.com" defaultValue={sp.email ?? ''} required />
            </label>
          )}
          <label className="check">
            <input type="checkbox" name="rights" required />
            <span>
              I have the right to use the content of this site, and I accept the <Link href="/terms">terms</Link> and the <Link href="/privacy">privacy policy</Link>.
            </span>
          </label>
          <div>
            <button type="submit">Make my reel</button>
          </div>
          <p className="muted small">{FREE_REELS()} free reels per account. No payment data.</p>
        </form>
      </section>

      <section className="grid three" style={{ marginTop: 40 }}>
        <div className="panel">
          <h3>1. We look at your site</h3>
          <p className="muted">Screenshots on desktop and phone, your logo, your colors, your words.</p>
        </div>
        <div className="panel">
          <h3>2. You choose the idea</h3>
          <p className="muted">We write 2 ideas for the film. You choose one with a click.</p>
        </div>
        <div className="panel">
          <h3>3. You get the reel</h3>
          <p className="muted">An MP4 for Reels, TikTok and Shorts. Every word in it is from your site.</p>
        </div>
      </section>
    </>
  );
}
