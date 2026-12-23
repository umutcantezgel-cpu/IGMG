import type { JSONContent } from '@tiptap/core';
import { ArrowLeft, ArrowRight, Languages } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { MedienBild } from '@/components/website/MedienBild';
import { JsonLd } from '@/components/website/JsonLd';
import { Leitsatz } from '@/components/website/Leitsatz';
import { LOGOS } from '@/components/website/navigation';
import { RichText } from '@/components/website/RichText';
import { morphStil } from '@/components/website/morph';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { AehnlicheArtikel } from '@/components/website/nachrichten/AehnlicheArtikel';
import { Aushang, istKurzmeldung, Nachbarblaetter } from '@/components/website/nachrichten/Aushang';
import { AutorZeile } from '@/components/website/nachrichten/Autor';
import { DetailKopf } from '@/components/website/DetailKopf';
import { ErsterAbsatz, teileErstenAbsatz } from '@/components/website/nachrichten/ErsterAbsatz';
import { KategorieMarke } from '@/components/website/nachrichten/KategorieMarke';
import { NachrichtBild } from '@/components/website/nachrichten/NachrichtBild';
import { TeilenKnopf } from '@/components/website/veranstaltungen/TeilenKnopf';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { text } from '@/lib/i18n/inhalt';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { auszugImRumpf, lesezeitAngabe, ohnePlatzhalterImDokument } from '@/lib/inhalt/tiptap';
import { nachricht } from '@/lib/seo/jsonld';
import { adresse, basisUrl, metadatenFuer } from '@/lib/seo/metadaten';
import {
  ladeAehnlicheNachrichten,
  ladeNachricht,
  ladeNachrichten,
  ladeNachrichtenSlugs,
  type NachrichtDaten,
} from '@/server/queries/nachrichten';

export const ensureStatic = 'navigation';

/** Beim Bau alle veröffentlichten Slugs; neue entstehen bei der ersten Anfrage (ensureStatic verlangt ≥ 1 Wert). */
export async function generateStaticParams() {
  const slugs = await ladeNachrichtenSlugs();
  return (slugs.length ? slugs : ['_']).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/nachrichten/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const n = await ladeNachricht(slug);
  if (!n) return {};
  const sprache = locale as Locale;
  const t = await getTranslations('nachrichten');
  return metadatenFuer({
    pfad: { pathname: '/nachrichten/[slug]', params: { slug } },
    eigenesBild: true,
    titel: text(n.titel, sprache),
    // Ohne Kurztext (auch: nur Sätze mit Platzhalter der Gemeinde): Untertitel der Übersicht statt der
    // Platzhalter-Beschreibung des Layouts (Muster Islamisches Wissen)
    beschreibung: ohnePlatzhalter(text(n.kurztext, sprache)) || t('untertitel'),
  });
}

/**
 * Rich-Text in der gewählten Sprache; fehlt sie, zeigt die Seite den deutschen Text mit Kennzeichnung (K-02). Sätze mit
 * Platzhalter der Gemeinde „[…]“ entfallen (`ohnePlatzhalterImDokument`); bleibt nichts übrig, gibt es keinen Rumpf.
 */
function inhaltFuer(inhalt: NachrichtDaten['inhalt'], sprache: Locale): { doc: JSONContent; rueckfall: boolean } | null {
  if (!inhalt) return null;
  const eigene = sprache === 'de' ? undefined : inhalt[sprache];
  const doc = ohnePlatzhalterImDokument(eigene ?? inhalt.de);
  return doc.content?.length ? { doc, rueckfall: !eigene && sprache !== 'de' } : null;
}

/**
 * Beitrag (ADR 0055): die Fliese aus der Liste randlos, der Titel auf dem Papierfeld darüber, der erste Satz groß, dann eine
 * einzige ruhige Lesespalte; oben webt sich das Heftband mit dem Lesen (`siraze`, werkstatt.css); Absender, Teilen und Schlagwörter haften ab lg daneben. URL-Daten nur innerhalb von Suspense
 * lesen (MUSTER 1).
 */
export default function NachrichtSeite({ params }: PageProps<'/[locale]/nachrichten/[slug]'>) {
  return (
    <Suspense fallback={null}>
      <Nachricht params={params} />
    </Suspense>
  );
}

async function Nachricht({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const sprache = locale as Locale;
  const n = await ladeNachricht(slug);
  if (!n) notFound();
  const [t, tk, tn, ta] = await Promise.all([
    getTranslations('nachricht'),
    getTranslations('karten'),
    getTranslations('nachrichten'),
    getTranslations('allgemein'),
  ]);
  const titel = textMitSprache(n.titel, sprache);
  // Kurztext und Rumpf ohne die Sätze mit Platzhalter der Gemeinde (`src/lib/inhalt/platzhalter.ts`)
  const kurz = textMitSprache(n.kurztext, sprache, { platzhalter: true });
  const inhaltRoh = inhaltFuer(n.inhalt, sprache);
  // Auszug und Rumpf (H-C02): Steht der Kurztext schon als erster Absatz im Rumpf, erscheint er nur einmal
  const auszug = inhaltRoh ? auszugImRumpf(inhaltRoh.doc, kurz.text) : null;
  const inhalt = inhaltRoh && auszug ? { ...inhaltRoh, doc: auszug.doc } : inhaltRoh;
  const zeigeUntertitel = auszug?.untertitel ?? true;
  // Sichtbare Kennzeichnung, sobald ein Teil der Seite nur auf Deutsch vorliegt (K-02)
  const rueckfall = sprache !== 'de' && (titel.lang === 'de' || (kurz.text !== '' && kurz.lang === 'de') || inhalt?.rueckfall === true);
  const veroeffentlicht = new Date(n.veroeffentlichtAm);
  const aehnliche = await ladeAehnlicheNachrichten(n.kategorie, n.id);
  // Eröffnet der Kurztext den Beitrag, bleibt der Rumpf ganz; sonst steht sein erster Absatz groß
  const kurzEroeffnet = zeigeUntertitel && kurz.text !== '';
  const { erster, rest } = inhalt && !kurzEroeffnet ? teileErstenAbsatz(inhalt.doc) : { erster: null, rest: null };
  const rumpf = kurzEroeffnet ? (inhalt?.doc ?? null) : rest;
  const minuten = inhalt ? lesezeitAngabe(inhalt.doc, n.lesezeit) : null;
  const inhaltLang = inhalt?.rueckfall ? 'de' : undefined;

  const rueckweg = (
    <Link
      href="/nachrichten"
      className="inline-flex min-h-12 items-center gap-2 font-bold text-licht-text underline decoration-2 underline-offset-4 hover:text-licht-text"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {t('zurueckListe')}
    </Link>
  );
  // Gegenstück zum Kartenbild (O-13): Titel und Bild wandern von der Liste hierher
  const bild = (
    <div className="size-full" style={morphStil(`n-${n.slug}-bild`)}>
      {n.bild ? (
        <MedienBild bild={n.bild} sprache={sprache} vorladen sizes="(min-width: 1024px) 67vw, 100vw" className="size-full" />
      ) : (
        <NachrichtBild kopf n={n} beschriftung={tk('fotoBeitrag')} className="size-full" />
      )}
    </div>
  );
  const kennung = (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-18">
      <span className="inline-flex items-center gap-2 font-bold">
        <KategorieMarke kategorie={n.kategorie} />
        {tk(`nkat_${n.kategorie}`)}
      </span>
      {n.wichtig ? (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-fehler px-3.5 py-1 text-16 font-bold text-weiss">
          <KategorieMarke kategorie="wichtig" />
          {tk('nkat_wichtig')}
        </span>
      ) : null}
      {rueckfall ? (
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-info-toenung px-3.5 py-1 text-16 font-bold text-info">
          <Languages aria-hidden className="size-4" />
          {ta('nurDeutsch')}
        </span>
      ) : null}
    </p>
  );
  const fuss = (
    <>
      {/* Absender ist die Gemeinde mit ihrem Logo – keine erfundene Person (G-04) */}
      <AutorZeile name={t('autorName')} funktion={t('autorFunktion')} logo={LOGOS.at} />
      <TeilenKnopf titel={titel.text} texte={{ teilen: t('teilen'), kopiert: t('teilenKopiert'), fehler: t('teilenFehler') }} />
    </>
  );
  const ohneInhalt = (
    // Kein Rumpf (nicht gepflegt oder nur Sätze mit Platzhalter): ein ruhiger Satz mit dem Weg zur Gemeinde
    <div className="flex flex-col items-start gap-4">
      <p className="max-w-text text-pretty">{t('ohneInhalt')}</p>
      <Link
        href="/kontakt"
        className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-tinte px-6 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss max-md:w-full max-md:justify-center"
      >
        {t('ohneInhaltKontakt')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </div>
  );
  // Kurze Meldungen hängen als Blatt am Brett (`Aushang`), daneben die Beiträge davor und danach
  const kurzmeldung = istKurzmeldung(kurz.text, inhalt?.doc ?? null) && !n.schlagwoerter.length;
  const alle = kurzmeldung ? await ladeNachrichten() : [];
  const stelle = alle.findIndex((a) => a.id === n.id);

  return (
    <Seitenrahmen
      bereich="moschee"
      seite="nachrichten"
      sprachZiel={{ pathname: '/nachrichten/[slug]', params: { slug } }}
      pfad={[{ label: tn('titel'), ziel: '/nachrichten' }, { label: titel.text }]}
    >
      <JsonLd
        daten={nachricht({
          url: adresse({ pathname: '/nachrichten/[slug]', params: { slug } }, sprache),
          headline: titel.text,
          beschreibung: kurz.text,
          datePublished: n.veroeffentlichtAm,
          bild: n.bild ? `${basisUrl()}${n.bild.url}` : null,
          logo: `${basisUrl()}/bilder/logos/logo-igmg-wetzlar.png`,
          sprache: titel.lang ?? sprache,
        })}
      />
      {kurzmeldung ? (
        <Aushang
          rueckweg={rueckweg}
          bild={bild}
          kennung={kennung}
          titel={titel.text}
          titelLang={titel.lang}
          titelStil={morphStil(`n-${n.slug}-titel`, 'text')}
          datum={
            <time dateTime={n.veroeffentlichtAm} className="zeit">
              {t('datumZeit', { datum: datumLang(veroeffentlicht, sprache), zeit: uhrzeit(veroeffentlicht, sprache) })}
            </time>
          }
          fuss={fuss}
          nachbarn={
            <Nachbarblaetter
              name={t('nachbarn')}
              neuer={alle[stelle - 1]}
              aelter={stelle < 0 ? undefined : alle[stelle + 1]}
              texte={{ neuer: t('neuer'), aelter: t('aelter'), foto: tk('fotoBeitrag') }}
              sprache={sprache}
            />
          }
        >
          {zeigeUntertitel && kurz.text ? <p lang={kurz.lang}>{kurz.text}</p> : null}
          {inhalt ? (
            <RichText doc={inhalt.doc} lang={inhaltLang} bilder={n.textBilder} sprache={sprache} className="aushang-rumpf" />
          ) : (
            ohneInhalt
          )}
        </Aushang>
      ) : (
        <>
          <DetailKopf
            oben={rueckweg}
            bild={bild}
            kennung={kennung}
            titel={titel.text}
            titelLang={titel.lang}
            titelStil={morphStil(`n-${n.slug}-titel`, 'text')}
            kinder={
              <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-20 leading-snug">
                <time dateTime={n.veroeffentlichtAm} className="zeit">
                  {t('datumZeit', { datum: datumLang(veroeffentlicht, sprache), zeit: uhrzeit(veroeffentlicht, sprache) })}
                </time>
                {/* Kurze Meldungen und Beiträge ohne Rumpf tragen keine Lesezeit */}
                {minuten ? <span className="text-tinte-2">{t('lesezeit', { minuten })}</span> : null}
              </p>
            }
          />

          {/* Heftband oben am Fenster: so weit gewebt, wie der Beitrag gelesen ist */}
          <div className="siraze-rahmen">
            <span aria-hidden className="siraze print:hidden" />
            <div className="siraze-text mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-12 px-4 pt-10 pb-abschnitt md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-x-10 md:px-8 md:pt-14 lg:gap-x-16">
              <article className="beitragstext">
                {/* Kurztext groß, wenn er nicht schon im Rumpf steht (H-C02); sonst eröffnet der erste Absatz */}
                {kurzEroeffnet ? (
                  <Leitsatz lang={kurz.lang}>{kurz.text}</Leitsatz>
                ) : erster ? (
                  <ErsterAbsatz absatz={erster} lang={inhaltLang} />
                ) : null}
                {rumpf ? <RichText doc={rumpf} lang={inhaltLang} bilder={n.textBilder} sprache={sprache} /> : inhalt ? null : ohneInhalt}
              </article>
              <aside className="flex min-w-0 flex-col items-start gap-8 border-t-4 border-tinte pt-6 md:sticky md:top-28">
                {fuss}
                {n.schlagwoerter.length ? (
                  <section aria-labelledby="nachricht-schlagwoerter" className="flex flex-col gap-3">
                    <h2 id="nachricht-schlagwoerter" className="text-24 leading-tight font-bold">
                      {t('schlagwoerter')}
                    </h2>
                    <ul className="flex flex-wrap gap-2">
                      {n.schlagwoerter.map((s, i) => {
                        const w = textMitSprache(s, sprache);
                        return (
                          <li key={i} lang={w.lang} className="inline-flex rounded-pill bg-sand px-4 py-1 text-16 font-bold text-tinte">
                            #{w.text}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ) : null}
              </aside>
            </div>
          </div>
        </>
      )}
      {aehnliche.length ? <AehnlicheArtikel titel={t('aehnlich')} artikel={aehnliche} sprache={sprache} /> : null}
    </Seitenrahmen>
  );
}
