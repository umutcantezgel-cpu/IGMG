import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Dingbild } from '@/components/website/ornament/Dinge';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { AktuelleHutba } from '@/components/website/dachverband/HutbaKarte';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { textMitSprache } from '@/components/website/Text';
import { wissenAnzeige } from '@/components/website/wissen/anzeige';
import { SPRACH_KENNUNG } from '@/components/website/wissen/datum';
import { EntwurfMarke } from '@/components/website/wissen/EntwurfMarke';
import { ThemaFliese } from '@/components/website/wissen/ThemaFliese';
import { WissenErklaerung } from '@/components/website/wissen/WissenErklaerung';
import { WissenInsel } from '@/components/website/wissen/WissenInsel';
import type { WissenTexte } from '@/components/website/wissen/typen';
import { Bord } from '@/components/website/weiter/Bord';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeWissensInhalt, ladeWissensThemen } from '@/server/queries/wissen';

export const ensureStatic = 'navigation';

/** „Mehr beim Dachverband“ (Marktstart P7): Ziele aus dem IGMG-Netzwerk in dieser Reihenfolge. */
const WISSEN_DACHVERBAND = ['freitagspredigt', 'islamSchnellErklaert', 'derIslam', 'qalam', 'umreYoldasim', 'reisen'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.wissen');
  return metadatenFuer({ pfad: '/islamisches-wissen', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Islamisches Wissen (Blatt S14, ADR 0055): die Themen als Wand voller Nischen, in jeder ein Gegenstand (Welle 13), darunter Suche
 * und die Reiter Artikel, Videos und Experten; dann als Bruch die Freitagspredigt auf Tiefgrün mit der Erklärung zum
 * Freitagsgebet, zuletzt „Mehr beim Dachverband“. Themen kommen aus der Tabelle wissen_thema, Artikel, Videos und Experten
 * aus dem Seiteninhalt „wissen“. Die Seite ist vollständig statisch (K-01, keine Cookies, kein Datum im Render); nur die
 * Insel filtert und wechselt die Reiter im Browser (K-12). Videos mit YouTube-ID erscheinen nur als Link; ohne ID und
 * überall, wo noch ein Platzhalter der Gemeinde „[…]“ steht, entfällt der Eintrag bzw. die Angabe (`wissenAnzeige`).
 */
export default async function IslamischesWissenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('wissen');
  const [themen, inhalt] = await Promise.all([ladeWissensThemen(), ladeWissensInhalt()]);
  const anzeige = wissenAnzeige(inhalt, sprache, {
    vorschau: (titel) => t('videos.vorschau', { titel }),
    youtube: t('videos.youtube'),
  });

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
    <Seitenrahmen bereich="islam" seite="islamisches-wissen" sprachZiel="/islamisches-wissen" pfad={[{ label: t('breadcrumb') }]}>
      {/* Ohne Kopfbogen: Gleich darunter steht die Wand mit den Nischen aller Themen */}
      <PageHeader
        wand="islam"
        kennung={t('eyebrow')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        kante="var(--color-zypresse)"
      />
      <WissenInsel
        sprache={SPRACH_KENNUNG[sprache]}
        texte={texte}
        themen={themen.map((th) => ({
          schluessel: th.slug,
          label: textMitSprache(th.titel, sprache),
          href: pfadFuer({ pathname: '/islamisches-wissen/[thema]', params: { thema: th.slug } }, sprache),
          // Noch nicht religiös geprüft (Schalter `website_wissen_vorschau`, ADR 0047): Marke „Entwurf“
          marke: th.entwurf ? t('entwurf.marke') : undefined,
          fliese: <ThemaFliese slug={th.slug} />,
        }))}
        entwurfMarke={<EntwurfMarke text={t('entwurf.marke')} />}
        artikel={anzeige.artikel}
        videos={anzeige.videos}
        experten={anzeige.experten}
        ruhebild={<Dingbild name="regal" className="aspect-4/3 max-lg:hidden" />}
      />
      {/* Freitagspredigt der IGMG vom {Datum} – nur Titel, Datum und Link, kein Auszug (G-06); daneben die Erklärung dazu */}
      <div className="bg-gruen-950 text-weiss">
        <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-10 px-4 py-abschnitt-klein md:gap-y-12 md:px-8 md:py-abschnitt lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <AktuelleHutba sprache={sprache} />
          <WissenErklaerung slug="friday-prayer" />
        </div>
      </div>
      {/* Weiterführende Angebote der IGMG – Server-Komponente, nur Links (K-12, K-14) */}
      <section
        aria-labelledby="wissen-dachverband"
        data-wissen="dachverband"
        className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-5 px-4 py-abschnitt md:gap-y-8 md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
      >
        <div className="flex flex-col gap-3 self-start md:gap-5 lg:sticky lg:top-10">
          <h2 id="wissen-dachverband" className="text-display-2 font-bold text-balance">
            {t('dachverband.titel')}
          </h2>
          <p className="max-w-text text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:leading-einleitung">
            {t('dachverband.text')}
          </p>
        </div>
        <Verweisliste eintraege={WISSEN_DACHVERBAND} className="wischreihe [--wischbreite:70vw] max-md:gap-5 max-md:border-b-0" />
      </section>
      <Bord seiten={['tesbih', 'moschee-entdecken', 'muster', 'astrolabium', 'fliesenwerkstatt']} />
    </Seitenrahmen>
  );
}
