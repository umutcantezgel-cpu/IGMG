'use client';

import { Check, Mail, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type MouseEvent, type ReactNode, useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { menueZeile } from '@/components/verwaltung/register/menuezeile';
import { EINGANG_STERN, Statusstern } from '@/components/verwaltung/register/Statusstern';
import { Zeilenmenue } from '@/components/verwaltung/register/Zeilenmenue';
import { ABGESCHLOSSEN, EINGANG_STATUS, type EingangStatus } from '@/lib/eingaenge/arten';
import { setzeStatus } from '@/server/actions/eingaenge';
import { Klebebalken } from './Klebebalken';

/** Was der letzte Tipp getan hat: woher, wohin, und bei „Rückgängig“ der Stand, der wieder gelten soll */
type Schritt = { nr: number; von: string | null; nach: string | null; zurueckAuf: string | null; marke: string | null };

/** Zweimal schnell getippt soll nicht erledigen und gleich wieder öffnen; während des Speicherns bleibt der Knopf fokussierbar */
const einmal = (laeuft: boolean) => (e: MouseEvent) => {
  if (laeuft || e.detail > 1) e.preventDefault();
};

/**
 * Lesen, antworten, ablegen (Welle 21): Im Balken am unteren Rand stehen „Antworten“ und „Erledigt“, die übrigen Status im kleinen
 * Menü. „Erledigt“ startet die Löschfrist; der Tag steht danach daneben, und derselbe Knopf heißt „Rückgängig“: Er setzt den
 * alten Stand samt Frist zurück (versiegelte Marke aus `setzeStatus`). Später, ohne Marke, heißt er „Wieder öffnen“. `children` ist
 * der Sprung zur Karte „Aufnehmen“ (nur Voranmeldungen, die noch nicht aufgenommen sind). Ist der Eingang abgeschlossen, macht beides
 * Platz für `danach`, den nächsten Brief.
 */
export function Statusbalken({
  id,
  status,
  antworten,
  loeschenAb,
  hinweis,
  danach,
  children,
}: {
  id: string;
  status: EingangStatus;
  /** Mailverweis an die Person, die geschrieben hat */
  antworten?: string;
  /** Tag der Löschung als Text */
  loeschenAb?: string;
  /** Kennung des Absatzes zur Löschfrist */
  hinweis: string;
  /** Griff zum nächsten Eingang, sobald dieser abgeschlossen ist */
  danach?: ReactNode;
  children?: ReactNode;
}) {
  const t = useTranslations('verwaltung.eingaenge');
  const [letzte, speichern, laeuft] = useActionState(
    async (vorher: Schritt, fd: FormData): Promise<Schritt> => {
      const zurueck = fd.has('marke');
      return {
        nr: vorher.nr + 1,
        von: zurueck ? null : status,
        nach: zurueck ? null : String(fd.get('status')),
        zurueckAuf: zurueck ? vorher.von : null,
        marke: await setzeStatus(fd),
      };
    },
    { nr: 0, von: null, nach: null, zurueckAuf: null, marke: null },
  );
  const fertig = ABGESCHLOSSEN.has(status);
  const marke = letzte.nach === status ? letzte.marke : null;
  // „Rückgängig“ greift nicht mehr, wenn inzwischen jemand anderes entschieden hat: Das sagt der Balken, statt „gespeichert“ zu melden
  const ueberholt = !laeuft && letzte.zurueckAuf !== null && letzte.zurueckAuf !== status;
  const frist = ueberholt
    ? t('detail.statusUeberholt')
    : fertig
      ? loeschenAb
        ? t('detail.balkenFrist', { datum: loeschenAb })
        : ''
      : t('detail.balkenHinweis');
  const griff = !fertig
    ? { name: 'status', value: 'erledigt', wort: t('status.erledigt'), Zeichen: Check }
    : marke
      ? { name: 'marke', value: marke, wort: t('detail.rueckgaengig'), Zeichen: RotateCcw }
      : { name: 'status', value: 'in_bearbeitung', wort: t('detail.wiederOeffnen'), Zeichen: RotateCcw };
  return (
    <section aria-labelledby="eingang-status" className="contents">
      <Klebebalken className={danach ? 'statusbalken statusbalken-fertig' : 'statusbalken'}>
        <h2 id="eingang-status" className="sr-only">
          {t('detail.status')}
        </h2>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Statusstern key={status} ton={EINGANG_STERN[status]} className="text-18 leading-tight font-bold">
            {laeuft ? t('detail.statusLaeuft') : t(`status.${status}`)}
          </Statusstern>
          <span className="text-16 leading-tight text-tinte-2">{frist}</span>
        </div>
        <span role="status" className="sr-only">
          {ueberholt
            ? `${frist} ${t(`status.${status}`)}.`
            : letzte.nr && !laeuft
              ? `${t('detail.statusGespeichert', { status: t(`status.${status}`) })}. ${fertig ? frist : ''}`
              : null}
        </span>
        <form action={speichern} className="statusbalken-form" data-einzeln={antworten && !fertig ? undefined : ''}>
          <input type="hidden" name="id" value={id} />
          {antworten && !fertig ? (
            <Button asChild variant="outline" className="max-md:px-3">
              <a href={antworten}>
                <Mail aria-hidden />
                {t('detail.antworten')}
              </a>
            </Button>
          ) : null}
          <Button
            type="submit"
            name={griff.name}
            value={griff.value}
            variant={fertig ? 'outline' : 'default'}
            aria-describedby={hinweis}
            aria-disabled={laeuft || undefined}
            onClick={einmal(laeuft)}
            className="aria-disabled:cursor-progress max-md:px-3"
          >
            <griff.Zeichen aria-hidden />
            {griff.wort}
          </Button>
          <Zeilenmenue id="eingang-weitere-status" name={t('detail.status')}>
            {EINGANG_STATUS.filter((s) => s !== status && s !== 'erledigt').map((s) => (
              <button
                key={s}
                type="submit"
                name="status"
                value={s}
                aria-disabled={laeuft || undefined}
                onClick={(e) => {
                  einmal(laeuft)(e);
                  // Der Fokus geht zurück auf die drei Punkte, der Knopf sendet trotzdem
                  e.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
                }}
                className={menueZeile}
              >
                <Statusstern ton={EINGANG_STERN[s]}>{t(`status.${s}`)}</Statusstern>
              </button>
            ))}
            <p className="border-t border-linie px-3 pt-3 text-16 text-tinte-2">{t('detail.statusHinweis')}</p>
          </Zeilenmenue>
        </form>
        {danach ? (
          <div className="statusbalken-danach" data-frisch={letzte.nach === status ? '' : undefined}>
            {danach}
          </div>
        ) : (
          children
        )}
      </Klebebalken>
    </section>
  );
}
