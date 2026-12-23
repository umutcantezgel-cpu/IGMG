import { cacheLife, cacheTag } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { baueMenues, menuesAusDb, type Ziel } from '@/components/website/navigation';
import { pfadFuer } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { TAG } from '@/lib/cache/tags';
import { entscheide } from '@/lib/funktionen';
import { text } from '@/lib/i18n/inhalt';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { surenFuer } from '@/lib/quran/surennamen';
import { sofortEintrag, type SofortEintrag } from '@/lib/suche/sofort';
import { ladeKopfMenue } from '@/server/queries/menues';
import { ladeNachrichten } from '@/server/queries/nachrichten';
import { ladeQuranStand } from '@/server/queries/quran';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { ladeWissensThemen } from '@/server/queries/wissen';

/** Nur diese drei Dateien; alles andere ist 404 */
export function generateStaticParams() {
  return routing.locales.map((sprache) => ({ datei: `${sprache}.json` }));
}

/**
 * Verzeichnis der Sofortsuche je Sprache (`lib/suche/sofort.ts`): Seiten aus derselben Quelle wie das Menü, dazu die 114 Suren,
 * kommende Veranstaltungen, Neuigkeiten und Wissensthemen – nur, was öffentlich ist, und nur Titel mit kurzer Beschreibung.
 * Ein Entwurf „zur Prüfung“ steht nicht darin (ADR 0047): Die Vorschläge tragen keine Marke.
 */
async function verzeichnis(sprache: Locale): Promise<SofortEintrag[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(TAG.nachrichten, TAG.veranstaltungen, TAG.wissen, TAG.einstellungen, TAG.menue);
  const raum = <N extends 'kopf' | 'suche' | 'alleSeiten' | 'grusskarte' | 'urkunde' | 'mitglied' | 'quranSeite'>(namespace: N) =>
    getTranslations({ locale: sprache, namespace });
  const [tk, ts, ta, tg, tu, tm, tq] = await Promise.all([
    raum('kopf'),
    raum('suche'),
    raum('alleSeiten'),
    raum('grusskarte'),
    raum('urkunde'),
    raum('mitglied'),
    raum('quranSeite'),
  ]);
  const [ausDb, { suren }, termine, nachrichten, themen] = await Promise.all([
    ladeKopfMenue(sprache),
    ladeQuranStand(),
    ladeVeranstaltungen(),
    ladeNachrichten(),
    ladeWissensThemen(),
  ]);
  const weg = (ziel: Ziel) => pfadFuer(ziel, sprache);
  const bestand = baueMenues((k) => tk(k as 'moschee'), weg, {
    hatim: entscheide('hatim', process.env, null),
    newsletter: entscheide('newsletter', process.env, null),
    lernApp: entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : undefined,
  });
  const punkte = [
    ...bestand.flatMap((m) => m.punkte),
    ...(ausDb ? menuesAusDb(ausDb, bestand).flatMap((m) => m.punkte) : []),
    { schluessel: 'mitglied-werden', label: ta('mitglied'), beschreibung: tm('kennung'), href: weg('/mitglied-werden') },
    { schluessel: 'meldung', label: ta('meldung'), beschreibung: '', href: weg('/meldung') },
    { schluessel: 'grusskarte', label: tg('titel'), beschreibung: '', href: weg('/grusskarte') },
    { schluessel: 'urkunde', label: tu('titel'), beschreibung: '', href: weg('/urkunde') },
    { schluessel: 'alle-seiten', label: ta('titel'), beschreibung: '', href: weg('/alle-seiten') },
  ];
  const stichworte = (k: string) => (ts.has(`stichworte.${k}` as 'titel') ? ts(`stichworte.${k}` as 'titel') : '');
  return [
    ...[...new Map(punkte.map((p) => [p.href, p])).values()].map((p) =>
      sofortEintrag({
        art: 'seite',
        titel: p.label,
        text: p.beschreibung || ts('gruppen.seite'),
        href: p.href,
        stichworte: stichworte(p.schluessel),
      }),
    ),
    ...termine
      .filter((v) => !v.vergangen)
      .map((v) =>
        sofortEintrag({
          art: 'termin',
          titel: text(v.titel, sprache),
          text: ts('art.veranstaltung'),
          href: weg({ pathname: '/veranstaltungen/[slug]', params: { slug: v.slug } }),
        }),
      ),
    ...themen
      .filter((w) => !w.entwurf)
      .map((w) =>
        sofortEintrag({
          art: 'wissen',
          titel: text(w.titel, sprache),
          text: ts('art.wissen'),
          href: weg({ pathname: '/islamisches-wissen/[thema]', params: { thema: w.slug } }),
        }),
      ),
    ...surenFuer(suren, sprache).map((s) =>
      sofortEintrag({
        art: 'sure',
        titel: s.umschrift,
        auch: s.quellname,
        text: tq('sureNr', { nr: s.nr }),
        href: weg({ pathname: '/quran/[sure]', params: { sure: String(s.nr) } }),
        nr: s.nr,
        verse: s.verseAnzahl,
        ar: s.nameAr,
      }),
    ),
    ...nachrichten.map((n) =>
      sofortEintrag({
        art: 'nachricht',
        titel: text(n.titel, sprache),
        text: ts('art.nachricht'),
        href: weg({ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }),
        stichworte: ohnePlatzhalter(text(n.kurztext, sprache)) ?? '',
      }),
    ),
  ];
}

export async function GET(_anfrage: Request, { params }: RouteContext<'/suchindex/[datei]'>) {
  const { datei } = await params;
  const sprache = routing.locales.find((l) => datei === `${l}.json`);
  if (!sprache) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return Response.json(await verzeichnis(sprache), {
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400' },
  });
}
