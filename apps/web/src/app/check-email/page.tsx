import { one } from '@launchreel/db';

export default async function CheckEmail({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { email = '' } = await searchParams;
  // Development aid: without SMTP, no email leaves the server. Show the newest link of the outbox.
  const dev = process.env.NODE_ENV !== 'production' && !process.env.SMTP_URL ? await one<{ body: string }>(`select body from emails where to_email = $1 and kind = 'login' order by id desc limit 1`, [email.toLowerCase()]) : undefined;
  const link = dev?.body.match(/https?:\/\/\S+/)?.[0];
  return (
    <section className="hero">
      <h2>Check your email</h2>
      <p className="lead">We sent a link to {email || 'your email'}. Open it to continue. The link works once, for 30 minutes.</p>
      <p className="muted">Your reel starts when you open the link.</p>
      {link ? (
        <p className="note">
          Development mode (no SMTP_URL): <a href={link}>open the link</a>
        </p>
      ) : null}
    </section>
  );
}
