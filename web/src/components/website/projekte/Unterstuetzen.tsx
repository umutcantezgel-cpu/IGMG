import { Heart } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Text, textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { ProjekteInhalt } from '@/lib/validierung/seiteninhalte/projekte';
import { brauchtRueckfall } from './hilfen';
import { Spenden } from './Spenden';

/**
 * Unterstützen (ADR 0055): Goldglasur über die ganze Breite, direkt vor dem Seitenabschluss. Links der Aufruf riesig mit
 * zwei Wegen, rechts Spendenstand und Bankverbindung ohne Kasten.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht: Sätze mit Platzhalter entfallen, ein fehlender Titel fällt auf die
 * feste Überschrift zurück. Steht noch keine Bankverbindung auf dieser Seite, führt „Jetzt spenden“ zur Seite „Spenden“, und
 * „Kontakt aufnehmen“ steht nur einmal, beim Spendenkonto.
 */
export async function Unterstuetzen({ inhalt, sprache }: { inhalt: ProjekteInhalt; sprache: Sprache }) {
  const t = await getTranslations('projekte');
  const tAllg = await getTranslations('allgemein');
  const u = inhalt.unterstuetzung;
  const titelFeld = textMitSprache(u.titel, sprache, { platzhalter: true });
  const titel = titelFeld.text || t('unterstuetzen.titel');
  const spendenTitel = textMitSprache(inhalt.spende.titel, sprache, { platzhalter: true }).text || t('spenden.titel');
  const hatBankverbindung = textMitSprache(inhalt.spende.bankverbindung, sprache, { platzhalter: true }).text !== '';
  const rueckfall = brauchtRueckfall(sprache, [u.titel, u.text, u.dank]);
  return (
    <section aria-labelledby="unterstuetzen-titel" className="goldbuehne text-tinte">
      <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-14 px-4 py-abschnitt md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:px-8 lg:gap-x-16">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h2
            id="unterstuetzen-titel"
            lang={titelFeld.text ? titelFeld.lang : undefined}
            className="text-display-1 font-bold text-balance md:max-lg:text-display-2"
          >
            {titel}
          </h2>
          {rueckfall ? <p className="text-18">{tAllg('nurDeutsch')}</p> : null}
          <Text
            feld={u.text}
            sprache={sprache}
            als="p"
            className="max-w-text text-24 leading-snug text-pretty lg:text-30 lg:leading-snug"
            platzhalter
          />
          <Text feld={u.dank} sprache={sprache} als="p" className="max-w-text text-20 leading-einleitung text-pretty" platzhalter />
          <div className="mt-2 flex w-full flex-wrap gap-3">
            <Link
              href={hatBankverbindung ? { pathname: '/projekte', hash: 'spendenkonto' } : '/spenden'}
              aria-label={t('linkKontext', { sichtbar: t('spenden.jetzt'), titel: spendenTitel })}
              className="inline-flex min-h-14 w-full druck items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss sm:w-auto"
            >
              <Heart aria-hidden className="size-6 shrink-0" />
              {t('spenden.jetzt')}
            </Link>
            {hatBankverbindung ? (
              <Link
                href="/kontakt"
                aria-label={t('linkKontext', { sichtbar: t('unterstuetzen.knopf'), titel })}
                className="inline-flex min-h-14 w-full druck items-center justify-center gap-3 rounded-pill border-2 border-tinte px-7 text-20 font-bold text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-weiss/40 hover:text-tinte sm:w-auto"
              >
                {t('unterstuetzen.knopf')}
              </Link>
            ) : null}
          </div>
        </div>
        <Spenden inhalt={inhalt} sprache={sprache} />
      </div>
    </section>
  );
}
