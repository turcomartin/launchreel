import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { currentUser } from '@/lib/auth';
import { logout } from './actions';
import './globals.css';

export const metadata: Metadata = {
  title: 'launchreel: a launch reel from your URL',
  description: 'Paste the URL of your site or app. Get a 20-second vertical launch reel.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#000000' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="brand">
            launch<b>reel</b>
          </Link>
          <nav>
            {user ? (
              <>
                <Link href="/dashboard">My reels</Link>
                {user.is_admin ? <Link href="/admin">Admin</Link> : null}
                <form action={logout}>
                  <button className="link">Log out</button>
                </form>
              </>
            ) : (
              <Link href="/login">Log in</Link>
            )}
          </nav>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <span>Files are deleted after 30 days.</span>
        </footer>
      </body>
    </html>
  );
}
