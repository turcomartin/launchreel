import { FixtureRunner } from './fixture';
import type { AgentRunner } from './types';

export * from './types';
export { validateSpec, textProblems, fileProblems, siteCorpus } from './validate';
export { FixtureRunner } from './fixture';

/** AGENT_MODE=sdk uses the Claude Agent SDK (needs ANTHROPIC_API_KEY). Default: fixture (no LLM). */
export async function makeRunner(mode = process.env.AGENT_MODE ?? 'fixture'): Promise<AgentRunner> {
  if (mode === 'fixture') return new FixtureRunner();
  if (mode === 'sdk') {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('AGENT_MODE=sdk needs ANTHROPIC_API_KEY');
    const { SdkRunner } = await import('./sdk');
    return new SdkRunner({
      model: process.env.AGENT_MODEL || undefined,
      maxBudgetUsd: process.env.AGENT_MAX_USD ? Number(process.env.AGENT_MAX_USD) : 3,
    });
  }
  throw new Error(`unknown AGENT_MODE "${mode}" (use fixture or sdk)`);
}
