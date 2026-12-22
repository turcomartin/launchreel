import React from 'react';
import { Sequence, interpolate, useCurrentFrame } from 'remotion';
import { LobbyMark, QR, Sparkle, TiloMark } from './brand';
import { C, SANS, SERIF, easeInOut, sec } from './theme';
import { useCopy } from './copy';
import { Caret, Swap, Tap, clamp, lerp, typed } from './ui';

/* Local times inside the dashboard sequence (seconds from S.admin). */
export const A = { info: 0, style: 8, city: 11.5, live: 16.5, qr: 21.5, end: 25.5 };
const f0 = (t: number) => sec(t);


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
      border: `1.5px solid ${focus ? C.accent : C.line}`,
      boxShadow: focus ? `0 0 0 3px ${C.accent}33` : 'none',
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

const Pill: React.FC<{ kind: 'Done' | 'Check'; children: React.ReactNode; action?: string }> = ({ kind, children, action }) => {
  const t = useCopy();
  return (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 18, lineHeight: 1.4, color: C.text }}>
    <span
      style={{
        flexShrink: 0,
        fontSize: 14,
        fontWeight: 700,
        padding: '4px 10px',
        borderRadius: 999,
        background: kind === 'Done' ? '#DCFCE7' : '#E3EAFF',
        color: kind === 'Done' ? C.ok : C.link,
      }}
    >
      {kind === 'Done' ? t.done : t.check}
    </span>
    <span style={{ flex: 1 }}>{children}</span>
    {action ? <span style={{ fontWeight: 700, color: C.link, flexShrink: 0 }}>{action}</span> : null}
  </div>
  );
};

/* Sidebar, as in the design */
const Side: React.FC<{ active: number; taps: { nav: number; at: number }[] }> = ({ active, taps }) => {
  const t = useCopy();
  return (
  <div style={{ width: 220, flexShrink: 0, background: '#fff', borderRight: `1.5px solid ${C.line}`, padding: '24px 14px', display: 'flex', flexDirection: 'column', gap: 22 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px' }}>
      <LobbyMark size={26} />
      <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>Lobby</span>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, border: `1.5px solid ${C.line}`, borderRadius: 14 }}>
      <TiloMark size={36} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontFamily: SERIF, fontSize: 22, lineHeight: 1.1 }}>Casa Tilo</span>
        <span style={{ fontSize: 13, color: C.sub }}>{t.rooms}</span>
      </div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {t.nav.map((n, i) => (
        <div
          key={n}
          style={{
            position: 'relative',
            padding: '12px 12px',
            borderRadius: 12,
            fontSize: 18,
            fontWeight: i === active ? 650 : 500,
            background: i === active ? C.text : 'transparent',
            color: i === active ? '#fff' : C.text,
          }}
        >
          {n}
          {taps.filter((x) => x.nav === i).map((x) => (
            <Tap key={x.at} at={x.at} x={70} y={24} />
          ))}
        </div>
      ))}
    </div>
    <div style={{ marginTop: 'auto', background: C.bg, borderRadius: 12, padding: 12, fontSize: 14, color: C.sub, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: C.text, fontWeight: 650 }}>
        <span style={{ width: 9, height: 9, borderRadius: 5, background: C.live }} />
        {t.live}
      </span>
      {t.liveNote}
    </div>
  </div>
  );
};

/* 1 · Hotel info: read the website, add own words, Refine with AI */
const Info: React.FC = () => {
  const f = useCurrentFrame();
  const t = useCopy();
  const T = t.info;
  const tSite = f0(0.5);
  const tFound = f0(1.1);
  const tType = f0(2.0);
  const tTap = f0(4.4);
  const reading = f > tSite && f < tFound;
  const found = lerp(f, tFound, tFound + 8);
  const refined = f >= tTap + 8;
  const sweep = lerp(f, tTap, tTap + 18, -30, 130);
  const panel = lerp(f, tTap + 20, tTap + 36);
  // the page scrolls a little so the check panel fits in the window
  const scroll = easeInOut(lerp(f, tTap + 14, tTap + 36)) * 210;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, transform: `translateY(${-scroll}px)` }}>
      <Eyebrow>{T.eyebrow}</Eyebrow>
      <Title>{T.title}</Title>
      <Card style={{ gap: 12 }}>
        <FieldLabel>{T.site}</FieldLabel>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Input style={{ flex: 1, padding: '10px 14px' }}>casatilo.example</Input>
          <div style={{ position: 'relative', minWidth: 150, textAlign: 'center', padding: '11px 18px', borderRadius: 12, background: C.text, color: '#fff', fontSize: 18, fontWeight: 700, transform: `scale(${f > tSite - 4 && f < tSite + 4 ? 0.95 : 1})` }}>
            {reading ? t.liveData.fetching : T.siteBtn}
            <Tap at={tSite} x={70} y={22} />
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', opacity: found }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: C.ok, marginRight: 4 }}>✓ {T.siteRead}</span>
          {T.found.map((x, i) => (
            <span key={x} style={{ fontSize: 15, fontWeight: 600, padding: '5px 12px', borderRadius: 999, background: '#ECFDF3', color: C.ok, opacity: lerp(f, tFound + i * 4, tFound + i * 4 + 8) }}>
              {x}
            </span>
          ))}
        </div>
      </Card>
      <Card style={{ gap: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 750 }}>{T.card}</div>
        <FieldLabel>{T.field}</FieldLabel>
        <div style={{ position: 'relative' }}>
          <Input focus={!refined && f > tType - 6} style={{ minHeight: 200, position: 'relative', overflow: 'hidden', fontSize: 18 }}>
            {refined ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {T.clean.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
            ) : (
              <>
                <span style={{ opacity: found }}>{T.draft}</span>
                {typed(T.typed, f, tType, 46)}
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
                background: `linear-gradient(90deg, transparent, ${C.accent}55, #fff8, transparent)`,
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
              background: C.accent,
              color: '#fff',
              fontSize: 20,
              fontWeight: 700,
              transform: `scale(${f > tTap - 4 && f < tTap + 4 ? 0.95 : 1})`,
              boxShadow: `0 8px 24px ${C.accent}55`,
            }}
          >
            <Sparkle size={22} />
            {T.refine}
            <Tap at={tTap} x={100} y={25} />
          </div>
          <span style={{ fontSize: 16, color: C.sub }}>{T.steps}</span>
        </div>
      </Card>
      <div style={{ opacity: panel, transform: `translateY(${(1 - panel) * 30}px)` }}>
        <Card style={{ gap: 10, padding: 18 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{T.checked}</div>
          <Pill kind="Done">{T.imported}</Pill>
          <Pill kind="Done">{T.fixed}</Pill>
          <Pill kind="Check" action={T.answer}>
            {T.conflict}
          </Pill>
        </Card>
      </div>
    </div>
  );
};

/* 2 · Voice & style */
const Style: React.FC = () => {
  const f = useCurrentFrame();
  const T = useCopy().style;
  const TONES = T.tones;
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
      <Eyebrow>{T.eyebrow}</Eyebrow>
      <Title>{T.title}</Title>
      <Card>
        <FieldLabel>{T.tone}</FieldLabel>
        <div style={{ display: 'flex', gap: 10 }}>
          {TONES.map((t, i) => (
            <Chip key={t.id} on={i === cur.i} tap={picks.slice(1).filter((p) => p.i === i).map((p) => p.at)}>
              {t.id}
            </Chip>
          ))}
        </div>
        <FieldLabel>{T.voiceLabel}</FieldLabel>
        <Input>{T.voice}</Input>
      </Card>
      <Card style={{ background: '#FAFAFB' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{T.sample}</div>
        <div style={{ alignSelf: 'flex-end', background: '#E9EAEE', borderRadius: 20, borderBottomRightRadius: 6, padding: '12px 18px', fontSize: 20 }}>{T.question}</div>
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
          <span>{T.always}</span>
          <span>{T.never}</span>
        </div>
      </Card>
    </div>
  );
};

/* 3 · Neighborhood guide */
const HOODS = ['Baixa', 'Chiado', 'Alfama', 'Mouraria'];
const City: React.FC = () => {
  const f = useCurrentFrame();
  const T = useCopy().city;
  const tPick = f0(0.6);
  const picked = f >= tPick;
  const ready = lerp(f, tPick + 6, tPick + 20);
  const tOff = f0(1.9);
  const off = lerp(f, tOff, tOff + 6);
  const tTip = f0(2.4);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Eyebrow>{T.eyebrow}</Eyebrow>
      <Title>{T.title}</Title>
      <Card>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <FieldLabel>{T.cityLabel}</FieldLabel>
          <Chip on>{T.city}</Chip>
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
          {T.ready}
        </div>
      </Card>
      <Card style={{ gap: 10, opacity: ready, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span style={{ flex: 1, fontSize: 20, fontWeight: 750 }}>{T.dataTitle}</span>
          <span style={{ fontSize: 14, color: C.sub }}>{T.dataNote}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {T.facts.map(([k, v], i) => (
            <div key={k} style={{ background: C.bg, borderRadius: 10, padding: '8px 12px', opacity: lerp(f, tPick + 16 + i * 3, tPick + 26 + i * 3) }}>
              <div style={{ fontSize: 13, color: C.sub, fontWeight: 600 }}>{k}</div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>{v}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card style={{ gap: 4, opacity: ready }}>
        {T.sections.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', padding: '7px 0', borderTop: i ? `1.5px solid ${C.line}` : 'none' }}>
            <span style={{ flex: 1, fontSize: 19, fontWeight: 600, color: i === 3 && off > 0.5 ? C.sub : C.text }}>{s}</span>
            <span style={{ fontSize: 15, color: C.sub, marginRight: 12 }}>{T.show}</span>
            <div style={{ position: 'relative' }}>
              <Toggle on={i === 3 ? 1 - off : 1} />
              {i === 3 ? <Tap at={tOff} x={26} y={15} /> : null}
            </div>
          </div>
        ))}
      </Card>
      <Card style={{ opacity: ready }}>
        <FieldLabel>{T.tipsLabel}</FieldLabel>
        <Input focus={f > tTip && f < f0(3.9)} style={{ minHeight: 30 }}>
          {typed(T.tip, f, tTip, 34)}
          <Caret on={f > tTip - 4 && f < f0(3.9)} />
        </Input>
      </Card>
    </div>
  );
};

/* 4 · Live data: weather, transport, guest data (sample values) */
const Sky: React.FC<{ icon: string }> = ({ icon }) => (
  <svg width={40} height={40} viewBox="0 0 40 40">
    {icon === 'sun' ? (
      <>
        <circle cx={20} cy={20} r={8} fill="#F5B301" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1={20} y1={4} x2={20} y2={9} stroke="#F5B301" strokeWidth={3} strokeLinecap="round" transform={`rotate(${a} 20 20)`} />
        ))}
      </>
    ) : (
      <>
        <path d="M11 27a7 7 0 0 1 1-14 9 9 0 0 1 17 3 6 6 0 0 1 0 11z" fill={icon === 'rain' ? '#8C9AB3' : '#B7BFCC'} />
        {icon === 'rain'
          ? [13, 20, 27].map((x) => <line key={x} x1={x} y1={31} x2={x - 2} y2={37} stroke={C.accent} strokeWidth={2.5} strokeLinecap="round" />)
          : null}
      </>
    )}
  </svg>
);

const Src: React.FC<{ children: React.ReactNode; live?: boolean }> = ({ children, live = true }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: C.sub }}>
    {live ? <span style={{ width: 8, height: 8, borderRadius: 4, background: C.live }} /> : null}
    {children}
  </span>
);

const Shimmer: React.FC<{ h: number }> = ({ h }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ height: h, borderRadius: 10, background: `linear-gradient(90deg, ${C.bg} 0%, #fff 50%, ${C.bg} 100%)`, backgroundSize: '200% 100%', backgroundPosition: `${(-f * 6) % 200}% 0` }} />
  );
};

const Live: React.FC = () => {
  const f = useCurrentFrame();
  const t = useCopy();
  const T = t.liveData;
  const tW = f0(0.8);
  const tL = f0(1.8);
  const tTip = f0(2.6);
  const tG = f0(3.5);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Eyebrow>{T.eyebrow}</Eyebrow>
      <Title>{T.title}</Title>
      <Card style={{ gap: 12, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span style={{ flex: 1, fontSize: 20, fontWeight: 750 }}>{T.weather}</span>
          <Src>{f < tW ? T.fetching : T.weatherSrc}</Src>
        </div>
        {f < tW ? (
          <Shimmer h={96} />
        ) : (
          <div style={{ display: 'flex', gap: 10 }}>
            {T.days.map((d, i) => {
              const p = lerp(f, tW + i * 4, tW + i * 4 + 10);
              return (
                <div key={d.day} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: i === 1 ? '#E3EAFF' : C.bg, borderRadius: 12, padding: '10px 12px', opacity: p, transform: `translateY(${(1 - p) * 12}px)` }}>
                  <Sky icon={d.icon} />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 14, color: C.sub, fontWeight: 600 }}>{d.day}</span>
                    <span style={{ fontSize: 24, fontWeight: 800 }}>{d.temp}</span>
                    <span style={{ fontSize: 13, color: C.sub, lineHeight: 1.2 }}>{d.sky}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      <Card style={{ gap: 8, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span style={{ flex: 1, fontSize: 20, fontWeight: 750 }}>{T.transport}</span>
          <Src>{f < tL ? T.fetching : T.transportSrc}</Src>
        </div>
        {f < tL ? (
          <Shimmer h={110} />
        ) : (
          T.lines.map((l, i) => (
            <div key={l.name} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, padding: '5px 0', opacity: lerp(f, tL + i * 4, tL + i * 4 + 8) }}>
              <span style={{ width: 12, height: 12, borderRadius: 6, background: l.ok ? C.live : '#F59E0B' }} />
              <span style={{ flex: 1, fontWeight: 650 }}>{l.name}</span>
              <span style={{ color: l.ok ? C.sub : '#B45309', fontWeight: l.ok ? 500 : 700 }}>{l.state}</span>
            </div>
          ))
        )}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 4, opacity: lerp(f, tTip - 8, tTip) }}>
          <span style={{ fontSize: 14, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: C.text, color: '#fff', flexShrink: 0 }}>{T.tipLabel}</span>
          <Input focus={f > tTip && f < tTip + sec(1.6)} style={{ flex: 1, fontSize: 17, padding: '8px 12px' }}>
            {typed(T.tip, f, tTip, 40)}
            <Caret on={f > tTip - 4 && f < tTip + sec(1.6)} />
          </Input>
        </div>
      </Card>
      <Card style={{ gap: 8, padding: 18, opacity: lerp(f, tG, tG + 10) }}>
        <div style={{ display: 'flex', alignItems: 'baseline' }}>
          <span style={{ flex: 1, fontSize: 20, fontWeight: 750 }}>{T.guest}</span>
          <Src live={false}>{T.guestSrc}</Src>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, background: C.bg, borderRadius: 12, padding: '10px 14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: C.sub }}>{T.codeLabel}</span>
            <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.08em' }}>{t.login.codeVal}</span>
            <span style={{ fontSize: 13, color: C.sub }}>{T.codeWhere}</span>
          </div>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.link }}>{T.newCode}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {t.login.stay.map((x) => (
            <span key={x} style={{ fontSize: 15, fontWeight: 650, padding: '5px 12px', borderRadius: 999, background: C.bg }}>{x}</span>
          ))}
        </div>
        <div style={{ fontSize: 15, color: C.sub, lineHeight: 1.35 }}>{T.guestNote}</div>
      </Card>
      <div style={{ fontSize: 14, color: C.sub }}>{T.sample}</div>
    </div>
  );
};

/* 5 · QR, print card, scans */
const SCANS = [128, 46, 31]; // example numbers
const QRPage: React.FC = () => {
  const f = useCurrentFrame();
  const T = useCopy().qr;
  const SPOTS = T.spots.map((name, i) => ({ name, n: SCANS[i] }));
  const card = lerp(f, 6, 28);
  const count = lerp(f, f0(1.2), f0(3.2), 0, 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Eyebrow>{T.eyebrow}</Eyebrow>
      <Title>{T.title}</Title>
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
            <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: T.cardA.length > 18 ? 22 : 28, color: C.green, textAlign: 'center', lineHeight: 1.05 }}>
              {T.cardA}
              <br />
              {T.cardB}
            </div>
            <QR size={150} />
            <div style={{ fontSize: 14, color: C.sub, textAlign: 'center', lineHeight: 1.35 }}>
              {T.cardNote}
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: 15, color: C.sub, textAlign: 'center' }}>{T.format}</div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card style={{ gap: 10 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.sub, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{T.scans}</div>
            {SPOTS.map((sp) => (
              <div key={sp.name} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', fontSize: 18 }}>
                  <span style={{ flex: 1, fontWeight: 600 }}>{sp.name}</span>
                  <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{Math.round(sp.n * count)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: C.bg }}>
                  <div style={{ height: 8, borderRadius: 4, width: `${(sp.n / 128) * 100 * count}%`, background: C.accent }} />
                </div>
              </div>
            ))}
          </Card>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, textAlign: 'center', padding: '12px 0', borderRadius: 12, border: `1.5px solid ${C.line}`, background: '#fff', fontSize: 18, fontWeight: 650 }}>PNG</div>
            <div style={{ flex: 1, textAlign: 'center', padding: '12px 0', borderRadius: 12, border: `1.5px solid ${C.line}`, background: '#fff', fontSize: 18, fontWeight: 650 }}>SVG</div>
          </div>
          <div style={{ textAlign: 'center', padding: '14px 0', borderRadius: 12, background: C.text, color: '#fff', fontSize: 18, fontWeight: 700 }}>{T.pdf}</div>
          <div style={{ fontSize: 14, color: C.sub }}>{T.example}</div>
        </div>
      </div>
    </div>
  );
};

const PAGES: { t: number; to: number; nav: number; C: React.FC }[] = [
  { t: A.info, to: A.style, nav: 0, C: Info },
  { t: A.style, to: A.city, nav: 1, C: Style },
  { t: A.city, to: A.live, nav: 2, C: City },
  { t: A.live, to: A.qr, nav: 3, C: Live },
  { t: A.qr, to: A.end + 1, nav: 4, C: QRPage },
];

/** The dashboard window, 900 x 920. Pages swap inside; the sidebar follows. */
export const Dashboard: React.FC = () => {
  const f = useCurrentFrame();
  // the owner taps the sidebar a moment before each page opens
  const TAP_LEAD = 6;
  const taps = PAGES.slice(1).map((p) => ({ nav: p.nav, at: f0(p.t) - TAP_LEAD }));
  const nav = PAGES.filter((p) => f >= f0(p.t) - TAP_LEAD).slice(-1)[0]?.nav ?? 0;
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
        boxShadow: `0 0 0 1.5px #ffffff22, 0 60px 140px #000, 0 0 160px ${C.accent}33`,
      }}
    >
      <div style={{ height: 44, background: '#E9EAEE', display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px', flexShrink: 0 }}>
        {['#C9CBD2', '#C9CBD2', '#C9CBD2'].map((c, i) => (
          <span key={i} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />
        ))}
        <span style={{ marginLeft: 16, fontSize: 15, color: C.sub, background: '#fff', borderRadius: 8, padding: '4px 14px' }}>lobby.example/dashboard</span>
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <Side active={nav} taps={taps} />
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
