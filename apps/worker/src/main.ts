import { Effect, Fiber } from 'effect';
import { closeDb } from '@launchreel/db';
import { buildBundle } from '@launchreel/render';
import { startWorker } from './handlers';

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
