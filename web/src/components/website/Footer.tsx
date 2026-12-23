import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { text } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeFussMenue } from '@/server/queries/menues';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { JetztGeoeffnet } from './fuss/JetztGeoeffnet';
import { FussNetzwerk } from './fuss/Netzwerk';
import { oeffnungszeitText } from './fuss/zeiten';
import { Facebook, Instagram, Youtube } from './Icons';
import { Himmel } from './ornament/Himmel';
import type { Ziel } from './navigation';

/*
 * Klassen des Fußes (H-G02, KERN 1.1). Auf Tiefgrün ist der globale Fokusring (gruen-950) unsichtbar, darum hell (B-02).
 * `outline-weiss` steht dauerhaft (nicht als focus-visible:), weil Tailwinds transition die Umrissfarbe sonst einblendet.
 * Textlinks ändern nur Farbe und Unterstreichung (B-01); Knöpfe und Social-Links bekommen zusätzlich den Druck (B-01).
 * Klickziele: 48 px (K-009, Telefon).
 */
const TEXTLINK =
  'inline-flex min-h-12 items-center text-16 text-licht-text underline decoration-licht-linie underline-offset-3 transition duration-(--dauer-rueckmeldung) hover:text-licht-text hover:decoration-2 outline-licht-text';
const MAILLINK =
  'inline-flex min-h-12 items-center gap-2 text-18 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-4 hover:text-licht-text hover:decoration-licht-text outline-licht-text';
const GROSSLINK =
  'inline-flex min-h-12 items-center text-24 font-bold break-all text-licht-text underline decoration-licht-linie decoration-2 underline-offset-6 hover:text-licht-text hover:decoration-licht-text outline-licht-text';
const WEG =
  'flex min-h-12 items-center text-20 leading-tight font-bold text-licht-text no-underline decoration-2 underline-offset-4 hover:text-licht-text hover:underline outline-licht-text';
const SOZIAL =
  'flex size-12 items-center justify-center rounded-pill border border-licht-text/40 text-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 druck outline-licht-text';

/**
 * Footer (02.4, design/Footer.dc.html): Gemeinde, Kontakt, Öffnungszeiten, Schnellzugriff (Laufbuch D-07),
 * IGMG-Netzwerk (Plan Marktstart P7), Webseite für Ihre Moschee, Rechtslinks. Kontaktdaten aus „Seiteninhalte ›
 * Kontaktdaten“: Was dort noch ein Platzhalter der Gemeinde ist („[Adresse]“, „[Telefonnummer]“), erscheint nicht
 * (`angabe`); ohne Adresse steht der Name der Moschee mit Ort. Social-Media-Links erst, wenn hinterlegt (M-020).
 * Derselbe Fuß steht auch im Lernbereich (`components/lernapp/Rahmen.tsx`).
 * Gliederung (ADR 0055): drei Spalten – wo wir sind, wann offen ist, wohin man will –, darunter Netzwerk und Moschee-Angebot
 * als leise Zeile, die Rechtslinks und der Name am Horizont.
 */
export async function Footer({ vorabladen = true }: { vorabladen?: boolean } = {}) {
  // `vorabladen` false im Lernbereich: Die Website liegt dort in einem anderen Wurzel-Layout (ganze Seite beim Klick)
  const prefetch = vorabladen ? undefined : false;
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('fuss');
  // Rechtslinks der neuen Seiten: Texte aus deren Bereichsdateien (messages/bereiche/barrierefreiheit.json, quellen.json)
  const [tb, tq, ta] = await Promise.all([getTranslations('barrierefreiheit'), getTranslations('quellen'), getTranslations('alleSeiten')]);
  const kontakt = await ladeSeiteninhalt('kontakt');
  const adresse = angabe(kontakt.adresse);
  const telefonText = angabe(kontakt.telefon);
  const telefon = telefonText ? telefonHref(telefonText) : null;
  const email = angabe(kontakt.email);
  const bestand: { label: string; ziel: Ziel }[] = [
    { label: t('qGebetszeiten'), ziel: '/gebetszeiten' },
    { label: t('qVeranstaltungen'), ziel: '/veranstaltungen' },
    { label: t('qBildung'), ziel: '/bildung/korankurse' },
    { label: t('qSpenden'), ziel: '/spenden' },
    { label: t('qKontakt'), ziel: '/kontakt' },
    { label: t('qUeberUns'), ziel: '/ueber-uns' },
    { label: t('qHadschUmra'), ziel: '/hadsch-umra' },
  ];
  // Schnellzugriff aus der Verwaltung (Fußmenü, ADR 0032), sonst der Bestand
  const ausDb = await ladeFussMenue(sprache);
  const schnell: { label: string; href: string; lang?: string }[] = ausDb
    ? ausDb.map((m) => ({ label: m.titel, href: m.href, lang: m.titelLang }))
    : bestand.map((s) => ({ label: s.label, href: pfadFuer(s.ziel, sprache) }));
  const sozial = [
    { netz: 'Facebook', url: kontakt.social.facebook, Icon: Facebook },
    { netz: 'Instagram', url: kontakt.social.instagram, Icon: Instagram },
    { netz: 'YouTube', url: kontakt.social.youtube, Icon: Youtube },
  ].filter((s) => Boolean(s.url));
  const ueberschrift = (titel: string) => <h2 className="text-18 font-bold text-licht-text-2">{titel}</h2>;
  const { jahr } = await heuteBerlin();
  return (
    // Schlussbild (ADR 0055): Jede Seite endet unter demselben Himmel, unter dem sie begonnen hat – der Name steht am Horizont
    <footer className="relative isolate overflow-clip pt-32 text-licht-text buehne-himmel">
      <Himmel
        id="fuss-oben"
        reihen={[1, 1]}
        kanteOben="var(--vor-fuss, var(--color-papier))"
        auslauf="himmel-auslauf-unten"
        className="inset-y-auto top-0 -z-10 h-32"
      />
      <Himmel id="fuss" reihen={[5, 6, 7, 8]} auslauf="himmel-auslauf" className="inset-y-auto bottom-0 -z-10 h-[max(16rem,26vw)]" />
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-10 gap-y-9 px-4 pt-2 pb-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-y-10 md:px-8 md:pt-4 md:pb-14 menu:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-3">
          {ueberschrift(t('kontakt'))}
          <address className="flex flex-col items-start gap-1 not-italic">
            <span className="font-display text-30 leading-tight font-bold text-balance md:text-36">{adresse ?? t('ort')}</span>
            {telefonText ? (
              telefon ? (
                <a href={telefon} className={GROSSLINK}>
                  {telefonText}
                </a>
              ) : (
                <span className="text-24 font-bold">{telefonText}</span>
              )
            ) : null}
            {email ? (
              <a href={`mailto:${email}`} className={GROSSLINK}>
                {email}
              </a>
            ) : null}
            <Link href="/kontakt" prefetch={prefetch} className={MAILLINK}>
              <span>{t('kontaktSeite')}</span>
              <ArrowRight aria-hidden className="size-5 shrink-0" />
            </Link>
          </address>
          <p className="max-w-text text-18 text-pretty text-licht-text-2">{t('beschreibung')}</p>
          {sozial.length > 0 ? (
            <ul aria-label={t('sozial')} className="flex gap-2 pt-1">
              {sozial.map(({ netz, url, Icon }) => (
                <li key={netz}>
                  <a href={url} rel="noopener noreferrer" aria-label={netz} className={SOZIAL}>
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex flex-col gap-3">
          {ueberschrift(t('oeffnungszeiten'))}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-1">
            {kontakt.oeffnungszeiten.map((z) => (
              <div key={z.zeiten + z.tage.de} className="flex flex-col">
                <dt className="text-18 text-licht-text-2">{text(z.tage, sprache)}</dt>
                <dd className="zeit text-20 leading-tight md:text-24">{oeffnungszeitText(z, sprache)}</dd>
              </div>
            ))}
            <div className="col-span-full flex items-center gap-2 text-18">
              <dt className="text-licht-text-2">{t('jetzt')}</dt>
              <dd className="font-bold">
                <JetztGeoeffnet
                  zeitraeume={kontakt.oeffnungszeiten
                    .filter((z) => z.start && z.ende)
                    .map((z) => ({ tage: z.von, start: z.start, ende: z.ende }))}
                  geoeffnet={t('geoeffnet')}
                  geschlossen={t('geschlossen')}
                />
              </dd>
            </div>
          </dl>
        </div>
        <nav aria-label={t('schnellzugriff')} className="flex flex-col gap-2 md:max-menu:col-span-2">
          {ueberschrift(t('schnellzugriff'))}
          <ul className="grid grid-cols-[minmax(max-content,1fr)_minmax(0,1fr)] gap-x-6 max-md:gap-x-4 md:max-menu:grid-cols-3">
            {schnell.map((s, i) => (
              <li key={`${i}-${s.href}`}>
                <NextLink href={s.href} prefetch={prefetch} lang={s.lang} className={WEG}>
                  {s.label}
                </NextLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t-2 border-licht-text/25">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-10 gap-y-4 px-4 py-5 md:gap-y-6 md:px-8 md:py-6 menu:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,5fr)] menu:*:first:col-span-2">
          <FussNetzwerk ueberschrift={ueberschrift} linkKlasse={TEXTLINK} vorabladen={vorabladen} />
          <div className="flex flex-col gap-1">
            {ueberschrift(t('moscheeWebseite'))}
            <p className="flex flex-wrap items-center gap-x-3 text-16 text-licht-text-2">
              {t('moscheeWebseiteText')}
              <Link href="/webseite-fuer-moscheen" prefetch={prefetch} className={MAILLINK}>
                <span>{t('anfragen')}</span>
                <ArrowRight aria-hidden className="size-5 shrink-0" />
              </Link>
            </p>
          </div>
        </div>
      </div>
      <div className="border-t-2 border-licht-text/25">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-16 md:px-8">
          <p className="text-licht-text-2">{t('rechte', { jahr })}</p>
          <ul aria-label={t('rechtliches')} className="flex flex-wrap gap-x-4 gap-y-1">
            <li>
              <Link href="/alle-seiten" prefetch={prefetch} className={TEXTLINK}>
                {ta('titel')}
              </Link>
            </li>
            <li>
              <Link href="/datenschutz" prefetch={prefetch} className={TEXTLINK}>
                {t('datenschutz')}
              </Link>
            </li>
            <li>
              <Link href="/impressum" prefetch={prefetch} className={TEXTLINK}>
                {t('impressum')}
              </Link>
            </li>
            <li>
              <Link href="/barrierefreiheit" prefetch={prefetch} className={TEXTLINK}>
                {tb('fussLink')}
              </Link>
            </li>
            <li>
              <Link href="/quellen" prefetch={prefetch} className={TEXTLINK}>
                {tq('fussLink')}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      {/* Der Name über die ganze Breite: Schriftbild, für Hilfstechnik steht er schon oben im Fuß. Er steht wie am Boden und
          wirft den Schatten, den die Sonne gerade macht (`fuss-name`). */}
      <p
        aria-hidden
        data-name="IGMG Wetzlar"
        className="fuss-name relative mx-auto max-w-(--container-inhalt) px-4 pt-10 -indent-[0.05em] font-display leading-none font-bold tracking-titel whitespace-nowrap md:px-8"
      >
        IGMG Wetzlar
      </p>
    </footer>
  );
}
