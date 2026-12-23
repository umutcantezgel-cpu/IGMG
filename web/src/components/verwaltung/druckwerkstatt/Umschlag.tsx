import type { CSSProperties } from 'react';
import { GLASUREN, HOECHSTENS, schriftImKasten, zeilen, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { e, KIEL, kasten, kielPunkte, Seite, Stern } from './mass';
import { Papierwand } from './Papierwand';

/** Fertig 165 × 88 mm: Jeder Geldschein passt ungefaltet hinein. Alles aus einem Blatt A4. */
export const UMSCHLAG = { b: 165, h: 88 } as const;
const X = (210 - UMSCHLAG.b) / 2;
const KLAPPE = 46;
const Y = 12;
const VORN = Y + KLAPPE;
const HINTEN = VORN + UMSCHLAG.h;
const RUECKEN = UMSCHLAG.h - 3;
const LASCHE = 14;
const KACHEL = UMSCHLAG.h / 4;
const WAND = KACHEL * 2;

/** Umriss zum Ausschneiden: Klappe als Kielbogen, Vorderseite, Rückseite mit zwei Klebelaschen */
const UMRISS = (() => {
  const klappe = kielPunkte(UMSCHLAG.b, KLAPPE).map(([x, y]) => `${(X + x).toFixed(2)} ${(Y + y).toFixed(2)}`);
  const r = X + UMSCHLAG.b;
  const u = HINTEN + RUECKEN;
  return `M${klappe.join('L')}V${HINTEN + 2}L${r + LASCHE} ${HINTEN + 8}V${u - 8}L${r} ${u - 2}V${u}H${X}V${u - 2}L${X - LASCHE} ${u - 8}V${HINTEN + 8}L${X} ${HINTEN + 2}Z`;
})();

type Angaben = Pick<Zustand['umschlag'], 'gruss' | 'von' | 'glasur'>;

const farben = (glasur: Zustand['umschlag']['glasur']) => {
  const g = GLASUREN[glasur];
  return { '--grund': `var(--color-${g.grund})`, '--schrift': `var(--color-${g.schrift})`, '--akzent': `var(--color-${g.akzent})` };
};

/** Vorderseite: links die Sternwand, rechts Gruß und Name */
export function Umschlagseite({ a, name, fuer }: { a: Angaben; name: string; fuer: string }) {
  const text = UMSCHLAG.b - WAND - 14;
  return (
    <div className="dw-umschlag" style={{ ...kasten(0, 0, UMSCHLAG.b, UMSCHLAG.h), ...farben(a.glasur) } as CSSProperties}>
      <div style={kasten(0, 0, WAND, UMSCHLAG.h)}>
        <Papierwand
          breite={WAND}
          hoehe={UMSCHLAG.h}
          kachel={KACHEL}
          ursprung={[KACHEL / 2, KACHEL / 2]}
          glasur={a.glasur}
          kante="rechts"
          className="size-full"
        />
        {name ? (
          <Stern x={WAND / 2} y={UMSCHLAG.h / 2} d={KACHEL * 1.72}>
            <span style={{ fontSize: e(19) }}>{[...name][0]?.toLocaleUpperCase('tr')}</span>
          </Stern>
        ) : null}
      </div>
      <div className="dw-umschlag-text" style={kasten(WAND + 5, 8, text, UMSCHLAG.h - 16)}>
        <p style={{ fontSize: e(schriftImKasten(a.gruss, text, 44, 21, 8).mass) }}>{a.gruss}</p>
        <p data-leer={!name || undefined}>
          <span>{fuer}</span>
          <span>{name}</span>
        </p>
      </div>
    </div>
  );
}

function Netz({ a, name, texte: t }: { a: Zustand['umschlag']; name: string; texte: { fuer: string; von: string; kleben: string } }) {
  return (
    <div style={farben(a.glasur) as CSSProperties}>
      <div style={{ ...kasten(X, Y, UMSCHLAG.b, KLAPPE), clipPath: KIEL(UMSCHLAG.b, KLAPPE) }}>
        <Papierwand
          breite={UMSCHLAG.b}
          hoehe={KLAPPE}
          kachel={KACHEL}
          ursprung={[UMSCHLAG.b / 2, KLAPPE]}
          glasur={a.glasur}
          className="size-full"
        />
      </div>
      <div style={kasten(X, VORN, UMSCHLAG.b, UMSCHLAG.h)}>
        <Umschlagseite a={a} name={name} fuer={t.fuer} />
      </div>
      {/* Die Rückseite klappt nach hinten: Auf dem Blatt steht sie auf dem Kopf */}
      <div className="dw-umschlag-ruecken" style={kasten(X, HINTEN, UMSCHLAG.b, RUECKEN)}>
        <p>
          <span>{t.von}</span>
          <span>{a.von.trim()}</span>
        </p>
      </div>
      {[X - LASCHE, X + UMSCHLAG.b].map((x) => (
        <p key={x} className="dw-umschlag-lasche" style={kasten(x, HINTEN + 8, LASCHE, RUECKEN - 16)}>
          {t.kleben}
        </p>
      ))}
      <svg viewBox="0 0 210 297" aria-hidden="true" className="dw-marken">
        <path d={UMRISS} strokeWidth={0.35} />
        <path
          d={`M${X} ${VORN}h${UMSCHLAG.b}M${X} ${HINTEN}h${UMSCHLAG.b}M${X} ${HINTEN + 2}v${RUECKEN - 4}M${X + UMSCHLAG.b} ${HINTEN + 2}v${RUECKEN - 4}`}
          strokeDasharray="1 1.4"
        />
      </svg>
    </div>
  );
}

export function umschlagSeiten(a: Zustand['umschlag'], texte: { fuer: string; von: string; kleben: string; anleitung: string }) {
  const namen = zeilen(a.namen, HOECHSTENS.karten, 40);
  return (namen.length ? namen : ['']).map((name, i) => (
    <Seite key={i}>
      <Netz a={a} name={name} texte={texte} />
      <p className="dw-umschlag-anleitung" style={kasten(X, HINTEN + RUECKEN + 12, UMSCHLAG.b, 30)}>
        {texte.anleitung}
      </p>
    </Seite>
  ));
}
