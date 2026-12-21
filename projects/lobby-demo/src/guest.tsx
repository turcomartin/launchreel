import React from 'react';
import { Sequence, useCurrentFrame } from 'remotion';
import { AppDot, QR, TiloMark } from './brand';
import { C, SANS, SERIF, sec } from './theme';
import { Swap, Tap, lerp } from './ui';

/* Local times inside the phone sequence (seconds from S.phone). */
export const G = { scan: 0, welcome: 1.5, chat: 4, ask: 8, end: 11.5 };
const f0 = (t: number) => sec(t);

export const SCREEN_W = 568;
export const SCREEN_H = 1208;

/* 1 · The camera sees the card in the room */
const Scan: React.FC = () => {
  const f = useCurrentFrame();
  const lock = lerp(f, 8, 18);
  const pill = lerp(f, f0(0.6), f0(0.9));
  return (
    <div style={{ position: 'absolute', inset: 0, background: C.room, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, background: '#3A322B' }} />
      <div
        style={{
          position: 'relative',
          width: 300,
          background: '#fff',
          borderRadius: 6,
          padding: '30px 26px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          transform: `rotate(-4deg) scale(${1.08 - lock * 0.08})`,
          boxShadow: '0 40px 80px rgba(0,0,0,0.5)',
        }}
      >
        <TiloMark size={44} />
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 30, color: C.green, textAlign: 'center', lineHeight: 1.05 }}>
          Ask us anything,
          <br />
          any hour.
        </div>
        <div style={{ position: 'relative', padding: 10 }}>
          <QR size={150} />
          <div style={{ position: 'absolute', inset: -8 + (1 - lock) * -30, border: `4px solid ${C.yellow}`, borderRadius: 18, opacity: lock }} />
        </div>
      </div>
      <div
        style={{
          position: 'relative',
          width: 480,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '16px 20px',
          borderRadius: 26,
          background: 'rgba(255,255,255,0.95)',
          opacity: pill,
          transform: `translateY(${(1 - pill) * 30}px)`,
        }}
      >
        <TiloMark size={52} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: C.text }}>Casa Tilo concierge</span>
          <span style={{ fontSize: 19, color: C.sub }}>Open the welcome page</span>
        </div>
        <Tap at={f0(1.2)} x={240} y={42} />
      </div>
      <span style={{ position: 'relative', fontSize: 19, color: '#E8E2DA' }}>Phone camera, no app to install</span>
    </div>
  );
};

/* 2 · Welcome page: one QR, every AI app */
const APPS = [
  { name: 'ChatGPT', sub: 'Opens with Casa Tilo ready', color: '#3A3B40', letter: 'C' },
  { name: 'Claude', sub: 'Opens with Casa Tilo ready', color: '#B8613F', letter: 'C' },
  { name: 'Gemini', sub: 'Copies your start message, then opens', color: '#3D5AFE', letter: 'G' },
];
const Welcome: React.FC = () => {
  const f = useCurrentFrame();
  const tTap = f0(1.7);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#FBFAF8', display: 'flex', flexDirection: 'column', fontFamily: SANS }}>
      <div style={{ margin: '70px 24px 0', padding: '12px 18px', borderRadius: 16, background: '#EFEDEA', fontSize: 19, color: C.sub, textAlign: 'center' }}>
        lobby.example/casa-tilo
      </div>
      <div style={{ padding: '44px 34px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <TiloMark size={72} />
        <div style={{ fontFamily: SERIF, fontSize: 58, lineHeight: 1.0, color: C.text }}>Welcome to Casa Tilo</div>
        <div style={{ fontSize: 22, lineHeight: 1.4, color: C.sub }}>Your concierge for the stay. Open it in the AI app you already use.</div>
      </div>
      <div style={{ padding: '30px 24px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {APPS.map((a, i) => (
          <div
            key={a.name}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '18px 18px',
              borderRadius: 22,
              background: '#fff',
              border: `2px solid ${i === 1 && f >= tTap ? C.orange : C.line}`,
              transform: `scale(${i === 1 && f > tTap - 4 && f < tTap + 4 ? 0.97 : 1})`,
              opacity: lerp(f, 4 + i * 4, 18 + i * 4),
            }}
          >
            <AppDot color={a.color} letter={a.letter} />
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: C.text }}>{a.name}</span>
              <span style={{ fontSize: 18, color: C.sub }}>{a.sub}</span>
            </div>
            <span style={{ fontSize: 30, color: C.sub }}>›</span>
            {i === 1 ? <Tap at={tTap} x={250} y={46} /> : null}
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 19, color: C.text, padding: '6px 6px' }}>
          <span style={{ width: 26, height: 26, borderRadius: 7, background: C.green, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>✓</span>
          Remember my choice on this phone
        </div>
        <div style={{ fontSize: 18, color: C.link, padding: '0 6px' }}>No AI app? Read the guide here</div>
      </div>
    </div>
  );
};

/* 3 + 4 · The chat: greeting, customs, menu, then questions */
type Msg = { at: number; me?: boolean; body: React.ReactNode };
const MENU = ['Plan my day', 'Where to eat tonight', 'Getting around', 'Hotel info: Wi-Fi, breakfast', 'Ask the front desk'];
const MSGS: Msg[] = [
  { at: 0.2, me: true, body: 'Hi! I’m staying at Casa Tilo. Please be my concierge.' },
  {
    at: 1.0,
    body: (
      <>
        <b>Welcome to Casa Tilo!</b> Lisbon is a city of hills, tiles and late dinners. A few things locals do:
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span>· Dinner often starts after 20:00.</span>
          <span>· Bread and olives on the table are a small charge if you eat them.</span>
          <span>· Tipping is not expected. Rounding up is kind.</span>
        </div>
      </>
    ),
  },
  {
    at: 2.3,
    body: (
      <>
        How can I make your stay better?
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {MENU.map((m, i) => (
            <span key={m} style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#ffffff14', borderRadius: 12, padding: '8px 12px' }}>
              <b style={{ color: '#FFB08A' }}>{i + 1}</b>
              {m}
            </span>
          ))}
        </div>
      </>
    ),
  },
  { at: 4.0, me: true, body: 'Can I check out at 1 pm tomorrow?' },
  { at: 4.8, body: 'Yes. Late checkout until 14:00 is €20. Tell reception (ext 9) and they will note it. — Casa Tilo' },
  { at: 5.9, me: true, body: '¿Dónde cenamos cerca?' },
  { at: 6.6, body: 'La tasca de nuestra esquina, a 2 minutos. Pedí el pescado del día.' },
];

const Bubble: React.FC<{ m: Msg }> = ({ m }) => {
  const f = useCurrentFrame();
  const p = lerp(f, f0(m.at), f0(m.at) + 12);
  return (
    <div
      style={{
        alignSelf: m.me ? 'flex-end' : 'flex-start',
        maxWidth: m.me ? 420 : 470,
        background: m.me ? '#ECEAE6' : C.green,
        color: m.me ? C.text : '#fff',
        borderRadius: 26,
        borderBottomRightRadius: m.me ? 8 : 26,
        borderBottomLeftRadius: m.me ? 26 : 8,
        padding: '16px 20px',
        fontSize: 25,
        lineHeight: 1.38,
        opacity: p,
        transform: `translateY(${(1 - p) * 20}px) scale(${0.96 + p * 0.04})`,
        transformOrigin: m.me ? '100% 100%' : '0% 100%',
      }}
    >
      {m.body}
    </div>
  );
};

const Chat: React.FC = () => {
  const f = useCurrentFrame();
  const shown = MSGS.filter((m) => f >= f0(m.at) - 1);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#FBFAF8', display: 'flex', flexDirection: 'column', fontFamily: SANS }}>
      <div style={{ padding: '72px 24px 16px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: `1.5px solid ${C.line}`, background: '#fff' }}>
        <AppDot color="#B8613F" letter="C" size={44} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 22, fontWeight: 700 }}>Claude</span>
          <span style={{ fontSize: 16, color: C.sub }}>The guest’s own AI app · with Casa Tilo’s guide</span>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 14, padding: '0 22px 16px' }}>
        {shown.map((m) => (
          <Bubble key={m.at} m={m} />
        ))}
      </div>
      <div style={{ margin: '0 20px 40px', padding: '16px 22px', borderRadius: 30, border: `1.5px solid ${C.line}`, background: '#fff', fontSize: 20, color: C.sub }}>
        Ask Casa Tilo anything
      </div>
    </div>
  );
};

/** The guest's phone screen, 568 x 1208. */
export const GuestScreen: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, fontFamily: SANS, color: C.text }}>
    <Swap from={0} to={f0(G.welcome)}>
      <Scan />
    </Swap>
    <Swap from={f0(G.welcome)} to={f0(G.chat)}>
      <Sequence from={f0(G.welcome)} layout="none">
        <Welcome />
      </Sequence>
    </Swap>
    <Swap from={f0(G.chat)} to={f0(G.end + 2)}>
      <Sequence from={f0(G.chat)} layout="none">
        <Chat />
      </Sequence>
    </Swap>
  </div>
);

/** Generic phone frame: no notch shape, no logos. A small punch-hole dot. */
export const Phone: React.FC<{ children: React.ReactNode; glow?: string }> = ({ children, glow = C.orange }) => {
  const bezel = 16;
  return (
    <div
      style={{
        width: SCREEN_W + bezel * 2,
        height: SCREEN_H + bezel * 2,
        borderRadius: 92,
        padding: bezel,
        boxSizing: 'border-box',
        background: 'linear-gradient(145deg, #3a3d44, #0c0d10 40%, #1c1e23)',
        boxShadow: `0 0 0 2px #50545e80, 0 60px 160px #000, 0 0 140px ${glow}44`,
      }}
    >
      <div style={{ width: SCREEN_W, height: SCREEN_H, borderRadius: 78, overflow: 'hidden', position: 'relative', background: '#000' }}>
        {children}
        <div style={{ position: 'absolute', top: 22, left: '50%', width: 22, height: 22, marginLeft: -11, borderRadius: 11, background: '#000', zIndex: 60 }} />
      </div>
    </div>
  );
};
