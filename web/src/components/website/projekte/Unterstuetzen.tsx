import { getTranslations } from 'next-intl/server';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { ProjekteInhalt } from '@/lib/validierung/seiteninhalte/projekte';
import { brauchtRueckfall, wiederholtTitel } from './hilfen';
import { Spenden } from './Spenden';

/**
 * Unterstützen (ADR 0055): Goldglasur über die ganze Breite, direkt vor dem Seitenabschluss. Links der Aufruf riesig, rechts der eine Weg
 * zum Spenden: Spendenstand, Konto und Knopf in einem Block (Welle 25). Ein Satz, der nur den Titel wiederholt, entfällt.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht: Sätze mit Platzhalter entfallen, ein fehlender Titel fällt auf die
 * feste Überschrift zurück.
 */
export async function Unterstuetzen({ inhalt, sprache }: { inhalt: ProjekteInhalt; sprache: Sprache }) {
  const t = await getTranslations('projekte');
  const tAllg = await getTranslations('allgemein');
  const u = inhalt.unterstuetzung;
  const titelFeld = textMitSprache(u.titel, sprache, { platzhalter: true });
  const titel = titelFeld.text || t('unterstuetzen.titel');
  const doppelt = wiederholtTitel(textMitSprache(u.text, sprache, { platzhalter: true }).text, titel, sprache);
  const rueckfall = brauchtRueckfall(sprache, [u.titel, doppelt ? null : u.text, u.dank]);
  return (
    <section aria-labelledby="unterstuetzen-titel" className="goldbuehne text-tinte">
      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-8 px-4 py-abschnitt md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:px-8 lg:gap-x-16">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h2
            id="unterstuetzen-titel"
            lang={titelFeld.text ? titelFeld.lang : undefined}
            className="text-display-1 font-bold text-balance md:max-lg:text-display-2"
          >
            {titel}
          </h2>
          {rueckfall ? <p className="text-18">{tAllg('nurDeutsch')}</p> : null}
          {doppelt ? null : (
            <Text
              feld={u.text}
              sprache={sprache}
              als="p"
              className="max-w-text text-24 leading-snug text-pretty lg:text-30 lg:leading-snug"
              platzhalter
            />
          )}
          <Text feld={u.dank} sprache={sprache} als="p" className="max-w-text text-20 leading-einleitung text-pretty" platzhalter />
        </div>
        <Spenden inhalt={inhalt} sprache={sprache} />
      </div>
    </section>
  );
}
