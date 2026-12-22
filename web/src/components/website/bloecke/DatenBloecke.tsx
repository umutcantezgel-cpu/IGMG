import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { NachrichtZeile } from '@/components/website/nachrichten/Aufmacher';
import { TerminZeile } from '@/components/website/veranstaltungen/TerminZeile';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { text, type Sprache } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import type { BlockVon } from '@/lib/validierung/bloecke';
import { datumszeilen } from '@/lib/zeit/datumszeilen';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { ladeNachrichten } from '@/server/queries/nachrichten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { GebetszeitenHeute } from './GebetszeitenHeute';
import { BlockKopf, BlockRahmen, tx } from './hilfen';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
const MEHR_LINK =
  'inline-flex min-h-12 items-center gap-3 self-start text-20 font-bold text-tinte underline decoration-2 underline-offset-6 hover:text-gruen-700';

/** Überschrift: eigener Titel des Bausteins oder der Standardtitel aus den Sprachdateien. */
function kopf(b: { id: string; titel: { de: string; tr?: string; en?: string } }, sprache: Sprache, standard: string) {
  const eigen = tx(b.titel, sprache);
  return { id: `b-${b.id}`, text: eigen.text || standard, lang: eigen.text ? eigen.lang : undefined };
}

function MehrLink({ ziel, text: inhalt }: { ziel: Ziel; text: string }) {
  return (
    <Link href={ziel} className={MEHR_LINK}>
      {inhalt}
      <ArrowRight aria-hidden className="size-5" />
    </Link>
  );
}

/** Baustein „Nächste Termine“: die nächsten n Veranstaltungen aus dem Bestand (gecacht, Tag veranstaltungen). */
export async function TermineAnsicht({ b, sprache }: { b: BlockVon<'termine'>; sprache: Sprache }) {
  const [t, alle] = await Promise.all([getTranslations({ locale: sprache, namespace: 'bloecke' }), ladeVeranstaltungen()]);
  const termine = alle.filter((v) => !v.vergangen && (!b.organisation || v.organisation === b.organisation)).slice(0, b.anzahl);
  const k = kopf(b, sprache, t('termineTitel'));
  return (
    <BlockRahmen breit beschriftung={k.id}>
      <BlockKopf id={k.id} titel={k.text} lang={k.lang} />
      {termine.length ? (
        <ul className="border-y-2 border-tinte [&>li:first-child>article]:border-t-0">
          {termine.map((v) => (
            <li key={v.id}>
              <TerminZeile v={v} sprache={sprache} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-y-2 border-tinte py-6 text-20">{t('keineTermine')}</p>
      )}
      <MehrLink ziel="/veranstaltungen" text={t('alleTermine')} />
    </BlockRahmen>
  );
}

/** Baustein „Neueste Nachrichten“: die neuesten n Beiträge (gecacht, Tag nachrichten). */
export async function NachrichtenAnsicht({ b, sprache }: { b: BlockVon<'nachrichten'>; sprache: Sprache }) {
  const [t, alle] = await Promise.all([getTranslations({ locale: sprache, namespace: 'bloecke' }), ladeNachrichten()]);
  const liste = alle.slice(0, b.anzahl);
  const k = kopf(b, sprache, t('nachrichtenTitel'));
  return (
    <BlockRahmen breit beschriftung={k.id}>
      <BlockKopf id={k.id} titel={k.text} lang={k.lang} />
      {liste.length ? (
        <ul className="border-b-2 border-tinte">
          {liste.map((n) => (
            <li key={n.id}>
              <NachrichtZeile n={n} sprache={sprache} mitJahr />
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-y-2 border-tinte py-6 text-20">{t('keineNachrichten')}</p>
      )}
      <MehrLink ziel="/nachrichten" text={t('alleNachrichten')} />
    </BlockRahmen>
  );
}

/**
 * Baustein „Kontakt“: Kontaktangaben groß aus „Seiteninhalte › Kontaktdaten“. Auf der öffentlichen Seite (`oeffentlich`)
 * entfallen Adresse und Telefonnummer, solange sie Platzhalter der Gemeinde „[…]“ sind – samt Symbol; die E-Mail bleibt.
 * In der Verwaltung (Vorschau) stehen die Platzhalter weiter da.
 */
export async function KontaktAnsicht({
  b,
  sprache,
  oeffentlich = false,
}: {
  b: BlockVon<'kontakt'>;
  sprache: Sprache;
  oeffentlich?: boolean;
}) {
  const [t, kontakt] = await Promise.all([getTranslations({ locale: sprache, namespace: 'bloecke' }), ladeSeiteninhalt('kontakt')]);
  const k = kopf(b, sprache, t('kontaktTitel'));
  const adresse = oeffentlich ? angabe(kontakt.adresse) : kontakt.adresse;
  const nummer = oeffentlich ? angabe(kontakt.telefon) : kontakt.telefon;
  const telefon = telefonHref(nummer);
  const zeile = 'flex min-h-14 items-center gap-4 text-20 font-bold md:text-24';
  return (
    <BlockRahmen beschriftung={k.id}>
      <BlockKopf id={k.id} titel={k.text} lang={k.lang} />
      <div className="grid gap-8 border-t-2 border-tinte pt-5 md:grid-cols-2 md:gap-12">
        <address className="flex flex-col not-italic">
          {adresse ? (
            <span className={zeile}>
              <MapPin aria-hidden className="size-7 shrink-0" />
              <span>{adresse}</span>
            </span>
          ) : null}
          {telefon ? (
            <a href={telefon} className={`${zeile} text-tinte underline decoration-2 underline-offset-6 hover:text-gruen-700`}>
              <Phone aria-hidden className="size-7 shrink-0" />
              <span>{nummer}</span>
            </a>
          ) : nummer ? (
            <span className={zeile}>
              <Phone aria-hidden className="size-7 shrink-0" />
              <span>{nummer}</span>
            </span>
          ) : null}
          <a
            href={`mailto:${kontakt.email}`}
            className={`${zeile} text-tinte underline decoration-2 underline-offset-6 hover:text-gruen-700`}
          >
            <Mail aria-hidden className="size-7 shrink-0" />
            <span>{kontakt.email}</span>
          </a>
        </address>
        {kontakt.oeffnungszeiten.length ? (
          <div className="flex flex-col gap-2">
            <p className="text-20 font-bold">{t('oeffnungszeiten')}</p>
            <dl className="grid raster-symbol items-baseline gap-x-6 gap-y-2 text-18">
              {kontakt.oeffnungszeiten.map((z) => (
                <div key={z.zeiten + z.tage.de} className="contents">
                  <dt>{text(z.tage, sprache)}</dt>
                  <dd className="font-display text-24 leading-tight font-bold tabular-nums">{oeffnungszeitText(z, sprache)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>
      <MehrLink ziel="/kontakt" text={t('zurKontaktseite')} />
    </BlockRahmen>
  );
}

/** Baustein „Gebetszeiten heute“: die sechs Zeiten des Tages (gecachtes Fenster, Tag gebetszeiten; Tageswahl im Browser). */
export async function GebetszeitenAnsicht({ b, sprache }: { b: BlockVon<'gebetszeiten'>; sprache: Sprache }) {
  const [t, tl, fenster] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'bloecke' }),
    getTranslations({ locale: sprache, namespace: 'leiste' }),
    ladeGebetszeitenFenster(),
  ]);
  const k = kopf(b, sprache, tl('listeHeute'));
  const namen = Object.fromEntries(GEBETE.map((g) => [g, tl(g)])) as Record<Gebet, string>;
  // Nur gestern bis übermorgen an den Browser: genug für den Tageswechsel, wenig Daten
  const i = Math.max(
    0,
    fenster.tage.findIndex((x) => x.datum === fenster.referenz),
  );
  const tage = fenster.tage.slice(Math.max(0, i - 1), i + 3).map(({ datum, imsak, gunes, ogle, ikindi, aksam, yatsi }) => ({
    datum,
    imsak,
    gunes,
    ogle,
    ikindi,
    aksam,
    yatsi,
  }));
  return (
    <BlockRahmen breit beschriftung={k.id}>
      <BlockKopf id={k.id} titel={k.text} lang={k.lang} />
      <GebetszeitenHeute
        tage={tage}
        referenz={fenster.referenz}
        namen={namen}
        datumszeilen={datumszeilen(
          tage.map((x) => x.datum),
          LOCALE[sprache],
        )}
        uhrSuffix={tl('uhr', { zeit: '' }).trim() || null}
      />
      {fenster.quelle === 'berechnet' && !fenster.bestaetigt ? <p className="text-16 text-tinte-2">{t('gebetszeitenBerechnet')}</p> : null}
      <MehrLink ziel="/gebetszeiten" text={tl('alle')} />
    </BlockRahmen>
  );
}
