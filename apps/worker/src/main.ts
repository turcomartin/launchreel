import { closeDb } from '@launchreel/db';
import { buildBundle } from '@launchreel/render';
import { startWorker } from './handlers';

await buildBundle(); // no-op when the image build already made it
await startWorker();
for (const sig of ['SIGINT', 'SIGTERM'] as const)
  process.on(sig, async () => {
    console.log(`worker: ${sig}, stopping`);
    await closeDb();
    process.exit(0);
  });
