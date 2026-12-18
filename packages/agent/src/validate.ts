// Checks on the agent's output. The agent can be wrong, and the site text can try to steer it
// (prompt injection). So every output passes these checks before it is used.
import type { Capture } from '@launchreel/capture';
import { EDIT_FIXED_CTA, EditSpec, editLayout, isEdit, safeParseSpec, type AnySpec, type Format } from '@launchreel/reel-template/edit-spec';
import { FIXED_PHRASES, ReelSpec, isClip } from '@launchreel/reel-template/spec';

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')
    .trim();

export function siteCorpus(c: Capture): string {
  const t = c.texts;
  return norm([c.title, c.description, c.brand.name, ...c.brand.candidates, ...t.h1, ...t.h2, ...t.buttons, ...t.nav, ...t.paragraphs, ...c.shots.desktop.map((s) => s.label ?? ''), ...(c.media ?? []).map((m) => m.label ?? '')].join(' \n '));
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
    ['scenes.phone.headline', s.phone.headline],
    ['scenes.phone.accent', s.phone.accent],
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
  const shots = new Set([c.shots.mobileFull?.reelFile, c.shots.mobileHero?.reelFile, ...c.shots.desktop.map((d) => d.reelFile)].filter((f): f is string => !!f));
  const media = new Map((c.media ?? []).map((m) => [m.file, m]));
  const bad: string[] = [];
  const check = (at: string, name: string, start: number | undefined) => {
    const m = media.get(name);
    if (!shots.has(name) && !m) return void bad.push(`${at}: "${name}" is not a capture file and not a file of the user`);
    if (isClip(name) && start !== undefined && m?.durationSec !== undefined && start > m.durationSec - 1) bad.push(`${at}: "start" is ${start} s, but "${name}" is ${m.durationSec} s long. Leave 1 s or more of the clip`);
  };
  check('scenes.phone.shot', spec.scenes.phone.shot, spec.scenes.phone.start);
  for (const [i, k] of spec.scenes.desktop.cards.entries()) check(`scenes.desktop.cards.${i}.src`, k.src, k.start);
  if (spec.brand.logo && spec.brand.logo !== c.logo?.file) bad.push(`brand.logo: "${spec.brand.logo}" is not the captured logo`);
  return bad;
}

/** The feed formats: every text is words of the user or of the site. Only the call to action has fixed phrases. */
export function editTextProblems(spec: EditSpec, c: Capture): string[] {
  const corpus = ` ${siteCorpus(c)} `;
  const cta = new Set(EDIT_FIXED_CTA.map(norm));
  const known = (s: string) => corpus.includes(` ${norm(s)} `) || norm(s) === '';
  const bad: string[] = [];
  const check = (path: string, text: string | undefined, fixed = false) => {
    if (text !== undefined && !known(text) && !(fixed && cta.has(norm(text)))) bad.push(`${path}: "${text}" is not words of the user, is not on the site${fixed ? ' and is not a fixed phrase' : ''}`);
  };
  for (const [i, g] of spec.segments.entries()) check(`segments.${i}.text`, g.text);
  check('end.title', spec.end.title);
  check('end.cta', spec.end.cta, true);
  check('brand.name', spec.brand.name);
  return bad;
}

export function editFileProblems(spec: EditSpec, c: Capture): string[] {
  const shots = new Set([c.shots.mobileFull?.reelFile, c.shots.mobileHero?.reelFile, ...c.shots.desktop.map((d) => d.reelFile)].filter((f): f is string => !!f));
  const media = new Map((c.media ?? []).map((m) => [m.file, m]));
  const L = editLayout(spec);
  const bad: string[] = [];
  const known = (at: string, name: string) => {
    if (!shots.has(name) && !media.has(name)) bad.push(`${at}: "${name}" is not a capture file and not a file of the user`);
  };
  for (const [i, g] of spec.segments.entries()) {
    if (!g.media) continue;
    known(`segments.${i}.media`, g.media);
    const m = media.get(g.media);
    // A cut in a montage shows the clip in motion. So the clip must be as long as its segment.
    const need = L.segments[i].seconds * (spec.format === 'montage' && spec.motion !== 'calm' ? 1.3 : 1); // a speed ramp uses more of the clip
    if (m?.kind === 'clip' && m.durationSec !== undefined && (g.start ?? 0) + need > m.durationSec + 0.05)
      bad.push(`segments.${i}: the clip "${g.media}" is ${m.durationSec} s long, but the segment needs ${(g.start ?? 0).toFixed(2)} s + ${need.toFixed(2)} s. Use an earlier "start" or fewer beats`);
  }
  if (spec.end.media) known('end.media', spec.end.media);
  if (spec.brand.logo && spec.brand.logo !== c.logo?.file) bad.push(`brand.logo: "${spec.brand.logo}" is not the captured logo`);
  return bad;
}

/** `format` is the format of the job. A spec of another format is rejected, also when it is valid. */
export function validateSpec(raw: unknown, c: Capture, format: Format = 'keynote'): { spec?: AnySpec; problems: string[] } {
  const p = safeParseSpec(raw);
  if (!p.spec) return { problems: p.problems };
  const s = p.spec;
  if ((isEdit(s) ? s.format : 'keynote') !== format)
    return { problems: [`spec: this job has the format "${format}". Write ${format === 'keynote' ? 'a ReelSpec ("version": 1)' : `an EditSpec ("version": 2, "format": "${format}")`}`] };
  const problems = isEdit(s) ? [...editFileProblems(s, c), ...editTextProblems(s, c)] : [...fileProblems(s, c), ...textProblems(s, c)];
  return problems.length ? { problems } : { spec: s, problems: [] };
}
