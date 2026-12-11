export const STATES = ['queued', 'capturing', 'drafting_cards', 'awaiting_choice', 'scripting', 'critiquing', 'rendering', 'done', 'error', 'expired'] as const;
export type JobState = (typeof STATES)[number];

/** Allowed moves. A retry of a failed stage starts again from the state of that stage. */
const NEXT: Record<JobState, JobState[]> = {
  queued: ['capturing', 'error'],
  capturing: ['drafting_cards', 'error'],
  drafting_cards: ['awaiting_choice', 'error'],
  awaiting_choice: ['scripting', 'expired', 'error'],
  scripting: ['critiquing', 'error'],
  critiquing: ['rendering', 'error'],
  rendering: ['done', 'error'],
  done: [],
  error: ['queued'],
  expired: [],
};
export const canMove = (from: JobState, to: JobState) => from === to || NEXT[from].includes(to);
export const isFinal = (s: JobState) => s === 'done' || s === 'error' || s === 'expired';

/** What the customer sees (the plan: captura, elige tu idea, guion, render, listo, error). */
export const CUSTOMER_STEPS = ['capture', 'idea', 'script', 'render', 'done'] as const;
export function customerStep(s: JobState): { step: (typeof CUSTOMER_STEPS)[number] | 'error' | 'expired'; index: number } {
  const map: Record<JobState, (typeof CUSTOMER_STEPS)[number] | 'error' | 'expired'> = {
    queued: 'capture', capturing: 'capture', drafting_cards: 'capture', awaiting_choice: 'idea',
    scripting: 'script', critiquing: 'script', rendering: 'render', done: 'done', error: 'error', expired: 'expired',
  };
  const step = map[s];
  return { step, index: CUSTOMER_STEPS.indexOf(step as (typeof CUSTOMER_STEPS)[number]) };
}

export const QUEUES = {
  capture: 'job.capture',
  cards: 'job.cards',
  script: 'job.script',
  critique: 'job.critique',
  render: 'job.render',
  remind: 'job.remind',
  expire: 'job.expire',
  cleanup: 'maintenance.cleanup',
} as const;
