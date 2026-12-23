import type { CSSProperties } from 'react';
import { blaetter, type Farbwahl, farbeVon, GLASUREN, wimpel, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { klassen } from '@/lib/klassen';
import { e, kasten, Seite, Stueck, WIMPEL, wimpelPfad } from './mass';
import { Papierwand } from './Papierwand';

const B = 105;
const H = 148.5;
const TUCH = { x: 6, y: 7, b: 93, h: 135 };
const FORM = WIMPEL(TUCH.b, TUCH.h);
const UMRISS = wimpelPfad(TUCH.b, TUCH.h);
const KACHEL = TUCH.b / 4;

/** Ein Wimpel (Entwurf A6): ein Buchstabe, darüber der Saum aus Sternen mit zwei Löchern; Wortabstände sind ganz aus Fliesen */
export function Wimpel({ zeichen, nr, farbe, linien = false }: { zeichen: string; nr: number; farbe: Farbwahl; linien?: boolean }) {
  const glasur = farbeVon(farbe, nr);
  const g = GLASUREN[glasur];
  const saum = Boolean(zeichen);
  return (
    <div
      className={klassen('dw-wimpel', linien && 'dw-linien')}
      style={
        {
          ...kasten(TUCH.x, TUCH.y, TUCH.b, TUCH.h),
          '--grund': `var(--color-${g.grund})`,
          '--schrift': `var(--color-${g.schrift})`,
        } as CSSProperties
      }
    >
      <div className="dw-wimpel-tuch" style={{ clipPath: FORM }}>
        <Papierwand
          breite={TUCH.b}
          hoehe={saum ? KACHEL * 1.5 : TUCH.h}
          kachel={KACHEL}
          ursprung={[KACHEL / 2, 0]}
          glasur={glasur}
          kante={saum ? 'unten' : undefined}
          linien={linien}
          className="absolute inset-x-0 top-0 w-full"
        />
        {saum ? <p style={{ ...kasten(0, 37, TUCH.b, 76), fontSize: e(/^[wm]/i.test(zeichen) ? 62 : 78) }}>{zeichen}</p> : null}
      </div>
      <svg viewBox={`0 0 ${TUCH.b} ${TUCH.h}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        {linien ? <path d={UMRISS} className="dw-umriss" /> : null}
        <circle cx={8} cy={7} r={2.6} className="dw-loch" />
        <circle cx={TUCH.b - 8} cy={7} r={2.6} className="dw-loch" />
      </svg>
    </div>
  );
}

export function girlandeSeiten(a: Zustand['girlande'], leer: string) {
  const alle = wimpel(a.text.trim() || leer).map((zeichen, nr) => ({ zeichen, nr }));
  const gross = a.format === 'gross';
  const f = gross ? Math.SQRT2 : 1;
  return blaetter(alle, gross ? 2 : 4).map((teil, i) => (
    <Seite key={i} lage={gross ? 'quer' : 'hoch'}>
      {teil.map((w, j) => (
        <Stueck key={w.nr} x={(j % 2) * B * f} y={Math.floor(j / 2) * H * f} b={B} h={H} faktor={f}>
          <Wimpel zeichen={w.zeichen} nr={w.nr} farbe={a.farbe} linien={a.linien} />
        </Stueck>
      ))}
    </Seite>
  ));
}
