import { ArrowRight, CalendarClock, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { faqOhnePlatzhalter } from '@/components/website/bloecke/oeffentlich';
import { Quellenzeile } from '@/components/website/dachverband/Quellenzeile';
import { Abfluege } from '@/components/website/hadsch-umra/Abfluege';
import { Fragen } from '@/components/website/hadsch-umra/Fragen';
import { Reise } from '@/components/website/hadsch-umra/Reise';
import { Unterlagen } from '@/components/website/hadsch-umra/Unterlagen';
import { Videos } from '@/components/website/hadsch-umra/Videos';
import { ZielLink } from '@/components/website/hadsch-umra/ZielLink';
import { JsonLd } from '@/components/website/JsonLd';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Text, textMitSprache } from '@/components/website/Text';
import { WissenErklaerung } from '@/components/website/wissen/WissenErklaerung';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { aktuelleHinweise } from '@/lib/hadsch-umra/auswahl';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { angabe } from '@/lib/inhalt/platzhalter';
import { faqSeite } from '@/lib/seo/jsonld';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { telefonHref } from '@/lib/telefon';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { ladeWissensThema } from '@/server/queries/wissen';

export const ensureStatic = 'navigation';

/** Wissensthema mit der religiösen Erklärung (Plan Marktstart P5, ADR 0047): als Entwurf gekennzeichnet. */
const WISSEN_SLUG = 'hajj-umrah';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.hadschUmra');
  return metadatenFuer({ pfad: '/hadsch-umra', titel: t('titel'), beschreibung: t('beschreibung') });
}

/** Kalendertag JJJJ-MM-TT als Datum (Mittag UTC hält den Tag in Europe/Berlin stabil). */
const tag = (datum: string) => new Date(`${datum}T12:00:00Z`);

/**
 * Hadsch & Umra (Plan Marktstart P4, K-03 mit E-045): Pilgerfahrt mit IGMG Reisen ab Wetzlar und Hessen. Die Fragen der
 * Seite sind Schritte mit riesiger Ziffer (ADR 0055), oben als Wegweiser gesammelt; davor zieht die Reise von Wetzlar nach
 * Mekka beim Rollen über eine Seekarte (`Reise`). Die Abflüge stehen als Tafel in Kobalt.
 * Reihenfolge nach dem Grundsatz „Antwort zuerst“: Einleitung, aktuelle Fristen (nach ihrem Tag ausgeblendet), die religiöse Erklärung aus
 * „Islamisches Wissen“ (Entwurf zur Prüfung, nur sichtbar mit `website_wissen_vorschau` oder nach der Freigabe),
 * Programme, Abflüge (vergangene ausgeblendet), Anmeldung mit Ansprechperson der Gemeinde, Unterlagen, Videos erst nach
 * Klick (K-14), Fragen mit FAQPage (K-16) und Quellenzeile. Inhalt aus dem Seiteninhalt „hadsch-umra“; statisch (K-01),
 * der Tag kommt aus `heuteBerlin()`. Nur die Videoflächen sind Client-Inseln (NachKlick, K-12).
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Sätze mit Platzhalter entfallen
 * (Einleitung, Fristen, Programme, Fragen). Die Karte der Ansprechperson zeigt nur genannte Angaben; solange weder Name
 * noch Telefonnummer genannt sind, führt an ihrer Stelle eine Karte zur Kontaktseite der Gemeinde.
 */
export default async function HadschUmraSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, inhalt, heute, thema] = await Promise.all([
    getTranslations('hadschUmra'),
    getTranslations('kopf'),
    ladeSeiteninhalt('hadsch-umra'),
    heuteBerlin(),
    ladeWissensThema(WISSEN_SLUG),
  ]);
  const sauber = (feld: Parameters<typeof textMitSprache>[0]) => textMitSprache(feld, sprache, { platzhalter: true });
  const hinweise = aktuelleHinweise(inhalt.hinweise, heute.datum)
    .map((h) => ({ ...h, anzeige: sauber(h.text) }))
    .filter((h) => h.anzeige.text);
  const programme = inhalt.programme.map((p) => ({ ...p, anzeige: sauber(p.titel) })).filter((p) => p.anzeige.text);
  const faq = faqSeite(inhalt.faq, sprache);
  const fragen = faqOhnePlatzhalter(inhalt.faq, sprache);
  // Ansprechperson: nur genannte Angaben (Name, Telefonnummer, Sprechzeit)
  const person = {
    name: angabe(inhalt.ansprechperson.name),
    telefon: angabe(inhalt.ansprechperson.telefon),
    sprechzeit: sauber(inhalt.ansprechperson.sprechzeit),
  };
  const telefon = telefonHref(person.telefon);
  const einleitung = sauber(inhalt.einleitung);
  // Die Fragen der Seite als nummerierte Schritte; was keinen Inhalt hat, zählt nicht mit
  const schritte = [
    { id: 'hu-wissen', titel: t('wissen.titel'), da: Boolean(thema) },
    { id: 'hu-programme', titel: t('programme.titel'), da: programme.length > 0 },
    { id: 'hu-abfluege', titel: t('abfluege.titel'), da: true },
    { id: 'hu-anmeldung', titel: t('anmeldung.titel'), da: true },
    { id: 'hu-unterlagen', titel: t('unterlagen.titel'), da: inhalt.unterlagen.length > 0 },
  ].filter((s) => s.da);
  const nr = (id: string) => schritte.findIndex((s) => s.id === id) + 1;

  return (
    <Seitenrahmen bereich="islam" seite="hadsch-umra" sprachZiel="/hadsch-umra" pfad={[{ label: tk('islam') }, { label: t('titel') }]}>
      {faq ? <JsonLd daten={faq} /> : null}
      <PageHeader seite="hadsch-umra" wand="islam" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      {/* Antwort zuerst: worum es geht, dazu die Schritte als Wegweiser und – solange sie gelten – die Fristen */}
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt-klein px-4 pt-8 pb-abschnitt md:px-8 md:pt-12">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2 lg:items-start">
          {einleitung.text ? (
            <p lang={einleitung.lang} className="max-w-lesen text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">
              {einleitung.text}
            </p>
          ) : null}
          <nav aria-label={t('titel')}>
            <ol className="border-b-2 border-tinte">
              {schritte.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="flex min-h-14 items-center gap-5 border-t-2 border-tinte py-2.5 font-display text-20 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-zypresse hover:text-weiss md:text-24"
                  >
                    <span aria-hidden className="w-10 shrink-0 text-center zeit text-30 md:text-36">
                      {i + 1}
                    </span>
                    {s.titel}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {hinweise.length ? (
          <section
            aria-labelledby="hu-hinweise"
            className="grid gap-x-16 gap-y-6 rounded-lg bg-koralle p-6 text-weiss md:p-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
          >
            <h2 id="hu-hinweise" className="flex items-start gap-4 text-display-2 font-bold text-balance">
              <CalendarClock aria-hidden className="mt-1.5 size-9 shrink-0" />
              {t('hinweise.titel')}
            </h2>
            <ul className="border-b-2 border-weiss">
              {hinweise.map((h, i) => {
                const text = h.anzeige;
                return (
                  <li key={`${h.bis}-${i}`} className="flex flex-col gap-1 border-t-2 border-weiss py-5">
                    <p lang={text.lang} className="text-20 leading-snug font-bold text-pretty md:text-24">
                      {text.text}
                    </p>
                    <p className="text-18">{t('hinweise.bis', { datum: datumOhneWochentag(tag(h.bis), sprache) })}</p>
                    {h.link ? <ZielLink ziel={h.link} sprache={sprache} text={t('hinweise.link')} kontext={text.text} /> : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>

      <Reise
        abfluege={inhalt.abfluege}
        heute={heute.datum}
        sprache={sprache}
        ziele={{
          wetzlar: { id: 'hu-anmeldung', titel: t('anmeldung.titel') },
          frankfurt: { id: 'hu-abfluege', titel: t('abfluege.titel') },
          ...(thema ? { mekka: { id: 'hu-wissen', titel: t('wissen.titel') } } : {}),
        }}
      />

      {thema ? (
        <Schritt id="hu-wissen" nr={nr('hu-wissen')} titel={t('wissen.titel')}>
          <WissenErklaerung slug={WISSEN_SLUG} sprache={sprache} ebene={3} />
        </Schritt>
      ) : null}

      {programme.length ? (
        <div className="bg-sand">
          <Schritt id="hu-programme" nr={nr('hu-programme')} titel={t('programme.titel')} text={t('programme.text')}>
            {/* Telefon: Blätter zum Wischen */}
            <ul className="haus-wisch border-b-2 border-tinte">
              {programme.map((p, i) => {
                const titel = p.anzeige;
                const text = p.text ? sauber(p.text) : null;
                return (
                  <li
                    key={i}
                    className="group relative grid gap-x-10 gap-y-2 border-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss max-md:grid-rows-[auto_1fr] max-md:bg-weiss max-md:p-5 max-md:pb-3 md:grid-cols-[minmax(0,2fr)_minmax(0,7fr)] md:border-t-2 md:py-7"
                  >
                    <span className="text-20 font-bold text-gruen-700 md:pt-1.5">{t(`arten.${p.art}`)}</span>
                    <div className="flex min-w-0 flex-col gap-2">
                      <h3 lang={titel.lang} className="text-24 leading-tight font-bold text-balance md:text-36">
                        {titel.text}
                      </h3>
                      {text?.text ? (
                        <p lang={text.lang} className="max-w-text text-18 text-pretty text-tinte-2">
                          {text.text}
                        </p>
                      ) : null}
                      <ZielLink
                        ziel={p.link}
                        sprache={sprache}
                        text={t('programme.link')}
                        kontext={titel.text}
                        className="after:absolute after:inset-0 max-md:mt-auto"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            <span aria-hidden className="wisch-schnur -mt-6" />
          </Schritt>
        </div>
      ) : null}

      {/* Die eine große Fläche der Seite: die Abflugtafel in Kobalt */}
      <div className="bg-zypresse text-weiss">
        <Schritt id="hu-abfluege" nr={nr('hu-abfluege')} titel={t('abfluege.titel')} text={t('abfluege.text')} ton="dunkel">
          <Abfluege abfluege={inhalt.abfluege} heute={heute.datum} sprache={sprache} />
        </Schritt>
      </div>

      <Schritt id="hu-anmeldung" nr={nr('hu-anmeldung')} titel={t('anmeldung.titel')}>
        <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] xl:items-start">
          <div className="flex flex-col gap-6">
            <Text
              feld={inhalt.anmeldung.text}
              sprache={sprache}
              als="p"
              platzhalter
              className="max-w-lesen text-20 leading-einleitung text-pretty"
            />
            {inhalt.anmeldung.stelle ? (
              <ZielLink
                ziel={inhalt.anmeldung.stelle}
                sprache={sprache}
                text={t('anmeldung.stelle')}
                className="min-h-14 druck rounded-pill bg-zypresse px-7 py-3 text-20 leading-tight text-weiss no-underline outline-kobalt hover:bg-tinte hover:text-weiss max-md:justify-center max-md:self-stretch max-md:px-4 max-md:text-18"
              />
            ) : null}
          </div>
          <div className="relative isolate flex flex-col gap-4 overflow-clip rounded-lg bg-salbei p-6 text-20 text-weiss md:p-10">
            <Gitter
              art="acht"
              groesse={130}
              winkel={67.5}
              strich={1.5}
              className="absolute inset-0 -z-10 size-full platte-auslauf opacity-25"
            />
            {person.name || person.telefon ? (
              <>
                <h3 className="text-24 leading-tight font-bold text-balance md:text-30">{t('anmeldung.personTitel')}</h3>
                {person.name ? <p className="font-bold">{person.name}</p> : null}
                {person.telefon ? (
                  <p className="zeit text-30 md:text-36">
                    <span className="sr-only">{t('anmeldung.telefon')}: </span>
                    {telefon ? (
                      <a
                        href={telefon}
                        className="inline-flex min-h-12 items-center gap-3 text-weiss underline decoration-2 underline-offset-6 outline-weiss hover:text-weiss"
                      >
                        <Phone aria-hidden className="size-7 shrink-0" />
                        {person.telefon}
                      </a>
                    ) : (
                      person.telefon
                    )}
                  </p>
                ) : null}
                {person.sprechzeit.text ? (
                  <p>
                    <span className="font-bold">{t('anmeldung.sprechzeit')}: </span>
                    <span lang={person.sprechzeit.lang}>{person.sprechzeit.text}</span>
                  </p>
                ) : null}
              </>
            ) : (
              // Noch keine Ansprechperson genannt: Fragen gehen über die Kontaktseite an die Gemeinde
              <>
                <h3 className="text-24 leading-tight font-bold text-balance md:text-30">{t('anmeldung.gemeindeTitel')}</h3>
                <p className="text-pretty">{t('anmeldung.gemeindeText')}</p>
                <Link
                  href="/kontakt"
                  className="mt-2 inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-weiss px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss max-md:justify-center max-md:self-stretch"
                >
                  {t('anmeldung.gemeindeLink')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </Schritt>

      {inhalt.unterlagen.length ? (
        <Schritt id="hu-unterlagen" nr={nr('hu-unterlagen')} titel={t('unterlagen.titel')} text={t('unterlagen.text')} className="pt-0">
          <Unterlagen unterlagen={inhalt.unterlagen} sprache={sprache} />
        </Schritt>
      ) : null}

      {inhalt.videos.length ? (
        <section aria-labelledby="hu-videos" className="bg-sand">
          <div className="haus-wisch-rahmen mx-auto flex max-w-(--container-inhalt) flex-col gap-12 px-4 py-abschnitt max-md:gap-6 md:px-8">
            <Abschnittskopf id="hu-videos" titel={t('videos.titel')} text={t('videos.text')} />
            <Videos videos={inhalt.videos} sprache={sprache} />
          </div>
        </section>
      ) : null}

      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt-klein px-4 py-abschnitt md:px-8">
        {fragen.length ? (
          <section aria-labelledby="hu-fragen" className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
            <h2 id="hu-fragen" className="text-display-2 font-bold text-balance lg:sticky lg:top-10">
              {t('faqTitel')}
            </h2>
            <Fragen fragen={fragen} sprache={sprache} />
          </section>
        ) : null}
        {inhalt.stand ? <Quellenzeile quelle={t('quelleSeite')} stand={inhalt.stand} /> : null}
      </div>
    </Seitenrahmen>
  );
}

/** Ein Schritt der Seite: riesige Ziffer links (läuft ab lg mit), Frage und Antwort rechts. Farben von der Fläche. */
function Schritt({
  id,
  nr,
  titel,
  text,
  ton = 'hell',
  className,
  children,
}: {
  id: string;
  nr: number;
  titel: string;
  text?: string;
  ton?: 'hell' | 'dunkel';
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'haus-wisch-rahmen relative mx-auto grid max-w-(--container-inhalt) gap-x-8 gap-y-4 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,10fr)] lg:items-start',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          // Telefon: die Ziffer steht rechts neben der Frage statt in einer eigenen Zeile
          'zeit text-anzeige-96 leading-none max-md:absolute max-md:right-4 max-md:-mt-3 max-md:py-abschnitt lg:sticky lg:top-8 lg:text-anzeige-144',
          ton === 'dunkel' ? 'text-gold' : 'text-gruen-700',
        )}
      >
        {nr}
      </span>
      <div className="flex min-w-0 flex-col gap-10 max-md:gap-8">
        <div className="flex flex-col gap-4 lg:pt-5">
          <h2 id={id} className="scroll-mt-8 text-display-2 font-bold text-balance max-md:min-h-16 max-md:pe-20">
            {titel}
          </h2>
          {text ? (
            <p className={cn('max-w-lesen text-20 leading-einleitung text-pretty', ton === 'dunkel' ? 'text-weiss' : 'text-tinte-2')}>
              {text}
            </p>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}
