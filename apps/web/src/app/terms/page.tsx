export const metadata = { title: 'Terms: launchreel' };

export default function Terms() {
  return (
    <article className="prose">
      <h2 style={{ marginTop: 24 }}>Terms of use</h2>
      <p className="note">Draft for the MVP. A lawyer must review this text before the public launch.</p>
      <h2>What the service does</h2>
      <p>You give us the URL of a site. We open that page, take screenshots, and read its texts, colors and logo. We make a short video from that content and give you a link to download it.</p>
      <h2>Your content</h2>
      <ul>
        <li>Use only a site that is yours, or one you have permission to use.</li>
        <li>You keep all rights to your content. You may use the video for any purpose.</li>
        <li>The soundtrack is made by our software for your video. You may use it with the video.</li>
        <li>We may delete a video and close an account that uses the content of another person without permission.</li>
      </ul>
      <h2>Limits</h2>
      <ul>
        <li>The free plan has a limit of reels for each account.</li>
        <li>We delete the files 30 days after a reel is ready.</li>
        <li>The service is supplied as it is. A reel can fail for some sites.</li>
      </ul>
    </article>
  );
}
