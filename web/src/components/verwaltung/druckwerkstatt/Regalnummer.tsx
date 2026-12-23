import { blaetter, type Farbwahl, farbeVon, nummern, REGAL_MASSE, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { e, kasten, Schnittmarken, Seite, Stueck } from './mass';
import { Papierwand } from './Papierwand';

const ZIFFER = [0.42, 0.42, 0.3, 0.23, 0.19];

/**
 * Eine Nummer auf ihrer Fliese (Entwurf 60 × 60). Der Stern stößt an alle vier Kanten, in den Ecken liegen Viertel: Nebeneinander
 * geklebt schließen sich die Fliesen am Regal wieder zur Wand. „Bunt“ wechselt mit jedem Zehner.
 */
export function Regalnummer({ nr, wort, farbe }: { nr: number; wort: string; farbe: Farbwahl }) {
  const ziffer = (ZIFFER[String(nr).length] ?? 0.19) * 60 * (wort ? 0.86 : 1);
  return (
    <div style={kasten(0, 0, 60, 60)}>
      <Papierwand
        breite={60}
        hoehe={60}
        kachel={60}
        ursprung={[30, 30]}
        glasur={farbeVon(farbe, Math.floor(nr / 10))}
        kern={false}
        className="size-full"
      />
      <div className="dw-stern dw-regalnummer" style={kasten(7.5, 7.5, 45, 45)}>
        <span style={{ fontSize: e(ziffer) }}>{nr}</span>
        {wort ? <small style={{ fontSize: e(Math.min(5, 34 / wort.length)) }}>{wort}</small> : null}
      </div>
    </div>
  );
}

export function regalnummerSeiten(a: Zustand['regalnummer']) {
  const m = REGAL_MASSE[a.mass];
  const x0 = (210 - m.spalten * m.mm) / 2;
  const y0 = (297 - m.reihen * m.mm) / 2;
  return blaetter(nummern(a.von, a.bis), m.spalten * m.reihen).map((teil, i) => (
    <Seite key={i}>
      {teil.map((n, j) => (
        <Stueck key={n} x={x0 + (j % m.spalten) * m.mm} y={y0 + Math.floor(j / m.spalten) * m.mm} b={60} h={60} faktor={m.mm / 60}>
          <Regalnummer nr={n} wort={a.wort.trim()} farbe={a.farbe} />
        </Stueck>
      ))}
      <Schnittmarken
        xs={Array.from({ length: Math.min(m.spalten, teil.length) + 1 }, (_, n) => x0 + n * m.mm)}
        ys={Array.from({ length: Math.ceil(teil.length / m.spalten) + 1 }, (_, n) => y0 + n * m.mm)}
      />
    </Seite>
  ));
}
