// The taste recipe: from the taste profile of the user (9 sliders) to the `style` block of a ReelSpec.
// Method: .claude/skills/taste-genie/SKILL.md, section 7. Data: .claude/skills/taste-genie/creators.md.
// It only picks moves of the fixed template. It never adds code or text.
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { DEFAULT_STYLE, STYLE_OPTIONS, type Style, type StyleKey } from '@launchreel/reel-template/spec';

export const SLIDERS = ['D', 'E', 'P', 'R', 'M', 'W', 'S', 'V', 'F'] as const;
export type Slider = (typeof SLIDERS)[number];
export const SLIDER_NAMES: Record<Slider, [string, string]> = {
  D: ['light', 'dark'],
  E: ['calm', 'energetic'],
  P: ['raw', 'polished'],
  R: ['minimal', 'rich'],
  M: ['classic', 'modern'],
  W: ['cool', 'warm'],
  S: ['object', 'person'],
  V: ['muted', 'vivid'],
  F: ['serious', 'playful'],
};

/** .launchreel/profile/taste.json, written by the taste-genie skill (section 9). */
export const Taste = z.object({
  version: z.literal(1),
  sliders: z.object(
    Object.fromEntries(
      SLIDERS.map((k) => [k, z.object({ pos: z.number().min(-1).max(1), evidence: z.number().min(0), state: z.enum(['clear', 'both', 'open', 'user']) })]),
    ) as Record<Slider, z.ZodObject<{ pos: z.ZodNumber; evidence: z.ZodNumber; state: z.ZodEnum<{ clear: 'clear'; both: 'both'; open: 'open'; user: 'user' }> }>>,
  ),
});
export type Taste = z.infer<typeof Taste>;

type Vec = Record<Slider, number>;
const v = (...n: number[]): Vec => Object.fromEntries(SLIDERS.map((k, i) => [k, n[i]])) as Vec;

/** Creator vectors: the summary table of creators.md (research, December 2026). Keep them in step. */
export const CREATORS: Record<string, Vec> = {
  MKBHD: v(0.5, -0.5, 1, -0.5, 0.5, -0.5, 0, -0.5, -0.5),
  Apple: v(0.5, 0.5, 1, -1, 0.5, -0.5, -1, 0, -0.5),
  McKinnon: v(0.5, 0, 0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5),
  MrBeast: v(-0.5, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 0.5),
  Hormozi: v(1, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5),
  Neistat: v(-0.5, 0.5, -0.5, 0, -0.5, -0.5, 1, -0.5, 0.5),
  Abdaal: v(-0.5, -0.5, 0.5, 0, 0.5, 0, 1, -0.5, 0),
  'J. Harris': v(0, 0.5, 1, 1, -0.5, 0.5, 0.5, -0.5, -0.5),
  Chamberlain: v(-0.5, 0.5, -1, 0, -0.5, 0.5, 1, 0, 1),
};
/** The look of the template with no style (my estimate): black, polished, minimal, object first. */
export const TEMPLATE: Vec = v(1, 0, 1, -0.5, 0.5, 0, -0.5, 0, -0.5);

/** The sliders of each slot (taste-genie SKILL.md, section 7). */
export const SLOT_SLIDERS: Record<StyleKey, Slider[]> = {
  text: ['M', 'R', 'F'],
  statement: ['E'], // cut rhythm
  grade: ['D', 'W', 'V'],
  cut: ['E', 'P', 'F', 'W'], // transition. W: a film-roll cut is a warm light leak
  phone: ['E', 'P'], // camera move
  emphasis: ['E', 'P'], // camera move
  desktop: ['E', 'P', 'R'], // how the cards change. R: a layer build is rich, a through-object cut is minimal
  ending: ['E', 'F'],
  sound: ['E', 'F'],
};

/** The creator of each move (creators.md, "Signature edits"). A default value is the template itself. */
export const MOVE_CREATOR: { [K in StyleKey]: Partial<Record<Style[K], string>> } = {
  text: { stroke: 'MrBeast', typewriter: 'J. Harris', 'stop-motion': 'Neistat', 'inner-voice': 'Chamberlain', 'side-block': 'Abdaal' },
  statement: { 'word-burst': 'Apple', 'word-burst-hold': 'Apple' },
  grade: { matte: 'MKBHD', film: 'McKinnon', 'mono-accent': 'Abdaal' },
  cut: { whip: 'McKinnon', 'film-roll': 'J. Harris' },
  phone: { 'pull-back': 'Neistat' },
  emphasis: { 'punch-in': 'Hormozi', 'punchline-zoom': 'Chamberlain' },
  desktop: { 'through-object': 'Apple', 'layer-build': 'J. Harris' },
  ending: { abrupt: 'MrBeast', 'silent-lockup': 'Apple' },
  sound: { 'per-action': 'McKinnon', playful: 'Chamberlain' },
};
/** A move that is far from the average of its creator gets its own scores on its slot sliders. */
const OWN: Record<string, Partial<Vec>> = {
  'statement:word-burst': { E: 1 }, // 5-7 frames per word (Motionographer)
  'statement:word-burst-hold': { E: 1 }, // the same burst; a tie keeps word-burst (the first value)
  'ending:silent-lockup': { E: -0.5 }, // silence and stillness
  'cut:whip': { E: 1 }, // a fast pan with motion blur
};

/** The grade is the color slot of the recipe. It is not a hero move. */
const HERO_KEYS = (Object.keys(STYLE_OPTIONS) as StyleKey[]).filter((k) => k !== 'grade');
export const MAX_HERO_MOVES = 2;
/** A move replaces the default only if it is this much nearer to the user (mean distance per slider). */
export const MIN_GAIN = 0.25;

export type Recipe = {
  style: Partial<Style>;
  moves: { key: StyleKey; value: string; creator: string; gain: number }[];
  dropped: { key: StyleKey; value: string; creator: string; why: string }[];
  mix: { creator: string; weight: number }[];
  signature: { slider: Slider; gap: number; text: string } | null;
  known: Slider[];
};

const vecOf = (key: StyleKey, value: string): Vec => {
  const creator = (MOVE_CREATOR[key] as Record<string, string>)[value];
  return { ...(creator ? CREATORS[creator] : TEMPLATE), ...OWN[`${key}:${value}`] };
};

/** Mix weights: each weight 0 or more, sum 1, the weighted creators nearest to the user (projected gradient). */
export function creatorMix(user: Vec, known: Slider[]): { creator: string; weight: number }[] {
  const names = Object.keys(CREATORS);
  let w = names.map(() => 1 / names.length);
  const project = (x: number[]) => {
    const u = [...x].sort((a, b) => b - a);
    let c = 0;
    let theta = 0;
    for (let i = 0; i < u.length; i++) {
      c += u[i];
      const t = (c - 1) / (i + 1);
      if (u[i] - t > 0) theta = t;
    }
    return x.map((xi) => Math.max(0, xi - theta));
  };
  for (let it = 0; it < 4000; it++) {
    const fit = known.map((k) => names.reduce((s, n, i) => s + w[i] * CREATORS[n][k], 0) - user[k]);
    const grad = names.map((n) => known.reduce((s, k, j) => s + CREATORS[n][k] * fit[j], 0));
    w = project(w.map((wi, i) => wi - 0.02 * grad[i]));
  }
  return names.map((creator, i) => ({ creator, weight: Math.round(w[i] * 100) / 100 })).sort((a, b) => b.weight - a.weight);
}

export function recipe(taste: Taste): Recipe {
  const user = Object.fromEntries(SLIDERS.map((k) => [k, taste.sliders[k].pos])) as Vec;
  const known = SLIDERS.filter((k) => taste.sliders[k].state !== 'open');
  const dist = (a: Vec, dims: Slider[]) => dims.reduce((s, k) => s + Math.abs(a[k] - user[k]), 0) / dims.length;
  const mix = known.length ? creatorMix(user, known) : [];
  const weightOf = (c: string) => mix.find((m) => m.creator === c)?.weight ?? 0;

  // 1. The nearest value for each slot.
  const picks: Recipe['moves'] = [];
  for (const key of Object.keys(STYLE_OPTIONS) as StyleKey[]) {
    const dims = SLOT_SLIDERS[key].filter((k) => known.includes(k));
    if (!dims.length) continue; // all sliders of this slot are open: keep the default
    const base = dist(vecOf(key, DEFAULT_STYLE[key]), dims);
    let best: { value: string; d: number; creator: string } | null = null;
    for (const value of STYLE_OPTIONS[key].slice(1)) {
      const creator = (MOVE_CREATOR[key] as Record<string, string>)[value];
      const d = dist(vecOf(key, value), dims);
      // A tie goes to the creator with the larger weight in the mix.
      if (!best || d < best.d - 1e-9 || (Math.abs(d - best.d) < 1e-9 && weightOf(creator) > weightOf(best.creator))) best = { value, d, creator };
    }
    if (best && base - best.d >= MIN_GAIN) picks.push({ key, value: best.value, creator: best.creator, gain: Math.round((base - best.d) * 100) / 100 });
  }

  // 2. The hero moves: 2 or less, from different creators, the largest gains first. The grade is free.
  const moves: Recipe['moves'] = [];
  const dropped: Recipe['dropped'] = [];
  const used = new Set<string>();
  for (const p of picks.filter((m) => m.key === 'grade')) moves.push(p);
  for (const p of picks.filter((m) => m.key !== 'grade').sort((a, b) => b.gain - a.gain)) {
    if (moves.filter((m) => m.key !== 'grade').length >= MAX_HERO_MOVES) dropped.push({ ...p, why: `only ${MAX_HERO_MOVES} hero moves` });
    else if (used.has(p.creator)) dropped.push({ ...p, why: `already 1 move of ${p.creator}` });
    else {
      moves.push(p);
      used.add(p.creator);
    }
  }
  const style = Object.fromEntries(moves.map((m) => [m.key, m.value])) as Partial<Style>;

  // 3. The signature: the largest gap between the user and the mix.
  let signature: Recipe['signature'] = null;
  if (mix.length) {
    let bestGap = 0;
    for (const k of known) {
      const fit = mix.reduce((s, m) => s + m.weight * CREATORS[m.creator][k], 0);
      const gap = user[k] - fit;
      if (Math.abs(gap) > Math.abs(bestGap)) {
        bestGap = gap;
        signature = { slider: k, gap: Math.round(gap * 100) / 100, text: `more ${SLIDER_NAMES[k][gap > 0 ? 1 : 0]} than the creator mix` };
      }
    }
    if (signature && Math.abs(signature.gap) < 0.3) signature = null;
  }
  return { style, moves, dropped, mix: mix.filter((m) => m.weight >= 0.1), signature, known };
}

/** RECIPE.md for the agent: what to put in `style`, and why. */
export function recipeMarkdown(r: Recipe): string {
  const lines = [
    '# Taste recipe',
    '',
    'Made by code (packages/agent/src/taste.ts) from the taste profile of the user. Method: taste-genie skill, section 7.',
    '',
    `Creator mix: ${r.mix.map((m) => `${Math.round(m.weight * 100)}% ${m.creator}`).join(', ') || 'unknown (no clear sliders)'}.`,
    `Signature (only theirs): ${r.signature ? `${r.signature.text} (gap ${r.signature.gap})` : 'none found'}.`,
    `Sliders used: ${r.known.join(', ') || 'none'}. Open sliders keep the default moves.`,
    '',
    'Put this in spec.json:',
    '',
    '```json',
    JSON.stringify({ style: r.style }, null, 2),
    '```',
    '',
    '| Slot | Move | From | Gain |',
    '| --- | --- | --- | --- |',
    ...r.moves.map((m) => `| ${m.key} | ${m.value} | ${m.creator} | ${m.gain} |`),
    '',
    ...(r.dropped.length ? ['Not used (the limit of 2 hero moves, from 2 different creators):', '', ...r.dropped.map((d) => `- ${d.key}: ${d.value} (${d.creator}): ${d.why}`), ''] : []),
    'Rules:',
    '',
    '- Use this style unless a move goes against the chosen card (its MOOD or NEVER line). Then drop that move, and write why in shotlist.md.',
    `- Do not add moves. The limit is ${MAX_HERO_MOVES} hero moves (the grade is not counted).`,
    '- The signature is for the choice of lines and the tone of the cards. It never adds words that are not on the site.',
    '',
  ];
  return lines.join('\n');
}

/** If the job has a taste.json, write recipe.json and RECIPE.md into the agent folder. */
export async function writeRecipe(jobDir: string, agentDir: string): Promise<Recipe | null> {
  const raw = await fs.readFile(path.join(jobDir, 'taste.json'), 'utf8').catch(() => null);
  if (raw === null) return null;
  const r = recipe(Taste.parse(JSON.parse(raw)));
  await fs.writeFile(path.join(agentDir, 'recipe.json'), JSON.stringify(r, null, 2));
  await fs.writeFile(path.join(agentDir, 'RECIPE.md'), recipeMarkdown(r));
  return r;
}

/** The hero moves of a spec style: the values that are not the default, without the grade. */
export const heroMoves = (style: Partial<Style> | undefined) => HERO_KEYS.filter((k) => style?.[k] !== undefined && style[k] !== DEFAULT_STYLE[k]);
