import React from 'react';
import { Sequence, useCurrentFrame } from 'remotion';
import { AppDot, QR, TiloMark } from './brand';
import { C, SANS, SERIF, sec } from './theme';
import { Copy, useCopy } from './copy';
import { Caret, Swap, Tap, lerp, typed } from './ui';

/* Local times inside the phone sequence (seconds from S.phone). */
export const G = { scan: 0, login: 1.5, welcome: 4, chat: 6.5, plan: 10, ask: 14.5, end: 18 };
const f0 = (t: number) => sec(t);

export const SCREEN_W = 568;
export const SCREEN_H = 1208;

/* 1 · The camera sees the card in the room */
const Scan: React.FC = () => {
  const f = useCurrentFrame();
  const all = useCopy();
  const T = all.scan;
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
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: all.qr.cardA.length > 18 ? 25 : 30, color: C.green, textAlign: 'center', lineHeight: 1.05 }}>
          {all.qr.cardA}
          <br />
          {all.qr.cardB}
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
          <span style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{T.title}</span>
          <span style={{ fontSize: 19, color: C.sub }}>{T.sub}</span>
        </div>
        <Tap at={f0(1.2)} x={240} y={42} />
      </div>
      <span style={{ position: 'relative', fontSize: 19, color: '#E8E2DA' }}>{T.note}</span>
    </div>
  );
};

/* 2 · Login: room number + surname bring in the stay (sample data) */
const Field: React.FC<{ label: string; value: string; focus: boolean }> = ({ label, value, focus }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <span style={{ fontSize: 18, fontWeight: 600, color: C.sub }}>{label}</span>
    <div style={{ fontSize: 28, padding: '16px 20px', borderRadius: 18, background: '#fff', border: `2px solid ${focus ? C.accent : C.line}`, minHeight: 38 }}>
      {value}
      <Caret on={focus} />
    </div>
  </div>
);
const Login: React.FC = () => {
  const f = useCurrentFrame();
  const T = useCopy().login;
  const tRoom = f0(0.2);
  const tName = f0(0.65);
  const tTap = f0(1.4);
  const ok = lerp(f, tTap + 8, tTap + 22);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#FBFAF8', display: 'flex', flexDirection: 'column', fontFamily: SANS }}>
      <div style={{ margin: '70px 24px 0', padding: '12px 18px', borderRadius: 16, background: '#EFEDEA', fontSize: 19, color: C.sub, textAlign: 'center' }}>
        lobby.example/casa-tilo
      </div>
      <div style={{ padding: '44px 34px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <TiloMark size={64} />
        <div style={{ fontFamily: SERIF, fontSize: 56, lineHeight: 1.0 }}>{T.title}</div>
        <div style={{ fontSize: 22, lineHeight: 1.4, color: C.sub }}>{T.sub}</div>
      </div>
      <div style={{ padding: '30px 30px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Field label={T.room} value={typed('204', f, tRoom, 14)} focus={f >= tRoom - 4 && f < tName} />
        <Field label={T.surname} value={typed('Silva', f, tName, 16)} focus={f >= tName && f < tTap} />
        <div
          style={{
            position: 'relative',
            textAlign: 'center',
            padding: '20px 0',
            borderRadius: 20,
            background: C.green,
            color: '#fff',
            fontSize: 24,
            fontWeight: 700,
            transform: `scale(${f > tTap - 4 && f < tTap + 4 ? 0.97 : 1})`,
          }}
        >
          {T.btn}
          <Tap at={tTap} x={250} y={34} />
        </div>
        <div style={{ textAlign: 'center', fontSize: 18, color: C.link }}>{T.skip}</div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 50,
          padding: '22px 24px',
          borderRadius: 26,
          background: C.green,
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          opacity: ok,
          transform: `translateY(${(1 - ok) * 40}px)`,
        }}
      >
        <span style={{ fontFamily: SERIF, fontSize: 40, lineHeight: 1 }}>{T.hello}</span>
        {T.stay.map((x) => (
          <span key={x} style={{ fontSize: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: C.sand }}>✓</span>
            {x}
          </span>
        ))}
      </div>
    </div>
  );
};

/* 3 · Welcome page: one QR, every AI app */
const APP_STYLE = [
  { name: 'ChatGPT', color: '#3A3B40', letter: 'C' },
  { name: 'Claude', color: '#B8613F', letter: 'C' },
  { name: 'Gemini', color: '#3D5AFE', letter: 'G' },
];
const Welcome: React.FC = () => {
  const f = useCurrentFrame();
  const T = useCopy().welcome;
  const pill = useCopy().login.pill;
  const APPS = APP_STYLE.map((a, i) => ({ ...a, sub: i === 2 ? T.gemini : T.ready }));
  const tTap = f0(1.7);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#FBFAF8', display: 'flex', flexDirection: 'column', fontFamily: SANS }}>
      <div style={{ margin: '70px 24px 0', padding: '12px 18px', borderRadius: 16, background: '#EFEDEA', fontSize: 19, color: C.sub, textAlign: 'center' }}>
        lobby.example/casa-tilo
      </div>
      <div style={{ padding: '36px 34px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <TiloMark size={64} />
        <div style={{ fontFamily: SERIF, fontSize: 58, lineHeight: 1.0, color: C.text }}>{T.title}</div>
        <div style={{ fontSize: 22, lineHeight: 1.4, color: C.sub }}>{T.sub}</div>
        <div style={{ alignSelf: 'flex-start', fontSize: 17, fontWeight: 650, padding: '8px 14px', borderRadius: 999, background: '#E7EFEA', color: C.green }}>{pill}</div>
      </div>
      <div style={{ padding: '24px 24px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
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
              border: `2px solid ${i === 1 && f >= tTap ? C.accent : C.line}`,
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
          {T.remember}
        </div>
        <div style={{ fontSize: 18, color: C.link, padding: '0 6px' }}>{T.noApp}</div>
      </div>
    </div>
  );
};

/* 3 + 4 · The chat: greeting, customs, menu, then questions */
type Msg = { at: number; me?: boolean; body: React.ReactNode };
const messages = (t: Copy['chat']): Msg[] => [
  { at: 0.2, me: true, body: t.start },
  {
    at: 1.0,
    body: (
      <>
        <b>{t.hello}</b> {t.intro}
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {t.customs.map((c) => (
            <span key={c}>· {c}</span>
          ))}
        </div>
      </>
    ),
  },
  {
    at: 2.4,
    body: (
      <>
        {t.menuQ}
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {t.menu.map((m, i) => (
            <span key={m} style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#ffffff14', borderRadius: 12, padding: '8px 12px' }}>
              <b style={{ color: C.sand }}>{i + 1}</b>
              {m}
            </span>
          ))}
        </div>
      </>
    ),
  },
  { at: 3.6, me: true, body: t.planQ },
  {
    at: 4.3,
    body: (
      <>
        <b>{t.planHead}</b>
        <div style={{ fontSize: 17, opacity: 0.75, marginTop: 2 }}>{t.planSrc}</div>
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {t.plan.map((c) => (
            <span key={c}>· {c}</span>
          ))}
        </div>
        <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 700, background: '#ffffff1f', borderRadius: 999, padding: '5px 12px' }}>
          <span style={{ width: 9, height: 9, borderRadius: 5, background: '#4ADE80' }} />
          {t.liveTag}
        </div>
      </>
    ),
  },
  { at: 8.0, me: true, body: t.q1 },
  { at: 8.8, body: t.a1 },
  { at: 9.9, me: true, body: t.q2 },
  { at: 10.6, body: t.a2 },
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
  const T = useCopy().chat;
  const shown = messages(T).filter((m) => f >= f0(m.at) - 1);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#FBFAF8', display: 'flex', flexDirection: 'column', fontFamily: SANS }}>
      <div style={{ padding: '72px 24px 16px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: `1.5px solid ${C.line}`, background: '#fff' }}>
        <AppDot color="#B8613F" letter="C" size={44} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 22, fontWeight: 700 }}>Claude</span>
          <span style={{ fontSize: 16, color: C.sub }}>{T.header}</span>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 14, padding: '0 22px 16px' }}>
        {shown.map((m) => (
          <Bubble key={m.at} m={m} />
        ))}
      </div>
      <div style={{ margin: '0 20px 40px', padding: '16px 22px', borderRadius: 30, border: `1.5px solid ${C.line}`, background: '#fff', fontSize: 20, color: C.sub }}>
        {T.input}
      </div>
    </div>
  );
};

/** The guest's phone screen, 568 x 1208. */
export const GuestScreen: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, fontFamily: SANS, color: C.text }}>
    <Swap from={0} to={f0(G.login)}>
      <Scan />
    </Swap>
    <Swap from={f0(G.login)} to={f0(G.welcome)}>
      <Sequence from={f0(G.login)} layout="none">
        <Login />
      </Sequence>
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
export const Phone: React.FC<{ children: React.ReactNode; glow?: string }> = ({ children, glow = C.accent }) => {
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
