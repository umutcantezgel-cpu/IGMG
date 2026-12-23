'use client';

import { CircleAlert, Images } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type CSSProperties, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Medienbild, verhaeltnis } from '@/components/verwaltung/medien/Medienkachel';
import { Fliese } from '@/components/website/ornament/Fliese';
import type { BildWahl } from '@/server/queries/verwaltung/medien';
import { MedienWahlDialog, type MedienWahlHandle } from './MedienWahlDialog';

export type BildFeldProps = {
  /** Feld-ID: die Schaltfläche „Bild wählen“ trägt sie, damit Fehler-Sprungverweise dorthin führen. */
  id: string;
  /** Auswählbare Bilder aus der Mediathek (`ladeBildAuswahl`). */
  bilder: BildWahl[];
  /** Gespeicherte Medien-ID oder leer für kein Bild. */
  startwert: string;
  /** Fehlertext, bereits übersetzt. */
  fehler?: string;
};

/**
 * Bildfeld eines Formulars (C11b): gewähltes Bild als verborgenes Feld `bildId` (leer = kein Bild), Vorschau im echten
 * Seitenverhältnis mit Name und Beschreibung aus der Mediathek (ohne Bild eine blasse Fliese) und Knöpfe zum Wählen, Ändern und Entfernen. Ist der Startwert nicht in der Liste (etwa im
 * Papierkorb), steht ein Hinweis, und der Wert bleibt entfernbar.
 */
export function BildFeld(props: BildFeldProps) {
  // Nach einer Serverantwort ändert sich der Startwert; dann übernimmt das Feld ihn, indem es neu aufgebaut wird.
  return <BildFeldKern key={props.startwert} {...props} />;
}

function BildFeldKern({ id, bilder, startwert, fehler }: BildFeldProps) {
  const t = useTranslations('verwaltung.medienwahl');
  const [wert, setWert] = useState(startwert);
  const wahl = useRef<MedienWahlHandle>(null);
  // Der Auslöser bleibt an derselben Stelle; nach „Bild entfernen“ behält er den Fokus.
  const ausloeser = useRef<HTMLButtonElement>(null);
  const labelId = `${id}-label`;
  const hinweisId = `${id}-hinweis`;
  const fehlerId = `${id}-fehler`;
  const bild = bilder.find((b) => b.id === wert);
  const beschreibung = fehler ? `${hinweisId} ${fehlerId}` : hinweisId;

  async function bildWaehlen() {
    const ergebnis = await wahl.current?.waehle();
    if (ergebnis) setWert(ergebnis.mediumId);
  }

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <span id={labelId} className="font-bold">
        {t('feldTitel')}
      </span>
      <p id={hinweisId} className="text-16 text-tinte-2">
        {t('feldHinweis')}
      </p>
      <input type="hidden" name="bildId" value={wert} />
      <div className="mt-1 flex flex-col gap-x-6 gap-y-4 sm:flex-row sm:items-center">
        <div className="bildfeld" style={{ '--v': bild ? verhaeltnis(bild.breite, bild.hoehe) : 1.5 } as CSSProperties}>
          {bild ? (
            <Medienbild typ="image/*" url={bild.url} alt={bild.alt} breite={bild.breite} hoehe={bild.hoehe} />
          ) : (
            <Fliese kennung={id} ton="gruen" ausschnitt={360} className="absolute inset-0 size-full opacity-40" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
          {bild ? (
            <p className="flex flex-col text-16 leading-snug">
              {bild.dateiname ? <span className="line-clamp-2 text-18 font-bold wrap-anywhere">{bild.dateiname}</span> : null}
              <span className="line-clamp-3 text-tinte-2">{bild.alt}</span>
            </p>
          ) : (
            <p className="text-18 leading-snug">{wert ? t('unbekannt') : t('keinBild')}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              ref={ausloeser}
              id={id}
              type="button"
              variant="outline"
              aria-invalid={fehler ? true : undefined}
              aria-describedby={beschreibung}
              onClick={() => {
                void bildWaehlen();
              }}
            >
              <Images aria-hidden />
              {wert ? t('bildAendern') : t('bildWaehlen')}
            </Button>
            {wert ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setWert('');
                  ausloeser.current?.focus();
                }}
              >
                {t('bildEntfernen')}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      {fehler ? (
        <p id={fehlerId} className="flex items-start gap-1.5 text-16 font-bold text-fehler">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{fehler}</span>
        </p>
      ) : null}
      <MedienWahlDialog ref={wahl} bilder={bilder} />
    </div>
  );
}
