// The signature edits of .claude/skills/taste-genie/creators.md, as template moves.
// The spec picks them with `style` (spec.ts, STYLE_OPTIONS). The default style does not use this file.
import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { FONT, balance, clamp, easeInOut, easeOut, fitSize, useTheme } from './theme';
import { useGradientText } from './ui';

export type Tone = 'ink' | 'accent' | 'grad';
export type Line = { text: string; tone?: Tone };

/** Frames for 1 character of the typewriter text. */
export const TYPE_FRAMES = 2;

/** Start frame of each line of a StyledText. The typewriter waits for the line before it. */
export const lineStarts = (lines: Line[], style: string, at: number, gap: number) => {
  const out: number[] = [];
  let t = at;
  for (const l of lines) {
    out.push(t);
    t = style === 'typewriter' ? t + l.text.length * TYPE_FRAMES + 6 : t + gap;
  }
  return out;
};

/**
 * A headline in the text style of the spec (not "keynote": the scenes keep their own keynote code).
 * - stroke: heavy uppercase, thick black stroke, pop-in (big stroke text)
 * - typewriter: letters type in with a cursor (typewriter label)
 * - stop-motion: hard on, jitters at 12 fps, a hand-drawn underline (handmade title)
 * - inner-voice: small lowercase deadpan text, hard cut in (inner-voice text)
 * - side-block: left-aligned block, phrase by phrase, key words in the accent (side caption block)
 */
export const StyledText: React.FC<{ lines: Line[]; size: number; at: number; gap?: number; style?: React.CSSProperties }> = ({
  lines: input,
  size,
  at,
  gap = 8,
  style,
}) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const grad = useGradientText();
  const kind = C.style.text;
  // A side block reads phrase by phrase: split long lines in 2.
  const lines: Line[] = kind === 'side-block' ? input.flatMap((l) => balance(l.text, 14).map((text) => ({ text, tone: l.tone }))) : input;
  const starts = lineStarts(lines, kind, at, gap);
  const color = (t: Tone | undefined) => (t === 'accent' || t === 'grad' ? C.accent : C.ink);
  const base: React.CSSProperties = { fontFamily: FONT, textAlign: 'center', padding: '0 60px', ...style };

  if (kind === 'stroke') {
    const s = Math.round(Math.min(size, 940 / (Math.max(1, ...lines.map((l) => l.text.length)) * 0.68)));
    return (
      <div style={base}>
        {lines.map((l, i) => {
          const p = interpolate(f, [starts[i], starts[i] + 6], [0, 1], { ...clamp, easing: easeOut });
          return (
            <div
              key={i}
              style={{
                fontSize: s,
                fontWeight: 900,
                lineHeight: 1.02,
                letterSpacing: '-0.01em',
                textTransform: 'uppercase',
                color: l.tone && l.tone !== 'ink' ? C.accent : '#ffffff',
                WebkitTextStroke: `${Math.round(s * 0.07)}px #000`,
                paintOrder: 'stroke fill',
                textShadow: `0 ${Math.round(s * 0.06)}px 0 #000`,
                opacity: f >= starts[i] ? 1 : 0,
                transform: `scale(${1.3 - 0.3 * p})`,
              }}
            >
              {l.text}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === 'typewriter') {
    const s = Math.round(fitSize(lines.map((l) => l.text), size) * 0.85);
    let cursorLine = -1;
    lines.forEach((l, i) => {
      if (f >= starts[i]) cursorLine = i;
    });
    return (
      <div style={{ ...base, fontSize: s, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.08 }}>
        {lines.map((l, i) => {
          const shown = Math.floor((f - starts[i]) / TYPE_FRAMES) + 1;
          const done = shown >= l.text.length;
          return (
            <div key={i} style={{ color: color(l.tone) }}>
              {[...l.text].slice(0, Math.max(0, shown)).join('')}
              {i === cursorLine ? (
                <span
                  style={{
                    display: 'inline-block',
                    width: Math.round(s * 0.08),
                    height: Math.round(s * 0.85),
                    marginLeft: Math.round(s * 0.06),
                    verticalAlign: '-0.08em',
                    background: C.accent,
                    opacity: done && Math.floor(f / 8) % 2 === 1 ? 0 : 1,
                  }}
                />
              ) : null}
              {/* The letters still to type keep their place, so the line does not move. */}
              <span style={{ opacity: 0 }}>{[...l.text].slice(Math.max(0, shown)).join('')}</span>
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === 'stop-motion') {
    const s = Math.round(fitSize(lines.map((l) => l.text), size) * 0.92);
    const step = Math.floor(f / 3); // 12 fps on a 30 fps film (rounded to 10 fps steps of 3 frames)
    return (
      <div style={{ ...base, fontSize: s, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.02 }}>
        {lines.map((l, i) => {
          const dx = (random(`x${i}-${step}`) - 0.5) * 8;
          const dy = (random(`y${i}-${step}`) - 0.5) * 8;
          const rot = (random(`r${i}-${step}`) - 0.5) * 2.4;
          const last = i === lines.length - 1;
          const draw = interpolate(f, [starts[i] + 6, starts[i] + 15], [0, 1], clamp);
          return (
            <div key={i} style={{ position: 'relative', color: color(l.tone), opacity: f >= starts[i] ? 1 : 0, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` }}>
              {l.text}
              {last ? (
                <svg width="100%" height={s * 0.3} viewBox="0 0 100 10" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: -s * 0.22 }}>
                  <path
                    d="M 18 6 C 35 3, 50 8, 66 4 S 80 6, 82 5"
                    fill="none"
                    stroke={C.accent}
                    strokeWidth={2.3}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - draw}
                  />
                </svg>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === 'inner-voice') {
    const s = Math.round(fitSize(lines.map((l) => l.text), size) * 0.58);
    return (
      <div style={{ ...base, textAlign: 'left', padding: '0 110px', fontSize: s, fontWeight: 400, letterSpacing: '-0.01em', lineHeight: 1.18, color: C.ink }}>
        {lines.map((l, i) => (
          <div key={i} style={{ opacity: f >= starts[i] ? 1 : 0 }}>
            {l.text.toLowerCase()}
          </div>
        ))}
      </div>
    );
  }

  // side-block
  const s = Math.round(fitSize(lines.map((l) => l.text), size, 880) * 0.86);
  return (
    <div style={{ ...base, textAlign: 'left', padding: '0 100px', fontSize: s, fontWeight: 600, letterSpacing: '-0.04em', lineHeight: 1.04 }}>
      <div style={{ position: 'relative', paddingLeft: Math.round(s * 0.35) }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: Math.max(6, Math.round(s * 0.06)),
            background: C.accent,
            transformOrigin: '50% 0%',
            transform: `scaleY(${interpolate(f, [starts[0], starts[0] + 10], [0, 1], { ...clamp, easing: easeOut })})`,
          }}
        />
        {lines.map((l, i) => {
          const p = interpolate(f, [starts[i], starts[i] + 8], [0, 1], { ...clamp, easing: easeOut });
          return (
            <div key={i} style={{ opacity: p, transform: `translateX(${(1 - p) * -30}px)`, ...(l.tone === 'grad' ? grad : { color: color(l.tone) }) }}>
              {l.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Word burst: 1 word at a time, 7.5 frames each (2 words per beat at 120 BPM), then a hard drop
 * into the still full statement.
 * hold (word-burst-hold): no full statement at the end. The last word stays on screen until the cut.
 */
export const WordBurst: React.FC<{ lineA: string; lineB: string; out: number; hold?: boolean }> = ({ lineA, lineB, out, hold = false }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const words = [...lineA.split(/\s+/).map((w) => ({ w, b: false })), ...lineB.split(/\s+/).map((w) => ({ w, b: true }))].filter((x) => x.w);
  const per = 7.5;
  const k = Math.min(Math.floor(f / per), hold ? words.length - 1 : words.length);
  const still = !hold && k >= words.length;
  const size = fitSize([lineA, lineB], 130);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: out }}>
      {still ? (
        <div style={{ fontFamily: FONT, fontWeight: 560, letterSpacing: '-0.055em', lineHeight: 0.98, textAlign: 'center', fontSize: size, padding: '0 60px' }}>
          <div style={{ color: C.ink }}>{lineA}</div>
          <div style={{ color: C.accent }}>{lineB}</div>
        </div>
      ) : (
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 600,
            letterSpacing: '-0.05em',
            textAlign: 'center',
            fontSize: fitSize([words[k].w], 220),
            color: words[k].b ? C.accent : C.ink,
            padding: '0 60px',
          }}
        >
          {words[k].w}
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Emphasis transform for the phone scene: punch-in (10-20 %, eased) or punchline zoom (1-frame jump, held). */
export const emphasisTransform = (kind: string, f: number, at: number): React.CSSProperties => {
  if (kind === 'punch-in') {
    const s = interpolate(f, [at, at + 2, at + 14, at + 20], [1, 1.15, 1.15, 1], { ...clamp, easing: easeInOut });
    return { transform: `scale(${s})`, transformOrigin: '50% 18%' };
  }
  if (kind === 'punchline-zoom') {
    // A hard jump with no easing, held for 1 s (the awkward hold), then a hard jump back.
    const s = f >= at && f < at + 30 ? 1.4 : 1;
    return { transform: `scale(${s})`, transformOrigin: '50% 17%' };
  }
  return {};
};

/** Draw-on line: a line draws itself from the label to 1 place, a cross marks the place. */
export const PointLine: React.FC<{ x: number; y: number; label?: string; at: number; hide: number }> = ({ x, y, label, at, hide }) => {
  const C = useTheme();
  const f = useCurrentFrame();
  const draw = interpolate(f, [at, at + 12], [0, 1], { ...clamp, easing: easeInOut });
  const cross = interpolate(f, [at + 12, at + 16], [0, 1], clamp);
  const opacity = f < at ? 0 : interpolate(f, [hide - 6, hide], [1, 0], clamp);
  // From the free side of the frame (at the edge of the safe zone) to the place.
  const left = x > 540; // the place is on the right half: start from the left side
  const x0 = left ? 150 : 930;
  const y0 = Math.max(620, Math.min(1400, y));
  const len = Math.hypot(x - x0, y - y0);
  const typed = label ? Math.max(0, Math.min(label.length, Math.floor((f - at) / 2))) : 0;
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <line x1={x0} y1={y0} x2={x} y2={y} stroke={C.accent} strokeWidth={6} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
        <g opacity={cross} stroke={C.accent} strokeWidth={7} strokeLinecap="round">
          <line x1={x - 22} y1={y - 22} x2={x + 22} y2={y + 22} />
          <line x1={x - 22} y1={y + 22} x2={x + 22} y2={y - 22} />
        </g>
      </svg>
      {label ? (
        <div
          style={{
            position: 'absolute',
            top: y0 - 74,
            ...(left ? { left: 70 } : { right: 150 }),
            padding: '10px 18px',
            borderRadius: 10,
            background: '#000000cc',
            fontFamily: FONT,
            fontSize: 34,
            fontWeight: 600,
            color: C.ink,
          }}
        >
          {label.slice(0, typed)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Whip pan: the outgoing scene leaves to the left, the next one comes in from the right, with motion blur. */
export const whipStyle = (f: number, dur: number, enter: boolean, exit: boolean): React.CSSProperties => {
  const n = 6;
  const xin = enter ? interpolate(f, [0, n], [1080, 0], { ...clamp, easing: easeOut }) : 0;
  const xout = exit ? interpolate(f, [dur - n, dur], [0, -1080], { ...clamp, easing: (t) => t * t }) : 0;
  const x = xin + xout;
  const blur = Math.min(40, Math.abs(x) / 18);
  return x === 0 ? {} : { transform: `translateX(${x}px)`, filter: `blur(${blur}px)` };
};

/** Film-roll cut: a warm light leak and a film strip pass over the cut (16 frames, the cut in the middle). */
export const FilmRoll: React.FC = () => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 16], [0, 1], clamp);
  const peak = interpolate(f, [0, 8, 16], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 70% 50% at ${-20 + p * 140}% 45%, #ffb36b 0%, #ff6a2a55 35%, transparent 70%)`,
          opacity: peak,
        }}
      />
      <div style={{ position: 'absolute', left: 0, right: 0, top: `${-120 + p * 140}%`, height: '120%', opacity: peak * 0.7 }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ height: '33.3%', borderTop: '26px solid #2a1a0e', borderBottom: '26px solid #2a1a0e', background: '#ffe2b81a' }} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The texture of the grade: vignette (matte, film), grain and gate (film). On top of the whole film. */
export const GradeOverlay: React.FC = () => {
  const C = useTheme();
  const f = useCurrentFrame();
  const g = C.style.grade;
  if (g === 'clean' || g === 'mono-accent') return null;
  const vignette = <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 65% at 50% 48%, transparent 55%, #000000a6 100%)' }} />;
  if (g === 'matte') return vignette;
  const seed = Math.floor(f / 2);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {vignette}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: 0.16, mixBlendMode: 'overlay' }}>
        <filter id={`grain${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
      </svg>
      {/* Film mat: a soft dark gate with round corners, multiplied over the frame. */}
      <AbsoluteFill style={{ boxShadow: 'inset 0 0 0 22px #0e0a06, inset 0 0 60px 30px #0e0a06', borderRadius: 4, mixBlendMode: 'multiply' }} />
    </AbsoluteFill>
  );
};
