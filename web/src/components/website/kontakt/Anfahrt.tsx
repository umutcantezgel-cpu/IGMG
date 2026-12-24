import { Bus, Car, Footprints } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { textMitSprache } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { cn } from '@/lib/utils';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { KarteNachKlick } from './KarteNachKlick';
import { osmEinbettung } from './karte';

/** Wege mit Text; ein Weg, der nur aus Platzhaltern „[…]“ besteht (etwa Haltestelle und Linien), entfällt ganz. */
function wegeAus(kontakt: SeitenInhalt<'kontakt'>, sprache: Locale) {
  return [
    { schluessel: 'oeffentlich', Icon: Bus, feld: kontakt.anfahrtOeffentlich },
    { schluessel: 'auto', Icon: Car, feld: kontakt.anfahrtAuto },
    { schluessel: 'fuss', Icon: Footprints, feld: kontakt.anfahrtFuss },
  ]
    .map((weg) => ({ ...weg, ...textMitSprache(weg.feld, sprache, { platzhalter: true }) }))
    .filter((weg) => weg.text);
}

/**
 * Gibt es den Abschnitt „Anfahrt“ (und das Schild „den Weg finden“)? Erst mit Anschrift oder Lage: Ohne sie stünden dort nur die
 * Hinweise, die schon beim Besuchsweg stehen (Welle 21, B3). Der Anker #karte zeigt dann dorthin.
 */
export function hatAnfahrt(kontakt: SeitenInhalt<'kontakt'>): boolean {
  return Boolean(kontakt.koordinaten || angabe(kontakt.adresse));
}

/**
 * Anfahrt: die Auskunft groß („5 Minuten vom Hauptbahnhof“), der Weg klein darüber, Texte aus dem Seiteninhalt und die Kartenfläche, die erst nach einem Klick
 * lädt. Ohne bestätigte Koordinaten (M-010) gibt es keine Kartenfläche; ohne Anschrift und Koordinaten entfällt der Abschnitt
 * (`hatAnfahrt`).
 */
export async function Anfahrt({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('kontakt');
  const wege = wegeAus(kontakt, sprache);
  const einbettung = kontakt.koordinaten ? osmEinbettung(kontakt.koordinaten) : undefined;
  if (!hatAnfahrt(kontakt)) return null;
  const adresse = angabe(kontakt.adresse);
  return (
    <section
      id="karte"
      aria-labelledby="kontakt-anfahrt"
      className={cn(
        'grid scroll-mt-32 gap-x-16 gap-y-8',
        einbettung ? 'items-stretch lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]' : 'items-start',
      )}
    >
      <div
        className={cn(
          'flex min-w-0 flex-col gap-8',
          !einbettung &&
            'md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16',
        )}
      >
        <h2 id="kontakt-anfahrt" className="text-display-2 font-bold text-balance">
          {t('anfahrt.titel')}
        </h2>
        {wege.length > 0 ? (
          <div className="border-b-2 border-tinte">
            {wege.map(({ schluessel, Icon, text, lang }) => (
              <div key={schluessel} className="flex flex-col gap-2 border-t-2 border-tinte py-6 max-md:gap-1 max-md:py-4 md:py-8">
                <div className="flex items-center gap-3 text-gruen-700">
                  <Icon aria-hidden className="size-7 shrink-0" />
                  <h3 className="text-20 leading-tight font-bold md:text-24">{t(`anfahrt.${schluessel}`)}</h3>
                </div>
                <p
                  lang={lang}
                  className={cn(
                    'text-pretty',
                    // Kurze Angaben sind die Antwort selbst und stehen groß; längere Beschreibungen in Lesegröße
                    text.length <= 90
                      ? 'font-display text-24 leading-tight font-bold md:text-36 xl:text-48'
                      : 'max-w-text text-20 leading-einleitung md:text-24',
                  )}
                >
                  {text}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {einbettung ? (
        <div className="flex min-w-0 flex-col">
          <KarteNachKlick
            einbettung={einbettung}
            texte={{
              platzhalter: adresse ? t('karte.platzhalter', { adresse }) : t('karte.ohneAdresse'),
              laden: t('karte.laden'),
              hinweis: t('karte.hinweis'),
              iframeTitel: adresse ? t('karte.iframeTitel', { adresse }) : t('karte.ohneAdresse'),
            }}
          />
        </div>
      ) : null}
    </section>
  );
}
