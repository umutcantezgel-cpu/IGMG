import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AnmeldeBuehne, TAFEL } from './AnmeldeBuehne';
import { KontoHuelle } from './KontoHuelle';
import type { Ziel } from '@/i18n/navigation';

/**
 * Rahmen der Konto-Einstiegsseiten (Anmelden, Registrieren, Einladung, Passwort): Kopf und Fuß der Website, darunter
 * die Anmeldebühne im Licht der Tageszeit mit der weißen Tafel (h1 + Formular) und – ab 1024 px links daneben, auf dem
 * Telefon darunter – eine kurze Einordnung, was das Gemeinde-Konto bietet.
 */
export async function KontoEinstieg({
  seite,
  sprachZiel,
  titel,
  untertitel,
  children,
  ohneEinordnung = false,
  konto,
}: {
  seite: string;
  sprachZiel: Ziel;
  titel: string;
  untertitel?: string;
  children: ReactNode;
  ohneEinordnung?: boolean;
  /** Angemeldet (z. B. Pflicht-Einrichtung des zweiten Faktors): Kopf mit Kontoschaltfläche statt „Anmelden“. */
  konto?: { anzeigename: string };
}) {
  const t = await getTranslations('konto.einordnung');
  const punkte = [t('punkt1'), t('punkt2'), t('punkt3'), t('punkt4')];
  const kennung = <p className="text-20 font-bold text-licht-text-2">{t('kennung')}</p>;
  const karte = (
    <div className={TAFEL}>
      <h1 className="text-display-2 font-bold text-balance">{titel}</h1>
      {untertitel ? <p className="mt-3 text-pretty text-tinte-2">{untertitel}</p> : null}
      <div className="mt-6">{children}</div>
    </div>
  );
  return (
    <KontoHuelle seite={seite} sprachZiel={sprachZiel} konto={konto}>
      <AnmeldeBuehne>
        {ohneEinordnung ? (
          // Ohne Einordnung (Passwort, Pflicht-Faktor): eine mittige Spalte in Dialogbreite – Platz für QR und Ersatzcodes
          <div className="mx-auto flex max-w-(--container-dialog) flex-col gap-5 px-4 pt-8 pb-24 md:px-8 md:pt-14 md:pb-32">
            {kennung}
            {karte}
          </div>
        ) : (
          <div className="mx-auto grid max-w-(--container-inhalt) gap-12 px-4 pt-6 pb-28 md:px-8 md:pt-14 md:pb-32 lg:raster-formularspalte lg:gap-20 lg:pt-20">
            <div className="flex flex-col gap-6 max-lg:order-2 lg:sticky lg:top-28 lg:self-start">
              {kennung}
              <p className="font-display text-display-1 font-bold tracking-titel text-balance">{t('titel')}</p>
              <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{t('text')}</p>
              <ul className="flex max-w-text flex-col border-b-2 border-licht-text/30">
                {punkte.map((text) => (
                  <li key={text} className="flex items-center gap-4 border-t-2 border-licht-text/30 py-3 text-20 font-bold">
                    <span aria-hidden className="size-4 shrink-0 bg-licht-knopf sternform" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            {karte}
          </div>
        )}
      </AnmeldeBuehne>
    </KontoHuelle>
  );
}
