import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { wissenAnzeige } from '@/components/website/wissen/anzeige';
import { SPRACH_KENNUNG } from '@/components/website/wissen/datum';
import { ThemaNavigation } from '@/components/website/wissen/ThemaNavigation';
import { ThemaText } from '@/components/website/wissen/ThemaText';
import { themaWeiter } from '@/components/website/wissen/ThemaWeiter';
import { Themenbuch } from '@/components/website/wissen/Themenbuch';
import { EntwurfHinweis } from '@/components/website/wissen/EntwurfHinweis';
import { Nischenwand } from '@/components/website/wissen/Nischenwand';
import { WissenInhalte } from '@/components/website/wissen/WissenInhalte';
import type { WissenTexte } from '@/components/website/wissen/typen';
import { pfadFuer } from '@/i18n/navigation';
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
 * Themenseite Islamisches Wissen (Blatt S14, Route /islamisches-wissen/[thema]): Hierher führt jede Nische der Übersicht. Themen, Artikel und Videos kommen aus der Wissens-Query (A11); Experten gelten für alle Themen.
 * `params` ohne umschließendes `<Suspense>` (Abweichung von MUSTER 1, Begründung in `quran/[sure]`): Alle Themen sind vorgerendert,
 * andere Werte enden in notFound(). Im Suspense-Rahmen käme die ganze Seite als `<div hidden>`, ohne JavaScript also leer – hierher
 * führt aber jede Nische, auch ohne Skript (Welle 20, C2). Ein Thema „zur Prüfung“ (Schalter `website_wissen_vorschau`,
 * ADR 0047) trägt im Kopf die Marke „Entwurf“ und oben im Inhalt den Hinweis „Entwurf zur Prüfung – noch nicht vom Imam
 * geprüft“; es ist `noindex` und steht nicht in der Sitemap. Aufbau (ADR 0055): die Wand mit der Nische des Themas und den Nachbarn,
 * Text mit mitlaufender Kapitelleiste, das Buch mit den Wegen weiter oder die Artikel, Videos, alle Themen auf Tiefgrün; am Ende trägt der
 * Einband das nächste Thema.
 */
export default async function IslamischesWissenThemaSeite({ params }: PageProps<'/[locale]/islamisches-wissen/[thema]'>) {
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

  // Artikel und Videos dieses Themas, Experten für alle Themen – ohne Platzhalter der Gemeinde (`wissenAnzeige`)
  const anzeige = wissenAnzeige(inhalt, sprache, {
    vorschau: (videoTitel) => t('videos.vorschau', { titel: videoTitel }),
    youtube: t('videos.youtube'),
  });
  const alleArtikel = anzeige.artikel.filter((a) => a.thema === thema.slug);
  const videos = anzeige.videos.filter((v) => v.thema === thema.slug);
  const experten = anzeige.experten;

  // Einführung zum Thema nur, wenn sie gepflegt ist (wissen_thema.inhalt); sonst im Design nicht vorhanden.
  const einfuehrungSprache: Locale = sprache !== 'de' && thema.inhalt?.[sprache] ? sprache : 'de';
  const einfuehrung = thema.inhalt?.[einfuehrungSprache];

  // Fehlt noch jeder Text, liegt an dieser Stelle das Themenbuch: Titel des Artikels bzw. Themas und die Wege weiter
  const ohneText = !alleArtikel.some((a) => a.text);
  const artikel = ohneText ? [] : alleArtikel;

  const texte: WissenTexte = {
    suchLabel: t('suche.label'),
    suchPlatzhalter: t('suche.platzhalter'),
    themenTitel: t('themen.titel'),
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
      weiter={themaWeiter(themenAnzeige, thema.slug, (ziel) => pfadFuer(ziel, sprache), {
        naechster: tw('naechster'),
        uebersicht: t('breadcrumb'),
        themen: texte.themenTitel,
      })}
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
      <div className="bg-licht-hauch">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt-klein px-4 py-abschnitt-klein md:px-8 md:py-abschnitt">
          {/* Kein Thema endet leer: ohne Text der Titel und die Wege weiter, nach dem Erklärtext nur die Wege */}
          {ohneText ? <Themenbuch slug={thema.slug} titel={einfuehrung ? undefined : titel} artikel={alleArtikel} /> : null}
          {artikel.length || videos.length || experten.length ? (
            <WissenInhalte
              sprache={SPRACH_KENNUNG[sprache]}
              texte={texte}
              themen={[aktuell]}
              artikel={artikel}
              videos={videos}
              experten={experten}
              start={artikel.length ? 'artikel' : videos.length ? 'videos' : 'experten'}
            />
          ) : null}
        </div>
      </div>
      <ThemaNavigation titel={texte.themenTitel} uebersicht={t('breadcrumb')} themen={themenAnzeige} aktuell={aktuell} />
    </Seitenrahmen>
  );
}
