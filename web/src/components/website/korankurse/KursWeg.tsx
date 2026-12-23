import '@/app/gestaltung/kursraum.css';
import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { KursDaten } from '@/server/queries/kurse';
import { Rahle } from './Rahle';

/**
 * Kurs-Lernweg der Korankurse (AUFTRAG 4, Register B-24) als Klassenzimmer (ADR 0055): je Kurs eine Rahle auf dem Teppich, in der
 * Reihenfolge der Kurse; jede tritt beim ersten Bild einmal hervor (nur CSS, `lernweg-station`). Reduzierte Bewegung und ohne
 * Animation: Endzustand. Je Station Titel als Sprung zum Kursbuch (`#kurs-<slug>`), Zielgruppe und Anmeldeweg als Text – bei
 * einem geschlossenen Kurs liegt auch das Buch geschlossen da, nie nur eine Farbe. Ab zwei Kursen; ohne JavaScript.
 */
export async function KursWeg({ kurse, sprache }: { kurse: KursDaten[]; sprache: Sprache }) {
  if (kurse.length < 2) return null;
  const [t, tk] = await Promise.all([getTranslations('korankurse'), getTranslations('kurskarte')]);
  const status = { register: tk('statusVoranmeldung'), join: tk('statusKeineAnmeldung'), closed: tk('statusGeschlossen') };
  return (
    <ol
      aria-label={t('wegLabel')}
      className="mektep-teppich"
      style={{ '--n': kurse.length - 1, '--spalten': Math.min(kurse.length, 4) } as CSSProperties}
    >
      {kurse.map((kurs, i) => {
        const titel = textMitSprache(kurs.titel, sprache);
        return (
          <li key={kurs.id} className="mektep-platz" style={{ '--i': i } as CSSProperties}>
            <Rahle nr={i + 1} geschlossen={kurs.anmeldeweg === 'closed'} className="lernweg-station h-auto w-full" />
            <div className="flex min-w-0 flex-col items-start gap-0.5 md:items-center md:text-center">
              <a
                href={`#kurs-${kurs.slug}`}
                lang={titel.lang}
                className="inline-flex min-h-12 items-center font-display text-24 leading-tight font-bold text-balance text-weiss decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-weiss hover:decoration-4 lg:text-30"
              >
                {titel.text}
              </a>
              {kurs.zielgruppe ? <Text feld={kurs.zielgruppe} sprache={sprache} className="text-18" /> : null}
              <span className="text-18 font-bold">{status[kurs.anmeldeweg]}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
