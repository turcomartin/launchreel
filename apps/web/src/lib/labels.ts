import type { JobState } from '@launchreel/db';

const LABELS: Record<JobState, string> = {
  queued: 'In the queue',
  capturing: 'Capture',
  drafting_cards: 'Writing ideas',
  awaiting_choice: 'Choose your idea',
  scripting: 'Script',
  critiquing: 'Review',
  rendering: 'Render',
  done: 'Ready',
  error: 'Error',
  expired: 'Expired',
};
export const stateLabel = (s: JobState) => LABELS[s] ?? s;
export const STEP_LABELS = ['Capture', 'Your idea', 'Script', 'Render', 'Ready'];
export const CARD_FIELDS = [
  ['IDEA', 'Idea'],
  ['FEELING', 'Feeling'],
  ['IMAGE', 'The image'],
  ['SOUND', 'Sound'],
  ['ARC', 'Arc'],
] as const;
