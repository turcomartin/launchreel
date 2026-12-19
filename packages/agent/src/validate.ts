// Checks on the agent's output. The agent can be wrong, and the site text can try to steer it
// (prompt injection). So every output passes these checks before it is used.
import type { Capture } from '@launchreel/capture';
import { FIXED_PHRASES, ReelSpec } from '@launchreel/reel-template/spec';
import { MAX_HERO_MOVES, heroMoves } from './taste';

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')
    .trim();

export function siteCorpus(c: Capture): string {
  const t = c.texts;
  return norm([c.title, c.description, c.brand.name, ...c.brand.candidates, ...t.h1, ...t.h2, ...t.buttons, ...t.nav, ...t.paragraphs, ...c.shots.desktop.map((s) => s.label ?? '')].join(' \n '));
}

/** Rule of the apple-show-video skill: "Use only content that is on the site. Do not invent claims." */
export function textProblems(spec: ReelSpec, c: Capture): string[] {
  const corpus = ` ${siteCorpus(c)} `;
  const fixed = new Set(Object.values(FIXED_PHRASES).flat().map(norm));
  const onSite = (s: string) => fixed.has(norm(s)) || corpus.includes(` ${norm(s)} `) || norm(s) === '';
  const s = spec.scenes;
  const items: [string, string | undefined][] = [
    ['scenes.intro.text', s.intro.text],
    ...s.name.lines.map((l, i) => [`scenes.name.lines.${i}`, l] as [string, string]),
    ['scenes.name.label', s.name.label],
    ['scenes.statement.lineA', s.statement.lineA],
    ['scenes.statement.lineB', s.statement.lineB],
    ['scenes.phone.headline', s.phone?.headline],
    ['scenes.phone.accent', s.phone?.accent],
    ['scenes.phone.point.label', s.phone?.point?.label],
    ['scenes.desktop.headline', s.desktop.headline],
    ...s.desktop.cards.map((k, i) => [`scenes.desktop.cards.${i}.label`, k.label] as [string, string]),
    ['scenes.end.title', s.end.title],
    ['scenes.end.label', s.end.label],
    ['scenes.end.cta', s.end.cta],
    ['brand.name', spec.brand.name],
  ];
  const bad: string[] = [];
  for (const [path, text] of items) {
    if (text === undefined) continue;
    if (!onSite(text)) bad.push(`${path}: "${text}" is not on the site and is not a fixed phrase`);
  }
  // Statement: the 2 lines together may be one sentence of the site, cut in 2.
  const both = `${s.statement.lineA} ${s.statement.lineB}`;
  if (onSite(both)) return bad.filter((b) => !b.startsWith('scenes.statement.'));
  return bad;
}

export function fileProblems(spec: ReelSpec, c: Capture): string[] {
  const shots = new Set([c.shots.mobileFull.reelFile, c.shots.mobileHero.reelFile, ...c.shots.desktop.map((d) => d.reelFile)]);
  const bad: string[] = [];
  if (spec.scenes.phone && !shots.has(spec.scenes.phone.shot)) bad.push(`scenes.phone.shot: "${spec.scenes.phone.shot}" is not a capture file`);
  for (const [i, k] of spec.scenes.desktop.cards.entries()) if (!shots.has(k.src)) bad.push(`scenes.desktop.cards.${i}.src: "${k.src}" is not a capture file`);
  if (spec.brand.logo && spec.brand.logo !== c.logo?.file) bad.push(`brand.logo: "${spec.brand.logo}" is not the captured logo`);
  return bad;
}

/** Craft rule of the taste-genie skill: 2 hero moves or less. More moves make a copy, not a melange. */
export function styleProblems(spec: ReelSpec): string[] {
  const hero = heroMoves(spec.style);
  return hero.length > MAX_HERO_MOVES
    ? [`style: ${hero.length} hero moves (${hero.join(', ')}). Use ${MAX_HERO_MOVES} or less: keep the moves that fit the card best (the grade is not counted)`]
    : [];
}

export function validateSpec(raw: unknown, c: Capture): { spec?: ReelSpec; problems: string[] } {
  const p = ReelSpec.safeParse(raw);
  if (!p.success) return { problems: p.error.issues.map((i) => `${i.path.join('.') || 'spec'}: ${i.message}`) };
  const problems = [...fileProblems(p.data, c), ...textProblems(p.data, c), ...styleProblems(p.data)];
  return problems.length ? { problems } : { spec: p.data, problems: [] };
}
