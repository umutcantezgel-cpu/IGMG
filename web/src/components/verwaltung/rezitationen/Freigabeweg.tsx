import { AudioLines, BadgeCheck, Check, FileSignature, ListChecks, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import type { Wegschritt, wegstand } from './stand';
import '@/app/gestaltung/rezitationen.css';

const SUREN = 114;
const ZEICHEN: Record<Wegschritt, LucideIcon> = {
  vereinbarung: FileSignature,
  aufnahmen: AudioLines,
  abgleich: ListChecks,
  freigabe: BadgeCheck,
};
const ZIEL: Record<Wegschritt, string> = {
  vereinbarung: '#rz-vereinbarung',
  aufnahmen: '#rz-suren',
  abgleich: '#rz-suren',
  freigabe: '#rz-freigabe',
};

/**
 * Der Weg einer Rezitation in den Koran-Leser (ADR 0029, 0055): Vereinbarung, Aufnahmen, Abgleich, Freigabe. Je Schritt ein
 * Stern, der sich füllt, dazu Wort und Zahl. `gross` (Detailseite): mit Erklärung und Sprung zum Abschnitt.
 */
export async function Freigabeweg({ stand, gross = false }: { stand: ReturnType<typeof wegstand>; gross?: boolean }) {
  const t = await getTranslations('verwaltung.rezitationen');
  const zahl = (anzahl: number) => t('liste.zaehler', { anzahl });
  const stationen: { schritt: Wegschritt; anteil: number; wert: string; fehlt?: boolean }[] = [
    {
      schritt: 'vereinbarung',
      anteil: stand.mitVereinbarung ? 1 : 0,
      wert: t(stand.mitVereinbarung ? 'liste.vereinbarungDa' : 'liste.vereinbarungFehlt'),
      fehlt: !stand.mitVereinbarung,
    },
    { schritt: 'aufnahmen', anteil: stand.mitTon / SUREN, wert: zahl(stand.mitTon) },
    { schritt: 'abgleich', anteil: stand.fertig / SUREN, wert: zahl(stand.fertig) },
    { schritt: 'freigabe', anteil: stand.aktiv ? 1 : 0, wert: t(stand.aktiv ? 'status.aktiv' : 'status.inaktiv') },
  ];
  return (
    <ol className="freigabeweg" data-gross={gross || undefined} aria-label={t('weg.titel')}>
      {stationen.map(({ schritt, anteil, wert, fehlt }) => {
        const Zeichen = anteil === 1 ? Check : ZEICHEN[schritt];
        const jetzt = stand.schritt === schritt;
        // Schon eine Sure zählt: Der Stern zeigt dann mindestens einen goldenen Rand
        const fuellung = anteil > 0 ? Math.max(0.2, anteil) : 0;
        const stern = (
          <span aria-hidden className="wegstern sternform" style={{ '--anteil': fuellung } as CSSProperties}>
            <Zeichen strokeWidth={anteil === 1 ? 2.5 : 1.75} />
          </span>
        );
        const name = t(`weg.${schritt}`);
        return (
          <li
            key={schritt}
            className="wegstation"
            data-stand={anteil === 1 ? 'fertig' : fehlt ? 'fehlt' : 'offen'}
            aria-current={jetzt ? 'step' : undefined}
          >
            {gross ? (
              <>
                {/* Der Stern gehört zum Link daneben: ein Ziel, ein Name */}
                {stern}
                <div className="flex min-w-0 flex-col gap-1">
                  {jetzt ? <span className="wegjetzt">{t('weg.jetzt')}</span> : null}
                  <a
                    href={ZIEL[schritt]}
                    className="self-start text-20 leading-tight font-bold text-tinte decoration-koralle decoration-2 underline-offset-4 after:absolute after:inset-0"
                  >
                    {name}
                  </a>
                  <span className={cn('font-bold tabular-nums', fehlt ? 'text-fehler' : 'text-gruen-800')}>{wert}</span>
                  <span className="text-16 leading-snug text-tinte-2">{t(`weg.erklaerung.${schritt}`)}</span>
                </div>
              </>
            ) : (
              <>
                {stern}
                <span className="flex min-w-0 flex-col leading-tight max-md:flex-row max-md:flex-wrap max-md:justify-between max-md:gap-x-3">
                  <span className="font-bold">{name}</span>
                  <span className={cn('text-16 tabular-nums', fehlt ? 'font-bold text-fehler' : 'text-tinte-2')}>{wert}</span>
                </span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
