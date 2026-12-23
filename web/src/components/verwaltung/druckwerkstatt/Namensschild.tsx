import type { CSSProperties } from 'react';
import {
  blaetter,
  type Farbwahl,
  farbeVon,
  BUNT,
  type Person,
  personen,
  schriftImKasten,
  type Zustand,
} from '@/lib/druckwerkstatt/angaben';
import { zufall } from '@/lib/ornament/stern';
import { e, kasten, Schnittmarken, Seite, Stueck } from './mass';
import { Papierwand } from './Papierwand';

export const SCHILD = { b: 85, h: 54 } as const;
const KACHEL = SCHILD.b / 5;
const RAND = { x: (210 - 2 * SCHILD.b) / 2, y: (297 - 5 * SCHILD.h) / 2 };

/**
 * Namensschild 85 × 54 mm (Größe einer Scheckkarte, passt in übliche Hüllen). Farbe, Brand und Winkel der Sternwand kommen
 * aus dem Namen: gleicher Name, gleiches Schild. Ohne Namen bleibt eine Linie zum Schreiben.
 */
export function Namensschild({ person: p, farbe, nr = 0, marke }: { person: Person; farbe: Farbwahl; nr?: number; marke: string }) {
  const kennung = `namensschild-${p.name || nr}`;
  const glasur = p.name && farbe === 'bunt' ? (BUNT[Math.floor(zufall(kennung)() * BUNT.length)] ?? 'zypresse') : farbeVon(farbe, nr);
  const breit = SCHILD.b - 9;
  const { mass, zeilen } = schriftImKasten(p.name, breit, 22, 16, 4);
  return (
    <div className="dw-namensschild" style={kasten(0, 0, SCHILD.b, SCHILD.h)}>
      <Papierwand
        breite={SCHILD.b}
        hoehe={KACHEL * 1.5}
        kachel={KACHEL}
        ursprung={[KACHEL / 2, 0]}
        glasur={glasur}
        kennung={kennung}
        kante="unten"
        className="absolute inset-x-0 top-0 w-full"
      />
      {p.name ? (
        <p
          className="dw-name"
          style={
            {
              ...kasten(4.5, 26, breit, 20),
              fontSize: e(mass),
              whiteSpace: zeilen === 2 ? undefined : 'nowrap',
            } as CSSProperties
          }
        >
          {p.name}
        </p>
      ) : (
        <div className="dw-schreiblinie" style={kasten(4.5, 43, breit, 0)} />
      )}
      <p className="dw-namensschild-fuss" style={kasten(4.5, 46.5, breit, 5)}>
        <span>{p.aufgabe}</span>
        <span>{marke}</span>
      </p>
    </div>
  );
}

export function namensschildSeiten(a: Zustand['namensschild'], marke: string) {
  const liste = personen(a.namen);
  const leer: Person = { name: '', aufgabe: '' };
  return blaetter(liste, 10).map((teil, i) => {
    const schilder = a.auffuellen || liste.length === 0 ? [...teil, ...Array<Person>(10 - teil.length).fill(leer)] : teil;
    const reihen = Math.ceil(schilder.length / 2);
    return (
      <Seite key={i}>
        {schilder.map((p, j) => (
          <Stueck key={j} x={RAND.x + (j % 2) * SCHILD.b} y={RAND.y + Math.floor(j / 2) * SCHILD.h} b={SCHILD.b} h={SCHILD.h}>
            <Namensschild person={p} farbe={a.farbe} nr={i * 10 + j} marke={marke} />
          </Stueck>
        ))}
        <Schnittmarken
          xs={(schilder.length > 1 ? [0, 1, 2] : [0, 1]).map((n) => RAND.x + n * SCHILD.b)}
          ys={Array.from({ length: reihen + 1 }, (_, n) => RAND.y + n * SCHILD.h)}
        />
      </Seite>
    );
  });
}
