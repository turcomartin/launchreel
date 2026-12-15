// From vendor/video-projects/.claude/skills/apple-show-video/templates/src/Reel.tsx.
// Change for the SaaS: every text, color, image and time comes from the ReelSpec (props).
// Safe zones (skill section 3): no important text in the top 220 px, bottom 420 px, right 120 px.
import React from 'react';
import { AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { FPS, isClip, sec, type ReelProps } from './spec';
import { FONT, ThemeCtx, balance, clamp, easeInOut, easeOut, fitSize, makeTheme, useTheme } from './theme';
import { Glow, Headline, Label, Reveal, useGradientText } from './ui';

export const fontFace = `
@font-face {
  font-family: 'Work Sans';
  src: url('${staticFile('fonts/WorkSans-Variable.ttf')}') format('truetype');
  font-weight: 100 900;
}
@font-face {
  font-family: 'Playfair Display';
  src: url('${staticFile('fonts/PlayfairDisplay-BoldItalic.woff2')}') format('woff2');
  font-weight: 700;
  font-style: italic;
}
@font-face {
  font-family: 'Great Vibes';
  src: url('${staticFile('fonts/GreatVibes-Regular.woff2')}') format('woff2');
}`;

type Scene = { dur: number };

/* Intro: one word on black */
const Intro: React.FC<Scene> = ({ dur }) => {
  const { props } = useTheme();
  const text = props.spec.scenes.intro.text;
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Reveal at={6} dur={26} out={dur - 12}>
        <Headline size={fitSize([text], 120)} style={{ fontWeight: 500 }}>
          {text}
        </Headline>
      </Reveal>
    </AbsoluteFill>
  );
};

/* Name: a light line sweeps and reveals the name through a moving mask */
const NameReveal: React.FC<Scene> = ({ dur }) => {
  const C = useTheme();
  const grad = useGradientText();
  const f = useCurrentFrame();
  const { lines, label } = C.props.spec.scenes.name;
  const sweep = interpolate(f, [0, 26], [-20, 120], { ...clamp, easing: easeInOut });
  const lineOpacity = interpolate(f, [0, 6, 22, 34], [0, 1, 1, 0], clamp);
  const out = interpolate(f, [dur - 12, dur], [1, 0], clamp);
  const mask = `linear-gradient(90deg, #000 ${sweep - 15}%, transparent ${sweep}%)`;
  const size = fitSize(lines, 150);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: out }}>
      <Glow color={C.primary} size={900} opacity={0.35 * interpolate(f, [10, 40], [0, 1], clamp)} y="46%" />
      <div style={{ WebkitMaskImage: mask, maskImage: mask, transform: `scale(${1 + f * 0.0006})`, width: '100%' }}>
        {lines.map((l, i) => (
          <Headline key={i} size={size} style={i === 0 && lines.length > 1 ? {} : { ...grad, paddingBottom: 12 }}>
            {l}
          </Headline>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: `${sweep}%`,
          width: 260,
          height: 4,
          marginLeft: -260,
          borderRadius: 4,
          background: `linear-gradient(90deg, transparent, ${C.ink})`,
          boxShadow: `0 0 30px 8px ${C.primary}`,
          opacity: lineOpacity,
        }}
      />
      {label ? (
        <div style={{ position: 'absolute', top: 1280, width: '100%' }}>
          <Reveal at={30}>
            <Label>{label}</Label>
          </Reveal>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* Statement: two lines, one beat apart, then black (the breath before the hit) */
const Statement: React.FC<Scene> = ({ dur }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const { lineA, lineB } = C.props.spec.scenes.statement;
  const out = interpolate(f, [dur - 15, dur - 6], [1, 0], clamp);
  const size = fitSize([lineA, lineB], 130);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: out }}>
      <Reveal at={0}>
        <Headline size={size}>{lineA}</Headline>
      </Reveal>
      <Reveal at={30}>
        <Headline size={size} style={{ color: C.accent }}>
          {lineB}
        </Headline>
      </Reveal>
    </AbsoluteFill>
  );
};

/* A picture or a clip of the user that fills its box (crop, no stretch). A clip has no sound.
   A clip that is shorter than its scene stops on its last frame. */
export const Media: React.FC<{ name: string; start?: number; zoom?: number; time?: (f: number) => number }> = ({ name, start, zoom = 0, time }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const fill: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
  if (!isClip(name)) return <Img src={C.asset(name)} style={{ ...fill, transform: `scale(${1 + zoom * f})` }} />;
  const dur = C.props.assets[name]?.dur;
  const last = dur ? Math.max(0, Math.floor(dur * FPS) - 2) : Number.MAX_SAFE_INTEGER;
  return (
    <Freeze frame={Math.min(sec(start ?? 0) + Math.max(0, Math.round(time ? time(f) : f)), last)}>
      <OffthreadVideo src={C.asset(name)} muted style={fill} />
    </Freeze>
  );
};

/** Box for a photo or a clip in a plain card: tall for a portrait file, wide for a landscape file. */
const cardBox = (meta: { w: number; h: number } | undefined, tall: { W: number; H: number; top: number }, wide: { W: number; H: number; top: number }) =>
  meta && meta.w > meta.h * 1.15 ? wide : tall;

/* Generic phone frame: a clean screen, no punch hole and no notch (no brand details) */
const PHONE = { W: 640, H: 1350, bezel: 18 };
const Phone: React.FC<{ scroll: number; src: string; clip?: { name: string; start?: number } }> = ({ scroll, src, clip }) => {
  const C = useTheme();
  const { W, H, bezel } = PHONE;
  const screenW = W - bezel * 2;
  return (
    <div
      style={{
        width: W,
        height: H,
        borderRadius: 100,
        padding: bezel,
        background: 'linear-gradient(145deg, #3a3f4a, #0c0e12 40%, #1b1f27)',
        boxShadow: `0 0 0 2px #50566280, 0 60px 160px #000, 0 0 120px ${C.primary}55`,
      }}
    >
      <div style={{ width: screenW, height: H - bezel * 2, borderRadius: 84, overflow: 'hidden', position: 'relative', background: C.midnight }}>
        {clip ? <Media name={clip.name} start={clip.start} /> : <Img src={src} style={{ width: screenW, display: 'block', transform: `translateY(${-scroll}px)` }} />}
      </div>
    </div>
  );
};

/* Plain card for the hero: a photo or a clip of the user, no device around it */
const HeroCard: React.FC<{ name: string; start?: number; W: number; H: number }> = ({ name, start, W, H }) => {
  const C = useTheme();
  return (
    <div style={{ width: W, height: H, borderRadius: 56, overflow: 'hidden', background: C.midnight, boxShadow: `0 0 0 2px #50566280, 0 60px 160px #000, 0 0 120px ${C.primary}55` }}>
      <Media name={name} start={start} zoom={0.0005} />
    </div>
  );
};

/* Phone: the hero rises out of the dark on the hit, then the page scrolls */
const PhoneHero: React.FC<Scene> = ({ dur }) => {
  const C = useTheme();
  const grad = useGradientText();
  const f = useCurrentFrame();
  const { headline, accent, shot, scroll: scrollFrac, frame, start } = C.props.spec.scenes.phone;
  const meta = C.props.assets[shot];
  const card = frame === 'card' ? cardBox(meta, { W: 860, H: 1147, top: 560 }, { W: 980, H: 735, top: 700 }) : null;
  const screenW = PHONE.W - PHONE.bezel * 2;
  const screenH = PHONE.H - PHONE.bezel * 2;
  const imgH = meta ? (meta.h * screenW) / meta.w : screenH;
  // Cap the speed: at most 620 px/s, so the content stays readable.
  const maxScroll = Math.min(Math.max(0, imgH - screenH), ((dur - 40) / 30) * 620);
  const rise = interpolate(f, [0, 45], [0, 1], { ...clamp, easing: easeOut });
  const scroll = interpolate(f, [40, dur], [0, maxScroll * scrollFrac], { ...clamp, easing: easeInOut });
  const flash = interpolate(f, [0, 3, 18], [0, 0.55, 0], clamp);
  const out = interpolate(f, [dur - 10, dur], [1, 0], clamp);
  const size = fitSize([headline, accent ?? ''], 92, 900);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Glow color={C.primary} size={1400} y="62%" opacity={0.55 * rise} />
      <Glow color={C.accent} size={700} x="70%" y="80%" opacity={0.25 * rise} />
      <div style={{ position: 'absolute', top: 250, width: '100%' }}>
        <Reveal at={14}>
          <Headline size={size}>
            {headline}
            {accent ? (
              <>
                <br />
                <span style={grad}>{accent}</span>
              </>
            ) : null}
          </Headline>
        </Reveal>
      </div>
      <div style={{ position: 'absolute', top: card?.top ?? 560, left: (1080 - (card?.W ?? PHONE.W)) / 2, perspective: 1600 }}>
        <div
          style={{
            transform: `translateY(${(1 - rise) * 900}px) rotateX(${(1 - rise) * 28}deg) scale(${0.9 + rise * 0.1})`,
            transformOrigin: '50% 0%',
          }}
        >
          {card ? <HeroCard name={shot} start={start} W={card.W} H={card.H} /> : <Phone scroll={scroll} src={C.asset(shot)} clip={isClip(shot) ? { name: shot, start } : undefined} />}
        </div>
      </div>
      <AbsoluteFill style={{ background: C.ink, opacity: flash, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/* Desktop: one section per 1.5 s (3 beats), cards slide in 3D */
const Desktop: React.FC<Scene> = ({ dur }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const { headline, cards, frame } = C.props.spec.scenes.desktop;
  const plain = frame === 'card';
  const step = 45;
  const keys: number[] = [0];
  const vals: number[] = [0];
  for (let i = 1; i < cards.length; i++) {
    keys.push(i * step, i * step + 18);
    vals.push(i - 1, i);
  }
  const pos = keys.length > 1 ? interpolate(f, keys, vals, { ...clamp, easing: easeInOut }) : 0;
  const enter = interpolate(f, [0, 24], [0, 1], { ...clamp, easing: easeOut });
  const out = interpolate(f, [dur - 10, dur], [1, 0], clamp);
  const W = 940;
  const H = (W * 1800) / 2880 + 44;
  return (
    <AbsoluteFill style={{ opacity: out * enter }}>
      <Glow color={C.primary} size={1200} y="52%" opacity={0.35} />
      <div style={{ position: 'absolute', top: 250, width: '100%' }}>
        <Reveal at={0}>
          <Headline size={fitSize(balance(headline), 92, 900)}>
            {balance(headline).map((l, i) => (
              <React.Fragment key={i}>
                {i > 0 ? <br /> : null}
                {l}
              </React.Fragment>
            ))}
          </Headline>
        </Reveal>
      </div>
      <div style={{ position: 'absolute', inset: 0, perspective: 2000 }}>
        {cards.map((c, i) => {
          const d = i - pos; // 0 = centered
          if (plain) {
            const box = cardBox(C.props.assets[c.src], { W: 640, H: 840, top: 560 }, { W: 940, H: 627, top: 680 });
            return (
              <div
                key={c.src + i}
                style={{
                  position: 'absolute',
                  left: (1080 - box.W) / 2,
                  top: box.top,
                  width: box.W,
                  height: box.H,
                  transform: `translateX(${d * 1000}px) translateZ(${-Math.abs(d) * 400}px) rotateY(${-d * 22}deg) translateY(${(1 - enter) * 120}px)`,
                  opacity: interpolate(Math.abs(d), [0, 1], [1, 0.25], clamp),
                  borderRadius: 36,
                  overflow: 'hidden',
                  background: '#0b0f18',
                  boxShadow: `0 0 0 2px #2a3140, 0 50px 120px #000`,
                }}
              >
                {/* A clip starts when its card comes to the center. */}
                <Sequence from={Math.max(0, i * step - 6)} layout="none">
                  <Media name={c.src} start={c.start} zoom={0.0006} />
                </Sequence>
              </div>
            );
          }
          return (
            <div
              key={c.src + i}
              style={{
                position: 'absolute',
                left: (1080 - W) / 2,
                top: 760,
                width: W,
                height: H,
                transform: `translateX(${d * 1000}px) translateZ(${-Math.abs(d) * 400}px) rotateY(${-d * 22}deg) translateY(${(1 - enter) * 120}px)`,
                opacity: interpolate(Math.abs(d), [0, 1], [1, 0.25], clamp),
                borderRadius: 22,
                overflow: 'hidden',
                background: '#0b0f18',
                boxShadow: `0 0 0 2px #2a3140, 0 50px 120px #000`,
              }}
            >
              <div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 20, background: '#11151f' }}>
                {[0, 1, 2].map((k) => (
                  <span key={k} style={{ width: 13, height: 13, borderRadius: 7, background: '#323a4a' }} />
                ))}
              </div>
              {isClip(c.src) ? (
                <div style={{ width: W, height: H - 44 }}>
                  <Media name={c.src} start={c.start} />
                </div>
              ) : (
                <Img src={C.asset(c.src)} style={{ width: W, display: 'block' }} />
              )}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', top: 1430, width: '100%' }}>
        {cards.map((c, i) => (
          <div key={c.label + i} style={{ position: 'absolute', width: '100%', opacity: interpolate(Math.abs(i - pos), [0, 0.4], [1, 0], clamp) }}>
            <Label style={{ color: C.ink }}>{c.label}</Label>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* End card: logo (if the capture found one), name, label, call to action */
const EndCard: React.FC<Scene> = () => {
  const C = useTheme();
  const f = useCurrentFrame();
  const { brand, scenes } = C.props.spec;
  const { title, label, cta } = scenes.end;
  const glow = interpolate(f, [0, 30], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Glow color={C.primary} size={1000} y="44%" opacity={0.3 * glow} />
      {brand.logo ? (
        <Reveal at={0}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              margin: '0 auto 70px',
              width: 220,
              height: 220,
              borderRadius: 48,
              background: brand.logoBg ?? '#ffffff',
              boxShadow: `0 0 80px ${C.primary}55`,
            }}
          >
            <Img src={C.asset(brand.logo)} style={{ maxWidth: 150, maxHeight: 150, objectFit: 'contain' }} />
          </div>
        </Reveal>
      ) : null}
      <Reveal at={6}>
        <Headline size={fitSize([title], 96)}>{title}</Headline>
      </Reveal>
      {label ? (
        <Reveal at={14}>
          <Label style={{ marginTop: 40, letterSpacing: '0.16em' }}>{label}</Label>
        </Reveal>
      ) : null}
      <Reveal at={30}>
        <div
          style={{
            marginTop: 90,
            padding: '26px 54px',
            borderRadius: 999,
            border: `2px solid ${C.accent}`,
            fontFamily: FONT,
            fontSize: 40,
            fontWeight: 550,
            color: C.accent,
          }}
        >
          {cta}
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

export const Reel: React.FC<ReelProps> = (props) => {
  const theme = makeTheme(props);
  const { timeline: t, durationSec } = props.spec;
  const starts = [0, t.name, t.statement, t.phone, t.desktop, t.end, durationSec].map(sec);
  const scenes = [Intro, NameReveal, Statement, PhoneHero, Desktop, EndCard];
  const total = starts[6];
  const f = useCurrentFrame();
  const fade = interpolate(f, [total - 9, total], [1, 0], clamp);
  return (
    <ThemeCtx.Provider value={theme}>
      <AbsoluteFill style={{ background: theme.black }}>
        <style>{fontFace}</style>
        {props.audio ? <Audio src={theme.asset('music.wav')} /> : null}
        <AbsoluteFill style={{ opacity: fade }}>
          {scenes.map((S, i) => (
            <Sequence key={i} from={starts[i]} durationInFrames={starts[i + 1] - starts[i]}>
              <S dur={starts[i + 1] - starts[i]} />
            </Sequence>
          ))}
        </AbsoluteFill>
      </AbsoluteFill>
    </ThemeCtx.Provider>
  );
};
