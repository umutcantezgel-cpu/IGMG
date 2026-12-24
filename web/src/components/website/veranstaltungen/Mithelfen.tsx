import '@/app/gestaltung/dienstwand.css';
import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Geraet } from '@/components/ehrenamt/Geraete';
import { Geraetevorrat } from '@/components/ehrenamt/Geraetevorrat';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { Bedarf } from '@/lib/ehrenamt/oeffentlich';
import { funktionAn } from '@/lib/funktionen';
import { cn } from '@/lib/utils';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/**
 * „Mithelfen“ auf den Seiten der Veranstaltungen: Was noch fehlt, hängt als leerer Umriss an der Wand, darunter das feste Wort und die
 * Zahl. Fehlt nichts oder ist der Bereich aus, gibt es den Abschnitt nicht. `schmal`: in der Seitenspalte eines Termins, sonst als Wand
 * über die ganze Breite. Kein Skript; ob jemand angemeldet ist, weiß die statische Seite nicht, das klärt die Anmeldung.
 */
export async function Mithelfen({ bedarf, schmal = false }: { bedarf: readonly Bedarf[]; schmal?: boolean }) {
  if (!bedarf.length || !(await funktionAn('ehrenamt'))) return null;
  const sprache = (await getLocale()) as Locale;
  const [t, konten] = await Promise.all([getTranslations('ehrenamt'), funktionAn('konten')]);
  return (
    <section aria-labelledby="mithelfen" className="dienst-wand dienst-ruf print:hidden" data-schmal={schmal || undefined}>
      <Geraetevorrat symbole={bedarf.map((b) => b.symbol)} />
      <div
        className={cn(
          'mx-auto flex flex-col',
          schmal ? 'gap-6 p-5' : 'max-w-(--container-inhalt) gap-8 px-4 py-12 md:gap-10 md:px-8 md:py-16',
        )}
      >
        <h2
          id="mithelfen"
          className={cn(
            'flex flex-wrap items-center gap-x-4 gap-y-1 leading-tight font-bold',
            schmal ? 'text-24 md:text-30' : 'text-36 md:text-48',
          )}
        >
          {t('titel')}
          {vorfuehrung() ? <span className="bg-weiss px-3 py-0.5 text-18 leading-normal text-tinte">{t('beispiel')}</span> : null}
        </h2>
        <ul className="dienst-bedarf" data-zahl={bedarf.length}>
          {bedarf.map((b) => (
            <li key={b.symbol} className="dienst-platz">
              <Geraet symbol={b.symbol} />
              <strong className="mt-1 text-18 leading-tight md:text-20">{t(`symbol.${b.symbol}`)}</strong>
              <span className="text-18 leading-tight">{t('frei', { n: b.frei })}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          {konten ? (
            <Link
              href={{ pathname: '/anmelden', query: { weiter: pfadFuer('/mein-bereich/ehrenamt', sprache) } }}
              prefetch={false}
              className="dienst-ruft inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
            >
              {t('zusagen')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          ) : null}
          <Link
            href="/kontakt"
            className="inline-flex min-h-12 items-center text-18 font-bold text-gruen-950 underline decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-4"
          >
            {t('ohneKonto')}
          </Link>
        </div>
      </div>
    </section>
  );
}
