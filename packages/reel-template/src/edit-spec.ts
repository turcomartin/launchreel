// EditSpec: the spec of the feed formats ("montage" and "dump"). The agent writes this JSON.
// The Remotion code is fixed (Edit.tsx), as for the keynote format (ReelSpec, spec.ts).
// Difference to the keynote format: a picture fills the frame from frame 0, each cut is on a
// beat by construction (a segment has a length in beats), and the length and the tempo can change.
import { z } from 'zod';
import { FPS, ReelSpec, cutTimes, isClip, sec } from './spec';

export const FORMATS = ['keynote', 'montage', 'dump'] as const;
export type Format = (typeof FORMATS)[number];
/** Text and call-to-action stay out of these areas (px). Reels and TikTok cover them with their UI. */
export const SAFE = { top: 220, bottom: 480, right: 120, left: 60 };
export const BPMS = [90, 100, 110, 120, 128, 140] as const;
/** Call-to-action phrases that do not come from the user. Every other text must be words of the user or of the site. */
export const EDIT_FIXED_CTA = ['Link in bio ↗', 'Link en la bio ↗', 'Follow for more', 'Seguí para más'] as const;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'color must be #rrggbb');
const file = z.string().regex(/^[\w.-]+\.(png|jpg|jpeg|webp|svg)$/i, 'file name only, no path');
/** The type "words": a line shows in groups of 1 to 3 words (14 characters or fewer). A reader needs CHUNK_SEC for each group. */
export const CHUNK_SEC = 0.42;
export const wordChunks = (text: string): string[] => {
  const out: string[] = [];
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const last = out[out.length - 1];
    // A group ends at a comma, a period, a colon, a question mark or an exclamation mark.
    if (last !== undefined && !/[.,:;!?]$/.test(last) && last.split(' ').length < 3 && (last + ' ' + w).length <= 14) out[out.length - 1] = last + ' ' + w;
    else out.push(w);
  }
  return out;
};

const media = z.string().regex(/^[\w.-]+\.(png|jpg|jpeg|webp|mp4)$/i, 'file name only, no path');

const Segment = z.object({
  /** A photo or a clip that fills the frame. With no media, the text is on the brand color. */
  media: media.optional(),
  /** Clip only: the second where the clip starts in this segment. */
  start: z.number().min(0).max(600).optional(),
  /** Length in beats. The cut to the next segment is on a beat. */
  beats: z.number().int().min(1).max(16),
  /** Text on the picture. "bold" and "caption": 32 characters or fewer, it is read in 1 s. "words": a line of the script, 120 characters or fewer. */
  text: z.string().min(1).max(120).optional(),
  pos: z.enum(['top', 'center', 'bottom']).optional(),
  /** The slow move of a photo. Default: "in" and "out" in turn. */
  move: z.enum(['in', 'out', 'none']).optional(),
});
export type Segment = z.infer<typeof Segment>;

export const EditSpec = z
  .object({
    version: z.literal(2),
    /** "montage": full-screen pictures, a cut on the beat. "dump": photos that drop on a stack. */
    format: z.enum(['montage', 'dump']),
    brand: z.object({ name: z.string().min(1).max(40), logo: file.optional(), logoBg: hex.optional() }),
    colors: z.object({ primary: hex, accent: hex }),
    bpm: z.number().refine((b) => (BPMS as readonly number[]).includes(b), `bpm must be one of ${BPMS.join(', ')}`),
    /** "bold": huge capitals. "caption": sentence case in a dark box, like a caption.
     *  "words": a script. The text shows 1 to 3 words at a time, in the rhythm of the music, for a film with no voice and no face. */
    type: z.enum(['bold', 'caption', 'words']),
    /** "punch" (default): the camera moves on each beat, whip cuts, speed ramps, text word by word. "calm": a slow move only. */
    motion: z.enum(['punch', 'calm']).optional(),
    segments: z.array(Segment).min(3).max(24),
    end: z.object({
      /** The type of the end card. "sans" (default), "serif" (an italic serif) or "script" (handwriting). */
      font: z.enum(['sans', 'serif', 'script']).optional(),
      title: z.string().min(1).max(40),
      cta: z.string().min(1).max(28).optional(),
      beats: z.number().int().min(2).max(16),
      /** The picture behind the end card, blurred. Default: the media of segment 0, so the end connects to the start. */
      media: media.optional(),
    }),
    /** The segment that starts on the strong hit of the music. */
    sound: z.object({ hitSegment: z.number().int().min(1) }),
  })
  .superRefine((s, ctx) => {
    const L = editLayout(s as EditSpec);
    const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    const words = s.type === 'words';
    const maxSec = words ? 45 : 30;
    if (words && s.format !== 'montage') add(['type'], 'the type "words" is only for the format "montage"');
    if (L.durationSec < 6 || L.durationSec > maxSec) add(['segments'], `the film is ${L.durationSec.toFixed(1)} s. Use 6 to ${maxSec} s`);
    if (!s.segments[0].media) add(['segments', 0, 'media'], 'segment 0 needs a picture: frame 0 is never empty');
    if (!s.segments[0].text) add(['segments', 0, 'text'], 'segment 0 needs the hook text');
    for (const [i, g] of s.segments.entries()) {
      if (!g.media && !g.text) add(['segments', i], 'a segment needs "media" or "text"');
      if (g.start !== undefined && !(g.media && isClip(g.media))) add(['segments', i, 'start'], '"start" is only for a clip (.mp4)');
      if (g.text && !words && g.text.length > 32) add(['segments', i, 'text'], `the text has ${g.text.length} characters. Use 32 or fewer, or the type "words"`);
      if (g.text && words) {
        const need = wordChunks(g.text).length * CHUNK_SEC;
        if (L.segments[i].seconds < need - 0.01) add(['segments', i, 'beats'], `this line needs ${need.toFixed(1)} s to read (${wordChunks(g.text).length} groups of words). The segment is ${L.segments[i].seconds.toFixed(2)} s. Use more beats or a shorter line`);
      }
      if (g.text && L.segments[i].seconds < 0.9) add(['segments', i, 'beats'], `a segment with text needs 0.9 s or more. This one is ${L.segments[i].seconds.toFixed(2)} s`);
    }
    if (s.sound.hitSegment >= s.segments.length) add(['sound', 'hitSegment'], 'hitSegment must be the index of a segment');
    else {
      const hit = L.segments[s.sound.hitSegment].startSec;
      if (hit < 1.5) add(['sound', 'hitSegment'], `the hit is at ${hit.toFixed(2)} s. The music needs 1.5 s or more before it`);
      if (hit > L.durationSec * 0.7) add(['sound', 'hitSegment'], `the hit is at ${hit.toFixed(2)} s. Put it in the first 70 % of the film`);
    }
    if (L.endSeconds < 1.5) add(['end', 'beats'], `the end card is ${L.endSeconds.toFixed(2)} s. Use 1.5 s or more`);
  });
export type EditSpec = z.infer<typeof EditSpec>;

/** Frames and seconds of each segment. Each cut is the frame nearest to its beat. */
export function editLayout(s: EditSpec) {
  const beat = 60 / s.bpm;
  const frameAt = (beats: number) => Math.round(beats * beat * FPS);
  let b = 0;
  const segments = s.segments.map((g) => {
    const from = frameAt(b);
    b += g.beats;
    const to = frameAt(b);
    return { from, frames: to - from, startSec: from / FPS, seconds: (to - from) / FPS };
  });
  const endFrom = frameAt(b);
  const total = frameAt(b + s.end.beats);
  return { beat, segments, endFrom, endSeconds: (total - endFrom) / FPS, totalFrames: total, durationSec: total / FPS };
}

/** The sizes of an image for a post. The first size of a platform is the one that fills the most of a phone screen. */
export const POST_SIZES = {
  'instagram-portrait': { w: 1080, h: 1350 },
  'instagram-square': { w: 1080, h: 1080 },
  'linkedin-portrait': { w: 1080, h: 1350 },
  'linkedin-square': { w: 1200, h: 1200 },
  'linkedin-landscape': { w: 1200, h: 627 },
} as const;
export type PostSize = keyof typeof POST_SIZES;
export const postSizes = (platform: string): PostSize[] => {
  const all = Object.keys(POST_SIZES) as PostSize[];
  const some = platform === 'all' ? all : all.filter((k) => k.startsWith(`${platform}-`));
  if (!some.length) throw new Error(`Unknown platform "${platform}". Use instagram, linkedin or all`);
  return some;
};

/** `size` is only for the still images of a post (the composition "Carousel"). */
export type EditProps = { spec: EditSpec; assetBase: string; assets: Record<string, { w: number; h: number; dur?: number }>; audio: boolean; size?: { w: number; h: number } };

// ---- one interface for both kinds of spec: the pipeline does not ask which format it is ----
export type AnySpec = ReelSpec | EditSpec;
export const isEdit = (s: AnySpec): s is EditSpec => s.version === 2;
export const formatOf = (s: AnySpec): Format => (isEdit(s) ? s.format : 'keynote');
export function parseSpec(raw: unknown): AnySpec {
  return (raw as { version?: unknown })?.version === 2 ? EditSpec.parse(raw) : ReelSpec.parse(raw);
}
export function safeParseSpec(raw: unknown): { spec?: AnySpec; problems: string[] } {
  const p = (raw as { version?: unknown })?.version === 2 ? EditSpec.safeParse(raw) : ReelSpec.safeParse(raw);
  return p.success ? { spec: p.data, problems: [] } : { problems: p.error.issues.map((i) => `${i.path.join('.') || 'spec'}: ${i.message}`) };
}
export const specDuration = (s: AnySpec) => (isEdit(s) ? editLayout(s).durationSec : s.durationSec);
export const specFrames = (s: AnySpec) => (isEdit(s) ? editLayout(s).totalFrames : sec(s.durationSec));
export const specHit = (s: AnySpec) => (isEdit(s) ? editLayout(s).segments[s.sound.hitSegment].startSec : s.sound.hit);
/** Every cut, in seconds, without 0. */
export function specCuts(s: AnySpec): number[] {
  if (!isEdit(s)) return cutTimes(s);
  const L = editLayout(s);
  return [...L.segments.slice(1).map((g) => g.startSec), L.endFrom / FPS];
}
export function specMediaFiles(s: AnySpec): string[] {
  const logo = s.brand.logo ? [s.brand.logo] : [];
  if (!isEdit(s)) return [s.scenes.phone.shot, ...s.scenes.desktop.cards.map((c) => c.src), ...logo];
  return [...new Set([...s.segments.flatMap((g) => (g.media ? [g.media] : [])), ...(s.end.media ? [s.end.media] : []), ...logo])];
}
/** Frames for the critics: the first frame, then 1 per scene. An edit has many segments: at most 8, spread over the film. */
export function specKeyFrames(s: AnySpec): { name: string; frame: number }[] {
  if (!isEdit(s)) {
    const t = s.timeline;
    const starts = [0, t.name, t.statement, t.phone, t.desktop, t.end, s.durationSec];
    const names = ['intro', 'name', 'statement', 'phone', 'desktop', 'end'];
    return [{ name: 'first', frame: 15 }, ...names.map((name, i) => ({ name, frame: sec(starts[i] + (starts[i + 1] - starts[i]) * 0.6) }))];
  }
  const L = editLayout(s);
  const n = L.segments.length;
  const pick = [...new Set(Array.from({ length: Math.min(n, 8) }, (_, k) => Math.round((k * (n - 1)) / Math.max(1, Math.min(n, 8) - 1))))];
  return [
    { name: 'first', frame: 2 },
    ...pick.map((i) => ({ name: `seg${i}`, frame: L.segments[i].from + Math.floor(L.segments[i].frames * 0.6) })),
    { name: 'end', frame: L.endFrom + Math.floor((L.totalFrames - L.endFrom) * 0.6) },
  ];
}
