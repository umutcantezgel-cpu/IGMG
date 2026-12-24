import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import type { HadithBuchKurz } from '@/server/queries/hadith';
import { Regalreihe } from './Buecherregal';
import './murakka.css';

/** Glasuren der Blattränder der Reihe nach, alle mit weißer Schrift ≥ 4,5:1 */
const RAENDER = ['zypresse', 'koralle', 'gruen-700', 'salbei'] as const;

/** Rand des n-ten Blatts als `--rand` (murakka.css) */
export const blattRand = (n: number) => ({ '--rand': `var(--color-${RAENDER[n % RAENDER.length]})` }) as CSSProperties;

/** Falten neben dem Textblatt: gerade Zahl, damit das Leporello auf derselben Höhe endet, auf der es beginnt */
const FALTEN = 4;

/**
 * Leerstand der Auswahl als Murakka (Welle 10; Vorbild: osmanische Schriftalben, zur Ziehharmonika gefaltet). Das erste
 * Blatt sagt ehrlich, dass noch nichts freigegeben ist. Ist die Sammlung freigeschaltet, sind die nächsten Blätter ihre
 * ersten Bücher in der Reihenfolge der Quelle – keine Auswahl der Website; sonst bleiben sie unbeschrieben.
 */
export async function MurakkaLeer({ buecher }: { buecher: HadithBuchKurz[] }) {
  const [t, tb] = await Promise.all([getTranslations('hadith.auswahl'), getTranslations('hadith.bukhari')]);
  const ersteBuecher = buecher.slice(0, FALTEN);
  return (
    <div className="murakka">
      <div className="murakka-blatt" style={blattRand(0)}>
        <div
          role="status"
          className="murakka-papier flex flex-col items-start justify-center gap-5 px-5 py-9 md:gap-6 md:px-10 md:py-12 xl:px-8"
        >
          <h2 className="text-display-2 font-bold text-balance hyphens-auto xl:text-48">{t('leerTitel')}</h2>
          <p className="max-w-text text-20 leading-einleitung text-pretty">{t('leerText')}</p>
          {ersteBuecher.length ? <p className="max-w-text text-20 leading-einleitung text-pretty">{t('bisDahin')}</p> : null}
          <Link
            href="/hadith"
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {t('zurueck')}
          </Link>
        </div>
      </div>
      {ersteBuecher.length ? (
        <ol aria-label={tb('liste')} className="murakka-falten">
          {ersteBuecher.map((b, i) => (
            <li key={b.nr} className="murakka-falte">
              <Link
                href={{ pathname: '/hadith/bukhari/[buch]', params: { buch: String(b.nr) } }}
                prefetch={false}
                style={blattRand(i + 1)}
                className="group murakka-blatt text-tinte no-underline hover:text-tinte"
              >
                <span className={klassen('murakka-papier murakka-kante', i % 2 === 0 && 'murakka-dunkler')}>
                  <span aria-hidden className="murakka-stern sternform">
                    {b.nr}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="sr-only">{tb('buch', { nr: b.nr })}: </span>
                    <span
                      lang="en"
                      className="font-display text-24 leading-tight font-bold text-balance hyphens-auto group-hover:underline md:text-20"
                    >
                      {b.titelEn}
                    </span>
                    <span className="text-18 text-tinte-2">{tb('anzahl', { anzahl: b.anzahl })}</span>
                  </span>
                  <ArrowRight aria-hidden className="size-6 shrink-0" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div aria-hidden className="murakka-falten max-md:hidden">
          {Array.from({ length: FALTEN }, (_, i) => (
            <div key={i} className="murakka-falte">
              <span className="murakka-blatt" style={blattRand(i + 1)}>
                <span className={klassen('murakka-papier grid place-items-center', i % 2 === 0 && 'murakka-dunkler')}>
                  <span className="size-10 bg-gold sternform" />
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Der Weg in die ganze Sammlung am Fuß der Auswahl: alle Bücher auf einem Brett, darunter ein großer Link. */
export async function WegInDieSammlung({ buecher, anzahl }: { buecher: HadithBuchKurz[]; anzahl: string }) {
  const t = await getTranslations('hadith.wege');
  return (
    <section aria-labelledby="auswahl-sammlung" className="bg-gruen-950 text-weiss">
      <Regalreihe buecher={buecher} />
      <Link
        href="/hadith/bukhari"
        className="group mx-auto flex max-w-(--container-inhalt) items-center gap-6 px-4 py-abschnitt-klein text-weiss no-underline -outline-offset-4 outline-weiss hover:text-weiss md:px-8"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 id="auswahl-sammlung" className="text-display-2 font-bold group-hover:underline">
            {t('alleTitel')}
          </h2>
          <span className="max-w-text text-18 text-pretty md:text-20">{t('alleText')}</span>
          <span className="text-18 font-bold text-gold md:text-20">{t('alleAnzahl', { anzahl })}</span>
        </div>
        <ArrowRight
          aria-hidden
          className="size-8 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-rueckmeldung) motion-safe:group-hover:translate-x-2 md:size-12"
        />
      </Link>
    </section>
  );
}
