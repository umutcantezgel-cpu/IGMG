import '@/app/gestaltung/formular.css';
import { FLAECHEN, form, FORM, GLASUREN, musterAus, ring, WAND } from '@/lib/ornament/werkstatt';
import { zufall } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';

/**
 * Fliesenwand, die mit dem Formular wächst (ADR 0055): Zuerst steht nur die punktierte Vorzeichnung – so, wie Werkstätten in
 * İznik das Muster mit gelochtem Papier und Kohlenstaub auf die Fliese pausten. Der Stern in der Mitte sitzt von Anfang an,
 * jeder fertige Schritt setzt die nächsten Ringe, das Absenden den Rand. Reiner Schmuck; den Stand sagt der Schritt-Anzeiger.
 *
 * Ohne eigenes JavaScript: `FormWizard` trägt `data-schritt`, die Rückmeldung `data-formular-fertig`, `gestaltung/formular.css`
 * macht daraus `--schritt`. `fertig` zeichnet die ganze Wand und setzt sie Stein für Stein ein.
 */
export function FormularMosaik({
  kennung,
  schritte,
  fertig = false,
  felder = false,
  className,
}: {
  kennung: string;
  schritte: number;
  fertig?: boolean;
  /** einstufiges Formular: Jedes ausgefüllte Pflichtfeld zählt als Schritt (Feldnamen in `gestaltung/formular.css`) */
  felder?: boolean;
  className?: string;
}) {
  const farben = musterAus(kennung);
  const wuerfel = zufall(`${kennung}-folge`);
  const id = `mosaik-${kennung}-${fertig ? 'fertig' : 'wand'}`;
  const arten = [
    ['s', form(0, FORM.start).d],
    ['k', form(FLAECHEN / 2 - 32, FORM.start).d],
    ['f', form(FLAECHEN - 1, FORM.start).d],
  ] as const;
  const steine = Array.from({ length: FLAECHEN }, (_, nr) => {
    const { d, x, y } = form(nr, FORM.start);
    const art = arten.find(([, pfad]) => pfad === d)?.[0] ?? 's';
    // Ein Ring legt erst Sterne samt Feldern dahinter, dann die Kerne: So endet die Wand in jedem Stand mit Sternen.
    const r = Math.ceil(ring(nr));
    const ebene = r === 0 ? 0 : art === 'k' ? 2 * r : 2 * r - 1;
    return {
      nr,
      x,
      y,
      art,
      ebene,
      ab: Math.ceil((ebene * schritte) / 7),
      folge: Math.round(wuerfel() * 6) + { f: 0, s: 3, k: 8 }[art],
    };
  });
  return (
    <svg
      viewBox={`-6 -6 ${WAND + 12} ${WAND + 12}`}
      aria-hidden="true"
      data-mosaik={fertig ? 'fertig' : 'waechst'}
      data-mosaik-felder={felder || undefined}
      className={cn('formular-mosaik block h-auto w-full overflow-clip rounded-md', className)}
    >
      <defs>
        {arten.map(([art, d]) => (
          <path key={art} id={`${id}-${art}`} d={d} />
        ))}
      </defs>
      {fertig ? null : (
        <g className="fill-none stroke-tinte-3/60" strokeWidth={2.6} strokeLinecap="round" strokeDasharray="0 7.5">
          {steine.map(({ nr, x, y, art }) => (
            <use key={nr} href={`#${id}-${art}`} x={x} y={y} />
          ))}
        </g>
      )}
      <g className="stroke-gruen-950" strokeWidth={2.5} strokeLinejoin="round">
        {steine.map(({ nr, x, y, art, ab, ebene, folge }) => (
          <use
            key={nr}
            href={`#${id}-${art}`}
            x={x}
            y={y}
            className="mosaik-stein"
            style={
              {
                fill: `var(--color-${GLASUREN[farben[nr] ?? 0]})`,
                '--ab': ab,
                '--folge': fertig ? ebene * 3 + folge : folge,
              } as React.CSSProperties
            }
          />
        ))}
      </g>
    </svg>
  );
}
