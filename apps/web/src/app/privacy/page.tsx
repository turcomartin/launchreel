export const metadata = { title: 'Privacy: launchreel' };

export default function Privacy() {
  return (
    <article className="prose">
      <h2 style={{ marginTop: 24 }}>Privacy</h2>
      <p className="note">Draft for the MVP. A lawyer must review this text before the public launch.</p>
      <h2>What we store</h2>
      <ul>
        <li>Your email, to send you the login link and the reel.</li>
        <li>The URL you give us, the screenshots and texts of that public page, and the video we make.</li>
        <li>A hash of your network address, to limit abuse. We do not store the address itself.</li>
        <li>One session cookie, to keep you logged in. No advertising cookies.</li>
      </ul>
      <h2>Who gets the data</h2>
      <ul>
        <li>The texts and screenshots of the page go to our AI supplier (Anthropic) to write the ideas and the script.</li>
        <li>Files are stored with our hosting supplier (DigitalOcean).</li>
        <li>We do not sell data.</li>
      </ul>
      <h2>How long</h2>
      <ul>
        <li>Screenshots and videos: deleted 30 days after the reel is ready.</li>
        <li>Your account: until you ask us to delete it.</li>
      </ul>
    </article>
  );
}
