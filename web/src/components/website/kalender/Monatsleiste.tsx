import '@/app/gestaltung/jahr.css';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import type { KalenderTag } from '@/lib/kalender/abgleich';
import { monatText, tageImMonat, tagPlus } from '@/lib/kalender/raster';
import { klassen } from '@/lib/klassen';
import { datumVon, LOCALE } from './MonatsKalender';

/** Kurzer Monatsname ohne Punkt („Dez“) – immer der Anfang des vollen Namens im `aria-label`. */
export const monatKurz = (monat: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(datumVon(`${monat}-01`)).replace('.', '');

const prozent = (x: number) => `${(x * 100).toFixed(1)}%`;

/**
 * Das Jahr auf einer Linie (Welle 16): Sprungmarken zu den zwölf Monaten, darüber sitzt jeder besondere Tag als Stern genau an
 * seiner Stelle (gefüllt = bestätigt, Umriss = vorläufig), der Ramadan ist ein helles Band, heute ein goldener Strich. Alles aus
 * denselben Daten wie das Register; die Zeichen sind Schmuck, Text und Reihenfolge stehen dort. Am Telefon wischbar.
 */
export async function Monatsleiste({
  monate,
  heute,
  tage,
  sprache,
}: {
  monate: string[];
  heute: string;
  tage: KalenderTag[];
  sprache: Locale;
}) {
  const t = await getTranslations('kalender');
  const locale = LOCALE[sprache];
  return (
    <nav aria-label={t('inhalt')}>
      <ul className="wischreihe [--wischbreite:4.5rem] max-md:gap-0 md:grid md:grid-cols-6 md:gap-y-4 lg:grid-cols-12">
        {monate.map((m, i) => {
          const n = tageImMonat(m);
          const ramadan = Array.from({ length: n }, (_, d) => d).filter(
            (d) => hijriDatum(`${m}-${String(d + 1).padStart(2, '0')}`).monat === 9,
          );
          return (
            <li key={m} className="jahresleiste-monat">
              <span aria-hidden className="jahresleiste-spur">
                {ramadan.length ? (
                  <span
                    className="jahresleiste-band"
                    style={{ left: prozent(ramadan[0] / n), width: prozent((ramadan[ramadan.length - 1] + 1 - ramadan[0]) / n) }}
                  >
                    {/* Der Name steht am Anfang des Bands und darf über die Monatsgrenze laufen */}
                    {hijriDatum(`${m}-${String(ramadan[0] + 1).padStart(2, '0')}`).tag === 1 ? t('ramadan') : null}
                  </span>
                ) : null}
                {heute.startsWith(m) ? (
                  <span data-nur-heute className="jahresleiste-heute" style={{ left: prozent((Number(heute.slice(8)) - 0.5) / n) }} />
                ) : null}
                {tage
                  // Vorabend und Fest liegen einen Tag auseinander: ein Stern genügt, zwei verdecken sich
                  .filter((b) => b.datum.startsWith(m) && !tage.some((x) => x.datum === tagPlus(b.datum, 1)))
                  .map((b) => (
                    <span
                      key={b.id}
                      className={klassen('jahresleiste-stern', b.datum < heute && 'opacity-55')}
                      data-offen={b.vorlaeufig ? '' : undefined}
                      style={{ left: prozent((Number(b.datum.slice(8)) - 0.5) / n) }}
                    />
                  ))}
              </span>
              {/* Der Name beginnt mit dem sichtbaren Text (Sprachsteuerung, WCAG 2.5.3) */}
              <a
                href={`#monat-${m}`}
                aria-label={`${monatKurz(m, locale)} ${m.slice(0, 4)} – ${t('zumMonat', { monat: monatText(m, locale) })}`}
                className="group flex min-h-14 flex-col justify-start pt-1.5 text-weiss no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:text-gold"
              >
                <span className="font-display text-20 leading-tight font-bold md:text-24">{monatKurz(m, locale)}</span>{' '}
                <span className="text-16 leading-tight tabular-nums">{i === 0 || m.endsWith('-01') ? m.slice(0, 4) : ' '}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
