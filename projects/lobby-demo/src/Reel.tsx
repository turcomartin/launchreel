import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { A, Dashboard } from './admin';
import { LobbyMark } from './brand';
import { G, GuestScreen, Phone } from './guest';
import { C, PACE, S, SANS, SERIF, TOTAL, easeInOut, sec } from './theme';
import { Lang, LangCtx, useCopy } from './copy';
import { Accent, Caption, Glow, Headline, Label, Reveal, lerp } from './ui';

const len = (a: number, b: number) => sec(b - a);

/** Fade a whole scene out over its last frames. */
const Out: React.FC<{ dur: number; children: React.ReactNode; k?: number }> = ({ dur, children, k = 10 }) => {
  const f = useCurrentFrame();
  const o = 1 - lerp(f, dur - k, dur);
  return <AbsoluteFill style={{ opacity: o, filter: `blur(${(1 - o) * 10}px)` }}>{children}</AbsoluteFill>;
};

/* 0 – 3 s · Hook: the questions guests ask */
const BUBBLES = [
  { x: 90, y: 470, at: 5 },
  { x: 380, y: 610, at: 18 },
  { x: 120, y: 1230, at: 31 },
  { x: 300, y: 1370, at: 44 },
];
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const t = useCopy();
  const QUESTIONS = BUBBLES.map((b, i) => ({ ...b, q: t.questions[i] }));
  return (
    <Out dur={len(S.hook, S.name)}>
      <Glow color={C.accent} size={1100} y="50%" opacity={0.22 * lerp(f, 0, 40)} />
      {QUESTIONS.map((b) => {
        const p = lerp(f, b.at, b.at + 14);
        return (
          <div
            key={b.q}
            style={{
              position: 'absolute',
              left: b.x,
              top: b.y,
              padding: '22px 30px',
              borderRadius: 34,
              borderBottomLeftRadius: 10,
              background: '#121A2B',
              border: '1.5px solid #ffffff1a',
              color: C.ink,
              fontFamily: SANS,
              fontSize: 38,
              fontWeight: 500,
              opacity: p,
              transform: `translateY(${(1 - p) * 30 - f * 0.25}px) scale(${0.9 + p * 0.1})`,
              filter: `blur(${(1 - p) * 8}px)`,
            }}
          >
            {b.q}
          </div>
        );
      })}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Reveal at={2}>
          <Headline size={120}>
            {t.hookA}
            <br />
            <Accent>{t.hookB}</Accent>
          </Headline>
        </Reveal>
      </AbsoluteFill>
    </Out>
  );
};

/* 3 – 6 s · Name: a light line sweeps and reveals "Lobby" */
const Name: React.FC = () => {
  const f = useCurrentFrame();
  const sweep = lerp(f, 0, 26, -20, 120, easeInOut);
  const line = lerp(f, 0, 6) * (1 - lerp(f, 22, 34));
  const mask = `linear-gradient(90deg, #000 ${sweep - 15}%, transparent ${sweep}%)`;
  return (
    <Out dur={len(S.name, S.statement)}>
      <Glow color={C.accent} size={1000} y="47%" opacity={0.32 * lerp(f, 8, 40)} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ WebkitMaskImage: mask, maskImage: mask, transform: `scale(${1 + f * 0.0006})`, display: 'flex', alignItems: 'center', gap: 34 }}>
          <LobbyMark size={130} />
          <Headline size={230} style={{ fontWeight: 760, letterSpacing: '-0.06em' }}>
            Lobby
          </Headline>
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
            boxShadow: `0 0 30px 8px ${C.accent}`,
            opacity: line,
          }}
        />
        <div style={{ position: 'absolute', top: 1110, width: '100%' }}>
          <Reveal at={28}>
            <Label>{useCopy().tagline}</Label>
          </Reveal>
        </div>
      </AbsoluteFill>
    </Out>
  );
};

/* 6 – 8.5 s · Statement, from the deck cover */
const Statement: React.FC = () => {
  const t = useCopy();
  return (
  <Out dur={len(S.statement, S.hotelCh)}>
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Reveal at={0}>
        <Headline size={t.statementB.length > 26 ? 100 : 118}>{t.statementA}</Headline>
      </Reveal>
      <Reveal at={18}>
        <Headline size={t.statementB.length > 26 ? 100 : 118}>
          <Accent>{t.statementB}</Accent>
        </Headline>
      </Reveal>
    </AbsoluteFill>
  </Out>
  );
};

/* Chapter cards: "For the hotel." and "For the guest." */
const Chapter: React.FC<{ which: 'hotelCh' | 'guestCh'; dur: number; flash?: boolean }> = ({ which, dur, flash }) => {
  const f = useCurrentFrame();
  const t = useCopy();
  const { label, a, b } = t[which];
  const fl = flash ? lerp(f, 0, 2) * (1 - lerp(f, 2, 16)) : 0;
  return (
    <Out dur={dur} k={8}>
      <AbsoluteFill style={{ background: C.accent, opacity: fl * 0.55 }} />
      <Glow color={C.accent} size={900} y="50%" opacity={0.3} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Reveal at={0} dur={14}>
          <Label style={{ color: C.sand, marginBottom: 26 }}>{label}</Label>
        </Reveal>
        <Reveal at={3} dur={16}>
          <Headline size={t.chapterSize}>
            {a} <Accent>{b}</Accent>
          </Headline>
        </Reveal>
      </AbsoluteFill>
    </Out>
  );
};

/* Camera over the dashboard: [local second, zoom, focus x, focus y in window px]. */
const CAM: [number, number, number, number][] = [
  // 1 · hotel info: website card, typing, refine panel
  [0, 1.0, 450, 470],
  [0.4, 1.5, 560, 290],
  [1.8, 1.5, 560, 320],
  [2.3, 1.42, 560, 480],
  [4.5, 1.42, 560, 520],
  [5.1, 1.32, 560, 540],
  [7.4, 1.32, 560, 550],
  // 2 · voice & style
  [8.0, 1.05, 450, 470],
  [8.6, 1.5, 560, 400],
  [10.9, 1.5, 560, 440],
  // 3 · neighborhood + city data
  [11.5, 1.05, 450, 470],
  [12.1, 1.55, 560, 290],
  [12.8, 1.45, 560, 440],
  [13.4, 1.45, 560, 600],
  [14.0, 1.45, 560, 700],
  [15.9, 1.45, 560, 710],
  // 4 · live data
  [16.5, 1.05, 450, 470],
  [17.1, 1.45, 560, 300],
  [18.1, 1.45, 560, 320],
  [18.6, 1.42, 560, 470],
  [19.8, 1.42, 560, 500],
  [20.3, 1.42, 560, 670],
  [21.0, 1.42, 560, 680],
  // 5 · QR, print card, scans
  [21.5, 1.05, 450, 470],
  [22.1, 1.42, 560, 430],
  [25.5, 1.42, 560, 450],
];
const STAGE_MASK = 'linear-gradient(180deg, transparent 0px, #000 36px)';
const FOCUS_X = 500; // where the focus point sits, in the 1080 x 1000 stage
const FOCUS_Y = 470;
const cam = (f: number) => {
  const t = f / 30 / PACE;
  let i = 0;
  while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
  const [t0, z0, x0, y0] = CAM[i];
  const [t1, z1, x1, y1] = CAM[i + 1];
  const k = easeInOut(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  const z = z0 + (z1 - z0) * k;
  const x = x0 + (x1 - x0) * k;
  const y = y0 + (y1 - y0) * k;
  return `translate(${FOCUS_X - x * z}px, ${FOCUS_Y - y * z}px) scale(${z})`;
};

/* 10 – 26 s · The dashboard, in 3D, with captions on top */
const Admin: React.FC = () => {
  const f = useCurrentFrame();
  const cap = useCopy().capAdmin;
  const dur = len(S.admin, S.guestCh);
  const rise = lerp(f, 0, 30);
  const drift = Math.sin(f / 90) * 4;
  const t = (x: number) => sec(x);
  return (
    <Out dur={dur} k={6}>
      <Glow color={C.accent} size={1300} y="62%" opacity={0.3 * rise} />
      <Caption
        items={[
          { at: t(A.info) + 6, out: t(A.info + 4.2), ...cap[0] },
          { at: t(A.info + 4.4), out: t(A.style) - 8, ...cap[1] },
          { at: t(A.style), out: t(A.city) - 8, ...cap[2] },
          { at: t(A.city), out: t(A.live) - 8, ...cap[3] },
          { at: t(A.live), out: t(A.qr) - 8, ...cap[4] },
          { at: t(A.qr), out: dur - 14, ...cap[5] },
        ]}
      />
      <div style={{ position: 'absolute', top: 530, left: 0, width: 1080, height: 1390, perspective: 2200, overflow: 'hidden', WebkitMaskImage: STAGE_MASK, maskImage: STAGE_MASK }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            transform: `translateY(${(1 - rise) * 700}px) rotateX(${(1 - rise) * 26}deg) rotateY(${drift}deg)`,
            transformOrigin: '50% 0%',
          }}
        >
          <div style={{ position: 'absolute', left: 0, top: 0, transform: cam(f), transformOrigin: '0 0' }}>
            <Dashboard />
          </div>
        </div>
      </div>
    </Out>
  );
};

/* 27.5 – 39 s · The guest's phone */
const PHONE_SCALE = 0.86;
const Guest: React.FC = () => {
  const f = useCurrentFrame();
  const cap = useCopy().capGuest;
  const dur = len(S.phone, S.end);
  const rise = lerp(f, 0, 36);
  const t = (x: number) => sec(x);
  return (
    <Out dur={dur} k={8}>
      <Glow color={C.accent} size={1300} y="66%" opacity={0.4 * rise} />
      <Glow color={C.sand} size={700} x="25%" y="85%" opacity={0.1 * rise} />
      <Caption
        items={[
          { at: t(G.scan) + 8, out: t(G.login) - 4, ...cap[0] },
          { at: t(G.login), out: t(G.welcome) - 8, ...cap[1] },
          { at: t(G.welcome), out: t(G.chat) - 8, ...cap[2] },
          { at: t(G.chat), out: t(G.plan) - 8, ...cap[3] },
          { at: t(G.plan), out: t(G.ask) - 8, ...cap[4] },
          { at: t(G.ask), out: dur - 14, ...cap[5] },
        ]}
      />
      <div style={{ position: 'absolute', top: 500, left: 296, width: 488, height: 1040, perspective: 1600 }}>
        <div
          style={{
            transform: `translateY(${(1 - rise) * 900}px) rotateX(${(1 - rise) * 28}deg) scale(${PHONE_SCALE})`,
            transformOrigin: '0% 0%',
          }}
        >
          <Phone>
            <GuestScreen />
          </Phone>
        </div>
      </div>
    </Out>
  );
};

/* 39 – 42 s · End card */
const End: React.FC = () => {
  const f = useCurrentFrame();
  const t = useCopy();
  const fade = 1 - lerp(f, TOTAL - sec(S.end) - 14, TOTAL - sec(S.end));
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Glow color={C.accent} size={1100} y="46%" opacity={0.3 * lerp(f, 0, 30)} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Reveal at={0}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28, justifyContent: 'center' }}>
            <LobbyMark size={96} />
            <Headline size={170} style={{ fontWeight: 760, letterSpacing: '-0.06em' }}>
              Lobby
            </Headline>
          </div>
        </Reveal>
        <Reveal at={12} style={{ marginTop: 40 }}>
          <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 64, color: C.ink, textAlign: 'center', maxWidth: 900 }}>{t.endLine}</div>
        </Reveal>
        <Reveal at={24} style={{ marginTop: 40 }}>
          <Label style={{ fontSize: 22 }}>{t.endNote}</Label>
        </Reveal>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const fontCss = `
@font-face { font-family: 'Schibsted Grotesk'; src: url('${staticFile('fonts/SchibstedGrotesk.ttf')}') format('truetype'); font-weight: 400 900; }
@font-face { font-family: 'Instrument Serif'; font-style: italic; src: url('${staticFile('fonts/InstrumentSerif-Italic.ttf')}') format('truetype'); }
@font-face { font-family: 'Instrument Serif'; font-style: normal; src: url('${staticFile('fonts/InstrumentSerif-Regular.ttf')}') format('truetype'); }
`;

const scene = (a: number, b: number) => ({ from: sec(a), durationInFrames: sec(b - a) });

export const Reel: React.FC<{ music?: boolean; lang?: Lang }> = ({ music = true, lang = 'en' }) => (
  <LangCtx.Provider value={lang}>
  <AbsoluteFill style={{ background: C.black }}>
    <style>{fontCss}</style>
    {music ? <Audio src={staticFile('music.wav')} /> : null}
    <Sequence {...scene(S.hook, S.name)}>
      <Hook />
    </Sequence>
    <Sequence {...scene(S.name, S.statement)}>
      <Name />
    </Sequence>
    <Sequence {...scene(S.statement, S.hotelCh)}>
      <Statement />
    </Sequence>
    <Sequence {...scene(S.hotelCh, S.admin)}>
      <Chapter which="hotelCh" dur={len(S.hotelCh, S.admin)} />
    </Sequence>
    <Sequence {...scene(S.admin, S.guestCh)}>
      <Admin />
    </Sequence>
    <Sequence {...scene(S.guestCh, S.phone)}>
      <Chapter which="guestCh" dur={len(S.guestCh, S.phone)} flash />
    </Sequence>
    <Sequence {...scene(S.phone, S.end)}>
      <Guest />
    </Sequence>
    <Sequence from={sec(S.end)} durationInFrames={TOTAL - sec(S.end)}>
      <End />
    </Sequence>
  </AbsoluteFill>
  </LangCtx.Provider>
);
