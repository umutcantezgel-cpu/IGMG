import type { CSSProperties, ReactNode } from 'react';
import { encode } from 'uqr';
import { Fliese } from '@/components/website/ornament/Fliese';
import { type Angaben, FORMATE, GLASUREN, groesse, tagUndMonat } from '@/lib/aushang/angaben';
import { kachel, stern } from '@/lib/ornament/geometrie';

const farbe = (name: string) => `var(--color-${name})`;
const INNEN = 0.7654;

/**
 * Ein Blatt der Aushang-Werkstatt: dieselbe Gestaltung für die Vorschau und den Druck im Browser und für das PNG aus der
 * Bildroute (Satori). Darum nur Flexbox, feste Stile und keine Klassen; alle Maße laufen durch `m` (im Browser Anteile der
 * Blattbreite, in der Route Pixel), Farben sind Tokens, die die Route durch ihre Spiegel ersetzt.
 */
export function Blatt({
  a,
  m,
  schrift,
  symbol,
  adresse,
}: {
  a: Angaben;
  m: (px: number) => number | string;
  schrift: { titel: string; text: string };
  symbol: string;
  /** Adresse der Website ohne Schrägstrich am Ende */
  adresse: string;
}) {
  const { breite: B, hoehe: H } = FORMATE[a.format];
  const g = GLASUREN[a.glasur];
  const tag = tagUndMonat(a.datum, a.sprache);
  const story = a.format === 'story';
  const mitte = a.vorlage === 'bogen';
  const grund = mitte ? farbe('papier') : farbe(g.grund);
  const text = mitte ? farbe('tinte') : farbe(g.schrift);
  const akzent = mitte ? farbe(['gold', 'himmel'].includes(a.glasur) ? 'gruen-700' : g.grund) : farbe(g.akzent);

  const kasten = (x: number, y: number, b: number, h: number): CSSProperties => ({
    position: 'absolute',
    left: m(x),
    top: m(y),
    width: m(b),
    height: m(h),
  });
  const bild = (x: number, y: number, b: number, h: number, kinder: ReactNode) => (
    <div style={{ ...kasten(x, y, b, h), display: 'flex' }}>
      <svg viewBox={`0 0 ${b} ${h}`} width={m(b)} height={m(h)} aria-hidden="true" style={{ width: m(b), height: m(h) }}>
        {kinder}
      </svg>
    </div>
  );
  const fliese = (x: number, y: number, b: number, h: number) => (
    <div style={{ ...kasten(x, y, b, h), display: 'flex', overflow: 'hidden' }}>
      <BlattFliese kennung={a.kennung} ton={g.fliese} breite={b} hoehe={h} m={m} />
    </div>
  );
  const zeile = (inhalt: string, groesseZeile: number, stil: CSSProperties = {}) =>
    inhalt ? (
      <div
        style={{
          display: 'flex',
          justifyContent: mitte ? 'center' : 'flex-start',
          textAlign: mitte ? 'center' : 'left',
          fontFamily: schrift.text,
          fontWeight: 700,
          fontSize: m(groesseZeile),
          lineHeight: 1.25,
          ...stil,
        }}
      >
        {inhalt}
      </div>
    ) : null;
  const titelstil: CSSProperties = { fontFamily: schrift.titel, fontWeight: 800, letterSpacing: '-0.01em' };

  // Maße je Vorlage: Textfläche (x, y, b, h) und die größten Titelstufen
  const flaeche =
    a.vorlage === 'bogen'
      ? { x: 170, y: story ? 420 : 260, b: 740, h: H - (story ? 420 + 300 : 260 + 130) }
      : a.vorlage === 'ziffer'
        ? { x: 72, y: story ? 250 : 84, b: 936, h: H - (story ? 250 + 260 : 84 + 72) }
        : {
            x: 72,
            y: story ? 900 : a.format === 'aushang' ? 640 : 520,
            b: 936,
            h: H - (story ? 900 + 250 : (a.format === 'aushang' ? 640 : 520) + 68),
          };
  const titelgroesse = groesse(
    a.titel,
    flaeche.b,
    a.zweit ? 2 : 3,
    a.vorlage === 'ziffer' ? [148, 128, 112, 96, 84, 72, 60, 50, 42] : [116, 104, 92, 80, 70, 60, 50, 42],
  );
  const zweitgroesse = Math.min(titelgroesse * 0.6, groesse(a.zweit, flaeche.b, 2, [56, 48, 40, 34]));

  const titel = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: mitte ? 'center' : 'flex-start' }}>
      <div style={{ ...titelstil, display: 'flex', textAlign: mitte ? 'center' : 'left', fontSize: m(titelgroesse), lineHeight: 1.08 }}>
        {a.titel}
      </div>
      {a.zweit ? (
        <div
          style={{
            ...titelstil,
            display: 'flex',
            marginTop: m(14),
            textAlign: mitte ? 'center' : 'left',
            fontSize: m(zweitgroesse),
            lineHeight: 1.15,
            color: akzent,
          }}
        >
          {a.zweit}
        </div>
      ) : null}
    </div>
  );
  const tagzeile = a.tagzeile || tag?.wochentag || '';
  const wannUndWo = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: mitte ? 'center' : 'flex-start' }}>
      {zeile(a.ort, 42)}
      {zeile(a.zusatz, 35, { marginTop: m(8), fontWeight: 400 })}
    </div>
  );
  const absender = (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {/* Satori zeichnet nur <img> */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={symbol} alt="" width={m(68)} height={m(68)} style={{ width: m(68), height: m(68) }} />
      <div style={{ display: 'flex', flexDirection: 'column', marginLeft: m(18) }}>
        <div style={{ ...titelstil, display: 'flex', fontSize: m(36), lineHeight: 1.15 }}>IGMG Wetzlar</div>
        <div style={{ display: 'flex', fontFamily: schrift.text, fontWeight: 400, fontSize: m(29), lineHeight: 1.25 }}>
          {adresse.replace(/^https?:\/\//, '')}
        </div>
      </div>
    </div>
  );
  const qr = a.pfad ? <Qr text={`${adresse}${a.pfad}`} seite={mitte ? 150 : 176} m={m} /> : null;

  // Mit Tag: große Zahl, daneben Monat, Wochentag und Zeit. Ohne Tag trägt die Zeile zum Tag („Jeden Samstag“) die Größe.
  const datumsblock = (ziffer: number, klein: number) =>
    tag ? (
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div
          style={{
            ...titelstil,
            display: 'flex',
            flexShrink: 0,
            fontSize: m(ziffer),
            lineHeight: 0.86,
            letterSpacing: '-0.02em',
            color: akzent,
          }}
        >
          {tag.tag}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginLeft: m(36) }}>
          <div style={{ ...titelstil, display: 'flex', fontSize: m(klein * 1.5), lineHeight: 1.1 }}>{tag.monat}</div>
          {zeile(tagzeile, klein)}
          {zeile(a.zeit, klein)}
        </div>
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {tagzeile ? (
          <div
            style={{
              ...titelstil,
              display: 'flex',
              fontSize: m(groesse(tagzeile, flaeche.b, 1, a.vorlage === 'ziffer' ? [130, 112, 96, 80, 64, 50] : [84, 72, 60, 48])),
              lineHeight: 1.1,
              color: akzent,
            }}
          >
            {tagzeile}
          </div>
        ) : null}
        {zeile(a.zeit, a.vorlage === 'ziffer' ? 64 : 52, { marginTop: m(6) })}
      </div>
    );

  return (
    <div
      lang={a.sprache}
      style={{
        position: 'relative',
        display: 'flex',
        width: m(B),
        height: m(H),
        overflow: 'hidden',
        backgroundColor: mitte ? farbe(g.grund) : grund,
        color: text,
      }}
    >
      {a.vorlage === 'kante' ? (
        <>
          {fliese(0, 0, B, flaeche.y - 40)}
          {bild(
            0,
            flaeche.y - 160,
            B,
            122,
            <>
              <path d={Array.from({ length: 10 }, (_, i) => zacke(i * 120 + 0, 60)).join('')} fill={grund} />
              <rect y={60} width={B} height={62} fill={grund} />
            </>,
          )}
        </>
      ) : null}
      {a.vorlage === 'bogen' ? (
        <>
          {fliese(0, 0, B, H)}
          {bild(
            0,
            0,
            B,
            H,
            <>
              <path d={bogen(76, story ? 200 : 60, B - 152, H - (story ? 440 : 132))} fill={farbe('gold')} />
              <path d={bogen(90, story ? 218 : 78, B - 180, H - (story ? 472 : 164))} fill={grund} />
            </>,
          )}
        </>
      ) : null}
      {a.vorlage === 'ziffer' ? bild(0, 0, B, H, <Netz breite={B} hoehe={H} strich={akzent} />) : null}

      <div
        style={{
          ...kasten(flaeche.x, flaeche.y, flaeche.b, flaeche.h),
          display: 'flex',
          flexDirection: 'column',
          alignItems: mitte ? 'center' : 'stretch',
          justifyContent: 'space-between',
        }}
      >
        {a.vorlage === 'ziffer' ? titel : null}
        {a.vorlage === 'bogen' ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {tag ? zeile([tagzeile, a.zeit].filter(Boolean).join(' · '), 38) : null}
            {tag ? null : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: m(70) }}>
                <div
                  style={{
                    ...titelstil,
                    display: 'flex',
                    fontSize: m(groesse(tagzeile, 680, 1, [72, 60, 50, 42])),
                    lineHeight: 1.1,
                    color: akzent,
                  }}
                >
                  {tagzeile}
                </div>
                {zeile(a.zeit, 46, { marginTop: m(6) })}
              </div>
            )}
            {tag ? (
              <div
                style={{
                  ...titelstil,
                  display: 'flex',
                  marginTop: m(18),
                  fontSize: m(story ? 280 : 230),
                  lineHeight: 0.9,
                  letterSpacing: '-0.03em',
                  color: akzent,
                }}
              >
                {tag.tag}
              </div>
            ) : null}
            {tag ? <div style={{ ...titelstil, display: 'flex', fontSize: m(56), lineHeight: 1.15 }}>{tag.monat}</div> : null}
          </div>
        ) : null}
        {a.vorlage === 'kante' ? datumsblock(a.format === 'beitrag' ? 210 : 240, a.format === 'beitrag' ? 38 : 44) : null}
        {a.vorlage === 'ziffer' ? null : titel}
        {a.vorlage === 'ziffer' ? datumsblock(a.format === 'beitrag' ? 320 : 360, a.format === 'beitrag' ? 42 : 46) : null}
        {a.vorlage === 'bogen' ? (
          <>
            {wannUndWo}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {qr}
              <div style={{ display: 'flex', marginLeft: qr ? m(28) : 0 }}>{absender}</div>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', maxWidth: m(qr ? 720 : 936) }}>
              {wannUndWo}
              <div style={{ display: 'flex', marginTop: m(34) }}>{absender}</div>
            </div>
            {qr}
          </div>
        )}
      </div>
    </div>
  );
}

/** Stern der Zinnenkante, Mitte auf der Grenze zwischen Fliese und Glasur */
function zacke(x: number, y: number): string {
  // Nur der erste Punkt ist absolut, alle weiteren sind relativ dazu
  return stern(8, 60.5, 60.5 * INNEN).replace(
    /^M(-?[\d.]+) ?(-?[\d.]+)/,
    (_, a: string, b: string) => `M${Number(a) + x} ${Number(b) + y}`,
  );
}

/** Spitzbogen der Website (`bogenform`), auf Breite und Höhe gestreckt; die Schultern behalten ihre Form */
function bogen(x: number, y: number, b: number, h: number): string {
  const p = (px: number, py: number) => `${(x + (px / 100) * b).toFixed(1)} ${(y + (py / 100) * b).toFixed(1)}`;
  const unten = y + h;
  return `M${x} ${unten}L${p(0, 46)}C${p(0, 30)} ${p(13, 19)} ${p(29, 13.5)}C${p(40, 9.7)} ${p(47, 6)} ${p(50, 0)}C${p(53, 6)} ${p(60, 9.7)} ${p(71, 13.5)}C${p(87, 19)} ${p(100, 30)} ${p(100, 46)}L${x + b} ${unten}Z`;
}

/** Liniennetz über das ganze Blatt */
function Netz({ breite, hoehe, strich }: { breite: number; hoehe: number; strich: string }) {
  const k = kachel('zwoelf34', 420);
  return (
    <>
      <defs>
        <pattern id="aushang-netz" width={k.breite} height={k.hoehe} patternUnits="userSpaceOnUse">
          <path d={k.linien} fill="none" stroke={strich} strokeWidth={2.5} strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width={breite} height={hoehe} fill="url(#aushang-netz)" opacity={0.28} />
    </>
  );
}

/** Fliese mit Maßen aus `m`; als Aufruf statt als Element, damit Satori ein fertiges SVG bekommt */
function BlattFliese({
  kennung,
  ton,
  breite,
  hoehe,
  m,
}: {
  kennung: string;
  ton: (typeof GLASUREN)[keyof typeof GLASUREN]['fliese'];
  breite: number;
  hoehe: number;
  m: (px: number) => number | string;
}) {
  const hoch = breite / hoehe < 4 / 3;
  const svg = Fliese({ kennung, ton, ausschnitt: hoch ? (300 * breite) / hoehe : undefined });
  return { ...svg, props: { ...svg.props, width: m(breite), height: m(hoehe), style: { width: m(breite), height: m(hoehe) } } };
}

function Qr({ text, seite, m }: { text: string; seite: number; m: (px: number) => number | string }) {
  const { data, size } = encode(text, { ecc: 'M', border: 2 });
  const pfad = data.flatMap((z, y) => z.map((an, x) => (an ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={m(seite)}
      height={m(seite)}
      style={{ width: m(seite), height: m(seite) }}
      aria-hidden="true"
    >
      <rect width={size} height={size} fill={farbe('weiss')} />
      <path d={pfad} fill={farbe('tinte')} />
    </svg>
  );
}
