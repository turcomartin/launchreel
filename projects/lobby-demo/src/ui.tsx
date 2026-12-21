import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { C, SANS, SERIF, easeOut, sec } from './theme';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const lerp = (f: number, a: number, b: number, from = 0, to = 1, ease = easeOut) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: ease });

/** Keynote text entrance: blur to sharp, small rise, scale 1.04 to 1. Times in frames. */
export const Reveal: React.FC<{ at: number; out?: number; dur?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({
  at,
  out,
  dur = 22,
  style,
  children,
}) => {
  const f = useCurrentFrame();
  const p = lerp(f, at, at + dur);
  const q = out === undefined ? 0 : lerp(f, out, out + 10);
  return (
    <div
      style={{
        opacity: p * (1 - q),
        filter: `blur(${(1 - p) * 16 + q * 12}px)`,
        transform: `translateY(${(1 - p) * 36 - q * 18}px) scale(${1.04 - p * 0.04})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Headline: React.FC<{ size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ size = 120, children, style }) => (
  <div
    style={{
      fontFamily: SANS,
      fontSize: size,
      fontWeight: 650,
      letterSpacing: '-0.05em',
      lineHeight: 0.98,
      color: C.ink,
      textAlign: 'center',
      maxWidth: 1000,
      marginLeft: 'auto',
      marginRight: 'auto',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Serif italic accent (from the deck): for the second half of a line. */
export const Accent: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = C.sand }) => (
  <span style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, letterSpacing: '-0.02em', color }}>{children}</span>
);

export const Label: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      fontFamily: SANS,
      fontSize: 26,
      fontWeight: 600,
      letterSpacing: '0.2em',
      textTransform: 'uppercase',
      color: C.muted,
      textAlign: 'center',
      ...style,
    }}
  >
    {children}
  </div>
);

export const Glow: React.FC<{ color: string; size: number; x?: string; y?: string; opacity: number }> = ({ color, size, x = '50%', y = '50%', opacity }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: size,
      height: size,
      marginLeft: -size / 2,
      marginTop: -size / 2,
      borderRadius: '50%',
      background: `radial-gradient(circle, ${color} 0%, transparent 65%)`,
      opacity,
      filter: 'blur(40px)',
    }}
  />
);

/** A caption above the device: a small label and a 2-line headline. Swaps at the given frames. */
export const Caption: React.FC<{ items: { at: number; out?: number; label?: string; a: React.ReactNode; b?: React.ReactNode }[]; top?: number }> = ({
  items,
  top = 240,
}) => (
  <div style={{ position: 'absolute', top, left: 0, width: 960, display: 'flex', justifyContent: 'center' }}>
    {items.map((it, i) => (
      <div key={i} style={{ position: 'absolute', width: 900, left: 30 }}>
        <Reveal at={it.at} out={it.out}>
          {it.label ? <Label style={{ color: C.sand, marginBottom: 22 }}>{it.label}</Label> : null}
          <Headline size={84}>
            {it.a}
            {it.b ? (
              <>
                <br />
                <Accent>{it.b}</Accent>
              </>
            ) : null}
          </Headline>
        </Reveal>
      </div>
    ))}
  </div>
);

/** Text that types itself from frame `at`, `cps` characters per second. */
export const typed = (text: string, f: number, at: number, cps = 28) => {
  const n = Math.max(0, Math.floor(((f - at) / 30) * cps));
  return text.slice(0, n);
};

export const Caret: React.FC<{ on: boolean }> = ({ on }) => {
  const f = useCurrentFrame();
  if (!on) return null;
  return <span style={{ display: 'inline-block', width: 3, height: '1em', marginLeft: 2, verticalAlign: '-0.12em', background: C.accent, opacity: Math.floor(f / 8) % 2 ? 0.2 : 1 }} />;
};

/** A finger tap: a soft ring that grows and fades. */
export const Tap: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const f = useCurrentFrame();
  if (f < at - 6 || f > at + 16) return null;
  const press = lerp(f, at - 6, at);
  const rel = lerp(f, at, at + 16);
  const r = 34 + rel * 40;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        background: 'rgba(255,255,255,0.35)',
        border: '3px solid rgba(255,255,255,0.9)',
        boxShadow: '0 6px 24px rgba(0,0,0,0.35)',
        opacity: press * (1 - rel),
        transform: `scale(${1.15 - press * 0.15})`,
        zIndex: 50,
      }}
    />
  );
};

/** Cross-fade wrapper for content that swaps inside a frame. */
export const Swap: React.FC<{ from: number; to: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ from, to, children, style }) => {
  const f = useCurrentFrame();
  if (f < from - 1 || f > to + 10) return null;
  const a = lerp(f, from, from + 10);
  const b = lerp(f, to, to + 10);
  return <div style={{ position: 'absolute', inset: 0, opacity: a * (1 - b), transform: `translateY(${(1 - a) * 24}px)`, ...style }}>{children}</div>;
};

export const s = sec;
