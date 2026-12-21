import React from 'react';
import { Sequence, interpolate, useCurrentFrame } from 'remotion';
import { LobbyMark, QR, Sparkle, TiloMark } from './brand';
import { C, SANS, SERIF, sec } from './theme';
import { Caret, Swap, Tap, clamp, lerp, typed } from './ui';

/* Local times inside the dashboard sequence (seconds from S.admin). */
export const A = { info: 0, style: 6.5, city: 10, qr: 14, end: 18 };
const f0 = (t: number) => sec(t);

const NAV = ['Hotel info', 'Voice & style', 'Neighborhood', 'QR code', 'Print card'];

const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ background: C.card, border: `1.5px solid ${C.line}`, borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, ...style }}>
    {children}
  </div>
);

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.link }}>{children}</div>
);
const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 36, lineHeight: 1.06, fontWeight: 800, letterSpacing: '-0.035em', color: C.text }}>{children}</div>
);
const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 16, fontWeight: 600, color: C.sub }}>{children}</div>
);
const Input: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; focus?: boolean }> = ({ children, style, focus }) => (
  <div
    style={{
      fontSize: 20,
      lineHeight: 1.4,
      color: C.text,
      background: '#fff',
      border: `1.5px solid ${focus ? C.orange : C.line}`,
      boxShadow: focus ? `0 0 0 3px ${C.orange}33` : 'none',
      borderRadius: 12,
      padding: '12px 14px',
      ...style,
    }}
  >
    {children}
  </div>
);

const Toggle: React.FC<{ on: number }> = ({ on }) => (
  <div style={{ width: 52, height: 30, borderRadius: 15, background: interpolate(on, [0, 1], [0, 1]) > 0.5 ? C.ok : '#C9CBD2', position: 'relative', flexShrink: 0 }}>
    <div style={{ position: 'absolute', top: 3, left: 3 + on * 22, width: 24, height: 24, borderRadius: 12, background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.3)' }} />
  </div>
);

const Chip: React.FC<{ on: boolean; children: React.ReactNode; tap?: number[] }> = ({ on, children, tap = [] }) => (
  <div
    style={{
      position: 'relative',
      padding: '10px 18px',
      borderRadius: 999,
      fontSize: 19,
      fontWeight: 600,
      background: on ? C.text : '#fff',
      color: on ? '#fff' : C.text,
      border: `1.5px solid ${on ? C.text : C.line}`,
    }}
  >
    {children}
    {tap.map((t) => (
      <Tap key={t} at={t} x={40} y={22} />
    ))}
  </div>
);

const Pill: React.FC<{ kind: 'Done' | 'Check'; children: React.ReactNode; action?: string }> = ({ kind, children, action }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 18, lineHeight: 1.4, color: C.text }}>
    <span
      style={{
        flexShrink: 0,
        fontSize: 14,
        fontWeight: 700,
        padding: '4px 10px',
        borderRadius: 999,
        background: kind === 'Done' ? '#DCFCE7' : '#FFEDD5',
        color: kind === 'Done' ? C.ok : C.link,
      }}
    >
      {kind}
    </span>
    <span style={{ flex: 1 }}>{children}</span>
    {action ? <span style={{ fontWeight: 700, color: C.link, flexShrink: 0 }}>{action}</span> : null}
  </div>
);

/* Sidebar, as in the design */
const Side: React.FC<{ active: number }> = ({ active }) => (
  <div style={{ width: 220, flexShrink: 0, background: '#fff', borderRight: `1.5px solid ${C.line}`, padding: '24px 14px', display: 'flex', flexDirection: 'column', gap: 22 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px' }}>
      <LobbyMark size={26} />
      <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>Lobby</span>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, border: `1.5px solid ${C.line}`, borderRadius: 14 }}>
      <TiloMark size={36} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontFamily: SERIF, fontSize: 22, lineHeight: 1.1 }}>Casa Tilo</span>
        <span style={{ fontSize: 13, color: C.sub }}>12 rooms · Baixa</span>
      </div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {NAV.map((n, i) => (
        <div
          key={n}
          style={{
            padding: '12px 12px',
            borderRadius: 12,
            fontSize: 18,
            fontWeight: i === active ? 650 : 500,
            background: i === active ? C.text : 'transparent',
            color: i === active ? '#fff' : C.text,
          }}
        >
          {n}
        </div>
      ))}
    </div>
    <div style={{ marginTop: 'auto', background: C.bg, borderRadius: 12, padding: 12, fontSize: 14, color: C.sub, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: C.text, fontWeight: 650 }}>
        <span style={{ width: 9, height: 9, borderRadius: 5, background: C.live }} />
        Live
      </span>
      Guests see your latest version.
    </div>
  </div>
);

/* 1 · Hotel info + Refine with AI */
// The draft is already there; the hotel types the last line.
const DRAFT = '12 rooms in an 1890 townhouse, lift to all floors. breakfast 7.30-10.30 in the courtyard, incl. vegan/GF if u ask the nite before. ';
const TYPED = 'rooftop terrace open til 22h. laundry same day if in b4 10';
const CLEAN = [
  '12 rooms in an 1890 townhouse, with a lift to every floor.',
  'Breakfast: 7:30–10:30 in the courtyard, included. Vegan and gluten-free on request the night before.',
  'Rooftop terrace: open until 22:00.',
  'Laundry: same day if it is in by 10:00.',
];
const Info: React.FC = () => {
  const f = useCurrentFrame();
  const tType = f0(0.6);
  const tTap = f0(2.6);
  const refined = f >= tTap + 8;
  const sweep = lerp(f, tTap, tTap + 18, -30, 130);
  const panel = lerp(f, tTap + 20, tTap + 36);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Eyebrow>Hotel info</Eyebrow>
      <Title>What your guests can ask about</Title>
      <Card>
        <div style={{ fontSize: 22, fontWeight: 750 }}>About the hotel</div>
        <FieldLabel>Rooms, facilities and services, in your own words</FieldLabel>
        <div style={{ position: 'relative' }}>
          <Input focus={!refined} style={{ minHeight: 210, position: 'relative', overflow: 'hidden' }}>
            {refined ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {CLEAN.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
            ) : (
              <>
                {DRAFT + typed(TYPED, f, tType, 34)}
                <Caret on={f > tType - 6} />
              </>
            )}
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${sweep}%`,
                width: '30%',
                background: `linear-gradient(90deg, transparent, ${C.orange}55, #fff8, transparent)`,
                opacity: f > tTap && f < tTap + 20 ? 1 : 0,
              }}
            />
          </Input>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '13px 22px',
              borderRadius: 999,
              background: C.orange,
              color: '#fff',
              fontSize: 20,
              fontWeight: 700,
              transform: `scale(${f > tTap - 4 && f < tTap + 4 ? 0.95 : 1})`,
              boxShadow: `0 8px 24px ${C.orange}55`,
            }}
          >
            <Sparkle size={22} />
            Refine with AI
            <Tap at={tTap} x={100} y={25} />
          </div>
          <span style={{ fontSize: 16, color: C.sub }}>1 Write · 2 Refine · 3 Publish</span>
        </div>
      </Card>
      <div style={{ opacity: panel, transform: `translateY(${(1 - panel) * 30}px)` }}>
        <Card style={{ gap: 14 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Checked 18 answers</div>
          <Pill kind="Done">Fixed 3 typos and wrote out the short forms.</Pill>
          <Pill kind="Check" action="Add">
            Guests often ask about parking, and it is not here yet.
          </Pill>
        </Card>
      </div>
    </div>
  );
};

/* 2 · Voice & style */
const TONES = [
  { id: 'Warm', reply: 'Of course! Breakfast is in the courtyard from 7:30 to 10:30. If you sleep in, tell reception the night before and we will keep a tray for you.' },
  { id: 'Crisp', reply: 'Breakfast: 7:30–10:30, courtyard. Want a late tray? Ask reception the night before.' },
  { id: 'Formal', reply: 'Good morning. Breakfast is served in the courtyard from 7:30 until 10:30.' },
  { id: 'Playful', reply: 'Coffee is on from 7:30 to 10:30 in the courtyard. Night owl? Tell reception before bed and a tray will wait for you.' },
];
const Style: React.FC = () => {
  const f = useCurrentFrame();
  // pick Crisp, then Playful, then back to Warm (local to this page)
  const picks = [
    { at: 0, i: 0 },
    { at: f0(0.9), i: 1 },
    { at: f0(1.9), i: 3 },
    { at: f0(2.8), i: 0 },
  ];
  const cur = picks.filter((p) => f >= p.at).slice(-1)[0];
  const since = f - cur.at;
  const fade = interpolate(since, [0, 8], [0, 1], clamp);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Eyebrow>Voice & style</Eyebrow>
      <Title>Sound like Casa Tilo, not like a chatbot</Title>
      <Card>
        <FieldLabel>Tone</FieldLabel>
        <div style={{ display: 'flex', gap: 10 }}>
          {TONES.map((t, i) => (
            <Chip key={t.id} on={i === cur.i} tap={picks.slice(1).filter((p) => p.i === i).map((p) => p.at)}>
              {t.id}
            </Chip>
          ))}
        </div>
        <FieldLabel>Describe your voice in a sentence</FieldLabel>
        <Input>Like a friend who lives in town and knows the good places. Short, kind, never salesy.</Input>
      </Card>
      <Card style={{ background: '#FAFAFB' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Live sample</div>
        <div style={{ alignSelf: 'flex-end', background: '#E9EAEE', borderRadius: 20, borderBottomRightRadius: 6, padding: '12px 18px', fontSize: 20 }}>What time is breakfast?</div>
        <div
          style={{
            alignSelf: 'flex-start',
            maxWidth: 520,
            background: C.green,
            color: '#fff',
            borderRadius: 20,
            borderBottomLeftRadius: 6,
            padding: '14px 18px',
            fontSize: 20,
            lineHeight: 1.4,
            minHeight: 120,
            opacity: fade,
            filter: `blur(${(1 - fade) * 6}px)`,
          }}
        >
          {TONES[cur.i].reply}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 16, color: C.sub }}>
          <span>Always: answer in the guest’s language.</span>
          <span>Never: use emoji.</span>
        </div>
      </Card>
    </div>
  );
};

/* 3 · Neighborhood guide */
const HOODS = ['Baixa', 'Chiado', 'Alfama', 'Mouraria'];
const SECTIONS = ['Getting around', 'Official visitor info', 'Local customs', 'Good to know'];
const TIP = 'Sunset from the miradouro, 10 min uphill.';
const City: React.FC = () => {
  const f = useCurrentFrame();
  const tPick = f0(0.6);
  const picked = f >= tPick;
  const ready = lerp(f, tPick + 6, tPick + 20);
  const tOff = f0(1.9);
  const off = lerp(f, tOff, tOff + 6);
  const tTip = f0(2.4);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Eyebrow>Neighborhood · guest perk</Eyebrow>
      <Title>Your neighborhood, the way you would tell a friend</Title>
      <Card>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <FieldLabel>City</FieldLabel>
          <Chip on>Lisbon</Chip>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {HOODS.map((h, i) => (
            <Chip key={h} on={picked && i === 0} tap={i === 0 ? [tPick] : []}>
              {h}
            </Chip>
          ))}
        </div>
        <div
          style={{
            opacity: ready,
            background: '#ECFDF3',
            color: C.ok,
            borderRadius: 12,
            padding: '10px 14px',
            fontSize: 18,
            fontWeight: 600,
          }}
        >
          A shared guide for Baixa is ready.
        </div>
      </Card>
      <Card style={{ gap: 4, opacity: ready }}>
        {SECTIONS.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', padding: '10px 0', borderTop: i ? `1.5px solid ${C.line}` : 'none' }}>
            <span style={{ flex: 1, fontSize: 20, fontWeight: 600, color: i === 3 && off > 0.5 ? C.sub : C.text }}>{s}</span>
            <span style={{ fontSize: 15, color: C.sub, marginRight: 12 }}>Show to my guests</span>
            <div style={{ position: 'relative' }}>
              <Toggle on={i === 3 ? 1 - off : 1} />
              {i === 3 ? <Tap at={tOff} x={26} y={15} /> : null}
            </div>
          </div>
        ))}
      </Card>
      <Card style={{ opacity: ready }}>
        <FieldLabel>Your own tips</FieldLabel>
        <Input focus={f > tTip && f < f0(3.9)} style={{ minHeight: 30 }}>
          {typed(TIP, f, tTip, 34)}
          <Caret on={f > tTip - 4 && f < f0(3.9)} />
        </Input>
      </Card>
    </div>
  );
};

/* 4 · QR, print card, scans */
const SPOTS = [
  { name: 'Rooms', n: 128 },
  { name: 'Reception', n: 46 },
  { name: 'Breakfast room', n: 31 },
];
const QRPage: React.FC = () => {
  const f = useCurrentFrame();
  const card = lerp(f, 6, 28);
  const count = lerp(f, f0(1.2), f0(3.2), 0, 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Eyebrow>QR code · Print card</Eyebrow>
      <Title>One code. Every AI app.</Title>
      <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
        <div style={{ perspective: 900 }}>
          <div
            style={{
              width: 250,
              background: '#fff',
              borderRadius: 6,
              padding: '26px 22px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              boxShadow: '0 24px 50px rgba(0,0,0,0.18)',
              border: `1.5px solid ${C.line}`,
              transform: `rotateY(${(1 - card) * -50}deg) translateY(${(1 - card) * 40}px)`,
              opacity: card,
            }}
          >
            <TiloMark size={44} />
            <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 28, color: C.green, textAlign: 'center', lineHeight: 1.05 }}>
              Ask us anything,
              <br />
              any hour.
            </div>
            <QR size={150} />
            <div style={{ fontSize: 14, color: C.sub, textAlign: 'center', lineHeight: 1.35 }}>
              Scan with your phone camera. Works with ChatGPT, Claude or Gemini.
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: 15, color: C.sub, textAlign: 'center' }}>Table tent · A6 · 3 mm bleed</div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ gap: 10 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Scans this week</div>
            {SPOTS.map((sp) => (
              <div key={sp.name} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', fontSize: 18 }}>
                  <span style={{ flex: 1, fontWeight: 600 }}>{sp.name}</span>
                  <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{Math.round(sp.n * count)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: C.bg }}>
                  <div style={{ height: 8, borderRadius: 4, width: `${(sp.n / 128) * 100 * count}%`, background: C.orange }} />
                </div>
              </div>
            ))}
          </Card>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, textAlign: 'center', padding: '12px 0', borderRadius: 12, border: `1.5px solid ${C.line}`, background: '#fff', fontSize: 18, fontWeight: 650 }}>PNG</div>
            <div style={{ flex: 1, textAlign: 'center', padding: '12px 0', borderRadius: 12, border: `1.5px solid ${C.line}`, background: '#fff', fontSize: 18, fontWeight: 650 }}>SVG</div>
          </div>
          <div style={{ textAlign: 'center', padding: '14px 0', borderRadius: 12, background: C.text, color: '#fff', fontSize: 18, fontWeight: 700 }}>Download print PDF</div>
          <div style={{ fontSize: 14, color: C.sub }}>Example numbers for a made-up hotel.</div>
        </div>
      </div>
    </div>
  );
};

const PAGES: { t: number; to: number; nav: number; C: React.FC }[] = [
  { t: A.info, to: A.style, nav: 0, C: Info },
  { t: A.style, to: A.city, nav: 1, C: Style },
  { t: A.city, to: A.qr, nav: 2, C: City },
  { t: A.qr, to: A.end + 1, nav: 3, C: QRPage },
];

/** The dashboard window, 900 x 920. Pages swap inside; the sidebar follows. */
export const Dashboard: React.FC = () => {
  const f = useCurrentFrame();
  const nav = PAGES.filter((p) => f >= f0(p.t)).slice(-1)[0]?.nav ?? 0;
  return (
    <div
      style={{
        width: 900,
        height: 920,
        borderRadius: 26,
        overflow: 'hidden',
        background: C.bg,
        fontFamily: SANS,
        color: C.text,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: `0 0 0 1.5px #ffffff22, 0 60px 140px #000, 0 0 160px ${C.orange}33`,
      }}
    >
      <div style={{ height: 44, background: '#E9EAEE', display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px', flexShrink: 0 }}>
        {['#C9CBD2', '#C9CBD2', '#C9CBD2'].map((c, i) => (
          <span key={i} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />
        ))}
        <span style={{ marginLeft: 16, fontSize: 15, color: C.sub, background: '#fff', borderRadius: 8, padding: '4px 14px' }}>lobby.example/dashboard</span>
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <Side active={nav} />
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          {PAGES.map((p) => (
            <Swap key={p.t} from={f0(p.t)} to={f0(p.to)} style={{ padding: 28 }}>
              <SeqShift at={f0(p.t)}>
                <p.C />
              </SeqShift>
            </Swap>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Gives a child its own local frame (like a Sequence, but inside a positioned box). */
const SeqShift: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
  <Sequence from={at} layout="none">
    {children}
  </Sequence>
);
