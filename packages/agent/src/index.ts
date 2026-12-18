import { FixtureRunner } from './fixture';
import type { AgentRunner } from './types';

export * from './types';
export { validateSpec, textProblems, fileProblems, siteCorpus } from './validate';
export { FixtureRunner } from './fixture';
export { SessionRunner, waitForJson } from './session';
export { Taste, recipe, recipeMarkdown, writeRecipe, heroMoves, MAX_HERO_MOVES, type Recipe } from './taste';

/**
 * AGENT_MODE=session: the Claude session that runs `pnpm e2e` writes the files (path 1, no API key).
 * AGENT_MODE=sdk: the Claude Agent SDK (needs ANTHROPIC_API_KEY). Default: fixture (no LLM).
 */
export async function makeRunner(mode = process.env.AGENT_MODE ?? 'fixture'): Promise<AgentRunner> {
  if (mode === 'fixture') return new FixtureRunner();
  if (mode === 'session') {
    const { SessionRunner } = await import('./session');
    return new SessionRunner({ timeoutSec: process.env.AGENT_WAIT_SEC ? Number(process.env.AGENT_WAIT_SEC) : 3600 });
  }
  if (mode === 'sdk') {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('AGENT_MODE=sdk needs ANTHROPIC_API_KEY');
    const { SdkRunner } = await import('./sdk');
    return new SdkRunner({
      model: process.env.AGENT_MODEL || undefined,
      maxBudgetUsd: process.env.AGENT_MAX_USD ? Number(process.env.AGENT_MAX_USD) : 3,
    });
  }
  throw new Error(`unknown AGENT_MODE "${mode}" (use fixture, session or sdk)`);
}
