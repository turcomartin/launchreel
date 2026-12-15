import { z } from 'zod';
import type { Capture } from '@launchreel/capture';
import { editLayout, isEdit, type AnySpec, type Format } from '@launchreel/reel-template/edit-spec';

/** The Director's card of the video-producer skill (templates/DIRECTOR.md). One line per field. */
const line = (min: number, max = 400) => z.string().trim().min(min).max(max).refine((s) => !s.includes('\n'), 'one line only');
export const DirectorCard = z.object({
  id: z.enum(['A', 'B']),
  title: line(3, 60),
  IDEA: line(8).refine((s) => s.split(/\s+/).length >= 4, 'IDEA needs one full sentence'),
  FEELING: line(3, 80),
  IMAGE: line(8),
  SOUND: line(5),
  ARC: line(8).refine((s) => /\d/.test(s), 'ARC needs seconds for each beat'),
  MOOD: line(3),
  NEVER: line(2),
});
export type DirectorCard = z.infer<typeof DirectorCard>;
export const CardPair = z.tuple([DirectorCard, DirectorCard]).refine(([a, b]) => a.id === 'A' && b.id === 'B' && a.IDEA !== b.IDEA, 'need card A and card B with different ideas');

/** DIRECTOR.md in the format that check_director_card.py reads (KEY: value on one line). */
export function cardToMarkdown(card: DirectorCard, approval?: { words: string; date: string }): string {
  const keys = ['IDEA', 'FEELING', 'IMAGE', 'SOUND', 'ARC', 'MOOD', 'NEVER'] as const;
  return [
    `# Director's card`,
    '',
    `Option ${card.id}: ${card.title}. Written by the agent from the customer's site. The customer chose it.`,
    '',
    ...keys.map((k) => `${k}: ${card[k]}`),
    '',
    '## Approval',
    `APPROVED_BY_USER: ${approval ? `${approval.words} (${approval.date})` : ''}`,
    '',
  ].join('\n');
}

export const Fix = z.object({
  role: z.string().min(1),
  issue: z.string().min(1),
  change: z.string().min(1),
  /** Dot path of the spec field this fix changes, for example "scenes.name.label". */
  field: z.string().optional(),
});
export type Fix = z.infer<typeof Fix>;

export type Usage = { engine: string; costUsd?: number; inputTokens?: number; outputTokens?: number; turns?: number; seconds: number };
/** `format`: "keynote" (default, ReelSpec) or a feed format ("montage", "dump": EditSpec). */
export type JobCtx = { jobDir: string; capture: Capture; format?: Format; log?: (m: string) => void };
/** `dir` is the critique folder: brief.md, stills/, cuts/, contact.jpg, audio.txt, audio.png, qc.txt. */
export type CritiqueInputs = { dir: string; audioReport: string };

export interface AgentRunner {
  readonly name: string;
  /** Two complete Director's cards. The customer picks one. */
  draftCards(ctx: JobCtx): Promise<{ cards: [DirectorCard, DirectorCard]; usage: Usage }>;
  /** Shot list + spec for the chosen card: a ReelSpec, or an EditSpec when `ctx.format` is a feed format. */
  writeSpec(ctx: JobCtx, card: DirectorCard): Promise<{ spec: AnySpec; shotList: string; usage: Usage }>;
  /** One critique round on the previz. Returns the fix list and the spec with the fixes applied. */
  critique(ctx: JobCtx, card: DirectorCard, spec: AnySpec, inputs: CritiqueInputs): Promise<{ fixes: Fix[]; spec: AnySpec; usage: Usage }>;
}

/** The brief every critic gets, word for word (video-critique section 3). */
export function critiqueBrief(card: DirectorCard, spec: AnySpec, approval?: { words: string; date: string }): string {
  if (isEdit(spec)) {
    const L = editLayout(spec);
    const shots = spec.segments.map((g, i) => `${L.segments[i].startSec.toFixed(2)} s ${g.media ?? 'text on color'}${g.text ? ` "${g.text}"` : ''}${i === spec.sound.hitSegment ? ' (the hit)' : ''}`);
    return [
      '# Critique brief (previz round)',
      '',
      cardToMarkdown(card, approval),
      '## The film',
      `A ${spec.format === 'dump' ? 'photo dump (photos that drop on a stack)' : 'beat montage (full-screen pictures, a cut on the beat)'} for ${spec.brand.name}, for a feed (Reels, TikTok, Shorts). 1080 x 1920, 30 fps, ${L.durationSec.toFixed(1)} s, ${spec.bpm} BPM. Made from fixed code and a JSON spec.`,
      `Segments: ${shots.join('; ')}; end card ${(L.endFrom / 30).toFixed(2)} s.`,
      '',
      '## Limits',
      'Only spec fields can change: texts (they must be words the customer gave or words of the customer site), which photo or clip is in which segment, where a clip starts, the length of a segment in beats, the order, the text position, the tempo (bpm), the type style, 2 brand colors, the hit segment. The code and the music engine cannot change in this round.',
      '',
      '## The question',
      'Does this stop a stranger who scrolls, in the first second? Would the owner post it today? If not, which spec change gets it there?',
      '',
    ].join('\n');
  }
  const t = spec.timeline;
  return [
    '# Critique brief (previz round)',
    '',
    cardToMarkdown(card, approval),
    '## The film',
    `Keynote-style launch reel for ${spec.brand.name}. 1080 x 1920, 30 fps, ${spec.durationSec} s, 120 BPM. Made from a fixed template and a JSON spec.`,
    `Shots: intro 0 s, name ${t.name} s, statement ${t.statement} s, phone (the hit) ${t.phone} s, desktop ${t.desktop} s, end card ${t.end} s.`,
    '',
    '## Limits',
    'Only spec fields can change: texts (they must be on the customer site or in the words the customer gave), labels, card choice and order, which photo or clip of the customer is in which scene and where a clip starts, 2 brand colors, times on the beat, scroll. The template code, the frames and the music engine cannot change in this round.',
    '',
    '## The question',
    'Would the owner of this site post this reel today? If not, which spec change gets it there?',
    '',
  ].join('\n');
}
