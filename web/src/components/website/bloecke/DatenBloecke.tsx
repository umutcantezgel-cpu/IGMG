import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { NachrichtZeile } from '@/components/website/nachrichten/Aufmacher';
import { Gitter } from '@/components/website/ornament/Gitter';
import { TerminZeile } from '@/components/website/veranstaltungen/TerminZeile';
import { Gegenstand } from '@/components/website/weiter/Gegenstand';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { text, type Sprache } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import { cn } from '@/lib/utils';
import type { BlockVon } from '@/lib/validierung/bloecke';
import { datumszeilen } from '@/lib/zeit/datumszeilen';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { ladeNachrichten } from '@/server/queries/nachrichten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { GebetszeitenHeute } from './GebetszeitenHeute';
import { BANDMASS, BlockBand, BlockKopf, BlockRahmen, tx } from './hilfen';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
const MEHR_LINK =
  'inline-flex min-h-12 items-center gap-3 self-start text-20 font-bold text-tinte underline decoration-2 underline-offset-6 hover:text-gruen-700';

/** Überschrift: eigener Titel des Bausteins oder der Standardtitel aus den Sprachdateien. */
function kopf(b: { id: string; titel: { de: string; tr?: string; en?: string } }, sprache: Sprache, standard: string) {
  const eigen = tx(b.titel, sprache);
  return { id: `b-${b.id}`, text: eigen.text || standard, lang: eigen.text ? eigen.lang : undefined };
}

function MehrLink({ ziel, text: inhalt, hell = false }: { ziel: Ziel; text: string; hell?: boolean }) {
  return (
    <Link href={ziel} className={cn(MEHR_LINK, hell && 'text-weiss outline-weiss hover:text-gold')}>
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
  const zeile = 'flex min-h-14 items-center gap-4 text-20 font-bold wrap-anywhere md:text-30';
  const verweis = cn(zeile, 'text-tinte underline decoration-2 underline-offset-6 hover:text-gruen-800');
  return (
    <BlockBand beschriftung={k.id} className="minzbuehne text-tinte">
      <div className={cn(BANDMASS, 'grid gap-x-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]')}>
        <div className="flex min-w-0 flex-col gap-6 py-12 md:py-abschnitt">
          <BlockKopf id={k.id} titel={k.text} lang={k.lang} />
          <address className="flex flex-col not-italic">
            {adresse ? (
              <span className={zeile}>
                <MapPin aria-hidden className="size-7 shrink-0" />
                <span>{adresse}</span>
              </span>
            ) : null}
            {telefon ? (
              <a href={telefon} className={verweis}>
                <Phone aria-hidden className="size-7 shrink-0" />
                <span>{nummer}</span>
              </a>
            ) : nummer ? (
              <span className={zeile}>
                <Phone aria-hidden className="size-7 shrink-0" />
                <span>{nummer}</span>
              </span>
            ) : null}
            <a href={`mailto:${kontakt.email}`} className={verweis}>
              <Mail aria-hidden className="size-7 shrink-0" />
              <span>{kontakt.email}</span>
            </a>
          </address>
          {kontakt.oeffnungszeiten.length ? (
            <div className="flex flex-col gap-1">
              <p className="text-20 font-bold">{t('oeffnungszeiten')}</p>
              <dl className="max-w-text">
                {kontakt.oeffnungszeiten.map((z) => (
                  <div
                    key={z.zeiten + z.tage.de}
                    className="flex flex-wrap items-baseline justify-between gap-x-6 border-t-2 border-tinte py-3 last:border-b-2"
                  >
                    <dt className="text-20">{text(z.tage, sprache)}</dt>
                    <dd className="font-display text-24 leading-tight font-bold tabular-nums md:text-36">
                      {oeffnungszeitText(z, sprache)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
          <MehrLink ziel="/kontakt" text={t('zurKontaktseite')} />
        </div>
        <div aria-hidden className="relative self-end max-lg:hidden">
          <Gegenstand name="briefkasten" className="ml-auto block w-full max-w-md" />
        </div>
      </div>
    </BlockBand>
  );
}

/** Baustein „Gebetszeiten heute“: die sechs Zeiten des Tages (gecachtes Fenster, Tag gebetszeiten; Tageswahl im Browser). */
export async function GebetszeitenAnsicht({ b, sprache }: { b: BlockVon<'gebetszeiten'>; sprache: Sprache }) {
  const [t, tl, fenster] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'bloecke' }),
    getTranslations({ locale: sprache, namespace: 'leiste' }),
    ladeGebetszeitenAbHeute(),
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
    <BlockBand beschriftung={k.id} className="bg-gruen-950 pt-12 text-weiss md:pt-16">
      <Gitter art="acht" groesse={170} winkel={67.5} strich={1} className="absolute inset-0 -z-10 size-full text-salbei opacity-35" />
      <div className={BANDMASS}>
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
          naechstes={tl('naechstes')}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-1 pt-4 pb-6">
          <MehrLink ziel="/gebetszeiten" text={tl('alle')} hell />
          {fenster.quelle === 'berechnet' && !fenster.bestaetigt ? (
            <p className="text-16 text-minze">{t('gebetszeitenBerechnet')}</p>
          ) : null}
        </div>
      </div>
    </BlockBand>
  );
}
