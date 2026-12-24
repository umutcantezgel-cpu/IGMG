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
import { Themenbuch, Themenwegweiser } from '@/components/website/wissen/Themenbuch';
import { EntwurfHinweis } from '@/components/website/wissen/EntwurfHinweis';
import { hatText } from '@/components/website/wissen/fertig';
import { Nischenwand } from '@/components/website/wissen/Nischenwand';
import { WissenInhalte } from '@/components/website/wissen/WissenInhalte';
import { wissenTexte } from '@/components/website/wissen/texte';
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
 * Text mit mitlaufender Kapitelleiste, das Buch mit den Wegen weiter oder die Artikel, Videos, die Themen auf Tiefgrün; am Ende trägt der
 * Einband das nächste Thema. Ohne Text (Welle 21): niedriger Kopf, sofort die Wege weiter, keine zweite Wand.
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
  const themenAnzeige = themen.map((th) => ({
    schluessel: th.slug,
    label: textMitSprache(th.titel, sprache),
    marke: marke(th.entwurf),
    fertig: hatText(th, inhalt),
  }));
  // Nachbarn an der Wand und das Buch am Ende führen immer zu einem Thema mit Text
  const reihe = themenAnzeige.filter((th) => th.fertig || th.schluessel === thema.slug);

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

  // Fehlt noch jeder Text, steht der Kopf halb so hoch und „Hier geht es weiter“ gleich darunter
  const ohneText = !einfuehrung && !artikel.length;

  const texte = wissenTexte(t);

  return (
    <Seitenrahmen
      bereich="islam"
      seite="islamisches-wissen"
      sprachZiel={{ pathname: '/islamisches-wissen/[thema]', params: { thema: thema.slug } }}
      pfad={[{ label: tk('wissen'), ziel: '/islamisches-wissen' }, { label: titel.text }]}
      weiter={themaWeiter(reihe, thema.slug, (ziel) => pfadFuer(ziel, sprache), {
        naechster: tw('naechster'),
        uebersicht: t('breadcrumb'),
        themen: texte.themenTitel,
      })}
    >
      {/* Der Kopf ist die Themenwand: Man steht vor der Nische dieses Themas, die Nachbarn sind die Wege weiter */}
      <Nischenwand
        themen={reihe}
        aktuell={aktuell}
        kennung={t('eyebrow')}
        untertitel={untertitel ?? (ohneText ? { text: tw('buch.ohneText') } : null)}
        kurz={ohneText}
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
          {/* Kein Thema endet leer: ohne Text sofort die Wege weiter, nach dem Erklärtext das Buch mit den Wegen */}
          {ohneText ? <Themenwegweiser slug={thema.slug} /> : artikel.length ? null : <Themenbuch slug={thema.slug} />}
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
      {/* Ohne Text stehen die Nachbarn schon im Kopf: keine zweite Wand */}
      {ohneText ? null : (
        <ThemaNavigation
          titel={texte.themenTitel}
          uebersicht={t('breadcrumb')}
          vorbereitung={texte.vorbereitung}
          themen={themenAnzeige}
          aktuell={aktuell}
        />
      )}
    </Seitenrahmen>
  );
}
