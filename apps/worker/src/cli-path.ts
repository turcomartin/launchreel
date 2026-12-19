import path from 'node:path';

/**
 * Resolve a path that the user typed on the command line.
 * `pnpm e2e` runs the script with `pnpm --filter`, so the process starts in `apps/worker`.
 * pnpm keeps the folder of the user in INIT_CWD. Without it, use the current folder.
 */
export const userPath = (p: string, env: NodeJS.ProcessEnv = process.env): string =>
  path.resolve(env.INIT_CWD || process.cwd(), p);
