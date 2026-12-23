import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import type { HadithBuchKurz } from '@/server/queries/hadith';
import { BuchStern } from './BuchStern';

/**
 * Register der Bücher von Sahih al-Bukhari (ADR 0055, wie das Suren-Register, ab xl drei Spalten): Nummer im Achtstern, Titel der Quelle
 * (Englisch, `lang="en"`), Anzahl. Die Linie unter der Zeile ist so weit ausgezogen, wie das Buch Hadithe hat (Wurzel,
 * damit auch kleine Bücher sichtbar bleiben). Jede Zeile ist ein einziger Link; Stern und Titel sind für den
 * Seitenwechsel markiert (Hadith-Buch → Kopf, AUFTRAG 4). Server-Komponente.
 */
export async function BuchKacheln({ buecher }: { buecher: HadithBuchKurz[] }) {
  const t = await getTranslations('hadith.bukhari');
  const groesstes = Math.max(...buecher.map((b) => b.anzahl));
  return (
    <ul className="grid border-t-2 border-tinte lg:grid-cols-2 lg:gap-x-16 xl:grid-cols-3 xl:gap-x-10">
      {buecher.map((b) => (
        <li key={b.nr} className="relative">
          <Link
            href={{ pathname: '/hadith/bukhari/[buch]', params: { buch: String(b.nr) } }}
            data-morph-karte={`hb-${b.nr}`}
            className="group flex h-full min-h-20 items-center gap-4 py-3 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-kobalt hover:text-weiss md:-mx-4 md:min-h-26 md:gap-6 md:px-4 xl:gap-4"
          >
            <BuchStern nr={b.nr} art="zeile" morph="bild" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="sr-only">{t('buch', { nr: b.nr })}: </span>
              <span
                lang="en"
                data-morph="titel"
                className="font-display text-20 leading-tight font-semibold tracking-titel break-words md:text-24 xl:text-20 xl:leading-tight"
              >
                {b.titelEn}
              </span>
              <span className="text-16 text-tinte-2 group-hover:text-weiss">{t('anzahl', { anzahl: b.anzahl })}</span>
            </span>
          </Link>
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-linie">
            <span className="block h-full bg-kobalt" style={{ width: `${(Math.sqrt(b.anzahl / groesstes) * 100).toFixed(1)}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
