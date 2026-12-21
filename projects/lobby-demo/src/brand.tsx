import React from 'react';
import { C } from './theme';

export const QR_PATH = 'M0 0h7v1h-7zM10 0h2v1h-2zM13 0h1v1h-1zM16 0h1v1h-1zM18 0h3v1h-3zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM13 1h3v1h-3zM17 1h2v1h-2zM20 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM14 2h1v1h-1zM19 2h2v1h-2zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM12 3h6v1h-6zM19 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h4v1h-4zM13 4h1v1h-1zM16 4h1v1h-1zM18 4h2v1h-2zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h4v1h-4zM13 5h4v1h-4zM18 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h3v1h-3zM20 7h1v1h-1zM0 8h1v1h-1zM2 8h5v1h-5zM12 8h3v1h-3zM16 8h2v1h-2zM22 8h5v1h-5zM0 9h1v1h-1zM7 9h2v1h-2zM11 9h1v1h-1zM13 9h1v1h-1zM19 9h2v1h-2zM22 9h3v1h-3zM28 9h1v1h-1zM1 10h1v1h-1zM6 10h5v1h-5zM12 10h1v1h-1zM14 10h2v1h-2zM17 10h2v1h-2zM21 10h2v1h-2zM1 11h1v1h-1zM4 11h2v1h-2zM7 11h1v1h-1zM9 11h2v1h-2zM14 11h3v1h-3zM20 11h1v1h-1zM24 11h2v1h-2zM27 11h1v1h-1zM0 12h3v1h-3zM6 12h1v1h-1zM8 12h1v1h-1zM11 12h2v1h-2zM15 12h3v1h-3zM19 12h1v1h-1zM21 12h1v1h-1zM25 12h2v1h-2zM4 13h1v1h-1zM7 13h1v1h-1zM9 13h1v1h-1zM12 13h2v1h-2zM16 13h1v1h-1zM18 13h7v1h-7zM28 13h1v1h-1zM1 14h1v1h-1zM3 14h1v1h-1zM6 14h4v1h-4zM11 14h1v1h-1zM13 14h4v1h-4zM18 14h1v1h-1zM22 14h1v1h-1zM25 14h2v1h-2zM2 15h1v1h-1zM4 15h1v1h-1zM7 15h1v1h-1zM12 15h2v1h-2zM15 15h1v1h-1zM21 15h2v1h-2zM24 15h1v1h-1zM27 15h1v1h-1zM0 16h1v1h-1zM2 16h3v1h-3zM6 16h1v1h-1zM8 16h1v1h-1zM12 16h1v1h-1zM14 16h2v1h-2zM17 16h2v1h-2zM20 16h1v1h-1zM25 16h2v1h-2zM0 17h4v1h-4zM5 17h1v1h-1zM12 17h1v1h-1zM16 17h9v1h-9zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM2 18h7v1h-7zM10 18h3v1h-3zM15 18h2v1h-2zM20 18h1v1h-1zM23 18h1v1h-1zM26 18h1v1h-1zM0 19h1v1h-1zM3 19h2v1h-2zM8 19h2v1h-2zM11 19h2v1h-2zM14 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM23 19h1v1h-1zM27 19h1v1h-1zM0 20h1v1h-1zM5 20h2v1h-2zM10 20h1v1h-1zM12 20h1v1h-1zM16 20h2v1h-2zM19 20h6v1h-6zM26 20h3v1h-3zM8 21h2v1h-2zM12 21h3v1h-3zM20 21h1v1h-1zM24 21h5v1h-5zM0 22h7v1h-7zM9 22h3v1h-3zM13 22h4v1h-4zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h1v1h-1zM10 23h1v1h-1zM13 23h1v1h-1zM16 23h1v1h-1zM18 23h3v1h-3zM24 23h1v1h-1zM28 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h1v1h-1zM14 24h1v1h-1zM17 24h1v1h-1zM20 24h5v1h-5zM26 24h1v1h-1zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM8 25h5v1h-5zM16 25h4v1h-4zM25 25h4v1h-4zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM12 26h4v1h-4zM18 26h1v1h-1zM22 26h6v1h-6zM0 27h1v1h-1zM6 27h1v1h-1zM9 27h2v1h-2zM13 27h1v1h-1zM15 27h2v1h-2zM20 27h3v1h-3zM24 27h2v1h-2zM27 27h1v1h-1zM0 28h7v1h-7zM8 28h1v1h-1zM11 28h1v1h-1zM13 28h1v1h-1zM17 28h1v1h-1zM19 28h1v1h-1zM21 28h1v1h-1zM23 28h1v1h-1zM26 28h1v1h-1z';

/** The QR from the design (decorative, 29 x 29 modules). */
export const QR: React.FC<{ size: number; color?: string }> = ({ size, color = C.green }) => (
  <svg width={size} height={size} viewBox="0 0 29 29" shapeRendering="crispEdges" style={{ display: 'block' }}>
    <path d={QR_PATH} fill={color} />
  </svg>
);

/** Casa Tilo mark (made-up hotel, from the design). */
export const TiloMark: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', flexShrink: 0 }}>
    <circle cx="20" cy="20" r="20" fill={C.green} />
    <path d="M20 30 C12 26 11 17 20 10 C29 17 28 26 20 30 Z" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M20 31 L20 15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Lobby mark: a rounded square in the brand blue. */
export const LobbyMark: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.27, background: C.accent, flexShrink: 0 }} />
);

/** Generic app dot for an AI app button. No brand logos. */
export const AppDot: React.FC<{ color: string; letter: string; size?: number }> = ({ color, letter, size = 56 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.3,
      background: color,
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 700,
      fontSize: size * 0.42,
      flexShrink: 0,
    }}
  >
    {letter}
  </div>
);

export const Sparkle: React.FC<{ size: number; color?: string }> = ({ size, color = '#fff' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={{ display: 'block' }}>
    <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9z" />
    <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
  </svg>
);
