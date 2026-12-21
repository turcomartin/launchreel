import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { A, Dashboard } from './admin';
import { LobbyMark } from './brand';
import { G, GuestScreen, Phone } from './guest';
import { C, S, SANS, SERIF, TOTAL, easeInOut, sec } from './theme';
import { Accent, Caption, Glow, Headline, Label, Reveal, lerp } from './ui';

const len = (a: number, b: number) => sec(b - a);

/** Fade a whole scene out over its last frames. */
const Out: React.FC<{ dur: number; children: React.ReactNode; k?: number }> = ({ dur, children, k = 10 }) => {
  const f = useCurrentFrame();
  const o = 1 - lerp(f, dur - k, dur);
  return <AbsoluteFill style={{ opacity: o, filter: `blur(${(1 - o) * 10}px)` }}>{children}</AbsoluteFill>;
};

/* 0 – 3 s · Hook: the questions guests ask */
const QUESTIONS = [
  { q: 'What should we see today?', x: 90, y: 470, at: 4 },
  { q: 'Where do locals eat?', x: 380, y: 610, at: 15 },
  { q: 'Do people tip here?', x: 120, y: 1230, at: 26 },
  { q: 'Breakfast until when?', x: 400, y: 1370, at: 37 },
];
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Out dur={len(S.hook, S.name)}>
      <Glow color={C.orange} size={1100} y="50%" opacity={0.22 * lerp(f, 0, 40)} />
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
              background: '#1C1C21',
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
          <Headline size={128}>
            Guests love
            <br />
            <Accent>to ask.</Accent>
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
      <Glow color={C.orange} size={1000} y="47%" opacity={0.32 * lerp(f, 8, 40)} />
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
            boxShadow: `0 0 30px 8px ${C.orange}`,
            opacity: line,
          }}
        />
        <div style={{ position: 'absolute', top: 1110, width: '100%' }}>
          <Reveal at={28}>
            <Label>AI concierge for independent hotels</Label>
          </Reveal>
        </div>
      </AbsoluteFill>
    </Out>
  );
};

/* 6 – 8.5 s · Statement, from the deck cover */
const Statement: React.FC = () => (
  <Out dur={len(S.statement, S.hotelCh)}>
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Reveal at={0}>
        <Headline size={118}>Your hotel,</Headline>
      </Reveal>
      <Reveal at={15}>
        <Headline size={118}>
          <Accent>in every guest’s pocket.</Accent>
        </Headline>
      </Reveal>
    </AbsoluteFill>
  </Out>
);

/* Chapter cards: "For the hotel." and "For the guest." */
const Chapter: React.FC<{ label: string; a: string; b: string; dur: number; flash?: boolean }> = ({ label, a, b, dur, flash }) => {
  const f = useCurrentFrame();
  const fl = flash ? lerp(f, 0, 2) * (1 - lerp(f, 2, 16)) : 0;
  return (
    <Out dur={dur} k={8}>
      <AbsoluteFill style={{ background: C.orange, opacity: fl * 0.55 }} />
      <Glow color={C.orange} size={900} y="50%" opacity={0.3} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Reveal at={0} dur={14}>
          <Label style={{ color: C.orangeSoft, marginBottom: 26 }}>{label}</Label>
        </Reveal>
        <Reveal at={3} dur={16}>
          <Headline size={150}>
            {a} <Accent>{b}</Accent>
          </Headline>
        </Reveal>
      </AbsoluteFill>
    </Out>
  );
};

/* Camera over the dashboard: [local second, zoom, focus x, focus y in window px]. */
const CAM: [number, number, number, number][] = [
  [0, 1.0, 450, 470],
  [0.7, 1.0, 450, 470],
  [1.4, 1.58, 560, 380],
  [2.4, 1.58, 560, 400],
  [3.0, 1.45, 560, 500],
  [4.2, 1.45, 560, 520],
  [4.8, 1.05, 450, 470],
  [5.4, 1.5, 560, 400],
  [7.7, 1.5, 560, 440],
  [8.3, 1.05, 450, 470],
  [8.9, 1.55, 560, 300],
  [10.0, 1.5, 560, 420],
  [10.8, 1.45, 560, 560],
  [11.7, 1.45, 560, 580],
  [12.3, 1.05, 450, 470],
  [12.9, 1.42, 560, 430],
  [16, 1.42, 560, 450],
];
const STAGE_MASK = 'linear-gradient(180deg, transparent 0px, #000 36px)';
const FOCUS_X = 500; // where the focus point sits, in the 1080 x 1000 stage
const FOCUS_Y = 470;
const cam = (f: number) => {
  const t = f / 30;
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
  const dur = len(S.admin, S.guestCh);
  const rise = lerp(f, 0, 30);
  const drift = Math.sin(f / 90) * 4;
  const t = (x: number) => sec(x);
  return (
    <Out dur={dur} k={6}>
      <Glow color={C.orange} size={1300} y="62%" opacity={0.3 * rise} />
      <Caption
        items={[
          { at: t(A.info) + 6, out: t(A.info + 2.1), label: 'Hotel info', a: 'Write it', b: 'your way.' },
          { at: t(A.info + 2.3), out: t(A.style) - 8, label: 'One tap', a: 'Refine', b: 'with AI.' },
          { at: t(A.style), out: t(A.city) - 8, label: 'Voice & style', a: 'Sounds like you.', b: 'Not a chatbot.' },
          { at: t(A.city), out: t(A.qr) - 8, label: 'Neighborhood guide', a: 'Your city,', b: 'your tips.' },
          { at: t(A.qr), out: dur - 14, label: 'QR · print card · scans', a: 'One code.', b: 'Every AI app.' },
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
  const dur = len(S.phone, S.next);
  const rise = lerp(f, 0, 36);
  const t = (x: number) => sec(x);
  return (
    <Out dur={dur} k={8}>
      <Glow color={C.orange} size={1300} y="66%" opacity={0.4 * rise} />
      <Glow color="#3D5AFE" size={700} x="25%" y="85%" opacity={0.12 * rise} />
      <Caption
        items={[
          { at: t(G.scan) + 8, out: t(G.welcome) - 4, label: 'The guest', a: 'One scan.', b: 'No app to install.' },
          { at: t(G.welcome), out: t(G.chat) - 8, label: 'Welcome page', a: 'ChatGPT, Claude', b: 'or Gemini.' },
          { at: t(G.chat), out: t(G.ask) - 8, label: 'The greeting', a: 'Local customs.', b: 'A menu of options.' },
          { at: t(G.ask), out: dur - 14, label: 'Any question', a: 'Your voice.', b: 'Their language.' },
        ]}
      />
      <div style={{ position: 'absolute', top: 500, left: 282, width: 516, height: 1066, perspective: 1600 }}>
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

/* 39 – 42 s · What's next: restaurants */
const Next: React.FC = () => {
  const f = useCurrentFrame();
  const q = lerp(f, 24, 36);
  const a = lerp(f, 42, 54);
  const bubble = (on: number, me: boolean): React.CSSProperties => ({
    alignSelf: me ? 'flex-end' : 'flex-start',
    maxWidth: 640,
    padding: '22px 28px',
    borderRadius: 34,
    fontFamily: SANS,
    fontSize: 34,
    lineHeight: 1.4,
    background: me ? '#2A2A30' : C.green,
    color: C.ink,
    opacity: on,
    transform: `translateY(${(1 - on) * 24}px)`,
  });
  return (
    <Out dur={len(S.next, S.end)}>
      <Glow color={C.orange} size={900} y="60%" opacity={0.2} />
      <div style={{ position: 'absolute', top: 300, width: 960, left: 0 }}>
        <Reveal at={0}>
          <Label style={{ color: C.orangeSoft, marginBottom: 22 }}>Coming next</Label>
        </Reveal>
        <Reveal at={6}>
          <Headline size={110}>
            Restaurants.
            <br />
            <Accent>Same setup. Your menu.</Accent>
          </Headline>
        </Reveal>
      </div>
      <div style={{ position: 'absolute', top: 820, left: 100, width: 780, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={bubble(q, true)}>Any vegetarian options?</div>
        <div style={bubble(a, false)}>Three: the soup, the bean stew and the grilled vegetables. The stew is the house favorite.</div>
      </div>
    </Out>
  );
};

/* 42 – 45 s · End card */
const End: React.FC = () => {
  const f = useCurrentFrame();
  const fade = 1 - lerp(f, len(S.end, 45) - 14, len(S.end, 45));
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Glow color={C.orange} size={1100} y="46%" opacity={0.3 * lerp(f, 0, 30)} />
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
          <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 64, color: C.ink, textAlign: 'center' }}>Your hotel, in every guest’s pocket.</div>
        </Reveal>
        <Reveal at={24} style={{ marginTop: 40 }}>
          <Label style={{ fontSize: 22 }}>Casa Tilo is a made-up example hotel</Label>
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

export const Reel: React.FC<{ music?: boolean }> = ({ music = true }) => (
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
      <Chapter label="Admin view" a="For the" b="hotel." dur={len(S.hotelCh, S.admin)} />
    </Sequence>
    <Sequence {...scene(S.admin, S.guestCh)}>
      <Admin />
    </Sequence>
    <Sequence {...scene(S.guestCh, S.phone)}>
      <Chapter label="Guest view" a="For the" b="guest." dur={len(S.guestCh, S.phone)} flash />
    </Sequence>
    <Sequence {...scene(S.phone, S.next)}>
      <Guest />
    </Sequence>
    <Sequence {...scene(S.next, S.end)}>
      <Next />
    </Sequence>
    <Sequence from={sec(S.end)} durationInFrames={TOTAL - sec(S.end)}>
      <End />
    </Sequence>
  </AbsoluteFill>
);
