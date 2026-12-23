import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import pos from '../public/capture/pos.json';
import { Card3D, STAND } from './card3d';
import { C, S, SANS, TOTAL, easeInOut, sec } from './theme';
import { T } from './copy';
import { Accent, Caption, Glow, Headline, Reveal, Tap, lerp } from './ui';

const len = (a: number, b: number) => sec(b - a);
/** value at local base second t, from [second, value] keys, eased between keys */
const keys = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const [t0, v0] = k[i];
    const [t1, v1] = k[i + 1];
    if (t <= t1) return v0 + (v1 - v0) * easeInOut(Math.min(1, (t - t0) / (t1 - t0 || 1)));
  }
  return k[k.length - 1][1];
};
const useT = () => useCurrentFrame() / 30 / 1.2; // local base seconds (PACE 1.2)

const Out: React.FC<{ dur: number; children: React.ReactNode; k?: number }> = ({ dur, children, k = 10 }) => {
  const f = useCurrentFrame();
  const o = 1 - lerp(f, dur - k, dur);
  return <AbsoluteFill style={{ opacity: o, filter: `blur(${(1 - o) * 10}px)` }}>{children}</AbsoluteFill>;
};

/* A warm night sky: plum, with a low sunset glow that drifts */
const Sky: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 70% at 50% 108%, #4A1626 0%, ${C.night} 45%, ${C.black} 100%)` }}>
      <Glow color={C.sun} size={1500} x={`${50 + Math.sin(f / 140) * 8}%`} y="96%" opacity={0.22} />
      <Glow color={C.wine} size={1300} x="20%" y="30%" opacity={0.35} />
    </AbsoluteFill>
  );
};

/* ---------- the phone screens, without a phone (App Store style) ---------- */
const W = 600;
const K = W / 390;
const Screen: React.FC<{ src: string; scroll: number; children?: React.ReactNode; tilt?: number }> = ({ src, scroll, children, tilt = 0 }) => (
  <div
    style={{
      width: W,
      height: 844 * K,
      borderRadius: 54,
      overflow: 'hidden',
      position: 'relative',
      background: '#FFF8F2',
      boxShadow: `0 0 0 1.5px #ffffff2e, 0 70px 160px #000, 0 0 180px ${C.accent}44`,
      transform: `rotateX(${tilt}deg)`,
    }}
  >
    <div style={{ position: 'absolute', left: 0, top: 0, width: 390, transform: `scale(${K})`, transformOrigin: '0 0' }}>
      <div style={{ position: 'absolute', left: 0, top: -scroll, width: 390 }}>
        <Img src={staticFile(src)} style={{ width: 390, display: 'block' }} />
        {children}
      </div>
    </div>
  </div>
);

/* A screen that rises in, centered under the caption */
const Stage: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 510 }) => {
  const f = useCurrentFrame();
  const rise = lerp(f, 0, 26);
  const sweep = lerp(f, 14, 46, -30, 140);
  return (
    <div style={{ position: 'absolute', left: (1080 - W) / 2, top, perspective: 2200 }}>
      <div style={{ position: 'relative', transform: `translateY(${(1 - rise) * 500}px) rotateX(${(1 - rise) * 24}deg)`, opacity: Math.min(1, rise * 2), transformOrigin: '50% 0%' }}>
        {children}
        {/* a soft light sweep when the screen lands */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 54,
            pointerEvents: 'none',
            mixBlendMode: 'screen',
            background: `linear-gradient(115deg, transparent ${sweep - 18}%, rgba(255,236,220,0.35) ${sweep}%, transparent ${sweep + 18}%)`,
            opacity: sweep > -20 && sweep < 130 ? 1 : 0,
          }}
        />
      </div>
    </div>
  );
};

/* ---------- 1 · Hook ---------- */
const PILLS = [
  { name: 'ChatGPT', x: 120, y: 560, at: 6 },
  { name: 'Claude', x: 620, y: 700, at: 14 },
  { name: 'Gemini', x: 330, y: 1300, at: 22 },
];
const Pill: React.FC<{ name: string; p: number; drift: number }> = ({ name, p, drift }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 16,
      padding: '24px 38px',
      borderRadius: 999,
      background: 'rgba(255,255,255,0.07)',
      border: '1.5px solid rgba(255,255,255,0.16)',
      boxShadow: `0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.18)`,
      color: C.ink,
      fontFamily: SANS,
      fontSize: 46,
      fontWeight: 650,
      letterSpacing: '-0.02em',
      opacity: p,
      filter: `blur(${(1 - p) * 10}px)`,
      transform: `translateY(${(1 - p) * 40 + drift}px) scale(${0.9 + p * 0.1})`,
    }}
  >
    <span style={{ width: 14, height: 14, borderRadius: 7, background: C.gold, boxShadow: `0 0 18px ${C.gold}` }} />
    {name}
  </div>
);
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Out dur={len(S.hook, S.hero)}>
      {PILLS.map((b) => (
        <div key={b.name} style={{ position: 'absolute', left: b.x, top: b.y }}>
          <Pill name={b.name} p={lerp(f, b.at, b.at + 16)} drift={-f * 0.3} />
        </div>
      ))}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Reveal at={34}>
          <Headline size={104} style={{ fontWeight: 720 }}>
            {T.hookA}
            <br />
            <Accent>{T.hookB}</Accent>
          </Headline>
        </Reveal>
      </AbsoluteFill>
    </Out>
  );
};

/* ---------- 2 · Hero: the real card turns ---------- */
const Hero: React.FC = () => {
  const f = useCurrentFrame();
  const t = useT();
  const dur = len(S.hero, S.setup);
  const p = lerp(f, 0, 30);
  return (
    <Out dur={dur}>
      <Glow color={C.sun} size={1100} y="60%" opacity={0.3 * p} />
      <Caption items={[{ at: 8, out: dur - 12, ...T.capHero }]} />
      <div style={{ position: 'absolute', left: 540, top: 1620, perspective: 2600, opacity: p, filter: `blur(${(1 - p) * 14}px)` }}>
        <div style={{ transform: `scale(${0.92 + p * 0.08})` }}>
          <Card3D w={680} theta={STAND} rx={-8} ry={keys([[0, -62], [3.5, 28]], t)} shine={lerp(f, 30, 90)} />
        </div>
      </div>
    </Out>
  );
};

/* ---------- 3 · Setup: name, city, save ---------- */
const P = pos.card;
const cardFrame = (t: number) => {
  if (t >= 4.75) return 'capture/card-saved.jpg';
  if (t >= 3.0) return 'capture/card-done.jpg';
  let n = 0;
  for (let i = 1; i <= P.frames; i++) {
    const at = i <= P.split ? 0.7 + (i - 1) * 0.1 : 2.1 + (i - P.split - 1) * 0.1;
    if (t >= at) n = i;
  }
  return `capture/card-${String(n).padStart(2, '0')}.jpg`;
};
const Setup: React.FC = () => {
  const t = useT();
  const f = useCurrentFrame();
  const dur = len(S.setup, S.fold);
  const s = (x: number) => sec(x);
  const scroll = keys([[0, 120], [0.5, 200], [3.0, 200], [3.3, 540], [3.6, 540], [4.2, 1640], [7, 1690]], t);
  return (
    <Out dur={dur}>
      <Caption
        items={[
          { at: 6, out: s(3.0), ...T.capSetup[0] },
          { at: s(3.2), out: dur - 12, ...T.capSetup[1] },
        ]}
      />
      <Stage>
        <Screen src={cardFrame(t)} scroll={scroll}>
          <Tap at={s(0.6)} x={120} y={P.hotel.y + 25} />
          <Tap at={s(2.0)} x={120} y={P.city.y + 25} />
          <Tap at={s(3.45)} x={P.jump.x + P.jump.w / 2} y={P.jump.y + P.jump.h / 2} />
          <Tap at={s(4.7)} x={195} y={P.save.y + 12} />
        </Screen>
      </Stage>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1852, textAlign: 'center', fontFamily: SANS, fontSize: 24, color: C.dim, opacity: lerp(f, 20, 40) }}>{T.real}</div>
    </Out>
  );
};

/* ---------- 4 · Fold: the printed sheet becomes a table card ---------- */
const Fold: React.FC = () => {
  const f = useCurrentFrame();
  const t = useT();
  const dur = len(S.fold, S.extras);
  const theta = keys([[0, 90], [0.6, 90], [2.0, STAND]], t);
  const rx = keys([[0, -62], [0.6, -55], [2.2, -10], [4.5, -6]], t);
  const ry = keys([[0, 0], [2.0, -18], [4.5, 26]], t);
  const p = lerp(f, 0, 20);
  return (
    <Out dur={dur}>
      <Glow color={C.sun} size={1200} y="66%" opacity={0.28} />
      <Caption items={[{ at: 6, out: dur - 12, ...T.capFold }]} />
      <div style={{ position: 'absolute', left: 540, top: 1600, perspective: 2600, opacity: p }}>
        <div style={{ transform: `translateY(${(1 - p) * 200}px)` }}>
          <Card3D w={620} theta={theta} rx={rx} ry={ry} shine={lerp(f, sec(2.2), sec(3.6))} />
        </div>
      </div>
    </Out>
  );
};

/* ---------- 5 · The optional part ---------- */
const Extras: React.FC = () => {
  const t = useT();
  const dur = len(S.extras, S.scan);
  return (
    <Out dur={dur}>
      <Caption items={[{ at: 6, out: dur - 12, ...T.capExtras }]} />
      <Stage>
        <Screen src="capture/card-extras.jpg" scroll={keys([[0, P.more.y - 160], [3.5, P.food.y - 420]], t)} />
      </Stage>
    </Out>
  );
};

/* ---------- 6 · The guest scans ---------- */
const Scan: React.FC = () => {
  const f = useCurrentFrame();
  const dur = len(S.scan, S.guest);
  const lock = lerp(f, sec(0.5), sec(0.9));
  const zoom = lerp(f, sec(1.4), dur, 0, 1, easeInOut);
  const w = 640;
  const h = (w * 1276) / 1076;
  // the QR on the front face, as a share of the face
  const qr = { x: 0.255, y: 0.255, w: 0.49, h: 0.415 };
  const flash = lerp(f, sec(0), sec(0.12)) * (1 - lerp(f, sec(0.12), sec(0.6)));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: C.accent, opacity: flash * 0.5 }} />
      <Caption items={[{ at: 4, out: dur - 10, ...T.capScan }]} />
      <div style={{ position: 'absolute', left: (1080 - w) / 2, top: 600, perspective: 1800 }}>
        <div
          style={{
            position: 'relative',
            width: w,
            height: h,
            transform: `rotateY(${-12 + zoom * 12}deg) rotateX(${8 - zoom * 8}deg) scale(${1 + zoom * 1.6})`,
            transformOrigin: `${(qr.x + qr.w / 2) * 100}% ${(qr.y + qr.h / 2) * 100}%`,
            opacity: 1 - lerp(f, dur - 8, dur),
            boxShadow: '0 60px 140px #000',
          }}
        >
          <Img src={staticFile('capture/face-front.jpg')} style={{ width: w, height: h, display: 'block' }} />
          {/* the camera finds the code */}
          {[0, 1, 2, 3].map((i) => {
            const pad = 30 + (1 - lock) * 60;
            const x = qr.x * w - pad + (i % 2) * (qr.w * w + 2 * pad) - (i % 2) * 70;
            const y = qr.y * h - pad + Math.floor(i / 2) * (qr.h * h + 2 * pad) - Math.floor(i / 2) * 70;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: 70,
                  height: 70,
                  borderColor: C.gold,
                  borderStyle: 'solid',
                  borderWidth: 0,
                  [i % 2 ? 'borderRightWidth' : 'borderLeftWidth']: 8,
                  [i < 2 ? 'borderTopWidth' : 'borderBottomWidth']: 8,
                  borderRadius: 14,
                  opacity: lerp(f, 6, 14),
                  filter: `drop-shadow(0 0 12px ${C.gold})`,
                }}
              />
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 7 · The guest's page ---------- */
const GP = pos.guest;
const Guest: React.FC = () => {
  const t = useT();
  const dur = len(S.guest, S.ai);
  const s = (x: number) => sec(x);
  const pressed = t > 3.3 && t < 3.45;
  return (
    <Out dur={dur}>
      <Caption
        items={[
          { at: 4, out: s(2.2), ...T.capGuest[0] },
          { at: s(2.3), out: dur - 12, ...T.capGuest[1] },
        ]}
      />
      <Stage>
        <Screen src="capture/guest.jpg" scroll={keys([[0, 0], [1.4, 0], [2.2, GP.which.y - 90], [5, GP.which.y - 80]], t)}>
          <div
            style={{
              position: 'absolute',
              left: GP.claude.x,
              top: GP.claude.y,
              width: GP.claude.w,
              height: GP.claude.h,
              borderRadius: 12,
              boxShadow: t > 3.3 ? `0 0 0 3px ${C.wine}` : 'none',
              transform: `scale(${pressed ? 0.97 : 1})`,
            }}
          />
          <Tap at={s(3.3)} x={GP.claude.x + 90} y={GP.claude.y + GP.claude.h / 2} />
        </Screen>
      </Stage>
    </Out>
  );
};

/* ---------- 8 · The guest's own AI, with the message ---------- */
const Chat: React.FC = () => {
  const f = useCurrentFrame();
  const t = useT();
  const tSend = 1.0;
  const sent = t >= tSend + 0.1;
  const msg = GP.message;
  const reply = T.reply;
  const shown = reply.filter((_, i) => t >= 2.3 + i * 0.45);
  const thinking = t > 1.6 && t < 2.3;
  return (
    <div style={{ width: W, height: 844 * K, borderRadius: 54, overflow: 'hidden', position: 'relative', background: '#fff', fontFamily: SANS, color: C.text, boxShadow: `0 0 0 1.5px #ffffff2e, 0 70px 160px #000, 0 0 180px ${C.accent}44` }}>
      <div style={{ padding: '40px 30px 18px', borderBottom: `1.5px solid ${C.line}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 30, fontWeight: 750 }}>Claude</span>
        <span style={{ fontSize: 20, color: C.sub }}>{T.newChat}</span>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 100, bottom: 170, padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 18, justifyContent: 'flex-start' }}>
        {!sent ? (
          <div style={{ margin: 'auto', fontSize: 34, color: C.sub, fontWeight: 500 }}>{T.empty}</div>
        ) : (
          <>
            <div
              style={{
                alignSelf: 'flex-end',
                maxWidth: 470,
                maxHeight: 240,
                overflow: 'hidden',
                background: C.bg,
                border: `1.5px solid ${C.line}`,
                borderRadius: 26,
                padding: '16px 20px',
                fontSize: 21,
                lineHeight: 1.4,
                whiteSpace: 'pre-wrap',
                WebkitMaskImage: 'linear-gradient(180deg, #000 70%, transparent)',
                opacity: lerp(f, sec(tSend + 0.1), sec(tSend + 0.1) + 10),
              }}
            >
              {msg}
            </div>
            {thinking ? (
              <div style={{ display: 'flex', gap: 8, padding: '6px 4px' }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} style={{ width: 12, height: 12, borderRadius: 6, background: C.sub, opacity: 0.3 + 0.7 * Math.abs(Math.sin(f / 6 + i)) }} />
                ))}
              </div>
            ) : null}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 24, lineHeight: 1.4 }}>
              {shown.map((r, i) => (
                <div key={i} style={{ opacity: lerp(f, sec(2.3 + i * 0.45), sec(2.3 + i * 0.45) + 10), fontWeight: i === 0 ? 750 : 400 }}>
                  {r}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {/* the input, with the message already in it */}
      <div style={{ position: 'absolute', left: 20, right: 20, bottom: 30, borderRadius: 28, border: `1.5px solid ${C.line}`, background: '#fff', boxShadow: '0 8px 24px rgba(0,0,0,0.08)', padding: '16px 80px 16px 22px', height: 104 }}>
        <div style={{ fontSize: 20, lineHeight: 1.35, color: sent ? C.sub : C.text, height: 72, overflow: 'hidden' }}>{sent ? T.reply_ph : msg}</div>
        <div
          style={{
            position: 'absolute',
            right: 16,
            bottom: 16,
            width: 56,
            height: 56,
            borderRadius: 28,
            background: sent ? '#D4D4D8' : C.text,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          ↑
          <Tap at={sec(tSend)} x={28} y={28} />
        </div>
      </div>
    </div>
  );
};
const AI: React.FC = () => {
  const f = useCurrentFrame();
  const dur = len(S.ai, S.end);
  const s = (x: number) => sec(x);
  return (
    <Out dur={dur}>
      <Caption
        items={[
          { at: 4, out: s(2.2), ...T.capAI[0] },
          { at: s(2.3), out: dur - 12, ...T.capAI[1] },
        ]}
      />
      <Stage>
        <Chat />
      </Stage>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1870, textAlign: 'center', fontFamily: SANS, fontSize: 24, color: C.dim, opacity: lerp(f, s(2.3), s(2.3) + 12) }}>{T.sample}</div>
    </Out>
  );
};

/* ---------- 9 · End ---------- */
const End: React.FC = () => {
  const f = useCurrentFrame();
  const t = useT();
  return (
    <AbsoluteFill>
      <Glow color={C.sun} size={1200} y="72%" opacity={0.3} />
      <div style={{ position: 'absolute', top: 300, left: 0, right: 0 }}>
        <Reveal at={2}>
          <Headline size={84} style={{ fontWeight: 720 }}>
            {T.endA}
            <br />
            <Accent>{T.endB}</Accent>
          </Headline>
        </Reveal>
      </div>
      <div style={{ position: 'absolute', left: 540, top: 1420, perspective: 2600, opacity: lerp(f, 6, 26) }}>
        <Card3D w={380} theta={STAND} rx={-8} ry={keys([[0, -30], [3.5, 20]], t)} shine={lerp(f, 20, 80)} />
      </div>
      <div style={{ position: 'absolute', top: 1560, left: 0, right: 0, textAlign: 'center', fontFamily: SANS }}>
        <Reveal at={24}>
          <div style={{ fontSize: 34, color: C.muted, fontWeight: 500 }}>{T.make}</div>
          <div style={{ fontSize: 44, color: C.ink, fontWeight: 700, letterSpacing: '-0.02em', marginTop: 8 }}>{T.url}</div>
          <div style={{ fontSize: 24, color: C.dim, marginTop: 30 }}>{T.note}</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const scene = (a: number, b: number) => ({ from: sec(a), durationInFrames: sec(b) - sec(a) });

export const Reel: React.FC<{ music: boolean }> = ({ music }) => (
  <AbsoluteFill style={{ background: C.black, fontFamily: SANS }}>
    {music ? <Audio src={staticFile('music.wav')} /> : null}
    <Sky />
    <Sequence {...scene(S.hook, S.hero)}>
      <Hook />
    </Sequence>
    <Sequence {...scene(S.hero, S.setup)}>
      <Hero />
    </Sequence>
    <Sequence {...scene(S.setup, S.fold)}>
      <Setup />
    </Sequence>
    <Sequence {...scene(S.fold, S.extras)}>
      <Fold />
    </Sequence>
    <Sequence {...scene(S.extras, S.scan)}>
      <Extras />
    </Sequence>
    <Sequence {...scene(S.scan, S.guest)}>
      <Scan />
    </Sequence>
    <Sequence {...scene(S.guest, S.ai)}>
      <Guest />
    </Sequence>
    <Sequence {...scene(S.ai, S.end)}>
      <AI />
    </Sequence>
    <Sequence from={sec(S.end)} durationInFrames={TOTAL - sec(S.end)}>
      <End />
    </Sequence>
    {/* cinematic vignette */}
    <AbsoluteFill style={{ pointerEvents: 'none', background: 'radial-gradient(120% 85% at 50% 45%, transparent 55%, rgba(0,0,0,0.5) 100%)' }} />
  </AbsoluteFill>
);
