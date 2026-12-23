import { getTranslations } from 'next-intl/server';
import { Stern8 } from '@/components/website/Icons';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { Gitter } from '@/components/website/ornament/Gitter';

/** Spendenbereiche, für die Hasene sammelt (nur Namen – keine Beträge, keine Regeln; G-06). */
export const HASENE_BEREICHE = ['kurban', 'zakat', 'fitra', 'nothilfe'] as const;

/**
 * Band „Weltweit helfen mit Hasene“ auf /spenden, über die ganze Breite in eigener Glasur (Plan Marktstart P7): Kurban, Zakat, Fitra und Nothilfe laufen über die
 * Hilfsorganisation des Dachverbands, HASENE International e. V. – der Kasten sagt deutlich, dass diese Spenden nicht an die
 * Gemeinde gehen; die Fitra nimmt zusätzlich auch die Gemeinde entgegen (E-046 Nr. 1). Bewusst ohne GiroCode, ohne
 * Bankverbindung und ohne Feld in der Einstellung „spenden“: Ein Konto des Dachverbands darf nie wie das Gemeindekonto
 * aussehen. Links nur über das Netzwerk-Verzeichnis (Hasene, Zakat-Rechner), keine Anfrage beim Aufruf (K-14).
 * Server-Komponente ohne Client-Code (K-12).
 */
export async function HaseneKasten() {
  const t = await getTranslations('spenden.hasene');
  return (
    <section
      aria-labelledby="spenden-hasene"
      data-spenden="hasene"
      className="relative isolate overflow-clip border-t-8 border-papier bg-zypresse text-weiss"
    >
      <Gitter
        art="acht"
        groesse={220}
        winkel={67.5}
        strich={1}
        className="absolute inset-y-0 right-0 -z-10 h-full w-full text-gold opacity-25 lg:w-1/2"
      />
      <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <h2 id="spenden-hasene" className="scroll-mt-12 text-display-1 font-bold text-balance">
              {t('titel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('text')}</p>
            {/* Fitra: zweiter Weg über die Gemeinde gleich am Empfänger-Hinweis (E-046 Nr. 1); zur Weitergabe nichts (G-05) */}
            <div className="flex max-w-text flex-col gap-2 border-t-4 border-gold pt-5">
              <p className="text-24 leading-snug font-bold text-pretty">{t('empfaenger')}</p>
              <p className="text-18">{t('fitra')}</p>
            </div>
            <p className="max-w-text text-18">{t('gemeinde')}</p>
          </div>
          <div className="flex flex-col gap-4">
            <h3 id="spenden-hasene-bereiche" className="font-text text-20 font-bold tracking-normal">
              {t('bereicheTitel')}
            </h3>
            {/* Telefon: ein laufender Satz mit Achtsternen; ab lg vier große Zeilen */}
            <ul aria-labelledby="spenden-hasene-bereiche" className="flex flex-wrap gap-x-5 gap-y-1 lg:flex-col lg:gap-0">
              {HASENE_BEREICHE.map((b) => (
                <li
                  key={b}
                  className="flex items-center gap-3 font-display text-display-2 leading-tight font-bold lg:border-t-2 lg:border-current lg:py-2.5"
                >
                  <Stern8 aria-hidden className="size-5 shrink-0 text-gold lg:hidden" />
                  {t(`bereiche.${b}`)}
                </li>
              ))}
            </ul>
            <Verweisliste eintraege={['hasene', 'zakatRechner']} ton="flaeche" />
          </div>
        </div>
      </div>
    </section>
  );
}
