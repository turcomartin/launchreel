// FixtureRunner: fixed rules, no LLM. It exists so the pipeline runs from end to end without
// an API key (local tests, CI). It is NOT the product: the cards and the copy it writes are
// templates filled with site text. The real agent is SdkRunner (sdk.ts).
import { pickColors, type Capture } from '@launchreel/capture';
import { DEFAULT_DURATION, DEFAULT_TIMELINE, FIXED_PHRASES, type ReelSpec } from '@launchreel/reel-template/spec';
import { isEdit, type AnySpec } from '@launchreel/reel-template/edit-spec';
import { fixtureEdit, fixtureEditCards } from './fixture-edit';
import type { AgentRunner, CritiqueInputs, DirectorCard, Fix, JobCtx, Usage } from './types';
import { validateSpec } from './validate';

const cut = (s: string, max: number) => {
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const t = s.slice(0, max + 1);
  const i = t.lastIndexOf(' ');
  return (i > max * 0.5 ? t.slice(0, i) : s.slice(0, max)).replace(/[\s,;:.–—-]+$/, '');
};
/** Split a sentence into 2 lines of about the same length, each within `max`. */
const split2 = (s: string, max: number): [string, string] | null => {
  const words = s.replace(/\s+/g, ' ').trim().split(' ');
  if (words.length < 2) return null;
  let best: [string, string] | null = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    if (a.length <= max && b.length <= max && (!best || Math.abs(a.length - b.length) < Math.abs(best[0].length - best[1].length))) best = [a, b];
  }
  return best;
};
const usage = (t0: number): Usage => ({ engine: 'fixture', costUsd: 0, seconds: (Date.now() - t0) / 1000 });
const isEs = (c: Capture) => c.lang.toLowerCase().startsWith('es');

export class FixtureRunner implements AgentRunner {
  readonly name = 'fixture';

  async draftCards({ capture: c, format }: JobCtx) {
    const t0 = Date.now();
    if (format && format !== 'keynote') return { cards: fixtureEditCards(c, format), usage: usage(t0) };
    const brand = c.brand.name;
    const promise = cut(c.texts.h1[0] ?? c.description ?? c.title, 90);
    const second = cut(c.texts.h2[0] ?? c.description ?? promise, 90);
    // With files of the user, the image is a photo or a clip in a plain card, not a screen of a site.
    const own = (c.media?.length ?? 0) > 0;
    const heroImage = own ? `A ${c.media![0].kind} of ${brand} rises out of the dark in a plain card, with a soft glow in the brand color behind it.` : `A phone rises out of the dark and shows the ${brand} home screen, with a soft glow in the brand color behind it.`;
    const galleryImage = own ? `The photos and clips of ${brand} slide past in 3D, one per beat, each with its name under it.` : `Three screens of ${brand} slide past in 3D, one per beat, each with its section name under it.`;
    const cards: [DirectorCard, DirectorCard] = [
      {
        id: 'A',
        title: 'One promise',
        IDEA: `This film is about one promise of ${brand}: "${promise}"`,
        FEELING: 'calm confidence',
        IMAGE: heroImage,
        SOUND: own ? 'A short breath, then one deep hit when the picture appears.' : 'A short breath, then one deep hit when the phone appears.',
        ARC: '0-2.5 s curious, 2.5-8.5 s focus on the promise, 8.5 s release on the hit, 17.5-20 s sure',
        MOOD: 'name: clean, bright; phone: bold; end card: calm',
        NEVER: 'claims that are not on the site, other brands, people',
      },
      {
        id: 'B',
        title: 'The product in motion',
        IDEA: `This film is about ${brand} at work on every screen: "${second}"`,
        FEELING: 'energy, want to try it',
        IMAGE: galleryImage,
        SOUND: 'A pulse that builds, then a bright hit on the beat and a full groove.',
        ARC: '0-2 s hook with the name, 2-7.5 s build, 7.5 s hit, 7.5-17 s fast and sure, 17-20 s clear call to action',
        MOOD: 'name: fast; phone: bright; desktop: busy, alive; end card: direct',
        NEVER: 'claims that are not on the site, other brands, people',
      },
    ];
    return { cards, usage: usage(t0) };
  }

  async writeSpec(ctx: JobCtx, card: DirectorCard): Promise<{ spec: AnySpec; shotList: string; usage: Usage }> {
    if (ctx.format && ctx.format !== 'keynote') return { ...fixtureEdit(ctx.capture, card, ctx.format), usage: usage(Date.now()) };
    return this.writeKeynote(ctx, card);
  }

  /** The keynote format (ReelSpec). */
  async writeKeynote({ capture: c }: JobCtx, card: DirectorCard): Promise<{ spec: ReelSpec; shotList: string; usage: Usage }> {
    const t0 = Date.now();
    const es = isEs(c);
    const pick = (list: readonly string[]) => list[es ? list.length - 1 : 0];
    const colors = pickColors(c.colors.candidates);
    const name = cut(c.brand.name, 36);
    const nameLines = name.length <= 18 ? [name] : (split2(name, 18) ?? [cut(name, 18)]);
    const h1 = c.texts.h1[0] ?? '';
    const sources = card.id === 'A' ? [h1, ...c.texts.h2] : [...c.texts.h2, h1];
    let statement: [string, string] | null = null;
    for (const s of sources) if ((statement = s ? split2(s, 30) : null)) break;
    statement ??= [cut(h1 || name, 30), cut(c.texts.h2[0] ?? name, 30)];
    // With no site, each line of the user is in a scene already: no label under the name.
    const label = c.url ? [c.texts.h2[0], c.texts.nav.slice(0, 3).join(' · ')].map((s) => (s ? cut(s, 40) : '')).find((s) => s.length >= 4) : undefined;
    const phoneAccent = card.id === 'B' ? c.texts.buttons.find((b) => b.length >= 4 && b.length <= 30) : undefined;
    // Files of the user: the first clip (or the first photo) is the hero. The others are the gallery.
    const media = c.media ?? [];
    const hero = media.find((m) => m.kind === 'clip') ?? media[0];
    const rest = media.filter((m) => m !== hero);
    const ownGallery = c.shots.desktop.length === 0 || rest.length >= 2;
    const lines = c.userLines ?? [];
    const cards = ownGallery
      ? (rest.length ? rest : media).slice(0, 3).map((m) => ({ src: m.file, label: m.label ?? name }))
      : c.shots.desktop.slice(0, 3).map((d) => ({ src: d.reelFile, label: d.label ?? name }));
    if (cards.length === 0) throw new Error('fixture: no screenshot and no file of the user for the gallery');
    if (!hero && !c.shots.mobileFull) throw new Error('fixture: no screenshot and no file of the user for the hero');
    // Card A makes the statement from line 1, card B from line 2. The hero gets the other line.
    const heroHead = hero ? cut(lines[card.id === 'A' ? 1 : 0] ?? lines[0] ?? name, 30) : undefined;
    const galleryHead = cut(lines[2] ?? lines[1] ?? lines[0] ?? name, 40);
    const timeline = card.id === 'A' ? DEFAULT_TIMELINE : { name: 2, statement: 4.5, phone: 7.5, desktop: 12, end: 17 };
    const need = 1.5 * cards.length + 0.5;
    if (timeline.end - timeline.desktop < need) cards.length = Math.max(1, Math.floor((timeline.end - timeline.desktop - 0.5) / 1.5));
    const draft: ReelSpec = {
      version: 1,
      brand: { name, ...(c.logo ? { logo: c.logo.file, logoBg: c.logo.bg } : {}) },
      colors: { primary: colors.primary, accent: colors.accent },
      durationSec: DEFAULT_DURATION,
      timeline,
      scenes: {
        intro: { text: pick(FIXED_PHRASES.intro.slice(0, 2)) },
        name: { lines: nameLines, ...(label ? { label } : {}) },
        statement: { lineA: statement[0], lineB: statement[1] },
        phone: hero
          ? { headline: heroHead!, shot: hero.file, scroll: 0, frame: 'card' }
          : { headline: pick(FIXED_PHRASES.phone.filter((p) => p !== 'On every phone.')), ...(phoneAccent ? { accent: phoneAccent } : {}), shot: c.shots.mobileFull!.reelFile, scroll: 1 },
        desktop: ownGallery ? { headline: galleryHead, frame: 'card', cards } : { headline: pick(FIXED_PHRASES.desktop.filter((p) => p !== 'On every screen.')), cards },
        end: { title: name, ...(c.texts.h1[0] && c.texts.h1[0].length <= 60 ? { label: c.texts.h1[0] } : {}), cta: pick(card.id === 'A' ? [FIXED_PHRASES.cta[0], FIXED_PHRASES.cta[3]] : [FIXED_PHRASES.cta[1], FIXED_PHRASES.cta[4]]) },
      },
      sound: { hit: timeline.phone },
    };
    const v0 = validateSpec(draft, c);
    const v = { ...v0, spec: v0.spec && !isEdit(v0.spec) ? v0.spec : undefined };
    if (!v.spec) throw new Error(`fixture spec is not valid:\n- ${v.problems.join('\n- ')}`);
    const t = v.spec.timeline;
    const rows = [
      ['0', 'Intro', v.spec.scenes.intro.text, 'Low drone, first sound in 0.2 s', ''],
      [t.name, 'Name', v.spec.scenes.name.lines.join(' '), 'Chords start', 'Soft hit, shimmer'],
      [t.statement, 'Statement', `${v.spec.scenes.statement.lineA} / ${v.spec.scenes.statement.lineB}`, 'Pulse, build', 'Whoosh on the cut, riser, breath'],
      [t.phone, 'Phone', v.spec.scenes.phone.headline, 'Full groove', 'THE hit: impact + crash + sub drop'],
      [t.desktop, 'Desktop', v.spec.scenes.desktop.cards.map((k) => k.label).join(', '), 'Groove continues', 'Reverse swell, whoosh'],
      [t.end, 'End card', `${v.spec.scenes.end.title} / ${v.spec.scenes.end.cta}`, 'Final chord, fade', 'Soft hit, shimmer'],
    ];
    const shotList = ['| Start (s) | Shot | On screen | Music | SFX |', '| --- | --- | --- | --- | --- |', ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
    return { spec: v.spec, shotList, usage: usage(t0) };
  }

  /** Rule checks only. No specialist critics here: those need the real agent. */
  async critique({ capture: c }: JobCtx, _card: DirectorCard, spec: AnySpec, inputs: CritiqueInputs): Promise<{ fixes: Fix[]; spec: AnySpec; usage: Usage }> {
    const t0 = Date.now();
    const fixes: Fix[] = [];
    if (isEdit(spec)) {
      // No rule check changes an edit. Only the audio report is read.
      if (/\S\s{2,}FAIL\s{2,}/.test(inputs.audioReport)) fixes.push({ role: 'rules: sound designer', issue: 'analyze_audio.py reports a FAIL (see critique/audio.txt).', change: 'No spec change. The render step stops if the final audio also fails.' });
      return { fixes, spec, usage: usage(t0) };
    }
    const next: ReelSpec = structuredClone(spec);
    const s = next.scenes;
    if (s.name.label && s.name.label.length > 34) {
      fixes.push({ role: 'rules: scroll-test viewer', issue: `The label under the name has ${s.name.label.length} characters. Small text that long is hard to read on a phone in 3 s.`, change: 'Removed the label under the name.', field: 'scenes.name.label' });
      delete s.name.label;
    }
    if (s.end.label && s.end.label.length > 44) {
      fixes.push({ role: 'rules: scroll-test viewer', issue: `The end-card label has ${s.end.label.length} characters.`, change: 'Removed the end-card label. The name and the call to action stay.', field: 'scenes.end.label' });
      delete s.end.label;
    }
    const seen = new Set<string>();
    for (const [i, k] of s.desktop.cards.entries()) {
      if (seen.has(k.label)) {
        const alt = c.texts.nav.find((n) => !seen.has(n) && n.length <= 28) ?? c.texts.h2.find((n) => !seen.has(n) && n.length <= 28);
        if (alt) {
          fixes.push({ role: 'rules: continuity editor', issue: `Desktop cards ${i} and ${i + 1} have the same label "${k.label}".`, change: `Card ${i + 1} label is now "${alt}".`, field: `scenes.desktop.cards.${i}.label` });
          k.label = alt;
        }
      }
      seen.add(k.label);
    }
    if (/\S\s{2,}FAIL\s{2,}/.test(inputs.audioReport)) fixes.push({ role: 'rules: sound designer', issue: 'analyze_audio.py reports a FAIL (see critique/audio.txt).', change: 'No spec change. The render step stops if the final audio also fails.' });
    const v = validateSpec(next, c);
    return { fixes, spec: v.spec ?? spec, usage: usage(t0) };
  }
}
