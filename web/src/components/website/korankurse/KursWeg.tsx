import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { KursDaten } from '@/server/queries/kurse';

/** Waagerecht ab md, solange die Stationen nebeneinander lesbar bleiben; mehr Kurse stehen auch dort untereinander. */
const SPALTEN: Record<number, string> = { 2: 'md:grid md:grid-cols-2', 3: 'md:grid md:grid-cols-3', 4: 'md:grid md:grid-cols-4' };

/**
 * Kurs-Lernweg der Korankurse (AUFTRAG 4, Register B-24): die Kurse in ihrer Reihenfolge als Achtstern-Stationen an
 * einer Linie, die sich beim ersten Bild einmal von Station zu Station zeichnet; jede Station tritt hervor, wenn die
 * Linie sie erreicht (nur CSS, `lernweg-abschnitt` senkrecht bzw. `lernweg-abschnitt-quer` waagerecht, `lernweg-station`).
 * Reduzierte Bewegung und ohne Animation: Endzustand. Je Station Titel als Sprung zur Karte (`#kurs-<slug>`),
 * Zielgruppe (ab md; am Telefon steht sie gleich darunter im Register) und Anmeldeweg als Text – ein geschlossener Kurs trägt einen offenen Stern (nur Rand), nie nur eine Farbe.
 * Ab zwei Kursen; Server-Komponente ohne JavaScript.
 */
export async function KursWeg({ kurse, sprache }: { kurse: KursDaten[]; sprache: Sprache }) {
  if (kurse.length < 2) return null;
  const [t, tk] = await Promise.all([getTranslations('korankurse'), getTranslations('kurskarte')]);
  const quer = SPALTEN[kurse.length];
  const status = { register: tk('statusVoranmeldung'), join: tk('statusKeineAnmeldung'), closed: tk('statusGeschlossen') };
  return (
    <ol aria-label={t('wegLabel')} className={cn('flex flex-col', quer)} style={{ '--n': kurse.length - 1 } as CSSProperties}>
      {kurse.map((kurs, i) => {
        const titel = textMitSprache(kurs.titel, sprache);
        const geschlossen = kurs.anmeldeweg === 'closed';
        return (
          <li
            key={kurs.id}
            className={cn('relative flex gap-5', quer && 'md:flex-col md:gap-3 md:pr-6')}
            style={{ '--i': i } as CSSProperties}
          >
            {/* Linie zur nächsten Station: senkrecht von Mitte zu Mitte der Sterne, ab md waagerecht von Spalte zu Spalte */}
            {i < kurse.length - 1 ? (
              <>
                <span aria-hidden className={cn('lernweg-abschnitt absolute top-9 left-8 h-full w-2 bg-gold', quer && 'md:hidden')} />
                {quer ? (
                  <span aria-hidden className="lernweg-abschnitt-quer absolute top-8 left-9 hidden h-2 w-full bg-gold md:block" />
                ) : null}
              </>
            ) : null}
            <span aria-hidden className="lernweg-station relative grid size-18 shrink-0 place-items-center">
              <span className="absolute inset-0 bg-tinte sternform" />
              {geschlossen ? <span className="absolute inset-1 bg-papier sternform" /> : null}
              <span className={cn('relative zeit text-30 leading-none', geschlossen ? 'text-tinte' : 'text-weiss')}>{i + 1}</span>
            </span>
            <div className={cn('flex min-w-0 flex-col pb-5', quer && 'md:pb-0')}>
              <a
                href={`#kurs-${kurs.slug}`}
                lang={titel.lang}
                className="inline-flex min-h-12 items-center font-display text-24 leading-tight font-bold text-balance text-tinte decoration-gold decoration-2 underline-offset-6 hover:text-tuerkis md:items-start md:pt-2"
              >
                {titel.text}
              </a>
              {kurs.zielgruppe ? <Text feld={kurs.zielgruppe} sprache={sprache} className="text-18 text-tinte-2 max-md:hidden" /> : null}
              <span className={cn('text-18 font-bold', kurs.anmeldeweg === 'register' ? 'text-tuerkis' : 'text-tinte-2')}>
                {status[kurs.anmeldeweg]}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
