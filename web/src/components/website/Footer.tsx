import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { text } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import { jahrBerlin } from '@/lib/zeit/heute';
import { ladeFussMenue } from '@/server/queries/menues';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { JetztGeoeffnet } from './fuss/JetztGeoeffnet';
import { Klappe } from './fuss/Klappe';
import { Lichtwahl } from './fuss/Lichtwahl';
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
  'inline-flex min-h-12 items-center text-16 text-licht-text underline md:min-h-10 decoration-licht-linie underline-offset-3 transition duration-(--dauer-rueckmeldung) hover:text-licht-text hover:decoration-2 outline-licht-text';
const MAILLINK =
  'inline-flex min-h-12 items-center gap-2 text-16 font-bold md:text-18 text-licht-text underline md:min-h-10 decoration-licht-linie decoration-2 underline-offset-4 hover:text-licht-text hover:decoration-licht-text outline-licht-text';
const WEG =
  'flex min-h-12 items-center text-18 leading-tight font-bold text-licht-text no-underline md:min-h-10 md:text-20 decoration-2 underline-offset-4 hover:text-licht-text hover:underline outline-licht-text';
const SPALTEN = 'mx-auto grid max-w-(--container-inhalt) gap-x-14 px-4 md:px-8';
const SOZIAL =
  'flex size-12 items-center justify-center rounded-pill border border-licht-text/40 text-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 druck outline-licht-text';

/**
 * Footer (02.4, design/Footer.dc.html): Gemeinde, Kontakt, Öffnungszeiten, Schnellzugriff (Laufbuch D-07),
 * IGMG-Netzwerk (Plan Marktstart P7), Webseite für Ihre Moschee, Rechtslinks. Kontaktdaten aus „Seiteninhalte ›
 * Kontaktdaten“: Was dort noch ein Platzhalter der Gemeinde ist („[Adresse]“, „[Telefonnummer]“), erscheint nicht
 * (`angabe`); ohne Adresse steht der Name der Moschee mit Ort. Social-Media-Links erst, wenn hinterlegt (M-020).
 * Lern-App und Konto haben eine schmale Fassung (`fuss/Schmal.tsx`).
 * Kein Verweis lädt hier vor (`prefetch={false}`): Sonst holte jede Seite an ihrem Ende 18 bis 30 weitere, mitten im Rollen. Beim
 * Drücken lädt `SeitenUebergang` das Ziel.
 * Gliederung (ADR 0055): drei Spalten – wo wir sind, wann offen ist, wohin man will –, darunter Netzwerk und Moschee-Angebot
 * als leise Zeile, die Rechtslinks und der Name am Horizont. Welle 9: verdichtet, damit der ganze Fuß in einen Bildschirm passt.
 * Welle 13: auch am Telefon. Netzwerk und Seiten über die Website sind dort eingeklappt (`Klappe`), Wege aus der Daumenleiste und dem
 * Adressblock stehen nicht doppelt da (`data-doppelt`); Impressum, Datenschutz und Barrierefreiheit bleiben mit einem Tipp erreichbar.
 */
export async function Footer({
  daumen = false,
}: {
  /** Unter dem Fuß folgt die Daumenleiste: Ihre Wege stehen hier nicht noch einmal */ daumen?: boolean;
}) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('fuss');
  // Rechtslinks der neuen Seiten: Texte aus deren Bereichsdateien (messages/bereiche/barrierefreiheit.json, quellen.json)
  const [tb, tq, ta, tg] = await Promise.all([
    getTranslations('barrierefreiheit'),
    getTranslations('quellen'),
    getTranslations('alleSeiten'),
    getTranslations('gestaltung'),
  ]);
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
  // Am Telefon schon da: in der Daumenleiste (nur die Website hat sie) und im Adressblock
  const doppelt: Record<string, 'leiste' | 'adresse'> = {
    [pfadFuer('/gebetszeiten', sprache)]: 'leiste',
    [pfadFuer('/veranstaltungen', sprache)]: 'leiste',
    [pfadFuer('/kontakt', sprache)]: 'adresse',
  };
  const sozial = [
    { netz: 'Facebook', url: kontakt.social.facebook, Icon: Facebook },
    { netz: 'Instagram', url: kontakt.social.instagram, Icon: Instagram },
    { netz: 'YouTube', url: kontakt.social.youtube, Icon: Youtube },
  ].filter((s) => Boolean(s.url));
  const ueberWebsite = [
    { href: '/alle-seiten', name: ta('titel') },
    { href: '/quellen', name: tq('fussLink') },
    { href: '/gestaltung', name: tg('kurz') },
  ] as const;
  const rechtliches = [
    { href: '/datenschutz', name: t('datenschutz') },
    { href: '/impressum', name: t('impressum') },
    { href: '/barrierefreiheit', name: tb('fussLink') },
  ] as const;
  const zeile = (links: typeof ueberWebsite | typeof rechtliches, name: string) => (
    <ul aria-label={name} className="flex flex-wrap gap-x-5">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} prefetch={false} className={TEXTLINK}>
            {l.name}
          </Link>
        </li>
      ))}
    </ul>
  );
  const ueberschrift = (titel: string) => <h2 className="shrink-0 text-16 font-bold text-licht-text-2 md:text-18">{titel}</h2>;
  const jahr = await jahrBerlin();
  return (
    // Schlussbild (ADR 0055): Jede Seite endet unter demselben Himmel, unter dem sie begonnen hat – der Name steht am Horizont
    <footer
      data-geht="fuss"
      data-daumen={daumen ? '' : undefined}
      className="relative isolate overflow-clip text-licht-text buehne-himmel max-md:pt-14 md:pt-28"
    >
      <Himmel
        id="fuss-oben"
        reihen={[1, 1]}
        kanteOben="var(--vor-fuss, var(--color-papier))"
        auslauf="himmel-auslauf-unten"
        className="inset-y-auto top-0 -z-10 h-20 md:h-24"
      />
      <Himmel id="fuss" reihen={[5, 6, 7, 8]} auslauf="himmel-auslauf" className="inset-y-auto bottom-0 -z-10 h-[max(7rem,17vw)]" />
      <div
        className={`${SPALTEN} gap-y-4 pb-2 md:grid-cols-2 md:gap-y-8 md:pb-8 menu:grid-cols-[minmax(0,6fr)_minmax(0,4fr)_minmax(0,5fr)]`}
      >
        <div className="flex flex-col gap-1 md:gap-2">
          {ueberschrift(t('kontakt'))}
          <address className="flex flex-col items-start not-italic">
            <span className="font-display text-24 leading-tight font-bold text-balance md:text-36">{adresse ?? t('ort')}</span>
            <span className="flex flex-wrap items-center gap-x-6">
              {telefonText ? (
                telefon ? (
                  <a href={telefon} className={MAILLINK}>
                    {telefonText}
                  </a>
                ) : (
                  <span className="text-20 font-bold">{telefonText}</span>
                )
              ) : null}
              {email ? (
                <a href={`mailto:${email}`} className={`${MAILLINK} break-all`}>
                  {email}
                </a>
              ) : null}
              <Link href="/kontakt" prefetch={false} className={MAILLINK}>
                <span>{t('kontaktSeite')}</span>
                <ArrowRight aria-hidden className="size-5 shrink-0 max-md:hidden" />
              </Link>
            </span>
          </address>
          <p className="max-w-text text-16 text-pretty text-licht-text-2 max-md:hidden">{t('beschreibung')}</p>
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
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            {ueberschrift(t('oeffnungszeiten'))}
            <dl className="flex items-center gap-2 text-16">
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
            </dl>
          </div>
          <dl>
            {kontakt.oeffnungszeiten.map((z) => (
              <div
                key={z.zeiten + z.tage.de}
                className="flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-licht-text/25 py-1.5 md:py-2"
              >
                <dt className="text-18 text-licht-text-2">{text(z.tage, sprache)}</dt>
                <dd className="zeit text-20 leading-tight md:text-24">{oeffnungszeitText(z, sprache)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <nav aria-label={t('schnellzugriff')} className="flex flex-col md:gap-1 md:max-menu:col-span-2">
          {ueberschrift(t('schnellzugriff'))}
          <ul className="grid grid-cols-[minmax(max-content,1fr)_minmax(0,1fr)] gap-x-4 md:gap-x-6 md:max-menu:grid-cols-[repeat(4,max-content)] md:max-menu:justify-between">
            {schnell.map((s, i) => (
              <li key={`${i}-${s.href}`} data-doppelt={doppelt[s.href]} className="fuss-weg">
                <NextLink href={s.href} prefetch={false} lang={s.lang} className={WEG}>
                  {s.label}
                </NextLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t-2 border-licht-text/25">
        <div className={`${SPALTEN} md:gap-y-3 md:py-4 menu:grid-cols-[minmax(0,6fr)_minmax(0,4fr)_minmax(0,5fr)] menu:*:first:col-span-2`}>
          <FussNetzwerk ueberschrift={ueberschrift} linkKlasse={TEXTLINK} />
          <div className="flex flex-wrap items-center gap-x-2.5 max-md:justify-between max-md:border-t-2 max-md:border-licht-text/25">
            {ueberschrift(t('moscheeWebseite'))}
            <Link href="/webseite-fuer-moscheen" prefetch={false} className={`${TEXTLINK} gap-2 font-bold`}>
              <span>{t('anfragen')}</span>
              <ArrowRight aria-hidden className="size-5 shrink-0 max-md:hidden" />
            </Link>
            <p className="basis-full text-16 text-licht-text-2 max-md:hidden">{t('moscheeWebseiteText')}</p>
          </div>
        </div>
      </div>
      <div className="border-licht-text/25 md:border-t-2">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap-reverse items-center justify-between gap-x-6 px-4 text-16 md:px-8 md:py-1">
          <p>{t('rechte', { jahr })}</p>
          <Lichtwahl />
          <div className="flex flex-wrap gap-x-5 max-md:basis-full">
            <Klappe
              titel={<span className="font-display text-16 font-bold text-licht-text-2">{t('ueberWebsite')}</span>}
              className="max-md:mb-1 max-md:basis-full max-md:border-y-2 max-md:border-licht-text/25"
            >
              {zeile(ueberWebsite, t('ueberWebsite'))}
            </Klappe>
            {zeile(rechtliches, t('rechtliches'))}
          </div>
        </div>
      </div>
      {/* Der Name über die ganze Breite: Schriftbild, für Hilfstechnik steht er schon oben im Fuß. Er steht wie am Boden und
          wirft den Schatten, den die Sonne gerade macht (`fuss-horizont`). */}
      <p
        aria-hidden
        data-name="IGMG Wetzlar"
        className="fuss-horizont relative mx-auto max-w-(--container-inhalt) px-4 -indent-[0.05em] font-display leading-none font-bold tracking-titel whitespace-nowrap md:px-8"
      >
        IGMG Wetzlar
      </p>
    </footer>
  );
}
