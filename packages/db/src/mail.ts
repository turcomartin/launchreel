// Transactional email. Every email goes to the `emails` table first (the outbox).
// With SMTP_URL set, it is also sent. Without it, the email stays in the outbox:
// the admin page shows it, and in development the link is printed in the log.
import { one, q } from './index';

export const publicUrl = () => (process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');

export async function sendEmail(to: string, kind: string, subject: string, body: string, jobId?: string): Promise<void> {
  const row = await one<{ id: string }>('insert into emails (to_email, kind, subject, body, job_id) values ($1, $2, $3, $4, $5) returning id', [to, kind, subject, body, jobId ?? null]);
  if (!process.env.SMTP_URL) {
    if (process.env.NODE_ENV !== 'production') console.log(`[email not sent: no SMTP_URL] to ${to}: ${subject}\n${body}\n`);
    return;
  }
  try {
    const { createTransport } = await import('nodemailer');
    await createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM || 'launchreel <no-reply@localhost>', to, subject, text: body });
    await q('update emails set sent_at = now() where id = $1', [row!.id]);
  } catch (e) {
    await q('update emails set error = $2 where id = $1', [row!.id, (e as Error).message.slice(0, 500)]);
  }
}
