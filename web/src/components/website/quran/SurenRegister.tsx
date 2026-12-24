import '@/app/gestaltung/register.css';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { surenSchluessel } from '@/lib/quran/suche';
import { surenName } from '@/lib/quran/surennamen';
import type { SureKurz } from '@/server/queries/quran';

/**
 * Suren-Register der Übersicht (O-Q01, ADR 0055): ab md zwei, ab xl drei, am Großbild vier Spalten kräftiger Zeilen statt 114 Kästen – Nummer, Umschrift mit
 * Ort und Verszahl, rechts der arabische Name groß als Schriftbild (Name aus der Quelle, kein Korantext). Die Linie unter
 * der Zeile zieht sich beim Hereinrollen so weit aus, wie die Sure lang ist (`suren-mass`, gleiche Rechnung wie die Skyline im Kopf). Zeile → Kopf der
 * Surenseite als Morph (morph.ts). `data-suche` trägt die vereinfachten Namen für die Suche im Browser, den türkischen in jeder Sprache. Ohne Vorabruf
 * (114 große Seiten). Am Telefon höchstens 60 px je Zeile (Sichtabnahme K-3). Hinter der Nummer der Zeile unter Zeiger
 * oder Fokus sitzt ein Goldstern, der von Zeile zu Zeile gleitet (Randrosen des Mushaf, `randrose` in register.css).
 */
export async function SurenRegister({ suren }: { suren: (SureKurz & { quellname?: string })[] }) {
  const t = await getTranslations('quranSeite');
  const laengste = Math.max(...suren.map((s) => s.verseAnzahl));
  return (
    <div className="randrose-feld">
      <ul className="grid border-t-2 border-tinte md:grid-cols-2 md:gap-x-8 lg:gap-x-16 xl:grid-cols-3 xl:gap-x-10 wand:grid-cols-[repeat(auto-fill,minmax(24rem,1fr))] wand:gap-x-14">
        {suren.map((s) => (
          <li
            key={s.nr}
            data-nr={s.nr}
            data-gleitet={s.nr}
            data-suche={surenSchluessel(s.umschrift, s.quellname ?? s.umschrift, surenName(s.nr, '', 'tr'), s.nameAr)}
            className="randrose-zeile relative"
          >
            <Link
              href={{ pathname: '/quran/[sure]', params: { sure: String(s.nr) } }}
              prefetch={false}
              data-morph-karte={`s-${s.nr}`}
              className="group grid min-h-15 grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 py-1.5 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-zypresse hover:text-weiss md:-mx-4 md:min-h-22 md:grid-cols-[3rem_minmax(0,1fr)_auto] md:gap-x-3 md:px-4 md:py-3 lg:grid-cols-[3.5rem_minmax(0,1fr)_auto] lg:gap-x-3 xl:min-h-20"
            >
              <span data-morph="bild" className="randrose-ort text-center zeit text-20 leading-none text-tinte-3 md:text-24 lg:text-30">
                {s.nr}
              </span>
              <span className="flex min-w-0 flex-col md:gap-0.5">
                <span data-morph="titel" className="font-display text-20 leading-tight font-semibold tracking-titel break-words lg:text-24">
                  {s.umschrift}
                </span>
                <span className="text-16 leading-snug text-tinte-2 group-hover:text-weiss">
                  {s.ort ? `${t(`ort.${s.ort}`)} · ` : ''}
                  {t('versAnzahl', { anzahl: s.verseAnzahl })}
                </span>
              </span>
              <span
                lang="ar"
                dir="rtl"
                data-morph="name"
                className="shrink-0 font-kufi text-24 leading-tight font-semibold text-gruen-700 group-hover:text-weiss lg:text-30 lg:leading-tight"
              >
                {s.nameAr}
              </span>
            </Link>
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-linie">
              <span
                className="suren-mass block h-full bg-zypresse"
                style={{ width: `${(Math.sqrt(s.verseAnzahl / laengste) * 100).toFixed(1)}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      <span aria-hidden className="randrose" />
    </div>
  );
}
