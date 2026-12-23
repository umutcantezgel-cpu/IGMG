import type { CSSProperties } from 'react';
import { anzahl, blaetter, GLASUREN, HOECHSTENS, schriftImKasten, zeilen, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { e, kasten, Seite, Stern, Stueck } from './mass';
import { Papierwand } from './Papierwand';

const RAND = 6;
const HOEHE = 74.25;
const H = HOEHE - 2 * RAND;
const KACHEL = H / 3;
const WAND = KACHEL * 2;

export type Karte = { zeichen: string; text: string };

/** Eine Seite der Tischkarte: links die Sternwand mit Nummer oder Anfangsbuchstabe, rechts Gruß und Tisch */
export function Kartenseite({
  karte: k,
  gruss,
  breite,
  glasur,
}: {
  karte: Karte;
  gruss: string;
  breite: number;
  glasur: Zustand['tischkarte']['glasur'];
}) {
  const g = GLASUREN[glasur];
  const b = breite - 2 * RAND;
  const text = b - WAND - 5;
  const gross = schriftImKasten(k.text, text, 32, 30, 5).mass;
  const klein = schriftImKasten(gruss, text, 16, 12, 4).mass;
  return (
    <div
      className="dw-karte"
      style={
        {
          ...kasten(RAND, RAND, b, H),
          '--grund': `var(--color-${g.grund})`,
          '--schrift': `var(--color-${g.schrift})`,
          '--akzent': `var(--color-${g.akzent})`,
        } as CSSProperties
      }
    >
      <div style={kasten(0, 0, WAND, H)}>
        <Papierwand
          breite={WAND}
          hoehe={H}
          kachel={KACHEL}
          ursprung={[0, KACHEL / 2]}
          glasur={glasur}
          kante="rechts"
          className="size-full"
        />
        <Stern x={WAND / 2} y={H / 2} d={KACHEL * 1.9}>
          <span style={{ fontSize: e(k.zeichen.length > 2 ? 13 : k.zeichen.length > 1 ? 17 : 21) }}>{k.zeichen}</span>
        </Stern>
      </div>
      <div className="dw-karte-text" style={kasten(WAND + 1.5, 4, text, H - 8)}>
        {gruss ? <p style={{ fontSize: e(klein) }}>{gruss}</p> : null}
        <p style={{ fontSize: e(gross) }}>{k.text}</p>
      </div>
    </div>
  );
}

export function tischkarteSeiten(a: Zustand['tischkarte'], tisch: string) {
  const namen = zeilen(a.namen, HOECHSTENS.karten, 40);
  const karten: Karte[] =
    a.art === 'nummern'
      ? Array.from({ length: anzahl(a.anzahl, 1, HOECHSTENS.karten) }, (_, i) => ({ zeichen: String(i + 1), text: tisch }))
      : (namen.length ? namen : ['']).map((n) => ({ zeichen: [...n][0]?.toLocaleUpperCase('tr') ?? '', text: n }));
  const breite = a.format === 'gross' ? 210 : 105;
  const spalten = 210 / breite;
  return blaetter(karten, 2 * spalten).map((teil, i) => (
    <Seite key={i}>
      {teil.map((k, j) => (
        <Stueck key={j} x={(j % spalten) * breite} y={Math.floor(j / spalten) * 148.5} b={breite} h={148.5}>
          {/* Die hintere Seite steht auf dem Kopf: Gefaltet liest man von beiden Seiten */}
          <div className="rotate-180" style={kasten(0, 0, breite, HOEHE)}>
            <Kartenseite karte={k} gruss={a.gruss.trim()} breite={breite} glasur={a.glasur} />
          </div>
          <div style={kasten(0, HOEHE, breite, HOEHE)}>
            <Kartenseite karte={k} gruss={a.gruss.trim()} breite={breite} glasur={a.glasur} />
          </div>
          <div className="dw-falz" style={{ top: e(HOEHE) }} />
        </Stueck>
      ))}
      <div className="dw-schnitt" style={{ top: e(148.5) }} />
      {spalten > 1 ? <div className="dw-schnitt dw-schnitt-senkrecht" style={{ left: e(105) }} /> : null}
    </Seite>
  ));
}
