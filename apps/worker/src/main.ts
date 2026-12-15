import { Effect, Fiber } from 'effect';
import { closeDb } from '@launchreel/db';
import { buildBundle } from '@launchreel/render';
import { startWorker } from './handlers';

// AGENT_MODE=session waits for a Claude session to write files. Nobody answers in the worker.
if (process.env.AGENT_MODE === 'session') {
  console.error('worker: AGENT_MODE=session is for `pnpm e2e` only (path 1). Use sdk or fixture.');
  process.exit(2);
}

const main = Effect.gen(function* () {
  // On a signal the fiber is interrupted, the scope closes and this finalizer runs.
  yield* Effect.addFinalizer(() => Effect.promise(() => closeDb()).pipe(Effect.andThen(Effect.sync(() => console.log('worker: stopped')))));
  yield* Effect.promise(() => buildBundle()); // no-op when the image build already made it
  yield* startWorker;
  yield* Effect.never;
});

const fiber = Effect.runFork(Effect.scoped(main));
for (const sig of ['SIGINT', 'SIGTERM'] as const)
  process.on(sig, () => {
    console.log(`worker: ${sig}, stopping`);
    void Effect.runPromise(Fiber.interrupt(fiber)).finally(() => process.exit(0));
  });
