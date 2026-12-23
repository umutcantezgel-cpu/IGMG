import '@/app/gestaltung/formular.css';
import { PencilLine } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/utils';

/** Eine Angabe auf ihrer Linie; ohne `wert` steht dort „nicht angegeben“. `verdeckt`: erst auf Tipp (Gesundheit). */
export type Blattzeile = { label: string; wert?: string; lang?: string; breit?: boolean; verdeckt?: boolean };
/** Abschnitt des Blattes; `schritt` ist der Schritt, den „Ändern“ öffnet (0 …) */
export type Blattgruppe = { titel: string; schritt: number; zeilen: Blattzeile[] };

/**
 * Angabenblatt (Welle 19, Vorbild GOV.UK „Check answers“): Vor dem Absenden liegt das ausgefüllte Papierformular da. „Ändern“ ist ein
 * Absende-Knopf mit der Nummer des Schritts (`richtung=zu-<n>`, geprüft in `wizardSchritt`) – ohne eigenes JavaScript. Kommt man von
 * dort zurück (`geaendert`), steht das Blatt an der geänderten Stelle, mit goldener Marke; dorthin geht auch der Fokus.
 * Gedruckt gibt es ein A4-Blatt ohne Knöpfe; zur Gesundheit steht dort „eingetragen“, der Wortlaut nur, wenn er aufgeklappt ist.
 */
export async function Angabenblatt({
  sprache,
  gruppen,
  geaendert,
}: {
  sprache: 'de' | 'tr' | 'en';
  gruppen: Blattgruppe[];
  geaendert?: number;
}) {
  const t = await getTranslations({ locale: sprache, namespace: 'voranmeldung' });
  const zuletzt = gruppen.findIndex((g) => g.schritt === geaendert);
  return (
    <section
      aria-labelledby="angabenblatt-titel"
      data-taglicht=""
      className={cn('druckblatt angabenblatt px-5 py-7 text-tinte md:py-10 md:pr-10 md:pl-16', zuletzt < 0 && 'angaben-kommt')}
    >
      <span aria-hidden className="angaben-loch top-[32%] hidden md:block print:hidden" />
      <span aria-hidden className="angaben-loch top-[62%] hidden md:block print:hidden" />
      <header className="pb-6">
        <p className="mb-5 font-bold text-tinte-2 md:mb-7 print:mb-0 print:font-display print:text-36 print:text-tinte">
          IGMG Wetzlar · {t('titel')}
        </p>
        <h2 id="angabenblatt-titel" className="text-30 leading-tight font-bold md:text-48 print:hidden">
          {t('blatt.titel')}
        </h2>
        <p className="mt-2 max-w-text text-18 text-pretty text-tinte-2 print:hidden">{t('blatt.text')}</p>
      </header>
      {gruppen.map((g, i) => {
        const id = `angaben-${i}`;
        const neu = i === zuletzt;
        return (
          <section
            key={g.titel}
            aria-labelledby={id}
            data-fokus={neu ? 'hier' : undefined}
            tabIndex={neu ? -1 : undefined}
            className={cn('angaben-gruppe border-t-2 border-tinte pt-3 pb-7 outline-none', neu && 'angaben-neu')}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id={id} className="text-20 leading-tight font-bold md:text-24">
                {g.titel}
              </h3>
              <button
                type="submit"
                name="richtung"
                value={`zu-${g.schritt}`}
                className="-mr-3 inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill px-3 text-18 font-bold underline decoration-2 underline-offset-4 transition duration-(--dauer-rueckmeldung) hover:bg-gruen-100"
              >
                <PencilLine aria-hidden className="size-5" />
                <span>
                  {t('blatt.aendern')}
                  <span className="sr-only">: {g.titel}</span>
                </span>
              </button>
            </div>
            <dl className="mt-1 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {g.zeilen.map((z, nr) => (
                <div key={nr} className={cn('flex min-w-0 flex-col justify-end border-b border-rand pb-1', z.breit && 'sm:col-span-full')}>
                  <dt className="text-16 leading-snug text-tinte-2">{z.label}</dt>
                  <dd lang={z.lang} className="min-w-0 text-20 leading-snug font-bold wrap-anywhere text-gruen-800 md:text-24">
                    {!z.wert ? (
                      <span className="font-normal text-tinte-2">{t('blatt.leer')}</span>
                    ) : z.verdeckt ? (
                      <details>
                        <summary className="flex min-h-12 cursor-pointer items-center underline decoration-2 underline-offset-4 print:min-h-0 print:no-underline">
                          <span className="print:hidden">{t('blatt.zeigen')}</span>
                          <span className="hidden print:inline">{t('blatt.eingetragen')}</span>
                        </summary>
                        <p className="pb-2 text-18 font-normal whitespace-pre-line text-tinte">{z.wert}</p>
                      </details>
                    ) : (
                      z.wert
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </section>
  );
}
