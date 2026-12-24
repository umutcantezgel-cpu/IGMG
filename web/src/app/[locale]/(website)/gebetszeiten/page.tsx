import { BellRing, List, LocateFixed, Maximize, Printer } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AstrolabBand } from '@/components/website/astrolab/AstrolabBand';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { EinstellungenPanel } from '@/components/website/gebetszeiten/EinstellungenPanel';
import { Jahresbild } from '@/components/website/gebetszeiten/jahr/Jahresbild';
import { GebetszeitenFaq, gebetszeitenFaq } from '@/components/website/gebetszeiten/GebetszeitenFaq';
import { GebetszeitenQuelle } from '@/components/website/gebetszeiten/GebetszeitenQuelle';
import { GebetszeitenSeite } from '@/components/website/gebetszeiten/GebetszeitenSeite';
import { MeinOrt, type MeinOrtTexte } from '@/components/website/gebetszeiten/MeinOrt';
import { MoscheeOffen } from '@/components/website/gebetszeiten/MoscheeOffen';
import { MonatsTabelle } from '@/components/website/gebetszeiten/MonatsTabelle';
import { QiblaPanel } from '@/components/website/gebetszeiten/QiblaPanel';
import { folgemonat, METHODEN_ANZEIGE, monatsname, tagesname } from '@/components/website/gebetszeiten/zeiten';
import { PushStart } from '@/components/website/push/PushStart';
import type { PushTexte } from '@/components/website/push/PushEinstellungen';
import { JsonLd } from '@/components/website/JsonLd';
import { sprachHinweis } from '@/components/website/dachverband/DachverbandKarte';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { AufsTelefon } from '@/components/website/leiste/AufsTelefon';
import { Ding } from '@/components/website/ornament/Dinge';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { datumAnzeige, linkFuer, neuesteHutba, tagPlus } from '@/lib/dachverband/auswahl';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { funktionAn } from '@/lib/funktionen';
import { freitagsangabe } from '@/lib/gebetszeiten/freitag';
import { beginnAus } from '@/lib/gebetszeiten/freitagspause';
import { waehle } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { vapidAusUmgebung } from '@/lib/push/vapid';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { faqSeite } from '@/lib/seo/jsonld';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeEinstellung } from '@/server/queries/einstellungen';
import { tageszeilen } from '@/lib/gebetszeiten/hijri';
import { ladeGebetszeitenAbHeute, ladeGebetszeitenMonat } from '@/server/queries/gebetszeiten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

/** Locale für Datum und Hidschri im Tagesbogen (wie in start/Tagesbogen.tsx). */
const BOGEN_LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.gebetszeiten');
  return metadatenFuer({ pfad: '/gebetszeiten', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Gebetszeiten: Titel mit Datum, Standort und Vollbild-Link im Licht der Tageszeit; darunter öffnet sich die laufende
 * Tagesbahn mit dem nächsten Gebet (`Tagesbahnen`), dann die Tabs Heute, Mein Ort, Monatlich, Qibla und Einstellungen. Zeiten aus den Abfragen (K-08); der Standort ist fest Wetzlar. Koordinaten stehen
 * im Tab Einstellungen, die Qibla-Richtung im Tab Qibla.
 */
export default async function GebetszeitenSeitePage() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('gebetszeiten');
  const tl = await getTranslations('leiste');
  const tk = await getTranslations('kopf');
  const ts = await getTranslations('start');
  const to = await getTranslations('meinOrt');
  const tp = await getTranslations('push');
  const ta = await getTranslations('anzeige');
  const td = await getTranslations('dachverband');
  // Push nur mit Schalter und VAPID-Schlüssel (zur Bauzeit; die Seite ist statisch, ADR 0034/0035)
  const vapid = vapidAusUmgebung();
  const pushAn = vapid !== null && (await funktionAn('push')) && (await funktionAn('push_gebet'));
  const [tDe, tTr, tEn] = await Promise.all([
    getTranslations({ locale: 'de', namespace: 'leiste' }),
    getTranslations({ locale: 'tr', namespace: 'leiste' }),
    getTranslations({ locale: 'en', namespace: 'leiste' }),
  ]);
  const ort = { de: tDe('ort'), tr: tTr('ort'), en: tEn('ort') };

  const [fenster, einst, heute, kontakt, dachverband] = await Promise.all([
    ladeGebetszeitenAbHeute(),
    ladeEinstellung('gebetszeiten'),
    heuteBerlin(),
    ladeSeiteninhalt('kontakt'),
    ladeSeiteninhalt('dachverband'),
  ]);
  const aktuellerMonat = heute.datum.slice(0, 7);
  const monate = await Promise.all([aktuellerMonat, folgemonat(aktuellerMonat)].map((m) => ladeGebetszeitenMonat(m)));

  const namen = Object.fromEntries(GEBETE.map((g) => [g, tl(g)])) as Record<Gebet, string>;
  const beschreibungen = Object.fromEntries(GEBETE.map((g) => [g, t(`beschreibungen.${g}`)])) as Record<Gebet, string>;
  const n = einst.naeherung;
  // Näherung „IGMG (angenähert)“ als Rückfall (ADR 0048), sonst die eingestellte Methode
  const methode = einst.rueckfall === 'naeherung' ? 'igmg' : (METHODEN_ANZEIGE[einst.methode] ?? null);
  const hinweisHeute = fenster.quelle === 'berechnet' && !fenster.bestaetigt;
  // Freitag: die Zeile der Öffnungszeiten, die nur für den Freitag gepflegt ist (sonst keine), und die Predigt der letzten sieben
  // Tage mit ihrem Datum. Ist keine so neue eingetragen, führt der Weg zu allen Predigten der IGMG.
  const freitag = freitagsangabe(kontakt.oeffnungszeiten);
  const freitagName = freitag ? angabe(waehle(freitag.tage, sprache).text) : null;
  const neueste = neuesteHutba(dachverband.eintraege, heute.datum);
  const hutba = neueste && tagPlus(neueste.datum, 7) >= heute.datum ? neueste : null;
  const predigt = hutba ? linkFuer(hutba, sprache) : netzwerkZiel('freitagspredigt', sprache);
  const predigtSprache = sprachHinweis({ aufDeutsch: td('aufDeutsch'), aufTuerkisch: td('aufTuerkisch') }, predigt.zielSprache, sprache);
  // Stand der IGMG-Zeiten in beiden Monaten (jüngster), für die Quellenzeile unter den Tabellen
  const monatsStand = monate.reduce<string | null>((s, m) => (m.stand && (!s || m.stand > s) ? m.stand : s), null);
  // FAQPage aus denselben Fragen wie die sichtbare Liste unten (Marktstart P7/P8); Texte stehen schon in der Seitensprache
  const faqDaten = faqSeite(
    (await gebetszeitenFaq(sprache)).eintraege.map((e) => ({
      frage: { de: e.frage, [sprache]: e.frage },
      antwort: { de: e.antwort, [sprache]: e.antwort },
    })),
    sprache,
  );

  const monatPanel = (
    <div id="gebetszeiten-monat" className="flex flex-col gap-16 md:gap-24">
      {monate.map((m, i) => (
        <MonatsTabelle
          key={m.monat}
          monat={m}
          sprache={sprache}
          heute={heute.datum}
          aktion={
            i === 0 ? (
              <DruckKnopf>
                <Printer aria-hidden className="size-5" />
                <span>{t('drucken')}</span>
              </DruckKnopf>
            ) : null
          }
          texte={{
            titel: t('monatTitel', { monat: monatsname(m.monat, sprache) }),
            untertitel: t('monatUntertitel'),
            berechnet: t('berechnetVorlaeufig'),
            vorlaeufig: t('vorlaeufig'),
            ramadan: t('ramadan'),
            datum: t('tabelleDatum'),
            heute: t('tabHeute'),
            namen,
            hinweis: (m.quelle === 'berechnet' || m.quelle === 'gemischt') && !m.bestaetigt,
          }}
        />
      ))}
      <GebetszeitenQuelle
        tage={monate.flatMap((m) => m.tage)}
        stand={monatsStand}
        rueckfall={einst.rueckfall}
        bestaetigt={einst.bestaetigt}
      />
    </div>
  );

  const ortTexte: MeinOrtTexte = {
    ...(Object.fromEntries(
      (
        [
          'titel',
          'einleitung',
          'standortVerwenden',
          'ortWaehlen',
          'datenschutz',
          'ohneJs',
          'laedt',
          'sucht',
          'verweigert',
          'nichtVerfuegbar',
          'spaeter',
          'frueher',
          'fehler',
          'ortLabel',
          'ortBitteWaehlen',
          'gruppeUmgebung',
          'gruppeWeitere',
          'eigenerStandort',
          'hinweisBerechnet',
          'spalteGebet',
          'spalteZeit',
          'spalteUnterschied',
          'unterschiedGleich',
          'naechstes',
          'qiblaTitel',
          'qiblaNord',
          'merken',
          'vergessen',
          'gemerktHinweis',
          'andererOrt',
        ] as const
      ).map((k) => [k, to(k)]),
    ) as Omit<
      MeinOrtTexte,
      | 'namen'
      | 'zeitenFuer'
      | 'naehe'
      | 'entfernungMoschee'
      | 'zeitzone'
      | 'unterschiedPlus'
      | 'unterschiedMinus'
      | 'qiblaWert'
      | 'qiblaAria'
      | 'qiblaGrad'
    >),
    zeitenFuer: to.raw('zeitenFuer'),
    entfernungMoschee: to.raw('entfernungMoschee'),
    zeitzone: to.raw('zeitzone'),
    unterschiedPlus: to.raw('unterschiedPlus'),
    unterschiedMinus: to.raw('unterschiedMinus'),
    unterschiedVorlesen: to.raw('unterschiedVorlesen'),
    naehe: to.raw('naehe'),
    qiblaWert: to.raw('qiblaWert'),
    qiblaAria: to.raw('qiblaAria'),
    qiblaGrad: to.raw('qiblaGrad'),
    namen,
  };
  const ortPanel = (
    <MeinOrt
      texte={ortTexte}
      sprache={BOGEN_LOCALE[sprache]}
      einstellungen={{
        methode: einst.methode,
        madhab: einst.madhab,
        hoheBreite: einst.hoheBreite,
        anpassungen: einst.anpassungen,
        breite: einst.breite,
        laenge: einst.laenge,
        // Gleiches Verfahren wie in Wetzlar, damit „Unterschied zu Wetzlar“ nur den Ort vergleicht (ADR 0048)
        rueckfall: einst.rueckfall,
        naeherung: { fajrWinkel: n.fajrWinkel, ishaWinkel: n.ishaWinkel, temkinSek: n.temkinSek, hoheBreite: n.hoheBreite },
      }}
      symbole={{ gps: <LocateFixed aria-hidden className="size-5" />, liste: <List aria-hidden className="size-5" /> }}
    />
  );

  const pushTexte: PushTexte = {
    ...(Object.fromEntries(
      (
        [
          'themenTitel',
          'gebeteTitel',
          'minutenTitel',
          'minutenNull',
          'einwilligung',
          'speichern',
          'aktualisieren',
          'abschalten',
          'aktiv',
          'gespeichert',
          'aus',
          'verweigert',
          'nichtUnterstuetzt',
          'ios',
          'fehler',
          'mindestensEins',
          'einwilligungFehlt',
          'laedt',
        ] as const
      ).map((k) => [k, tp(k)]),
    ) as Omit<PushTexte, 'themen' | 'minuten'>),
    minuten: tp.raw('minuten'),
    themen: {
      gebet: tp('themen.gebet'),
      ankuendigung: tp('themen.ankuendigung'),
      chat: tp('themen.chat'),
      unterricht: tp('themen.unterricht'),
    },
  };

  const einstellungenPanel = methode ? (
    <EinstellungenPanel
      sprache={sprache}
      ort={ort}
      breite={einst.breite}
      laenge={einst.laenge}
      quelle={fenster.quelle}
      methode={methode}
      winkel={{ fajr: n.fajrWinkel, isha: n.ishaWinkel }}
      anpassungImsakMin={einst.anpassungen.imsak ?? 0}
      anpassungIshaMin={einst.anpassungen.yatsi ?? 0}
      madhab={null}
      quellenzeile={
        <GebetszeitenQuelle tage={fenster.tage} stand={fenster.stand} rueckfall={einst.rueckfall} bestaetigt={fenster.bestaetigt} />
      }
    />
  ) : (
    <p className="max-w-text text-20">{t('methodeUnbekannt')}</p>
  );

  return (
    <Seitenrahmen bereich="islam" seite="gebetszeiten" sprachZiel="/gebetszeiten" leiste={null} pfad={[{ label: tk('gebetszeiten') }]}>
      {faqDaten ? <JsonLd daten={faqDaten} /> : null}
      <GebetszeitenSeite
        tage={fenster.tage}
        referenz={fenster.referenz}
        titel={
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 max-md:px-4 md:contents">
            <h1 className="text-[length:min(2.25rem,8.8vw)] font-bold text-pretty md:text-display-1">{t('titel')}</h1>
            {/* Am Telefon steht der Ort in der Zeile des Titels, damit darunter alle sechs Zeiten Platz haben */}
            <p className="text-16 font-bold text-licht-text-2 md:hidden">
              <span className="sr-only">{t('standort')}: </span>
              {tl('ort').split(',')[0]}
            </p>
          </div>
        }
        kopfzeile={
          <>
            <p className="text-20 leading-snug text-licht-text-2 max-md:hidden">
              <span className="sr-only">{t('standort')}: </span>
              {tl('ort')}
            </p>
            {/* Kein Vorabruf: Die Anzeige ist für den Moschee-Bildschirm, ihr Code (≈ 16 kB) wäre sonst Ballast (K-12) */}
            <Link
              href="/gebetszeiten/anzeige"
              prefetch={false}
              aria-label={t('vollbildAria')}
              className="inline-flex min-h-12 shrink-0 druck items-center gap-2 rounded-pill border-2 border-licht-text px-5 font-bold text-licht-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
            >
              <Maximize aria-hidden className="size-5" />
              {t('vollbild')}
            </Link>
          </>
        }
        texte={{
          naechstesMorgen: t.raw('naechstesMorgen'),
          naechstesHeute: t.raw('naechstesHeute'),
          tageswahl: {
            aria: t('tageswahl.aria'),
            morgen: t('tageswahl.morgen'),
            liste: t('tageswahl.liste'),
            tage: Object.fromEntries(fenster.tage.map((d) => [d.datum, tagesname(d.datum, sprache)])),
          },
          freitag: {
            name: t('freitag.name'),
            beschreibung: t('freitag.beschreibung'),
            angabe:
              freitag && freitagName ? { name: freitagName, zeit: oeffnungszeitText(freitag, sprache), ende: freitag.ende || null } : null,
            hutba: {
              text: td('hutba.lesen'),
              zusatz: [hutba ? datumAnzeige(hutba.datum, sprache) : null, predigtSprache].filter(Boolean).join(' ') || null,
              href: predigt.href,
              sprache: predigt.zielSprache,
            },
          },
          verbleibt: tl.raw('verbleibt'),
          restStunden: t.raw('restStunden'),
          restMinuten: t.raw('restMinuten'),
          naechstesTag: tl('naechstes'),
          badgeInfo: t('badgeInfo'),
          listeHeute: tl('listeHeute'),
          bogenTitel: ts('bogenTitel'),
          bogenBeschreibung: ts('bogenBeschreibung'),
          bogenJetzt: ts('bogenJetzt'),
          bogenLocale: BOGEN_LOCALE[sprache],
          tageszeilen: tageszeilen(
            fenster.tage.map((t) => t.datum),
            BOGEN_LOCALE[sprache],
          ),
          stand: hinweisHeute ? t('berechnetVorlaeufig') : undefined,
          namen,
          arabisch: ta.raw('arabisch') as Record<Gebet, string>,
          beschreibungen,
          lauf: {
            regler: t('tageslauf.regler'),
            hinweis: t('tageslauf.hinweis'),
            jetzt: t('tageslauf.jetzt'),
            vorschau: t('tageslauf.vorschau'),
            zwischen: t.raw('tageslauf.zwischen'),
          },
          ansichtAria: t('ansichtAria'),
          tabs: {
            heute: t('tabHeute'),
            ort: to('tab'),
            monat: t('tabMonat'),
            qibla: t('tabQibla'),
            einstellungen: t('tabEinstellungen'),
          },
        }}
        muster={
          Object.fromEntries(
            GEBETE.map((g) => [
              g,
              <Himmel
                key={g}
                id={`bahn-${g}`}
                reihen={[5, 6, 7, 8]}
                kante="var(--color-papier)"
                auslauf="himmel-auslauf"
                className="-z-10 max-md:bottom-auto max-md:h-56 md:top-auto md:h-full lg:h-2/5 [&_.buehne-lichtkegel]:mask-none [&_.buehne-lichtkegel]:opacity-60 [&_.buehne-schein]:hidden max-md:[&>div]:mask-[linear-gradient(to_right,transparent_55%,black_95%),linear-gradient(to_bottom,black_35%,transparent_92%)] max-md:[&>div]:mask-intersect max-md:[&>svg]:hidden"
              />,
            ]),
          ) as Record<Gebet, ReactNode>
        }
        freitagBild={<Ding name="kanzel" className="size-full" />}
        blattMuster={
          <Gitter
            art="acht"
            winkel={67.5}
            groesse={168}
            strich={2}
            className="absolute inset-0 -z-10 size-full mask-[linear-gradient(to_bottom,transparent_16%,black_34%,black_46%,transparent_70%)] text-weiss/20"
          />
        }
        panels={{
          ort: ortPanel,
          monat: monatPanel,
          qibla: <QiblaPanel sprache={sprache} ort={ort} breite={einst.breite} laenge={einst.laenge} />,
          einstellungen: einstellungenPanel,
        }}
        unterZeiten={<MoscheeOffen />}
        nachReitern={
          pushAn && vapid ? (
            <PushStart
              titel={tp('titel')}
              einleitung={tp('einleitung')}
              knopf={tp('einrichten')}
              symbol={<BellRing aria-hidden className="size-6 shrink-0 text-gruen-700" />}
              texte={pushTexte}
              oeffentlich={vapid.oeffentlich}
              themen={['gebet', 'ankuendigung']}
              gebete={Object.fromEntries(GEBETE.filter((g) => g !== 'gunes').map((g) => [g, namen[g]]))}
              sprache={sprache}
            />
          ) : null
        }
      />
      <Jahresbild freitagszeit={beginnAus(freitag?.zeiten)} />
      <AufsTelefon />
      {/* „Woher stammen die Gebetszeiten?“ (ADR 0048): Server-Text mit nativen Aufklappern, kein JavaScript (K-12) */}
      <div className="pt-12 pb-12 md:pt-24 md:pb-24">
        <GebetszeitenFaq />
      </div>
      <AstrolabBand />
    </Seitenrahmen>
  );
}
