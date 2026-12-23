import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { alsText, flaeche, FLAECHEN, form, FORM, GLASUREN, musterAus, WAND } from '@/lib/ornament/werkstatt';
import { WEG } from './SechsHimmel';

/** Nur Beispiele für Namen, keine Aussage über Gemeinden dort */
const STAEDTE = ['Hamburg', 'Köln', 'Stuttgart', 'Wien', 'Basel', 'Straßburg'] as const;

/** Wand als wenige Pfade: je Art und Glasur einer. Gleiche Rechnung wie in der Fliesenwerkstatt. */
function zuege(farben: readonly number[]): { d: string; farbe: string }[] {
  const nach = new Map<string, string>();
  for (let nr = 0; nr < FLAECHEN; nr++) {
    const { d, x, y } = form(nr, FORM.start);
    const m = /^M(-?[\d.]+)([ -][\d.]+)(.*)$/.exec(d);
    if (!m) continue;
    const rund = (n: number) => Math.round(n * 10) / 10;
    const schluessel = `${{ feld: 0, stern: 1, kern: 2 }[flaeche(nr).art]}/${GLASUREN[farben[nr] ?? 0] ?? 'papier'}`;
    nach.set(schluessel, `${nach.get(schluessel) ?? ''}M${rund(Number(m[1]) + x)} ${rund(Number(m[2]) + y)}${m[3]}`);
  }
  return [...nach].sort(([a], [b]) => a.localeCompare(b)).map(([k, d]) => ({ d, farbe: `var(--color-${k.slice(2)})` }));
}

/**
 * Muster aus dem Namen (ADR 0055): sechs Städte, sechs Wände. Jede führt in die Fliesenwerkstatt, wo genau diese Wand schon
 * liegt und sich ändern lässt.
 */
export async function Namensfliesen() {
  const t = await getTranslations('moscheeAnfrage.schau');
  return (
    <section aria-labelledby="schau-fliesen" className="bg-tuerkis text-weiss">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-10 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div className="flex flex-col items-start gap-5 lg:sticky lg:top-10 lg:self-start">
          <h2 id="schau-fliesen" className="text-display-2 font-bold text-balance">
            {t('fliesenTitel')}
          </h2>
          <p className="text-20 leading-einleitung text-pretty">{t('fliesenText')}</p>
          <Link href="/fliesenwerkstatt" className={WEG}>
            {t('fliesenLink')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-6 md:gap-y-9">
          {STAEDTE.map((stadt) => {
            const farben = musterAus(stadt);
            return (
              <li key={stadt} className="namensfliese">
                <Link
                  href={{ pathname: '/fliesenwerkstatt', hash: `m=${alsText(farben, FORM.start)}` }}
                  aria-label={`${stadt}: ${t('fliesenTitel')}`}
                  className="group flex druck flex-col gap-3 text-weiss no-underline outline-weiss hover:text-weiss"
                >
                  <svg
                    aria-hidden="true"
                    viewBox={`0 0 ${WAND} ${WAND}`}
                    className="aspect-square h-auto w-full border-6 border-papier bg-papier shadow-s2 motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:group-hover:-rotate-3"
                  >
                    <g strokeWidth="3" strokeLinejoin="round" className="stroke-papier">
                      {zuege(farben).map(({ d, farbe }, i) => (
                        <path key={i} d={d} style={{ fill: farbe }} />
                      ))}
                    </g>
                  </svg>
                  <span className="pt-1 font-display text-24 leading-tight font-bold group-hover:underline md:text-30">{stadt}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
