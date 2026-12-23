'use client';

import { Eye, LockKeyhole } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type Ref, useRef, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Siegel } from '@/components/verwaltung/freigaben/Siegel';
import { Meldung } from '@/components/verwaltung/Meldung';
import { type KontextErgebnis, meldungsKontextLaden, nachrichtEntfernen } from '@/server/actions/kinderschutz';
import { GrundFormular } from './GrundFormular';

const zeitFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Berlin' });

/**
 * S-11: Der Kontext einer Meldung (gemeldete Nachricht ±10) erscheint erst nach ausdrücklichem Klick – nie beim
 * Laden der Seite oder durch Vorabruf. Jede Einsicht steht im Moderationsprotokoll. Nachrichten lassen sich mit Grund
 * entfernen (S-09); der Text bleibt danach nur in diesem gesicherten Kontext der Meldung.
 * Gestaltung (ADR 0055): Der Kontext liegt in einem versiegelten Umschlag; wer ihn öffnet, bricht sichtbar ein Siegel.
 */
export function KontextAnsicht({ meldungId, darfBearbeiten }: { meldungId: string; darfBearbeiten: boolean }) {
  const t = useTranslations('verwaltung.kinderschutz');
  const [ergebnis, setErgebnis] = useState<KontextErgebnis | null>(null);
  const [laeuft, starte] = useTransition();
  const listeRef = useRef<HTMLDivElement>(null);

  function laden() {
    starte(async () => {
      const e = await meldungsKontextLaden(meldungId);
      setErgebnis(e);
      requestAnimationFrame(() => listeRef.current?.focus());
    });
  }

  if (!ergebnis || !('ok' in ergebnis))
    return (
      <div className="flex flex-col gap-4">
        {ergebnis && 'fehler' in ergebnis && ergebnis.fehler ? (
          <Meldung art="fehler">
            <p>{t(`fehler.${ergebnis.fehler}`)}</p>
          </Meldung>
        ) : null}
        <div className="relative isolate flex flex-col items-center gap-5 overflow-clip bg-gruen-950 px-5 pb-8 text-center text-weiss max-md:-mx-4 md:px-10 md:pb-12">
          <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 top-0 -z-10 h-32 w-full md:h-44">
            <path d="M0 0h100L50 34Z" className="fill-gruen-800" />
          </svg>
          <Siegel className="mt-16 size-32 md:mt-24 md:size-40">
            <LockKeyhole aria-hidden className="size-10 md:size-12" />
          </Siegel>
          <p className="max-w-text text-pretty">{t('kontext.hinweis')}</p>
          <Button type="button" variant="outline" onClick={laden} disabled={laeuft}>
            <Eye aria-hidden />
            {laeuft ? t('laeuft') : t('kontext.anzeigen')}
          </Button>
        </div>
      </div>
    );

  return <Kontextblatt ref={listeRef} ergebnis={ergebnis} darfBearbeiten={darfBearbeiten} />;
}

/** Das Blatt aus dem geöffneten Umschlag: Angabe der meldenden Person, dann die Nachrichten; die gemeldete ist hervorgehoben */
export function Kontextblatt({
  ergebnis,
  darfBearbeiten,
  ref,
}: {
  ergebnis: Extract<KontextErgebnis, { ok: true }>;
  darfBearbeiten: boolean;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations('verwaltung.kinderschutz');
  return (
    <div ref={ref} tabIndex={-1} className="schreibblatt flex flex-col gap-5 outline-none">
      {ergebnis.freitext ? (
        <div className="bg-gold p-4 text-tinte md:p-5">
          <p className="text-16 font-bold">{t('kontext.freitext')}</p>
          <p className="text-20 leading-snug wrap-anywhere">{ergebnis.freitext}</p>
        </div>
      ) : null}
      <ol aria-label={t('kontext.liste')} className="flex flex-col">
        {ergebnis.kontext.map((n) => (
          <li
            key={n.id}
            className={
              n.gemeldet ? 'my-2 border-2 border-fehler bg-fehler-toenung p-4 md:-mx-4' : 'border-t border-linie py-3 first:border-t-0'
            }
          >
            <p className="flex flex-wrap items-baseline gap-x-3 text-16 text-tinte-2">
              <span className="font-bold text-tinte">{n.name || t('kontext.unbekannt')}</span>
              <span className="tabular-nums">{zeitFormat.format(new Date(n.zeit))}</span>
              {n.gemeldet ? <span className="ms-auto bg-fehler px-2 font-bold text-weiss">{t('kontext.gemeldet')}</span> : null}
            </p>
            <p
              className={
                n.gemeldet ? 'text-20 leading-snug font-bold wrap-anywhere whitespace-pre-line' : 'wrap-anywhere whitespace-pre-line'
              }
            >
              {n.text}
            </p>
            {darfBearbeiten ? (
              <details>
                <summary className="min-h-12 cursor-pointer content-center text-16 font-bold text-gruen-800">
                  {t('aktion.entfernen')}
                </summary>
                <GrundFormular
                  aktion={nachrichtEntfernen}
                  felder={{ nachrichtId: String(n.id) }}
                  knopf={t('aktion.entfernenKnopf')}
                  gefahr
                />
              </details>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
