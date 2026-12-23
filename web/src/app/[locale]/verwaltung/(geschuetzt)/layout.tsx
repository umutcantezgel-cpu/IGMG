import { ExternalLink } from 'lucide-react';
import Image from 'next/image';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { KontoMenue } from '@/components/verwaltung/shell/KontoMenue';
import { Nachtschalter } from '@/components/website/Nachtschalter';
import { TestBand } from '@/components/vorfuehrung/TestBand';
import { Familienleiste } from '@/components/verwaltung/shell/Familienleiste';
import { MenueKnopf, MenueZustand } from '@/components/verwaltung/shell/MenueZustand';
import { FAECHER, type Fach, fachVon, HANDLUNGS_MODULE, MODULE, rechtListe } from '@/components/verwaltung/shell/module';
import { ModulUebergang } from '@/components/verwaltung/shell/ModulUebergang';
import { type Fachangabe, Seitenleiste, type SeitenleistenEintrag } from '@/components/verwaltung/shell/Seitenleiste';
import { Sprungwand, type Sprung } from '@/components/verwaltung/shell/Sprungwand';
import { Ding, type DingName } from '@/components/website/ornament/Dinge';
import { Himmel } from '@/components/website/ornament/Himmel';
import { funktionAn } from '@/lib/funktionen';
import { darf, verlangeSitzung } from '@/lib/rechte/pruefe';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { abmelden } from '@/server/actions/anmeldung';
import { zaehleOffeneLernappMeldungen } from '@/server/queries/lernapp/meldungen';
import { zaehleOffeneFolien } from '@/server/queries/verwaltung/anzeige';
import { zaehleNeueEingaenge } from '@/server/queries/verwaltung/eingaenge';
import { zaehleOffeneMeldungen } from '@/server/queries/verwaltung/kinderschutz';
import { zaehleOffeneFreigaben } from '@/server/queries/verwaltung/koran';
import { zaehleUngelesene } from '@/server/queries/verwaltung/postfach';
import { zaehleOffeneTickets } from '@/server/queries/verwaltung/tickets';
import { ladeKommendeVeranstaltungen, zaehleAktiveAnkuendigungen, zaehleEntwuerfe } from '@/server/queries/verwaltung/uebersicht';

/** Zeichnung je Fach: der Gegenstand, an dem man es erkennt, ohne zu lesen */
const FACHBILD: Record<Fach, DingName> = {
  website: 'tuer',
  unterricht: 'tafel',
  religion: 'buch',
  aushang: 'kalender',
  kommunikation: 'brief',
  betrieb: 'kompass',
};

/**
 * Geschützter Bereich mit Verwaltungs-Hülle (D05, V01): Sitzung + zweiter Faktor + Rolle (K-06).
 * Eigene Kopfzeile mit Kontomenü statt öffentlichem Kopf, Gebetszeitenleiste und Fußzeile (ADR 0016, ABWEICHUNGEN A-V01).
 * Kopfzeile und Seitenleiste teilen den Menüzustand (H-B05): am Telefon öffnet der Knopf in der Kopfzeile die Navigation,
 * auf dem Tablet (bis 1239 px) führt die `Familienleiste`, ab 1240 px steht die ganze Seitenleiste.
 */
export default async function GeschuetzterBereich({ children }: LayoutProps<'/[locale]/verwaltung'>) {
  const a = await verlangeSitzung();
  const t = await getTranslations('verwaltung');
  // Module mit Personendaten erscheinen nur bei eingeschaltetem Funktionsschalter (ADR 0035)
  const schalter = {
    lernplattform: await funktionAn('lernplattform'),
    konten: await funktionAn('konten'),
    lernapp: await funktionAn('lernapp'),
  };
  const sichtbar = MODULE.filter((m) => m.gebaut && (!m.funktion || schalter[m.funktion]) && rechtListe(m).some((r) => darf(a.rollen, r)));
  const zeigt = (schluessel: (typeof MODULE)[number]['schluessel']) => sichtbar.some((m) => m.schluessel === schluessel);
  const jetzt = new Date();
  const [veranstaltungen, neuigkeiten, ankuendigungen, eingaenge, postfach, tickets, kinderschutz, koran, anzeige, lernapp] =
    await Promise.all([
      // Bevorstehende, veröffentlichte Veranstaltungen: dieselbe Zahl wie die Kachel auf der Übersicht (DP-C1 M3)
      zeigt('veranstaltungen') ? ladeKommendeVeranstaltungen(a, jetzt).then((kommend) => kommend?.length) : undefined,
      // Entwürfe der Neuigkeiten und derzeit sichtbare Ankündigungen (DP-C1 H1)
      zeigt('neuigkeiten') ? zaehleEntwuerfe(a) : undefined,
      zeigt('ankuendigungen') ? zaehleAktiveAnkuendigungen(a, jetzt) : undefined,
      // Neue (unbearbeitete) Eingänge, die die Person sehen darf
      zeigt('eingaenge') ? zaehleNeueEingaenge(a) : undefined,
      // Ungelesene Nachrichten an die Person, offene Tickets im eigenen Sichtbereich
      zeigt('postfach') ? zaehleUngelesene(a) : undefined,
      zeigt('tickets') ? zaehleOffeneTickets(a) : undefined,
      // Offene Chat-Meldungen (nur Rolle kinderschutz)
      zeigt('kinderschutz') ? zaehleOffeneMeldungen() : undefined,
      // Religiöse Freigaben „zur Prüfung“, die die Person prüfen darf (nicht selbst verfasst, ADR 0030)
      zeigt('koran') && darf(a.rollen, 'religioes.freigeben') ? zaehleOffeneFreigaben(a.benutzerId) : undefined,
      // Vers- und Hadith-Folien „zur Prüfung“, die die Person freigeben darf (O-K05)
      zeigt('anzeige') && darf(a.rollen, 'religioes.freigeben') ? zaehleOffeneFolien(a.benutzerId) : undefined,
      // Lern-App: offene Meldungen aus der App, die die Person bearbeiten darf (L3-06)
      zeigt('lernapp') && darf(a.rollen, 'lernapp.bearbeiten') ? zaehleOffeneLernappMeldungen() : undefined,
    ]);
  const zaehler: Partial<Record<(typeof MODULE)[number]['schluessel'], number>> = {
    veranstaltungen,
    neuigkeiten,
    ankuendigungen,
    eingaenge,
    postfach,
    tickets,
    kinderschutz,
    koran,
    anzeige,
    lernapp,
  };
  const eintraege: SeitenleistenEintrag[] = sichtbar.map((m) => {
    const anzahl = zaehler[m.schluessel];
    return {
      schluessel: m.schluessel,
      label: t(m.name ?? `module.${m.schluessel}`),
      pfad: m.pfad,
      icon: m.icon,
      fach: m.fach,
      zaehler: anzahl,
      // Ein Zähler erscheint nur mit Bedeutung: bei 0 weder Pille noch Text für Hilfstechnik (H-B05)
      zaehlerLabel: anzahl !== undefined && anzahl > 0 ? t('shell.anzahl', { anzahl }) : undefined,
    };
  });
  // Sprungwand (Strg+K): Handgriffe, die diese Rolle darf, dann alle sichtbaren Bereiche
  const handgriffe = [
    ['schuelertabelle', '/verwaltung/lernende/tabelle', 'lernende', schalter.lernplattform && darf(a.rollen, 'lernende.lesen')],
    ['planer', '/verwaltung/lehrplan/planer', 'lehrplan', schalter.lernplattform && darf(a.rollen, 'gruppe.lesen')],
    ['veranstaltungNeu', '/verwaltung/veranstaltungen/neu', 'veranstaltungen', darf(a.rollen, 'veranstaltung.bearbeiten')],
    ['neuigkeitNeu', '/verwaltung/neuigkeiten/neu', 'neuigkeiten', darf(a.rollen, 'nachricht.bearbeiten')],
    ['ankuendigungNeu', '/verwaltung/ankuendigungen/neu', 'ankuendigungen', darf(a.rollen, 'ankuendigung.bearbeiten')],
    ['nachrichtNeu', '/verwaltung/postfach/neu', 'postfach', darf(a.rollen, 'postfach.nutzen')],
    ['einladen', '/verwaltung/benutzer/einladen', 'benutzer', darf(a.rollen, 'benutzer.einladen')],
    ['rundgang', '/verwaltung/rundgang', 'uebersicht', vorfuehrung()],
  ] as const;
  const spruenge: Sprung[] = [
    ...handgriffe
      .filter(([, , , erlaubt]) => erlaubt)
      .map(([k, pfad, icon]) => ({
        pfad,
        icon,
        fach: fachVon(icon),
        label: t(`sprungwand.griff.${k}.label`),
        auch: t(`sprungwand.griff.${k}.auch`),
        griff: true,
      })),
    ...eintraege.map((e) => ({
      pfad: e.pfad,
      icon: e.icon,
      fach: fachVon(e.schluessel),
      label: e.label,
      auch: t(`sprungwand.auch.${e.schluessel}`),
      zaehler: (HANDLUNGS_MODULE as readonly string[]).includes(e.schluessel) ? e.zaehler : undefined,
    })),
  ];
  const rollen = t('shell.rollen', {
    rollen: a.rollen.map((r) => t(`rollen.${r.rolle}`) + (r.organisation ? ` (${r.organisation.toUpperCase()})` : '')).join(', '),
  });
  const fachNamen: Record<Fach, string> = {
    website: t('sprungwand.fach.website'),
    unterricht: t('sprungwand.fach.unterricht'),
    religion: t('sprungwand.fach.religion'),
    aushang: t('sprungwand.fach.aushang'),
    kommunikation: t('sprungwand.fach.kommunikation'),
    betrieb: t('sprungwand.fach.betrieb'),
  };
  // Welche Fächer jemand sieht, ergibt sich allein aus den sichtbaren Modulen
  const oben = eintraege.filter((e) => e.fach === undefined);
  const faecher: Fachangabe[] = FAECHER.map((f) => ({
    schluessel: f,
    name: fachNamen[f],
    kurz: t(`sprungwand.fachKurz.${f}`),
    bild: <Ding name={FACHBILD[f]} className="size-full" />,
    eintraege: eintraege.filter((e) => e.fach === f),
  }));
  return (
    <div className="verwaltung-huelle">
      <TestBand />
      <MenueZustand>
        <a
          href="#inhalt"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-(--ebene-overlay) focus:rounded-md focus:bg-weiss focus:px-4 focus:py-3 focus:font-bold"
        >
          {t('shell.zumInhalt')}
        </a>
        {/* Der Himmel der laufenden Gebetszeit als schmale Leiste: dieselbe Wand wie auf der Website, darunter ruhiger Grund */}
        <header className="relative isolate border-b-2 border-licht-linie bg-licht-1 text-licht-text print:hidden">
          <Himmel id="verwaltung" reihen={[1, 2]} auslauf="verwaltungskopf-auslauf" className="-z-10" />
          <div className="verwaltungsdeckel mx-auto flex h-18 max-w-400 flex-nowrap items-center justify-between gap-3 px-4 md:h-20 md:px-6 menu:px-8">
            <NextLink
              href="/verwaltung"
              className="flex items-center gap-3 text-licht-text no-underline outline-licht-text hover:text-licht-text md:gap-4"
            >
              <Image src="/bilder/logos/logo-igmg-wetzlar.png" alt="" width={40} height={40} className="size-10 rounded-sm" />
              <span className="flex flex-col leading-tight whitespace-nowrap max-[23rem]:sr-only">
                <span className="font-display text-18 font-bold md:text-20">IGMG Wetzlar</span>
                <span className="text-16">{t('titel')}</span>
              </span>
            </NextLink>
            <div className="flex items-center gap-2 md:gap-3">
              {/* Auf dem Telefon steht „Zur Website“ am Ende der Navigation (Seitenleiste) */}
              <NextLink
                href="/"
                prefetch={false}
                className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-licht-1 px-4 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-4 outline-licht-text hover:text-licht-text max-md:hidden"
              >
                {t('shell.zurWebsite')}
                <ExternalLink aria-hidden className="size-4" />
              </NextLink>
              <Sprungwand
                spruenge={spruenge}
                texte={{
                  oeffnen: t('sprungwand.oeffnen'),
                  kurz: t('sprungwand.kurz'),
                  titel: t('sprungwand.titel'),
                  suche: t('sprungwand.suche'),
                  schliessen: t('sprungwand.schliessen'),
                  griffe: t('sprungwand.griffeTitel'),
                  leer: t('sprungwand.leer'),
                  treffer: t('sprungwand.treffer'),
                  fach: fachNamen,
                }}
              />
              <Nachtschalter
                texte={{ nacht: t('shell.nacht'), tag: t('shell.tag') }}
                className="inline-flex size-12 druck cursor-pointer items-center justify-center rounded-pill text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 max-md:hidden"
              />
              <KontoMenue
                name={a.name}
                rollen={rollen}
                abmelden={abmelden}
                texte={{ kontoMenue: t('shell.kontoMenue'), meinKonto: t('shell.meinKonto'), abmelden: t('konto.abmelden') }}
              />
              <MenueKnopf texte={{ oeffnen: t('shell.menueOeffnen'), schliessen: t('shell.menueSchliessen') }} />
            </div>
          </div>
        </header>
        <div className="verwaltungsdeckel mx-auto flex max-w-400 flex-col gap-4 px-4 pt-4 pb-16 md:gap-8 md:px-6 md:pt-6 verwaltung:flex-row verwaltung:gap-6 menu:gap-10 menu:px-8 2xl:gap-12">
          <Familienleiste oben={oben} faecher={faecher} texte={{ navName: t('shell.navName') }} />
          <Seitenleiste
            oben={oben}
            faecher={faecher}
            texte={{
              navName: t('shell.navName'),
              zurWebsite: t('shell.zurWebsite'),
              nacht: t('shell.nacht'),
              tag: t('shell.tag'),
              suche: t('sprungwand.titel'),
            }}
          />
          <ModulUebergang>{children}</ModulUebergang>
        </div>
      </MenueZustand>
    </div>
  );
}
