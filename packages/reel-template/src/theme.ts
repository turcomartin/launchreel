// From vendor/video-projects/.claude/skills/apple-show-video/templates/src/theme.ts.
// Change for the SaaS: brand colors come from the ReelSpec through a React context.
import { createContext, useContext } from 'react';
import { Easing } from 'remotion';
import { mix, visibleOnBlack, type ReelProps } from './spec';

export const BASE = { black: '#000000', midnight: '#05070b', ink: '#f1f3f5', muted: '#a0aab8' };
export const FONT = 'Work Sans';
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export type Theme = typeof BASE & { primary: string; accent: string; mid: string; asset: (name: string) => string; props: ReelProps };

export const makeTheme = (props: ReelProps): Theme => {
  const primary = visibleOnBlack(props.spec.colors.primary);
  const accent = visibleOnBlack(props.spec.colors.accent);
  return {
    ...BASE,
    primary,
    accent,
    mid: mix(primary, accent, 0.5),
    asset: (name) => `${props.assetBase.replace(/\/$/, '')}/${encodeURIComponent(name)}`,
    props,
  };
};

export const ThemeCtx = createContext<Theme | null>(null);
export const useTheme = () => {
  const t = useContext(ThemeCtx);
  if (!t) throw new Error('ThemeCtx is missing');
  return t;
};

/** Split a long headline into 2 lines of about the same length. */
export const balance = (s: string, min = 16): string[] => {
  const words = s.split(' ');
  if (s.length <= min || words.length < 2) return [s];
  let best = 1;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - s.length / 2);
    if (d < Math.abs(words.slice(0, best).join(' ').length - s.length / 2)) best = i;
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
};

/** Font size that keeps the longest line inside `maxWidth` px (Work Sans, weight 560, tight tracking). */
export const fitSize = (lines: string[], max: number, maxWidth = 940) => {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return Math.round(Math.min(max, maxWidth / (longest * 0.54)));
};
