import '@/app/gestaltung/modell.css';
import type { CSSProperties } from 'react';
import { ArrowRight, Sun } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { TagNacht } from '@/components/website/Icons';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Link } from '@/i18n/link';
import { GEBETE } from '@/lib/gebetszeiten/typen';

/**
 * Die sechs Himmel der Website nebeneinander (ADR 0055): dieselbe Fliesenwand, die sonst einzeln über den Tag zieht, hier als sechs
 * Bahnen von Imsak bis Yatsı. Unter dem Zeiger geht eine Bahn weiter auf (nur CSS); die Namen stehen immer da.
 */
export async function SechsHimmel() {
  const [t, tl, tg] = await Promise.all([
    getTranslations('moscheeAnfrage.schau'),
    getTranslations('leiste'),
    getTranslations('gebetszeiten.beschreibungen'),
  ]);
  return (
    <section aria-labelledby="schau-himmel" className="bg-papier">
      <ul className="sechs-himmel">
        {GEBETE.map((g, i) => (
          <li
            key={g}
            data-licht={g}
            style={{ '--i': i } as CSSProperties}
            className="relative isolate overflow-clip text-licht-text buehne-himmel"
          >
            <Himmel
              id={`schau-${g}`}
              reihen={[3, 4, 5, 6, 7, 8]}
              kante="var(--color-papier)"
              auslauf="himmel-auslauf"
              className="top-auto -z-10 h-3/4 [&_.buehne-lichtkegel]:mask-none [&_.buehne-lichtkegel]:opacity-60 [&_.buehne-schein]:hidden"
            />
            <div className="flex flex-col gap-1 p-4 max-md:py-5 md:p-5 md:max-lg:px-2.5">
              <span className="font-display text-24 leading-tight font-bold lg:text-30">{tl(g)}</span>
              <span className="text-18 leading-snug hyphens-auto text-licht-text-2 md:max-lg:text-16">{tg(g)}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-16 gap-y-6 px-4 pt-10 pb-abschnitt md:px-8 md:pt-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <h2 id="schau-himmel" className="text-display-1 font-bold text-balance">
          {t('himmelTitel')}
        </h2>
        <div className="flex flex-col items-start gap-3">
          <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('himmelText')}</p>
          {/* Die ganze Website wechselt sofort in die Nachtfassung (ADR 0056, `nachtSkript`) */}
          <button
            type="button"
            data-nachtwahl="um"
            className="mt-2 inline-flex min-h-14 druck cursor-pointer items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
          >
            <TagNacht aria-hidden className="nur-tags size-5" />
            <Sun aria-hidden className="nur-nachts size-5" />
            <span className="nur-tags">{t('nachtAn')}</span>
            <span className="nur-nachts">{t('nachtAus')}</span>
          </button>
          <Link href="/gebetszeiten" className={WEG}>
            {t('himmelLink')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Textlink zu einer echten Seite, 48 px hoch */
export const WEG =
  'inline-flex min-h-12 items-center gap-2 text-20 font-bold text-current underline decoration-gold decoration-2 underline-offset-6 outline-current hover:text-current hover:decoration-4';
