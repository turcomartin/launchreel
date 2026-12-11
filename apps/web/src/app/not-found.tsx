import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="hero">
      <h2>Page not found</h2>
      <p className="muted">This page does not exist, or it is not yours.</p>
      <Link className="btn ghost" href="/">
        Go to the start
      </Link>
    </section>
  );
}
