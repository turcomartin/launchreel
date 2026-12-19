// From vendor/video-projects/.claude/skills/apple-show-video/templates/src/Reel.tsx.
// Change for the SaaS: every text, color, image and time comes from the ReelSpec (props).
// Safe zones (skill section 3): no important text in the top 220 px, bottom 420 px, right 120 px.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EMPHASIS_AT, sec, type ReelProps } from './spec';
import { FONT, ThemeCtx, balance, clamp, easeInOut, easeOut, fitSize, makeTheme, useTheme } from './theme';
import { Glow, Headline, Label, Reveal, useGradientText } from './ui';
import { FilmRoll, GradeOverlay, PointLine, StyledText, WordBurst, emphasisTransform, whipStyle } from './moves';

const fontFace = `
@font-face {
  font-family: 'Work Sans';
  src: url('${staticFile('fonts/WorkSans-Variable.ttf')}') format('truetype');
  font-weight: 100 900;
}`;

type Scene = { dur: number };

/** A scene fade-out. With a whip pan the motion is the cut, so the scene does not fade. */
const useFade = () => {
  const C = useTheme();
  const f = useCurrentFrame();
  return (from: number, to: number) => (C.style.cut === 'whip' ? 1 : interpolate(f, [from, to], [1, 0], clamp));
};

/* Intro: one word on black */
const Intro: React.FC<Scene> = ({ dur }) => {
  const { props, style } = useTheme();
  const fade = useFade();
  const text = props.spec.scenes.intro.text;
  if (style.text !== 'keynote')
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: fade(dur - 10, dur) }}>
        <StyledText lines={[{ text }]} size={fitSize([text], 120)} at={6} />
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Reveal at={6} dur={26} out={style.cut === 'whip' ? undefined : dur - 12}>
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
  const out = useFade()(dur - 12, dur);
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
  if (C.style.statement === 'word-burst' || C.style.statement === 'word-burst-hold')
    return <WordBurst lineA={lineA} lineB={lineB} out={out} hold={C.style.statement === 'word-burst-hold'} />;
  if (C.style.text !== 'keynote')
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: out }}>
        <StyledText lines={[{ text: lineA }, { text: lineB, tone: 'accent' }]} size={size} at={0} gap={30} />
      </AbsoluteFill>
    );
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

/* Generic phone frame: a clean screen, no punch hole and no notch (no brand details) */
const PHONE = { W: 640, H: 1350, bezel: 18 };
const Phone: React.FC<{ scroll: number; src: string }> = ({ scroll, src }) => {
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
        <Img src={src} style={{ width: screenW, display: 'block', transform: `translateY(${-scroll}px)`, filter: C.imgFilter }} />
      </div>
    </div>
  );
};

/* Phone: the hero rises out of the dark on the hit, then the page scrolls */
const PhoneHero: React.FC<Scene> = ({ dur }) => {
  const C = useTheme();
  const grad = useGradientText();
  const f = useCurrentFrame();
  const { headline, accent, shot, scroll: scrollFrac, point } = C.props.spec.scenes.phone!; // never rendered with no phone (0 s scene)
  const fade = useFade();
  const pullBack = C.style.phone === 'pull-back';
  // With a draw-on line, the page waits for the line before it scrolls.
  const scrollAt = point ? 72 : 40;
  const meta = C.props.assets[shot];
  const screenW = PHONE.W - PHONE.bezel * 2;
  const screenH = PHONE.H - PHONE.bezel * 2;
  const imgH = meta ? (meta.h * screenW) / meta.w : screenH;
  // Cap the speed: at most 620 px/s, so the content stays readable.
  const maxScroll = Math.min(Math.max(0, imgH - screenH), ((dur - scrollAt) / 30) * 620);
  const rise = interpolate(f, [0, pullBack ? 30 : 45], [0, 1], { ...clamp, easing: easeOut });
  const scroll = interpolate(f, [scrollAt, dur], [0, maxScroll * scrollFrac], { ...clamp, easing: easeInOut });
  const flash = interpolate(f, [0, 3, 18], [0, 0.55, 0], clamp);
  const out = fade(dur - 10, dur);
  // Fast pull-back: start on the top of the screen, full frame, and pull back to the phone in 1 s.
  const phoneMove = pullBack
    ? `scale(${2.7 - 1.7 * rise})`
    : `translateY(${(1 - rise) * 900}px) rotateX(${(1 - rise) * 28}deg) scale(${0.9 + rise * 0.1})`;
  const lines = [{ text: headline }, ...(accent ? [{ text: accent, tone: 'grad' as const }] : [])];
  const size = fitSize([headline, accent ?? ''], 92, 900);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill style={emphasisTransform(C.style.emphasis, f, EMPHASIS_AT)}>
      <Glow color={C.primary} size={1400} y="62%" opacity={0.55 * rise} />
      <Glow color={C.accent} size={700} x="70%" y="80%" opacity={0.25 * rise} />
      <div style={{ position: 'absolute', top: 250, width: '100%' }}>
        {C.style.text !== 'keynote' ? (
          <StyledText lines={lines} size={size} at={14} />
        ) : (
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
        )}
      </div>
      <div style={{ position: 'absolute', top: 560, left: (1080 - PHONE.W) / 2, perspective: 1600 }}>
        <div
          style={{
            transform: phoneMove,
            transformOrigin: pullBack ? '50% 22%' : '50% 0%',
          }}
        >
          <Phone scroll={scroll} src={C.asset(shot)} />
        </div>
      </div>
      {point ? (
        <PointLine
          x={(1080 - PHONE.W) / 2 + PHONE.bezel + point.x * (PHONE.W - 2 * PHONE.bezel)}
          y={560 + PHONE.bezel + point.y * (PHONE.H - 2 * PHONE.bezel)}
          label={point.label}
          at={46}
          hide={scrollAt}
        />
      ) : null}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: C.ink, opacity: flash, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

/* Desktop: one section per 1.5 s (3 beats), cards slide in 3D */
const Desktop: React.FC<Scene> = ({ dur }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const { headline, cards } = C.props.spec.scenes.desktop;
  const step = 45;
  const keys: number[] = [0];
  const vals: number[] = [0];
  for (let i = 1; i < cards.length; i++) {
    keys.push(i * step, i * step + 18);
    vals.push(i - 1, i);
  }
  const pos = keys.length > 1 ? interpolate(f, keys, vals, { ...clamp, easing: easeInOut }) : 0;
  const enter = interpolate(f, [0, 24], [0, 1], { ...clamp, easing: easeOut });
  const out = useFade()(dur - 10, dur);
  const mode = C.style.desktop;
  const hl = balance(headline);
  const W = 940;
  const H = (W * 1800) / 2880 + 44;
  return (
    <AbsoluteFill style={{ opacity: out * enter }}>
      <Glow color={C.primary} size={1200} y="52%" opacity={0.35} />
      <div style={{ position: 'absolute', top: 250, width: '100%' }}>
        {C.style.text !== 'keynote' ? (
          <StyledText lines={hl.map((text) => ({ text }))} size={fitSize(hl, 92, 900)} at={0} />
        ) : (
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
        )}
      </div>
      <div style={{ position: 'absolute', inset: 0, perspective: 2000 }}>
        {cards.map((c, i) => {
          const d = i - pos; // 0 = centered
          let transform = `translateX(${d * 1000}px) translateZ(${-Math.abs(d) * 400}px) rotateY(${-d * 22}deg) translateY(${(1 - enter) * 120}px)`;
          let opacity = interpolate(Math.abs(d), [0, 1], [1, 0.25], clamp);
          let z = 0;
          if (mode === 'through-object') {
            // Push into the card until it fills the frame, cut inside the move, pull out of the next card.
            if (d > -0.5 && d <= 0.5) {
              const s = d < 0 ? 1 + (-d / 0.5) ** 2 * 3 : 1 + (d / 0.5) ** 0.5 * 3;
              transform = `translateY(${(1 - enter) * 120}px) scale(${s})`;
              opacity = 1;
            } else opacity = 0;
          } else if (mode === 'layer-build') {
            // Each new card is 1 more layer on the stack. The older layers stay, a little darker.
            const p = interpolate(f, i === 0 ? [0, 24] : [i * step, i * step + 16], [0, 1], { ...clamp, easing: easeOut });
            const under = Math.max(0, Math.min(1, pos - i));
            const rot = i === 0 ? 0 : i % 2 ? 2.5 : -2;
            transform = `translate(${i * 24}px, ${i * 70 + (1 - p) * 500}px) rotate(${rot * p}deg) scale(${1 - under * 0.04})`;
            opacity = p * (1 - under * 0.35);
            z = i;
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
                transform,
                opacity,
                zIndex: z,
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
              <Img src={C.asset(c.src)} style={{ width: W, display: 'block', filter: C.imgFilter }} />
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
  const lockup = C.style.ending === 'silent-lockup';
  if (lockup)
    // Silent lockup: no glow, no pill. Name, 1 line and the call to action, centered in empty space.
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        {brand.logo ? (
          <Reveal at={0}>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 60px', width: 160, height: 160, borderRadius: 36, background: brand.logoBg ?? '#ffffff' }}>
              <Img src={C.asset(brand.logo)} style={{ maxWidth: 110, maxHeight: 110, objectFit: 'contain' }} />
            </div>
          </Reveal>
        ) : null}
        <Reveal at={4}>
          <Headline size={fitSize([title], 84)}>{title}</Headline>
        </Reveal>
        {label ? (
          <Reveal at={10}>
            <Label style={{ marginTop: 36, letterSpacing: '0.16em' }}>{label}</Label>
          </Reveal>
        ) : null}
        <Reveal at={24}>
          <div style={{ marginTop: 70, fontFamily: FONT, fontSize: 34, fontWeight: 500, color: C.muted }}>{cta}</div>
        </Reveal>
      </AbsoluteFill>
    );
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
      {C.style.text !== 'keynote' ? (
        <StyledText lines={[{ text: title }]} size={fitSize([title], 96)} at={6} />
      ) : (
      <Reveal at={6}>
        <Headline size={fitSize([title], 96)}>{title}</Headline>
      </Reveal>
      )}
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

const WhipWrap: React.FC<{ dur: number; enter: boolean; exit: boolean; children: React.ReactNode }> = ({ dur, enter, exit, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={whipStyle(f, dur, enter, exit)}>{children}</AbsoluteFill>;
};

export const Reel: React.FC<ReelProps> = (props) => {
  const theme = makeTheme(props);
  const { timeline: t, durationSec } = props.spec;
  const starts = [0, t.name, t.statement, t.phone, t.desktop, t.end, durationSec].map(sec);
  const scenes = [Intro, NameReveal, Statement, PhoneHero, Desktop, EndCard];
  const total = starts[6];
  const f = useCurrentFrame();
  // Abrupt end: no fade, the film stops on the payoff.
  const fade = theme.style.ending === 'abrupt' ? 1 : interpolate(f, [total - 9, total], [1, 0], clamp);
  const cut = theme.style.cut;
  // The whip pan does not touch the breath before the hit (statement -> phone) and the last frame.
  // With no phone, the desktop starts on the hit.
  const hit = sec(t.phone);
  const whipIn = (i: number) => cut === 'whip' && i > 0 && starts[i] !== hit;
  const whipOut = (i: number) => cut === 'whip' && i < 5 && starts[i + 1] !== hit;
  return (
    <ThemeCtx.Provider value={theme}>
      <AbsoluteFill style={{ background: theme.black }}>
        <style>{fontFace}</style>
        {props.audio ? <Audio src={theme.asset('music.wav')} /> : null}
        <AbsoluteFill style={{ opacity: fade }}>
          {scenes.map((S, i) => starts[i + 1] - starts[i] <= 0 ? null : (
            <Sequence key={i} from={starts[i]} durationInFrames={starts[i + 1] - starts[i]}>
              {cut === 'whip' ? (
                <WhipWrap dur={starts[i + 1] - starts[i]} enter={whipIn(i)} exit={whipOut(i)}>
                  <S dur={starts[i + 1] - starts[i]} />
                </WhipWrap>
              ) : (
                <S dur={starts[i + 1] - starts[i]} />
              )}
            </Sequence>
          ))}
          {cut === 'film-roll'
            ? [1, 2, 4, 5].filter((i) => starts[i] !== hit).map((i) => (
                <Sequence key={`roll${i}`} from={starts[i] - 8} durationInFrames={16}>
                  <FilmRoll />
                </Sequence>
              ))
            : null}
        </AbsoluteFill>
        <GradeOverlay />
      </AbsoluteFill>
    </ThemeCtx.Provider>
  );
};
