// The feed formats: "montage" (full-screen pictures, a cut on each beat) and "dump" (photos that
// drop on a stack). Every text, picture, color and time comes from the EditSpec (props).
// Text stays in the safe zones (SAFE): the apps cover the top, the bottom and the right side.
import React, { createContext, useContext } from 'react';
import { AbsoluteFill, Audio, Freeze, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { SAFE, editLayout, wordChunks, type EditProps, type Segment } from './edit-spec';
import { Media, fontFace } from './Reel';
import type { ReelProps } from './spec';
import { FONT, ThemeCtx, clamp, easeOut, makeTheme, useTheme } from './theme';

const W = 1080;
/** The frame and its margins for text. A reel keeps the safe zones of the apps. A carousel image has plain margins. */
type Box = { W: number; H: number; top: number; bottom: number; left: number; right: number };
const REEL_BOX: Box = { W, H: 1920, ...SAFE };
export const CAROUSEL = { W: 1080, H: 1350 };
/** The margins of a still image: about 6 % of the short side. */
const stillBox = (w: number, h: number): Box => {
  const m = Math.round(Math.min(w, h) * 0.065);
  return { W: w, H: h, top: Math.round(m * 0.6), bottom: m, left: m, right: m };
};
const BoxCtx = createContext<Box>(REEL_BOX);
/** In a still image (a carousel), each animation is at its end. */
const StillCtx = createContext(false);
const useF = () => {
  const f = useCurrentFrame();
  return useContext(StillCtx) ? 300 : f;
};
const useBox = () => {
  const b = useContext(BoxCtx);
  return { ...b, TEXT_W: b.W - b.left - b.right, wide: b.W > b.H * 1.2 };
};

/** Break a text into lines of about `max` characters, at spaces. */
export const wrap = (s: string, max: number): string[] => {
  const lines: string[] = [];
  for (const w of s.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && (last + ' ' + w).length <= max) lines[lines.length - 1] = last + ' ' + w;
    else lines.push(w);
  }
  return lines;
};

type TextType = 'bold' | 'caption' | 'words';

/** The type "words": 1 group of words at a time, big, in the rhythm of the music. The last group has the brand color. */
const Chunks: React.FC<{ text: string; pos: 'top' | 'center' | 'bottom'; frames: number; beat: number }> = ({ text, pos, frames, beat }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const { H, TEXT_W, ...SAFE } = useBox();
  const chunks = wordChunks(text);
  // A group starts on a half beat, if the segment has a half beat for each group. If not, the groups have equal times.
  const half = beat / 2;
  const slots = Math.floor((frames * 0.96) / half);
  const at = (i: number) => (slots >= chunks.length ? Math.floor((i * slots) / chunks.length) * half : (i * frames * 0.96) / chunks.length);
  let i = 0;
  while (i + 1 < chunks.length && f >= at(i + 1)) i++;
  const p = interpolate(f - at(i), [0, 3], [0, 1], { ...clamp, easing: easeOut });
  const chunk = chunks[i].toUpperCase();
  const size = Math.round(Math.min(190, TEXT_W / (Math.max(chunk.length, 5) * 0.62)));
  return (
    <div style={{ position: 'absolute', left: SAFE.left, width: TEXT_W, display: 'flex', justifyContent: 'center', ...(pos === 'top' ? { top: SAFE.top + 80 } : pos === 'bottom' ? { bottom: SAFE.bottom + 60 } : { top: H * 0.56 }) }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize: size,
          fontWeight: 850,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          whiteSpace: 'nowrap',
          color: i === chunks.length - 1 && chunks.length > 1 ? C.primary : C.ink,
          WebkitTextStroke: '10px #000000',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 0 #000000cc, 0 0 30px #000000aa',
          transform: `scale(${1.18 - p * 0.18}) rotate(${(1 - p) * (i % 2 ? 2 : -2)}deg)`,
        }}
      >
        {chunk}
      </div>
    </div>
  );
};

/** The text of a segment. It pops in on the cut, so it reads as part of the beat. */
const Words: React.FC<{ text: string; type: TextType; pos: 'top' | 'center' | 'bottom'; accent?: boolean; step?: number }> = ({ text, type, pos, accent, step = 0 }) => {
  const C = useTheme();
  const f = useF();
  const { H, TEXT_W, wide, ...SAFE } = useBox();
  // With `step`, each word lands alone, `step` frames after the word before it.
  let n = 0;
  const word = (w: string, key: number) => {
    const p = step ? interpolate(f - n++ * step, [0, 4], [0, 1], { ...clamp, easing: easeOut }) : 1;
    return (
      <span key={key} style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${1.5 - p * 0.5}) rotate(${(1 - p) * -6}deg)`, marginRight: '0.24em' }}>
        {w}
      </span>
    );
  };
  const line = (l: string) => (step ? l.split(' ').map(word) : l);
  const pop = step ? 1 : interpolate(f, [0, 5], [0, 1], { ...clamp, easing: easeOut });
  const box: React.CSSProperties = {
    position: 'absolute',
    left: SAFE.left,
    width: TEXT_W,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    opacity: pop,
    transform: `scale(${0.86 + pop * 0.14})`,
    ...(pos === 'top' ? { top: SAFE.top + (wide ? 10 : 60) } : pos === 'bottom' ? { bottom: SAFE.bottom + 40 } : { top: 0, height: H, justifyContent: 'center' }),
  };
  if (type !== 'bold') {
    const lines = wrap(text, 22);
    return (
      <div style={box}>
        <div style={{ background: '#000000c8', borderRadius: 28, padding: '26px 40px', fontFamily: FONT, fontSize: wide ? 46 : 66, fontWeight: 650, letterSpacing: '-0.02em', lineHeight: 1.12, color: C.ink, textAlign: 'center' }}>
          {lines.map((l, i) => (
            <div key={i} style={i === lines.length - 1 && accent ? { color: C.primary } : undefined}>
              {line(l)}
            </div>
          ))}
        </div>
      </div>
    );
  }
  const lines = wrap(text.toUpperCase(), wide ? 22 : 12);
  const longest = Math.max(...lines.map((l) => l.length));
  // The text takes 45 % of the height or less. This limit is only reached in a landscape image.
  const size = Math.round(Math.min(170, TEXT_W / (longest * 0.66), (H * 0.45) / lines.length));
  return (
    <div style={box}>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            fontFamily: FONT,
            fontSize: size,
            fontWeight: 850,
            letterSpacing: '-0.04em',
            lineHeight: 0.95,
            whiteSpace: 'nowrap',
            color: i === lines.length - 1 && accent ? C.primary : C.ink,
            textShadow: '0 6px 0 #000000aa, 0 0 40px #000000cc, 0 0 12px #00000099',
          }}
        >
          {line(l)}
        </div>
      ))}
    </div>
  );
};

/** Dark gradients behind the text, so white text reads on a bright picture. */
const Scrim: React.FC<{ pos: 'top' | 'center' | 'bottom' }> = ({ pos }) => (
  <AbsoluteFill
    style={{
      background:
        pos === 'top'
          ? 'linear-gradient(180deg, #000000b0 0%, #00000070 30%, transparent 55%)'
          : pos === 'bottom'
            ? 'linear-gradient(0deg, #000000b0 0%, #00000070 40%, transparent 65%)'
            : 'radial-gradient(ellipse at center, #00000090 0%, transparent 70%)',
    }}
  />
);

type SegProps = { seg: Segment; index: number; frames: number; type: TextType; hit: boolean; beat: number; punchy: boolean };

/** A clip in a "punch" segment starts fast and ends slow (a speed ramp). It uses 1.3 times the length of the segment. */
export const RAMP = 1.3;
const ramp = (frames: number) => (f: number) => {
  const u = Math.min(1, Math.max(0, f / frames));
  return frames * RAMP * (0.45 * u + 0.55 * (1 - (1 - u) ** 3));
};

/** Montage: the picture fills the frame. "calm": a small push on the cut, then a slow move.
 *  "punch": 1 move on the cut (the picture comes in big, with blur), then a slow drift. */
const FullSegment: React.FC<SegProps> = ({ seg, index, frames, type, hit, beat, punchy }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const pos = seg.pos ?? 'top';
  const clip = !!seg.media && seg.media.endsWith('.mp4');
  let transform: string;
  let blur = 0;
  if (!punchy) {
    const move = seg.move ?? (index % 2 ? 'out' : 'in');
    const drift = move === 'none' ? 1 : move === 'in' ? interpolate(f, [0, frames], [1, 1.09], clamp) : interpolate(f, [0, frames], [1.09, 1], clamp);
    transform = `scale(${drift * interpolate(f, [0, 6], [1.07, 1], { ...clamp, easing: easeOut })})`;
  } else {
    // 1 move for each picture: it comes in big and with blur, from a side that changes with each cut. Then it only drifts.
    const enter = index === 0 ? 0 : interpolate(f, [0, 7], [1, 0], { ...clamp, easing: easeOut });
    const way = hit ? 0 : index % 3; // 0: zoom through, 1: from the right, 2: from below
    const drift = 1.05 + f * (clip ? 0.0003 : 0.0007);
    const panX = (way === 1 ? enter * 5 : 0) + (index % 2 ? 1 : -1) * (seg.move === 'out' ? -1 : 1) * interpolate(f, [0, frames], [-0.8, 0.8], clamp);
    const panY = way === 2 ? enter * 4.5 : 0;
    transform = `translate(${panX}%, ${panY}%) rotate(${enter * (index % 2 ? 1 : -1)}deg) scale(${drift * (1 + enter * (way === 0 ? 0.24 : 0.12))})`;
    blur = enter * 14;
  }
  const flash = hit ? interpolate(f, [0, 2, 12], [0.7, 0.5, 0], clamp) : 0;
  // Each word lands on a half beat. A long text goes faster, so it is complete in the first half of the segment.
  const count = seg.text ? seg.text.split(' ').length : 1;
  const wordStep = punchy ? Math.max(3, Math.min(beat / 2, (frames * 0.5) / count)) : 0;
  return (
    <AbsoluteFill style={{ background: seg.media ? C.black : `linear-gradient(160deg, ${C.primary}, ${C.accent})`, overflow: 'hidden' }}>
      {seg.media ? (
        <AbsoluteFill style={{ transform, filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
          <Media name={seg.media} start={seg.start} time={punchy && clip ? ramp(frames) : undefined} />
        </AbsoluteFill>
      ) : null}
      {punchy ? <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, #00000066 100%)' }} /> : null}
      {seg.text ? (
        <>
          {seg.media && type !== 'words' ? <Scrim pos={pos} /> : null}
          {type === 'words' ? <Chunks text={seg.text} pos={seg.pos ?? 'center'} frames={frames} beat={beat} /> : <Words text={seg.text} type={type} pos={seg.media ? pos : 'center'} accent={hit} step={wordStep} />}
        </>
      ) : null}
      <AbsoluteFill style={{ background: '#ffffff', opacity: flash }} />
    </AbsoluteFill>
  );
};

const TILT = [-3.5, 2.5, -1.5, 4, -2.5, 1.5];
const CARD = { w: 800, h: 1040, top: 470, border: 22 };

/** Dump: one photo of the stack. It drops on the cut and stays under the next photos. */
const StackCard: React.FC<{ seg: Segment; index: number }> = ({ seg, index }) => {
  const f = useCurrentFrame();
  const drop = interpolate(f, [0, 7], [0, 1], { ...clamp, easing: easeOut });
  const tilt = TILT[index % TILT.length];
  return (
    <div
      style={{
        position: 'absolute',
        left: (W - SAFE.right + SAFE.left - CARD.w) / 2,
        top: CARD.top,
        width: CARD.w,
        height: CARD.h,
        padding: CARD.border,
        paddingBottom: CARD.border * 3,
        boxSizing: 'border-box',
        background: '#fbfaf6',
        borderRadius: 10,
        boxShadow: '0 30px 80px #000000aa',
        opacity: Math.min(1, drop * 2),
        transform: `translateY(${(1 - drop) * -70}px) rotate(${tilt + (1 - drop) * tilt * 1.5}deg) scale(${1.18 - drop * 0.18})`,
      }}
    >
      <div style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#111' }}>{seg.media ? <Media name={seg.media} start={seg.start} zoom={0.0004} /> : null}</div>
    </div>
  );
};

/** Background of the dump and of the end card: a picture, blurred and dark. */
const Backdrop: React.FC<{ name: string; dark?: number }> = ({ name, dark = 0.5 }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <AbsoluteFill style={{ filter: 'blur(50px)', transform: 'scale(1.25)' }}>
      <Media name={name} />
    </AbsoluteFill>
    <AbsoluteFill style={{ background: `rgba(0,0,0,${dark})` }} />
  </AbsoluteFill>
);

const END_FONT = {
  sans: { family: FONT, weight: 800, style: 'normal', spacing: '-0.045em', k: 0.6, max: 150, wrap: 14, line: 1 },
  serif: { family: "'Playfair Display', serif", weight: 700, style: 'italic', spacing: '-0.01em', k: 0.5, max: 190, wrap: 12, line: 1.04 },
  script: { family: "'Great Vibes', cursive", weight: 400, style: 'normal', spacing: '0', k: 0.4, max: 250, wrap: 12, line: 1.05 },
} as const;

const EndCard: React.FC<{ title: string; cta?: string; media?: string; font?: 'sans' | 'serif' | 'script' }> = ({ title, cta, media, font = 'sans' }) => {
  const C = useTheme();
  const f = useF();
  const F = END_FONT[font];
  const { H, TEXT_W, wide, ...SAFE } = useBox();
  const fancy = font !== 'sans';
  const pop = interpolate(f, [0, 8], [0, 1], { ...clamp, easing: easeOut });
  const lines = wrap(title, wide ? 30 : F.wrap);
  const size = Math.round(Math.min(F.max, TEXT_W / (Math.max(...lines.map((l) => l.length)) * F.k), (H * 0.4) / lines.length));
  const gap = wide ? 26 : 54;
  const rule = interpolate(f, [6, 22], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ background: C.black }}>
      {media ? <Backdrop name={media} dark={fancy ? 0.6 : 0.45} /> : null}
      <div style={{ position: 'absolute', left: SAFE.left, width: TEXT_W, top: 0, height: H - SAFE.bottom + SAFE.top, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: fancy ? 1 : pop, transform: fancy ? undefined : `scale(${0.92 + pop * 0.08})` }}>
        {fancy ? <div style={{ width: 260 * rule, height: 3, background: C.primary, marginBottom: gap }} /> : null}
        {lines.map((l, i) => {
          // A fancy line rises and comes into focus, one line after the other.
          const p = fancy ? interpolate(f - i * 6, [0, 14], [0, 1], { ...clamp, easing: easeOut }) : 1;
          return (
            <div key={i} style={{ fontFamily: F.family, fontSize: size, fontWeight: F.weight, fontStyle: F.style, letterSpacing: F.spacing, lineHeight: F.line, color: fancy && i === lines.length - 1 ? C.primary : C.ink, whiteSpace: 'nowrap', padding: '0 0.15em', textShadow: '0 0 40px #000000aa', opacity: p, transform: `translateY(${(1 - p) * 50}px)`, filter: p < 0.98 ? `blur(${((1 - p) * 12).toFixed(1)}px)` : undefined }}>
              {l}
            </div>
          );
        })}
        {fancy ? <div style={{ width: 260 * rule, height: 3, background: C.primary, marginTop: gap + 6 }} /> : null}
        {cta ? <div style={{ marginTop: wide ? 30 : 70, padding: '24px 52px', borderRadius: 999, background: C.primary, color: '#0b0b0b', fontFamily: FONT, fontSize: 44, fontWeight: 700 }}>{cta}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

export const Edit: React.FC<EditProps> = (props) => {
  // The theme reads only the colors and the asset base. They have the same shape in both kinds of spec.
  const theme = makeTheme(props as unknown as ReelProps);
  const { spec } = props;
  const L = editLayout(spec);
  const f = useCurrentFrame();
  const fade = interpolate(f, [L.totalFrames - 8, L.totalFrames], [1, 0], clamp);
  const dump = spec.format === 'dump';
  return (
    <ThemeCtx.Provider value={theme}>
      <AbsoluteFill style={{ background: theme.black }}>
        <style>{fontFace}</style>
        {props.audio ? <Audio src={theme.asset('music.wav')} /> : null}
        <AbsoluteFill style={{ opacity: fade }}>
          {dump ? (
            <Sequence from={0} durationInFrames={L.endFrom}>
              {spec.segments.map((g, i) =>
                g.media ? (
                  <Sequence key={`bg${i}`} from={L.segments[i].from} durationInFrames={L.segments[i].frames}>
                    <Backdrop name={g.media} />
                  </Sequence>
                ) : null,
              )}
              {/* A card stays under the next 2 cards, then it goes. */}
              {spec.segments.map((g, i) => {
                const until = L.segments[Math.min(i + 2, L.segments.length - 1)];
                return g.media ? (
                  <Sequence key={`card${i}`} from={L.segments[i].from} durationInFrames={until.from + until.frames - L.segments[i].from} layout="none">
                    <StackCard seg={g} index={i} />
                  </Sequence>
                ) : null;
              })}
              {spec.segments.map((g, i) =>
                g.text ? (
                  <Sequence key={`t${i}`} from={L.segments[i].from} durationInFrames={L.segments[i].frames}>
                    <Words text={g.text} type={spec.type} pos={g.pos === 'bottom' ? 'bottom' : 'top'} accent={i === spec.sound.hitSegment} />
                  </Sequence>
                ) : null,
              )}
              <Sequence from={L.segments[spec.sound.hitSegment].from} durationInFrames={12}>
                <Flash />
              </Sequence>
            </Sequence>
          ) : (
            spec.segments.map((g, i) => (
              <Sequence key={i} from={L.segments[i].from} durationInFrames={L.segments[i].frames}>
                <FullSegment seg={g} index={i} frames={L.segments[i].frames} type={spec.type} hit={i === spec.sound.hitSegment} beat={L.beat * 30} punchy={spec.motion !== 'calm'} />
              </Sequence>
            ))
          )}
          <Sequence from={L.endFrom} durationInFrames={L.totalFrames - L.endFrom}>
            <EndCard title={spec.end.title} cta={spec.end.cta} media={spec.end.media ?? spec.segments[0].media} font={spec.end.font} />
          </Sequence>
        </AbsoluteFill>
      </AbsoluteFill>
    </ThemeCtx.Provider>
  );
};

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: '#ffffff', opacity: interpolate(f, [0, 2, 12], [0.6, 0.4, 0], clamp) }} />;
};

/** The slides of a carousel: 1 for each picture of the spec, in the order of the segments, then the end card.
 *  A picture that is in 2 segments makes 1 slide. Its text is the first text that the spec puts on it. */
export const carouselSlides = (spec: EditProps['spec']): { media: string; start?: number; text?: string; pos?: Segment['pos'] }[] => {
  const slides: { media: string; start?: number; text?: string; pos?: Segment['pos'] }[] = [];
  for (const g of spec.segments) {
    if (!g.media) continue;
    const have = slides.find((x) => x.media === g.media);
    if (!have) slides.push({ media: g.media, start: g.start, text: g.text, pos: g.pos });
    else if (!have.text && g.text) Object.assign(have, { text: g.text, pos: g.pos });
  }
  return slides;
};

/** The still images of a feed post (a carousel, or 1 image). Frame n is image n. The last frame is the end card.
 *  The size comes from `props.size`. The default is 1080 x 1350. */
export const Carousel: React.FC<EditProps> = (props) => {
  const theme = makeTheme(props as unknown as ReelProps);
  const { spec } = props;
  const slides = carouselSlides(spec);
  return (
    <ThemeCtx.Provider value={theme}>
      <BoxCtx.Provider value={stillBox(props.size?.w ?? CAROUSEL.W, props.size?.h ?? CAROUSEL.H)}>
        <AbsoluteFill style={{ background: theme.black }}>
          <style>{fontFace}</style>
          {slides.map((g, i) => (
            <Sequence key={i} from={i} durationInFrames={1}>
              <StillCtx.Provider value>
                <AbsoluteFill style={{ overflow: 'hidden' }}>
                  <Freeze frame={0}>
                    <Media name={g.media} start={g.start} />
                  </Freeze>
                  {g.text ? (
                    <>
                      <Scrim pos={g.pos ?? 'top'} />
                      <Words text={g.text} type={spec.type} pos={g.pos ?? 'top'} accent={i === 0} />
                    </>
                  ) : null}
                </AbsoluteFill>
              </StillCtx.Provider>
            </Sequence>
          ))}
          <Sequence from={slides.length} durationInFrames={1}>
            <StillCtx.Provider value>
              <EndCard title={spec.end.title} cta={spec.end.cta} media={spec.end.media ?? spec.segments[0].media} font={spec.end.font} />
            </StillCtx.Provider>
          </Sequence>
        </AbsoluteFill>
      </BoxCtx.Provider>
    </ThemeCtx.Provider>
  );
};
