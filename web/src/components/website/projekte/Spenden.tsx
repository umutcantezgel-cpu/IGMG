import { Heart } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { ProjekteInhalt } from '@/lib/validierung/seiteninhalte/projekte';
import { betrag, brauchtRueckfall, fortschritt } from './hilfen';

/**
 * Spenden (ADR 0055, Sprungziel #spenden): Titel und Text aus dem Seiteninhalt; der Spendenstand steht als große Zahl mit
 * breitem Balken (role="progressbar"), aber nur aus gesammeltem Betrag und Ziel. #spendenkonto führt zur Bankverbindung.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Ohne Beträge entfällt der Spendenstand;
 * ohne Bankverbindung steht dort ein Satz, dass die Gemeinde sie auf Anfrage nennt – keine erfundenen Bankdaten.
 * Darunter der eine Knopf „Jetzt spenden“ zur Seite „Spenden“, wo auch der Weg zum Nachfragen steht (Welle 25). Trägt der Block nur
 * das Konto, ist sein Titel zum Vorlesen da: Sichtbar sagte er noch einmal, was groß daneben steht.
 */
export async function Spenden({ inhalt, sprache }: { inhalt: ProjekteInhalt; sprache: Sprache }) {
  const t = await getTranslations('projekte');
  const tAllg = await getTranslations('allgemein');
  const s = inhalt.spende;
  const titel = textMitSprache(s.titel, sprache, { platzhalter: true });
  const text = textMitSprache(s.text, sprache, { platzhalter: true });
  const bank = textMitSprache(s.bankverbindung, sprache, { platzhalter: true });
  const prozent = fortschritt(s.gesammelt, s.ziel);
  const rueckfall = brauchtRueckfall(sprache, [s.titel, s.text, s.bankverbindung]);
  const beide = s.gesammelt !== null && s.ziel !== null;
  const spendenTitel = titel.text || t('spenden.titel');
  return (
    <section id="spenden" aria-labelledby="spenden-titel" className="flex scroll-mt-28 flex-col gap-6">
      <h3 id="spenden-titel" className={beide || text.text ? 'text-30 leading-tight font-bold text-balance md:text-36' : 'sr-only'}>
        {titel.text ? <span lang={titel.lang}>{titel.text}</span> : t('spenden.titel')}
      </h3>
      {text.text ? (
        <p lang={text.lang} className="max-w-text text-20 leading-einleitung text-pretty">
          {text.text}
        </p>
      ) : null}
      {rueckfall ? <p className="text-18">{tAllg('nurDeutsch')}</p> : null}
      {beide ? (
        <div className="flex flex-col gap-4">
          <p className="flex flex-col gap-1">
            <span className="text-18">{t('bezeichnungen.gesammelt')}</span>
            <strong className="font-bold">
              <span className="zeit text-ziffer">{betrag(s.gesammelt!, sprache)}</span>{' '}
              <span className="text-24 whitespace-nowrap md:text-30">/ {betrag(s.ziel!, sprache)}</span>
            </strong>
          </p>
          {prozent !== null ? (
            <>
              <div
                role="progressbar"
                aria-label={t('spenden.fortschritt')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={prozent}
                aria-valuetext={t('spenden.prozent', { prozent })}
                className="h-6 overflow-hidden rounded-pill border-2 border-tinte"
              >
                <span aria-hidden className="block h-full bg-tinte" style={{ width: `${prozent}%` }} />
              </div>
              <span className="text-24 leading-tight font-bold">{t('spenden.prozent', { prozent })}</span>
            </>
          ) : null}
        </div>
      ) : null}
      <dl id="spendenkonto" className="flex scroll-mt-28 flex-col gap-2 border-t-2 border-tinte pt-5">
        <dt className="text-18">{t('bezeichnungen.spendenkonto')}</dt>
        {bank.text ? (
          <dd lang={bank.lang} className="font-display text-24 leading-tight font-bold md:text-30">
            {bank.text}
          </dd>
        ) : (
          <dd className="max-w-text text-20 leading-einleitung text-pretty">{t('spenden.aufAnfrage')}</dd>
        )}
      </dl>
      <Link
        href="/spenden"
        aria-label={t('linkKontext', { sichtbar: t('spenden.jetzt'), titel: spendenTitel })}
        className="inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss sm:self-start"
      >
        <Heart aria-hidden className="size-6 shrink-0" />
        {t('spenden.jetzt')}
      </Link>
    </section>
  );
}
