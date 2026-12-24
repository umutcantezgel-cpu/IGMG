import { User } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide } from '@/lib/funktionen';
import { cn } from '@/lib/utils';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { Bild, bildAttribute } from './Bild';
import { MoscheeOffen } from './gebetszeiten/MoscheeOffen';
import { Klappglasur } from './kopf/Klappglasur';
import { Nachtschalter } from './Nachtschalter';
import { Kopfband } from './kopf/Kopfband';
import { KopfMenues } from './kopf/KopfMenues';
import { Himmel } from './ornament/Himmel';
import { Tuerfluegel } from './ornament/Tuerfluegel';
import { MobilMenue } from './kopf/MobilMenue';
import { Sprachwahl, type SprachEintrag } from './kopf/Sprachwahl';
import { Suchfenster } from './suche/Suchfenster';
import { ladeKopfMenue } from '@/server/queries/menues';
import { baueMenues, menuesAusDb, sprachAdresse, type Bereich, type SprachZiel } from './navigation';

/**
 * Angemeldetes Konto für den Kopf der Konto-Seiten (Sichtabnahme X-1). Nur `KontoHuelle` (dynamische Konto-Seiten)
 * übergibt es; öffentliche Seiten rendern den Kopf ohne und bleiben statisch, ohne Sitzung (K-01).
 */
export type KopfKonto = {
  initiale: string;
  vorname: string;
  /**
   * Abmelden als Formular (Server Action, Zeilenform), gebaut von der Konto-Hülle: So hängt der Kopf öffentlicher Seiten
   * nie an der Aktion und ihren Abhängigkeiten (Auth, Datenbank).
   */
  abmelden: ReactNode;
  /**
   * Kontomenü am Desktop (`KontoKopfMenue`), ebenfalls von der Konto-Hülle gebaut: Der Kopf öffentlicher Seiten lädt
   * dessen Client-Code nicht mit (Z-08).
   */
  menue: ReactNode;
};

/**
 * Kopfzeile nach design/Header.dc.html (02.1): Logo, Hauptnavigation mit Untermenüs (ab 1240 px),
 * Sprachumschalter, „Anmelden“, darunter Menü-Button mit Schublade.
 * Öffentlich ohne Anmeldezustand (K-01: keine Cookies auf öffentlichen Seiten).
 * „Anmelden“ führt zur Konto-Anmeldung (ADR 0026), solange die Funktion `konten` an ist – sonst wie bisher zur
 * Verwaltung (ADR 0016). Der Kopf ist statisch: Entschieden wird zur Bauzeit allein aus der Umgebung (ADR 0035).
 * Mit `konto` (nur Konto-Seiten) steht statt „Anmelden“ die Kontoschaltfläche mit „Mein Bereich“ und „Abmelden“ –
 * am Desktop als Aufklapp-Menü, im Telefonmenü als Kontokarte.
 */
export async function Header({
  aktiv,
  aktuell,
  sprachZiel,
  konto,
  lernbereich,
  stil = 'licht',
}: {
  aktiv: Bereich;
  aktuell: string;
  sprachZiel: SprachZiel;
  konto?: KopfKonto;
  /** Immer in den Farben des Tageslichts (ADR 0055); `buehne`: ohne eigene Fläche über der Bühne der Startseite */
  stil?: 'licht' | 'buehne';
  /**
   * Nur im Lernbereich (`/lern-app/<ui>`, eigenes Wurzel-Layout): derselbe Kopf wie auf der Website, aber die Sprachwahl
   * nennt die Oberflächensprachen des Lernbereichs (de, tr, ar) mit ihren Adressen, und „Anmelden“ führt – mit Konten –
   * auf die Anmeldung im Lernbereich (zurück an dieselbe Stelle).
   */
  lernbereich?: { sprache: string; sprachen: SprachEintrag[]; anmeldenHref?: string };
}) {
  const sprache = (await getLocale()) as Locale;
  // Vorführung mit Testzugang (ADR 0052): überall dieselbe Anmeldeseite mit den Testzugängen
  const anmeldenHref = vorfuehrung()
    ? '/verwaltung/anmelden'
    : (lernbereich?.anmeldenHref ?? (entscheide('konten', process.env, null) ? pfadFuer('/anmelden', sprache) : '/verwaltung/anmelden'));
  const meinBereichHref = pfadFuer('/mein-bereich', sprache);
  const t = await getTranslations('kopf');
  const ts = await getTranslations('sprachwahl');
  const tsu = await getTranslations('suche');
  const tf = await getTranslations('fuss');
  const nachtTexte = { nacht: t('nacht'), tag: t('tag') };
  const bestand = baueMenues(
    (k) => t(k),
    (ziel) => pfadFuer(ziel, sprache),
    {
      hatim: entscheide('hatim', process.env, null),
      newsletter: entscheide('newsletter', process.env, null),
      // Oberflächen der Lern-App: de, tr, ar – die englische Website führt in die deutsche (wie /lernen)
      lernApp: entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : undefined,
    },
  );
  // Menü aus der Verwaltung (ADR 0032), sonst der Bestand
  const ausDb = await ladeKopfMenue(sprache);
  // Logos der Menüpunkte als fertige img-Attribute: Die Menüs sind Client-Komponenten und brauchen so kein next/image (Z-08)
  const menues = (ausDb ? menuesAusDb(ausDb, bestand) : bestand).map((m) => ({
    ...m,
    punkte: m.punkte.map(({ logo, ...p }) => (logo ? { ...p, logoBild: bildAttribute({ src: logo, alt: '', width: 32, height: 32 }) } : p)),
  }));
  const sprachen: SprachEintrag[] =
    lernbereich?.sprachen ??
    (['de', 'tr', 'en'] as const).map((code) => ({
      code,
      kurz: code.toUpperCase(),
      name: ts(code),
      href: sprachAdresse(sprachZiel, code),
    }));
  const sprachAktuell = lernbereich?.sprache ?? sprache;
  // Im Lernbereich nichts vorabladen: Die Website liegt in einem anderen Wurzel-Layout (ganze Seite beim Klick)
  const vorabladen = !lernbereich;
  return (
    <header
      data-stil="buehne"
      className={cn(
        'kopfband group/kopf relative z-(--ebene-kopf) border-b border-licht-text/20 text-licht-text',
        stil === 'licht' && 'bg-licht-1',
      )}
      style={{ viewTransitionName: 'kopf' }}
    >
      <div className="mx-auto flex h-16 max-w-(--container-inhalt) items-center gap-2 px-4 sm:gap-4 md:h-18 md:px-8 menu:h-20">
        <Link
          href="/"
          prefetch={vorabladen ? undefined : false}
          aria-label={t('logoLabel')}
          className="flex min-h-12 shrink-0 items-center gap-2 rounded-md py-1 text-licht-text no-underline hover:text-licht-text sm:gap-3 sm:pr-2"
        >
          <Bild
            src="/bilder/logos/logo-igmg-wetzlar.png"
            alt=""
            width={40}
            height={40}
            className="size-10 rounded-sm bg-weiss p-0.5"
            preload
          />
          {/* Mit großer Schrift gehört der Platz Suche und Menü, der Name steht im Zeichen (aria-label) */}
          <span className="font-display text-24 leading-none font-bold tracking-titel whitespace-nowrap max-[21.5rem]:text-20 gross:sr-only">
            IGMG Wetzlar
          </span>
        </Link>
        <KopfMenues
          menues={menues}
          startHref={pfadFuer('/', sprache)}
          startseite={t('startseite')}
          aktiv={aktiv}
          aktuell={aktuell}
          label={t('hauptnavigation')}
          aktuelleSeiteText={t('aktuelleSeite')}
          schmuck={{
            moschee: <Klappglasur bereich="moschee" vorabladen={vorabladen} />,
            islam: <Klappglasur bereich="islam" vorabladen={vorabladen} />,
            organisationen: <Klappglasur bereich="organisationen" vorabladen={vorabladen} />,
            bildung: <Klappglasur bereich="bildung" vorabladen={vorabladen} />,
          }}
          vorabladen={vorabladen}
        />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* Suche (ADR 0013): Die Lupe öffnet auf jeder Breite das Suchfenster. Unter 640 px zeigt der Menüknopf dafür nur sein Zeichen */}
          <Suchfenster />
          <Nachtschalter
            texte={nachtTexte}
            className="hidden size-12 druck cursor-pointer items-center justify-center rounded-pill text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 sm:inline-flex"
          />
          <div className="hidden menu:block">
            <Sprachwahl
              aktuell={sprachAktuell}
              sprachen={sprachen}
              texte={{ aendern: ts('aendern'), titel: ts('titel'), titelZweit: ts('titelZweit'), weitere: ts('weitere') }}
            />
          </div>
          {konto ? (
            <div className="hidden menu:block">{konto.menue}</div>
          ) : (
            <NextLink
              href={anmeldenHref}
              prefetch={false}
              className="hidden min-h-12 druck items-center gap-2 rounded-pill bg-licht-knopf knopf-licht px-5 text-18 font-bold whitespace-nowrap text-licht-knopf-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:text-licht-knopf-text menu:inline-flex"
            >
              <User aria-hidden className="size-5" />
              <span>{t('anmelden')}</span>
            </NextLink>
          )}
          <MobilMenue
            menues={menues}
            direkt={[
              { schluessel: 'startseite', label: t('startseite'), href: pfadFuer('/', sprache) },
              { schluessel: 'gebetszeiten', label: t('gebetszeiten'), href: pfadFuer('/gebetszeiten', sprache) },
              { schluessel: 'veranstaltungen', label: t('veranstaltungen'), href: pfadFuer('/veranstaltungen', sprache) },
              { schluessel: 'kontakt', label: tf('kontaktSeite'), href: pfadFuer('/kontakt', sprache) },
            ]}
            // Im Lernbereich ohne: Der Verweis lüde Seiten der Website vor
            moschee={vorabladen ? <MoscheeOffen /> : null}
            anmeldenHref={anmeldenHref}
            konto={
              konto
                ? {
                    initiale: konto.initiale,
                    vorname: konto.vorname,
                    meinBereichHref,
                    angemeldetAls: t('angemeldetAls'),
                    meinBereich: t('meinBereich'),
                    abmelden: konto.abmelden,
                  }
                : undefined
            }
            aktiv={aktiv}
            aktuell={aktuell}
            sprache={sprachAktuell}
            sprachen={sprachen}
            vorabladen={vorabladen}
            nacht={
              <Nachtschalter
                texte={nachtTexte}
                className="flex size-12 druck cursor-pointer items-center justify-center rounded-pill border border-licht-text/40 outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
              />
            }
            schmuck={
              <>
                <Himmel id="menue" reihen={[5, 6, 7, 8]} auslauf="himmel-auslauf" className="top-auto h-[min(18rem,30dvh)] opacity-40" />
                <Tuerfluegel />
              </>
            }
            texte={{
              menue: t('menue'),
              menueOeffnen: t('menueOeffnen'),
              menueSchliessen: t('menueSchliessen'),
              navigation: t('navigation'),
              spracheGruppe: t('spracheGruppe'),
              mobilNavigation: t('mobilNavigation'),
              suche: tsu('kopfLink'),
              suchePlatzhalter: tsu('platzhalter'),
              anmelden: t('anmelden'),
              aktuelleSeite: t('aktuelleSeite'),
            }}
          />
        </div>
      </div>
      <Kopfband />
    </header>
  );
}
