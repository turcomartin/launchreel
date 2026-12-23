import React from 'react';
import { Img, staticFile } from 'remotion';

/* The real table card in CSS 3D, from the faces of the print PDF (scripts/faces.py).
   A tent: 2 faces of 108 mm meet at the top, the base is 54 mm. theta = half the angle at the top:
   90 = the sheet lies flat, 14.5 = folded and standing. */
export const FACE_W = 1076;
export const FACE_H = 1276;
export const STAND = (Math.asin(27 / 108) * 180) / Math.PI; // 14.5 degrees

const rad = (d: number) => (d * Math.PI) / 180;

export const Card3D: React.FC<{
  w: number; // face width in px
  theta: number;
  rx: number; // camera tilt
  ry: number; // turn
  shine?: number; // 0..1 position of a light sweep, or undefined
  shadow?: number;
}> = ({ w, theta, rx, ry, shine, shadow = 1 }) => {
  const L = (w * FACE_H) / FACE_W;
  const up = L * Math.cos(rad(theta)); // height of the top fold over the table
  const half = L * Math.sin(rad(theta)); // half the depth on the table
  // light from the front left: shade each face by how much it turns away
  const lit = (yaw: number, tilt: number) => {
    const n = Math.cos(rad(yaw)) * Math.cos(rad(tilt));
    return 0.55 * (1 - Math.max(0, n));
  };
  const faceStyle: React.CSSProperties = {
    position: 'absolute',
    left: -w / 2,
    top: 0,
    width: w,
    height: L,
    transformOrigin: '50% 0%',
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
    borderRadius: 2,
  };
  const sweep =
    shine === undefined ? null : (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(105deg, transparent ${shine * 160 - 40}%, rgba(255,255,255,0.45) ${shine * 160 - 25}%, transparent ${shine * 160 - 10}%)`,
          mixBlendMode: 'screen',
        }}
      />
    );
  return (
    <div style={{ position: 'relative', width: 0, height: 0, transformStyle: 'preserve-3d', transform: `rotateX(${rx}deg) rotateY(${ry}deg)` }}>
      {/* soft shadow on the table */}
      <div
        style={{
          position: 'absolute',
          left: -w * 0.75,
          top: -(half + 60),
          width: w * 1.5,
          height: 2 * (half + 60),
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.35) 45%, transparent 72%)',
          transform: 'rotateX(90deg)',
          opacity: shadow,
          filter: 'blur(18px)',
        }}
      />
      <div style={{ position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transform: `translateY(${-up}px)` }}>
        {/* front: the bottom edge comes toward you */}
        <div style={{ ...faceStyle, transform: `rotateX(${theta}deg)` }}>
          <Img src={staticFile('capture/face-front.jpg')} style={{ width: w, height: L, display: 'block' }} />
          <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: lit(ry, theta - 0) }} />
          {sweep}
        </div>
        {/* back: the Spanish side */}
        <div style={{ ...faceStyle, transform: `rotateY(180deg) rotateX(${theta}deg)` }}>
          <Img src={staticFile('capture/face-back.jpg')} style={{ width: w, height: L, display: 'block' }} />
          <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: lit(ry + 180, theta) }} />
        </div>
        {/* the inside, seen while the sheet folds */}
        <div style={{ ...faceStyle, transform: `rotateX(${theta}deg) rotateY(180deg)`, background: '#F4EEE8' }} />
        <div style={{ ...faceStyle, transform: `rotateY(180deg) rotateX(${theta}deg) rotateY(180deg)`, background: '#EDE5DE' }} />
      </div>
    </div>
  );
};
