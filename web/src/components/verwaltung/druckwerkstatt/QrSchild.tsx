import type { CSSProperties } from 'react';
import { encode } from 'uqr';
import { GLASUREN, qrInhalt, schriftImKasten, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { BOGEN, e, kasten, Seite, Stueck } from './mass';
import { Papierwand } from './Papierwand';

const RAND = 8;
const B = 210 - 2 * RAND;
const H = 297 - 2 * RAND;
const KACHEL = B / 6;
const FELD = { x: 20, y: 14, b: B - 40, h: H - 28 };
const GOLD = { x: FELD.x - 2.5, y: FELD.y - 3.5, b: FELD.b + 5, h: FELD.h + 6 };

export type QrTexte = { netz: string; passwort: string; fehlt: string; hinweis: string };

/** QR-Schild (Entwurf A4 hoch): Spitzbogen vor der Fliesenwand, darin Titel, Code und lesbare Adresse */
export function QrSchild({ a, titel, website, texte: t }: { a: Zustand['qrschild']; titel: string; website: string; texte: QrTexte }) {
  const g = GLASUREN[a.glasur];
  const inhalt = qrInhalt(a, website);
  const name = a.titel.trim() || titel;
  const breit = FELD.b - 24;
  return (
    <div style={{ ...kasten(RAND, RAND, B, H), '--grund': `var(--color-${g.grund})` } as CSSProperties}>
      <Papierwand breite={B} hoehe={H} kachel={KACHEL} ursprung={[KACHEL / 2, H / 2]} glasur={a.glasur} className="size-full" />
      <div style={{ ...kasten(GOLD.x, GOLD.y, GOLD.b, GOLD.h), clipPath: BOGEN(GOLD.b, GOLD.h), background: 'var(--color-gold)' }} />
      <div className="dw-qr" style={{ ...kasten(FELD.x, FELD.y, FELD.b, FELD.h), clipPath: BOGEN(FELD.b, FELD.h) }}>
        <p className="dw-qr-titel" style={{ fontSize: e(schriftImKasten(name, breit, a.ziel === 'wlan' ? 30 : 42, 25, 9).mass) }}>
          {name}
        </p>
        {inhalt ? <Qr text={inhalt.code} /> : <p className="dw-qr-fehlt">{t.fehlt}</p>}
        {a.ziel === 'wlan' ? (
          <dl>
            {[
              [t.netz, a.netz],
              [t.passwort, a.passwort],
            ]
              .filter((z) => z[1]?.trim())
              .map(([k, w]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd translate="no">{w}</dd>
                </div>
              ))}
          </dl>
        ) : inhalt ? (
          <p className="dw-qr-adresse" style={{ fontSize: e(Math.min(8, (breit / inhalt.lesbar.length) * 1.75)) }}>
            {inhalt.lesbar}
          </p>
        ) : null}
        <p className="dw-qr-zusatz">{a.zusatz.trim() || t.hinweis}</p>
      </div>
    </div>
  );
}

/** `rand`: heller Rand in Kästchen; auf farbigem Grund braucht der Code vier davon */
export function Qr({ text, className = 'dw-qr-code', rand = 2 }: { text: string; className?: string; rand?: number }) {
  const { data, size } = encode(text, { ecc: 'M', border: rand });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" shapeRendering="crispEdges" className={className}>
      <path d={data.flatMap((z, y) => z.map((an, x) => (an ? `M${x} ${y}h1v1h-1z` : ''))).join('')} />
    </svg>
  );
}

export function qrschildSeiten(a: Zustand['qrschild'], titel: string, website: string, texte: QrTexte) {
  const schild = <QrSchild a={a} titel={titel} website={website} texte={texte} />;
  if (a.format === 'a4') return [<Seite key="0">{schild}</Seite>];
  return [
    <Seite key="0" lage="quer">
      {[0, 1].map((i) => (
        <Stueck key={i} x={i * 148.5} b={210} h={297} faktor={Math.SQRT1_2}>
          {schild}
        </Stueck>
      ))}
      <div className="dw-schnitt dw-schnitt-senkrecht" style={{ left: e(148.5) }} />
    </Seite>,
  ];
}
