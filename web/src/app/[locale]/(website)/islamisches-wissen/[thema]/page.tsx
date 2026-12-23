import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { wissenAnzeige } from '@/components/website/wissen/anzeige';
import { SPRACH_KENNUNG } from '@/components/website/wissen/datum';
import { ThemaNavigation } from '@/components/website/wissen/ThemaNavigation';
import { ThemaText } from '@/components/website/wissen/ThemaText';
import { ThemaWeiter } from '@/components/website/wissen/ThemaWeiter';
import { EntwurfHinweis } from '@/components/website/wissen/EntwurfHinweis';
import { Nischenwand } from '@/components/website/wissen/Nischenwand';
import { WissenInhalte } from '@/components/website/wissen/WissenInhalte';
import type { WissenTexte } from '@/components/website/wissen/typen';
import type { Locale } from '@/i18n/routing';
import { text } from '@/lib/i18n/inhalt';
import { NOINDEX } from '@/lib/seo/indexierung';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeWissensInhalt, ladeWissensSlugs, ladeWissensThema, ladeWissensThemen } from '@/server/queries/wissen';

export const ensureStatic = 'navigation';

/** Beim Bau alle sichtbaren Themen (dieselbe Auswahl wie ladeWissensThema); mindestens ein Wert, sonst Platzhalter „_“. */
export async function generateStaticParams() {
  const schluessel = await ladeWissensSlugs();
  return (schluessel.length ? schluessel : ['_']).map((thema) => ({ thema }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/islamisches-wissen/[thema]'>): Promise<Metadata> {
  const { locale, thema: schluessel } = await params;
  const thema = await ladeWissensThema(schluessel);
  if (!thema) return {};
  const sprache = locale as Locale;
  const t = await getTranslations('wissen');
  const metadaten = await metadatenFuer({
    pfad: { pathname: '/islamisches-wissen/[thema]', params: { thema: thema.slug } },
    titel: text(thema.titel, sprache),
    beschreibung: text(thema.kurztext, sprache) || t('untertitel'),
  });
  // Ungeprüfter Entwurf (ADR 0047): nicht in den Index, damit er nie als geprüfte Auskunft gefunden wird. Nur dann setzen –
  // `robots` der Seite ersetzt das des Layouts vollständig (Indexierungs-Schranke, ADR 0049).
  return thema.entwurf ? { ...metadaten, robots: NOINDEX } : metadaten;
}

/**
 * Themenseite Islamisches Wissen (Blatt S14, Route /islamisches-wissen/[thema]): Der Filter der Übersicht steht hier
 * in der Adresse. Themen, Artikel und Videos kommen aus der Wissens-Query (A11); Experten gelten für alle Themen.
 * URL-Daten nur innerhalb von Suspense lesen (MUSTER 1). Ein Thema „zur Prüfung“ (Schalter `website_wissen_vorschau`,
 * ADR 0047) trägt im Kopf die Marke „Entwurf“ und oben im Inhalt den Hinweis „Entwurf zur Prüfung – noch nicht vom Imam
 * geprüft“; es ist `noindex` und steht nicht in der Sitemap. Aufbau (ADR 0055): die Wand mit der Nische des Themas und den Nachbarn,
 * Text mit mitlaufender Kapitelleiste, Artikel und Videos des Themas, alle Themen auf Tiefgrün.
 */
export default function IslamischesWissenThemaSeite({ params }: PageProps<'/[locale]/islamisches-wissen/[thema]'>) {
  return (
    <Suspense fallback={null}>
      <Thema params={params} />
    </Suspense>
  );
}

async function Thema({ params }: { params: Promise<{ locale: string; thema: string }> }) {
  const { locale, thema: schluessel } = await params;
  const sprache = locale as Locale;
  const thema = await ladeWissensThema(schluessel);
  if (!thema) notFound();
  const [t, tw, tk, themen, inhalt] = await Promise.all([
    getTranslations('wissen'),
    getTranslations('wissenThema'),
    getTranslations('kopf'),
    ladeWissensThemen(),
    ladeWissensInhalt(),
  ]);

  const titel = textMitSprache(thema.titel, sprache);
  const untertitel = thema.kurztext ? textMitSprache(thema.kurztext, sprache) : null;
  const marke = (entwurf: boolean) => (entwurf ? t('entwurf.marke') : undefined);
  const aktuell = { schluessel: thema.slug, label: titel, marke: marke(thema.entwurf) };
  const themenAnzeige = themen.map((th) => ({ schluessel: th.slug, label: textMitSprache(th.titel, sprache), marke: marke(th.entwurf) }));
  const reihe = themenAnzeige.findIndex((th) => th.schluessel === thema.slug);
  const naechster = reihe < 0 ? undefined : themenAnzeige[reihe + 1];

  // Artikel und Videos dieses Themas, Experten für alle Themen – ohne Platzhalter der Gemeinde (`wissenAnzeige`)
  const anzeige = wissenAnzeige(inhalt, sprache, {
    vorschau: (videoTitel) => t('videos.vorschau', { titel: videoTitel }),
    youtube: t('videos.youtube'),
  });
  const artikel = anzeige.artikel.filter((a) => a.thema === thema.slug);
  const videos = anzeige.videos.filter((v) => v.thema === thema.slug);
  const experten = anzeige.experten;

  // Einführung zum Thema nur, wenn sie gepflegt ist (wissen_thema.inhalt); sonst im Design nicht vorhanden.
  const einfuehrungSprache: Locale = sprache !== 'de' && thema.inhalt?.[sprache] ? sprache : 'de';
  const einfuehrung = thema.inhalt?.[einfuehrungSprache];

  const texte: WissenTexte = {
    suchLabel: t('suche.label'),
    suchPlatzhalter: t('suche.platzhalter'),
    themenTitel: t('themen.titel'),
    gefiltertNach: t('filter.gefiltert'),
    filterEntfernen: t('filter.entfernen'),
    reiterGruppe: t('reiter.gruppe'),
    reiterArtikel: t('reiter.artikel'),
    reiterVideos: t('reiter.videos'),
    reiterExperten: t('reiter.experten'),
    artikelTitel: t('artikel.titel'),
    artikelLeer: t('artikel.leer'),
    weiterlesen: t('artikel.weiter'),
    artikelBeispiel: t('artikel.beispiel'),
    artikelDa: t('artikel.da'),
    videosLeer: t('videos.leer'),
    videoAnsehen: t('videos.ansehen'),
    videoHinweis: t('videos.hinweis'),
    expertenTitel: t('experten.titel'),
    expertenBadge: t('experten.badge'),
    mehrErfahren: t('experten.mehr'),
    zahlArtikel: t('zahl.artikel'),
    dialogAehnlich: t('dialog.aehnlich'),
    dialogBeschreibung: t('dialog.beschreibung'),
    dialogUeber: t('dialog.ueber'),
    dialogArtikelAnzeigen: t('dialog.artikelAnzeigen'),
    schliessen: t('dialog.schliessen'),
  };

  return (
    <Seitenrahmen
      bereich="islam"
      seite="islamisches-wissen"
      sprachZiel={{ pathname: '/islamisches-wissen/[thema]', params: { thema: thema.slug } }}
      pfad={[{ label: tk('wissen'), ziel: '/islamisches-wissen' }, { label: titel.text }]}
    >
      {/* Der Kopf ist die Themenwand: Man steht vor der Nische dieses Themas, die Nachbarn sind die Wege weiter */}
      <Nischenwand
        themen={themenAnzeige}
        aktuell={aktuell}
        kennung={t('eyebrow')}
        untertitel={untertitel}
        texte={{ vorher: tw('vorher'), naechster: tw('naechster'), weitere: tw('weitereThemen') }}
      />
      {thema.entwurf ? (
        <div className="mx-auto max-w-(--container-inhalt) px-4 pt-6 pb-8 md:px-8 md:pt-10 md:pb-12">
          <EntwurfHinweis titel={t('entwurf.titel')} text={t(thema.kiEntwurf ? 'entwurf.textKi' : 'entwurf.text')} />
        </div>
      ) : null}
      {einfuehrung ? (
        <ThemaText doc={einfuehrung} lang={einfuehrungSprache !== sprache ? 'de' : undefined} titel={tw('einfuehrung')} />
      ) : null}
      {/* Ohne Artikel, Videos und Experten zum Thema gibt es nichts zu durchsuchen: Wand oder Erklärtext tragen die Seite */}
      {artikel.length || videos.length || experten.length ? (
        <div className="bg-licht-hauch">
          <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt-klein md:px-8 md:py-abschnitt">
            <WissenInhalte
              sprache={SPRACH_KENNUNG[sprache]}
              texte={texte}
              themen={[aktuell]}
              artikel={artikel}
              videos={videos}
              experten={experten}
              start={artikel.length ? 'artikel' : videos.length ? 'videos' : 'experten'}
            />
          </div>
        </div>
      ) : null}
      {/* Nach einem langen Text führt das nächste Thema weiter, ohne zur Wand zurückzurollen */}
      {einfuehrung && naechster ? <ThemaWeiter naechster={naechster} text={tw('naechster')} /> : null}
      <ThemaNavigation titel={texte.themenTitel} uebersicht={t('breadcrumb')} themen={themenAnzeige} aktuell={aktuell} />
    </Seitenrahmen>
  );
}
