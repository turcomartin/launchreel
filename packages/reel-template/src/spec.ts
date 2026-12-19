// ReelSpec: the only thing the agent writes. The Remotion template is fixed code.
// Source of the rules: vendor/video-projects/.claude/skills/apple-show-video/SKILL.md
import { z } from 'zod';

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const BPM = 120;
export const BEAT_SEC = 60 / BPM; // 0.5 s = 15 frames

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'color must be #rrggbb');
/** A time in seconds that is on the beat (120 BPM: a multiple of 0.5 s). */
const onBeat = z
  .number()
  .min(0)
  .refine((v) => Math.abs(v / BEAT_SEC - Math.round(v / BEAT_SEC)) < 1e-6, 'time must be on the beat (multiple of 0.5 s)');
const file = z.string().regex(/^[\w.-]+\.(png|jpg|jpeg|webp|svg)$/i, 'file name only, no path');

/** Phrases that do not come from the customer's site. Every other text must be on the site. */
export const FIXED_PHRASES = {
  intro: ['Introducing.', 'Presentamos.', 'Meet.', 'Say hello to.', 'New.'],
  phone: ['In your pocket.', 'On every phone.', 'En tu bolsillo.'],
  desktop: ['Built for every screen.', 'On every screen.', 'En cada pantalla.'],
  cta: ['Link in bio ↗', 'Try it today ↗', 'See it live ↗', 'Link en la bio ↗', 'Probalo hoy ↗'],
} as const;

/**
 * The editing moves of the template, 1 choice for each slot. The first value is the default:
 * a spec with no `style` renders as before. Source of the moves:
 * .claude/skills/taste-genie/creators.md, "Signature edits".
 */
export const STYLE_OPTIONS = {
  /** How the headlines look and enter. */
  text: ['keynote', 'stroke', 'typewriter', 'stop-motion', 'inner-voice', 'side-block'],
  /** How the 2 lines of the statement enter. */
  statement: ['two-lines', 'word-burst', 'word-burst-hold'],
  /** The color treatment of the whole film. */
  grade: ['clean', 'matte', 'film', 'mono-accent'],
  /** The cut between 2 scenes. */
  cut: ['fade', 'whip', 'film-roll'],
  /** How the phone enters on the hit. */
  phone: ['rise', 'pull-back'],
  /** The emphasis 1 s after the hit, on the phone headline. */
  emphasis: ['none', 'punch-in', 'punchline-zoom'],
  /** How the desktop cards change. */
  desktop: ['carousel', 'through-object', 'layer-build'],
  /** How the film ends. */
  ending: ['fade', 'abrupt', 'silent-lockup'],
  /** The sound effects over the score. */
  sound: ['score', 'per-action', 'playful'],
} as const;
export type StyleKey = keyof typeof STYLE_OPTIONS;
export type Style = { [K in StyleKey]: (typeof STYLE_OPTIONS)[K][number] };
export const DEFAULT_STYLE = Object.fromEntries(Object.entries(STYLE_OPTIONS).map(([k, v]) => [k, v[0]])) as Style;
const styleSchema = z
  .object(Object.fromEntries(Object.entries(STYLE_OPTIONS).map(([k, v]) => [k, z.enum(v as unknown as [string, ...string[]]).optional()])) as {
    [K in StyleKey]: z.ZodOptional<z.ZodEnum<{ [V in (typeof STYLE_OPTIONS)[K][number]]: V }>>;
  })
  .strict();
/** The style of a spec, with the defaults filled in. */
export const styleOf = (s: { style?: Partial<Style> }): Style => ({ ...DEFAULT_STYLE, ...s.style });
/** Frame (in the phone scene) of the emphasis move: 1 s after the hit, on the beat. */
export const EMPHASIS_AT = 30;

export const ReelSpec = z
  .object({
    version: z.literal(1),
    brand: z.object({
      name: z.string().min(1).max(40),
      logo: file.optional(),
      logoBg: hex.optional(),
    }),
    colors: z.object({ primary: hex, accent: hex }),
    durationSec: onBeat.pipe(z.number().min(15).max(30)),
    /** Scene starts in seconds. The intro starts at 0. */
    timeline: z.object({ name: onBeat, statement: onBeat, phone: onBeat, desktop: onBeat, end: onBeat }),
    scenes: z.object({
      intro: z.object({ text: z.string().min(1).max(24) }),
      name: z.object({ lines: z.array(z.string().min(1).max(18)).min(1).max(3), label: z.string().max(48).optional() }),
      statement: z.object({ lineA: z.string().min(1).max(30), lineB: z.string().min(1).max(30) }),
      phone: z.object({
        headline: z.string().min(1).max(30),
        accent: z.string().max(30).optional(),
        shot: file,
        /** 0 = no scroll, 1 = scroll to the end of the capture (the template caps the speed). */
        scroll: z.number().min(0).max(1),
        /**
         * Draw-on line: a line draws itself to 1 place on the first screen of the shot, then the page scrolls.
         * x and y are fractions of the visible screen (0,0 = top left). The label must be on the site.
         */
        point: z.object({ x: z.number().min(0.05).max(0.95), y: z.number().min(0.05).max(0.95), label: z.string().min(1).max(24).optional() }).optional(),
      })
        // Optional. With no phone, timeline.phone equals timeline.desktop (a 0 s scene) and the hit is on the desktop.
        .optional(),
      desktop: z.object({
        headline: z.string().min(1).max(40),
        cards: z.array(z.object({ src: file, label: z.string().min(1).max(28) })).min(1).max(3),
      }),
      end: z.object({ title: z.string().min(1).max(40), label: z.string().max(60).optional(), cta: z.string().min(1).max(28) }),
    }),
    /** The one strong sync point of the film. It must be timeline.phone: the start of the phone scene, or of the desktop scene if there is no phone. */
    sound: z.object({ hit: onBeat }),
    /** Optional editing moves. Leave it out for the default keynote look. */
    style: styleSchema.optional(),
  })
  .superRefine((s, ctx) => {
    const t = s.timeline;
    const starts = [0, t.name, t.statement, t.phone, t.desktop, t.end, s.durationSec];
    const names = ['intro', 'name', 'statement', 'phone', 'desktop', 'end'];
    const noPhone = !s.scenes.phone;
    if (noPhone && t.phone !== t.desktop)
      ctx.addIssue({ code: 'custom', path: ['timeline', 'phone'], message: 'with no scenes.phone, timeline.phone must equal timeline.desktop' });
    if (noPhone && s.style?.emphasis && s.style.emphasis !== 'none')
      ctx.addIssue({ code: 'custom', path: ['style', 'emphasis'], message: 'the emphasis is on the phone headline: it needs scenes.phone' });
    if (noPhone && s.style?.phone && s.style.phone !== 'rise')
      ctx.addIssue({ code: 'custom', path: ['style', 'phone'], message: 'a phone move needs scenes.phone' });
    for (let i = 0; i < names.length; i++) {
      const len = starts[i + 1] - starts[i];
      if (noPhone && names[i] === 'phone') continue;
      if (len < 2) ctx.addIssue({ code: 'custom', path: ['timeline'], message: `scene "${names[i]}" is ${len} s. Minimum is 2 s.` });
    }
    if (t.name > 3) ctx.addIssue({ code: 'custom', path: ['timeline', 'name'], message: 'show the name in the first 3 s' });
    if (s.sound.hit !== t.phone) ctx.addIssue({ code: 'custom', path: ['sound', 'hit'], message: 'the hit must be on timeline.phone (the start of the phone scene, or of the desktop with no phone)' });
    if (s.style?.statement === 'word-burst' || s.style?.statement === 'word-burst-hold') {
      const words = `${s.scenes.statement.lineA} ${s.scenes.statement.lineB}`.split(/\s+/).filter(Boolean).length;
      const needS = words * 0.25 + 1;
      if (starts[3] - starts[2] < needS)
        ctx.addIssue({ code: 'custom', path: ['style', 'statement'], message: `${s.style.statement} needs ${needS} s for ${words} words (0.25 s each + 1 s)` });
    }
    const need = 1.5 * s.scenes.desktop.cards.length + 0.5;
    if (starts[5] - starts[4] < need)
      ctx.addIssue({ code: 'custom', path: ['timeline', 'end'], message: `desktop scene needs ${need} s for ${s.scenes.desktop.cards.length} cards` });
  });
export type ReelSpec = z.infer<typeof ReelSpec>;

/** Size of each image the reel uses, in pixels. The render step fills this in. */
export type AssetMeta = Record<string, { w: number; h: number }>;
export type ReelProps = { spec: ReelSpec; assetBase: string; assets: AssetMeta; audio: boolean };

export const sec = (s: number) => Math.round(s * FPS);
export const cutTimes = (s: ReelSpec) => [...new Set([s.timeline.name, s.timeline.statement, s.timeline.phone, s.timeline.desktop, s.timeline.end])];

/** Default 20 s timeline: the 22 s table of the apple-show-video skill, on the same 120 BPM grid. */
export const DEFAULT_TIMELINE = { name: 2.5, statement: 5.5, phone: 8.5, desktop: 14, end: 17.5 };
export const DEFAULT_DURATION = 20;

// ---- color helpers (pure, used by the agent and by tests) ----
export const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
export const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const luminance = (h: string) => {
  const [r, g, b] = hexToRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const saturation = (h: string) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
};
export const mix = (a: string, b: string, t: number) => {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};
/** The reel has a black background. A dark brand color is lifted until it reads as a glow. */
export const visibleOnBlack = (h: string, min = 0.16) => {
  let out = h;
  for (let i = 0; i < 20 && luminance(out) < min; i++) out = mix(out, '#ffffff', 0.12);
  return out;
};

export const SAMPLE_SPEC: ReelSpec = {
  version: 1,
  brand: { name: 'Acme' },
  colors: { primary: '#4e70ff', accent: '#ff914d' },
  durationSec: DEFAULT_DURATION,
  timeline: DEFAULT_TIMELINE,
  scenes: {
    intro: { text: 'Introducing.' },
    name: { lines: ['Acme'], label: 'Sample label' },
    statement: { lineA: 'From idea', lineB: 'to launch.' },
    phone: { headline: 'In your pocket.', shot: 'mobile-full.jpg', scroll: 1 },
    desktop: { headline: 'Built for every screen.', cards: [{ src: 'desktop-1.jpg', label: 'Home' }] },
    end: { title: 'Acme', cta: 'Link in bio ↗' },
  },
  sound: { hit: DEFAULT_TIMELINE.phone },
};
