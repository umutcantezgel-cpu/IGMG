import type { CSSProperties } from 'react';
import { anzahl, ersteSpalte, type ErsteSpalte, GLASUREN, HOECHSTENS, schriftImKasten, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { A4, e, kasten, Seite } from './mass';
import { Papierwand } from './Papierwand';

const RAND = 12;
const KOPF = 36;
const KACHEL = KOPF / 2;
/** Breite der vorgedruckten Spalte */
const ERSTE = { leer: 0, nummern: 13, tage: 34, wochen: 32 } as const;

const KOPFZEILE = 10;
/** Niedriger wird keine Zeile, sonst passt keine Handschrift hinein; dann kommt ein Blatt dazu */
const ZEILE_MIN = 7;
const beginn = (a: Zustand['liste']) => RAND + KOPF + (a.hinweis.trim() ? 14 : 5);

/** Liste zum Aushängen und Eintragen: Titel auf Glasur, darunter Zeilen, die das Blatt genau füllen */
export function Listenblatt({
  a,
  je,
  von,
  titelLeer,
  erste,
}: {
  a: Zustand['liste'];
  /** Zeilen je Blatt und die erste Zeile dieses Blatts */
  je: number;
  von: number;
  titelLeer: string;
  /** Überschrift der vorgedruckten Spalte */
  erste: Record<Exclude<ErsteSpalte, 'leer'>, string>;
}) {
  const { b: B, h: H } = A4[a.lage];
  const b = B - 2 * RAND;
  const g = GLASUREN[a.glasur];
  const wand = a.lage === 'quer' ? KACHEL * 6.5 : KACHEL * 3.5;
  const titel = a.titel.trim() || titelLeer;
  const vor = ersteSpalte(a.erste, anzahl(a.zeilen, 1, HOECHSTENS.zeilen), a.ab).slice(von, von + je);
  const spalten = a.spalten.map((s) => s.trim());
  const oben = beginn(a);
  const hoch = (H - RAND - oben - KOPFZEILE) / je;
  return (
    <div className="contents" style={{ '--grund': `var(--color-${g.grund})`, '--schrift': `var(--color-${g.schrift})` } as CSSProperties}>
      <div className="dw-listenkopf" style={kasten(RAND, RAND, b, KOPF)}>
        <p style={{ ...kasten(8, 3, b - wand - 6, KOPF - 6), fontSize: e(schriftImKasten(titel, b - wand - 6, KOPF - 6, 19, 6).mass) }}>
          <span>{titel}</span>
        </p>
        <div style={kasten(b - wand, 0, wand, KOPF)}>
          <Papierwand
            breite={wand}
            hoehe={KOPF}
            kachel={KACHEL}
            ursprung={[0, KACHEL / 2]}
            glasur={a.glasur}
            kante="links"
            className="size-full"
          />
        </div>
      </div>
      {a.hinweis.trim() ? (
        <p className="dw-listenhinweis" style={kasten(RAND, RAND + KOPF + 3, b, 8)}>
          {a.hinweis}
        </p>
      ) : null}
      <table className="dw-tabelle" style={kasten(RAND, oben, b, KOPFZEILE + hoch * vor.length)}>
        <colgroup>
          {a.erste === 'leer' ? null : <col style={{ width: e(ERSTE[a.erste]) }} />}
          {spalten.map((_, i) => (
            <col key={i} />
          ))}
        </colgroup>
        <thead>
          <tr style={{ height: e(KOPFZEILE) }}>
            {a.erste === 'leer' ? null : <th>{erste[a.erste]}</th>}
            {spalten.map((s, i) => (
              <th key={i}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody style={{ '--schrift-zeile': e(Math.min(5.4, hoch * 0.56)) } as CSSProperties}>
          {vor.map((wert, z) => (
            <tr key={z} style={{ height: e(hoch) }}>
              {a.erste === 'leer' ? null : <td>{wert}</td>}
              {spalten.map((_, i) => (
                <td key={i} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function listeSeiten(a: Zustand['liste'], titelLeer: string, erste: Record<Exclude<ErsteSpalte, 'leer'>, string>) {
  const n = anzahl(a.zeilen, 1, HOECHSTENS.zeilen);
  const platz = Math.floor((A4[a.lage].h - RAND - beginn(a) - KOPFZEILE) / ZEILE_MIN);
  const seiten = Math.ceil(n / platz);
  const je = Math.ceil(n / seiten);
  return Array.from({ length: seiten }, (_, i) => (
    <Seite key={i} lage={a.lage}>
      <Listenblatt a={a} je={je} von={i * je} titelLeer={titelLeer} erste={erste} />
    </Seite>
  ));
}
