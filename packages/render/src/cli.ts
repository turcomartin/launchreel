// pnpm --filter @launchreel/render bundle   -> build the Remotion bundle (run it at image build time)
import { buildBundle } from './render';

const cmd = process.argv[2];
if (cmd === 'bundle') {
  const dir = await buildBundle(true);
  console.log('bundle:', dir);
} else {
  console.error('usage: cli.ts bundle');
  process.exit(2);
}
