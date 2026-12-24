import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { baueMenues, menuesAusDb, type Menue, type Ziel } from '@/components/website/navigation';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { TAG } from '@/lib/cache/tags';
import { entscheide } from '@/lib/funktionen';
import { text } from '@/lib/i18n/inhalt';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { surenFuer, surenName } from '@/lib/quran/surennamen';
import { ladeKopfMenue } from '@/server/queries/menues';
import { ladeNachrichten } from '@/server/queries/nachrichten';
import { ladeQuranStand } from '@/server/queries/quran';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { ladeWissensThemen } from '@/server/queries/wissen';
import type { VerzeichnisEintrag } from './direkt';
import { sofortEintrag } from './sofort';

/**
 * Verzeichnis der Sofortsuche je Sprache (`sofort.ts`), für die Vorschläge beim Tippen (`app/suchindex/[datei]/route.ts`) und für die
 * Trefferseite `/suche`, damit beide dasselbe finden: Seiten aus derselben Quelle wie das Menü, dazu die 114 Suren,
 * kommende Veranstaltungen, Neuigkeiten und Wissensthemen – nur, was öffentlich ist, und nur Titel mit kurzer Beschreibung.
 * Ein Entwurf „zur Prüfung“ steht nicht darin (ADR 0047): Die Vorschläge tragen keine Marke.
 */
export async function suchVerzeichnis(sprache: Locale): Promise<VerzeichnisEintrag[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(TAG.nachrichten, TAG.veranstaltungen, TAG.wissen, TAG.einstellungen, TAG.menue, TAG.seiteninhalt('igmg'));
  const raum = <
    N extends
      | 'kopf'
      | 'suche'
      | 'alleSeiten'
      | 'grusskarte'
      | 'urkunde'
      | 'meldung'
      | 'mitglied'
      | 'quranSeite'
      | 'dachverband'
      | 'todesfall'
      | 'koffer',
  >(
    namespace: N,
  ) => getTranslations({ locale: sprache, namespace });
  const [tk, ts, ta, tg, tu, tme, tm, tq, td, tt, tko] = await Promise.all([
    raum('kopf'),
    raum('suche'),
    raum('alleSeiten'),
    raum('grusskarte'),
    raum('urkunde'),
    raum('meldung'),
    raum('mitglied'),
    raum('quranSeite'),
    raum('dachverband'),
    raum('todesfall'),
    raum('koffer'),
  ]);
  const [ausDb, { suren }, termine, nachrichten, themen, igmg] = await Promise.all([
    ladeKopfMenue(sprache),
    ladeQuranStand(),
    ladeVeranstaltungen(),
    ladeNachrichten(),
    ladeWissensThemen(),
    ladeSeiteninhalt('igmg'),
  ]);
  const weg = (ziel: Ziel) => pfadFuer(ziel, sprache);
  const bestand = baueMenues((k) => tk(k as 'moschee'), weg, {
    hatim: entscheide('hatim', process.env, null),
    newsletter: entscheide('newsletter', process.env, null),
    lernApp: entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : undefined,
  });
  // `bereich` bestimmt die Glasur der Platte auf der Trefferseite, `schluessel` ihre Fliese
  const aus = (menues: Menue[]) => menues.flatMap((m) => m.punkte.map((p) => ({ ...p, bereich: m.schluessel as string })));
  // Wer jemanden verloren hat, findet zuerst die leise Seite, danach die Bestattungshilfe für Mitglieder
  const todesfall = {
    schluessel: 'todesfall',
    label: ts('todesfall'),
    beschreibung: tt('titel'),
    href: weg('/todesfall'),
    bereich: 'moschee',
  };
  const ukba = {
    schluessel: 'ukba',
    label: td('ziele.ukba.titel'),
    beschreibung: td('ziele.ukba.beschreibung'),
    href: weg({ pathname: '/igmg', hash: 'struktur-ukba' }),
    bereich: 'moschee',
  };
  const punkte = [
    todesfall,
    ...(igmg.struktur.fachvereine.some((v) => v.name === 'UKBA') ? [ukba] : []),
    ...aus(bestand),
    ...(ausDb ? aus(menuesAusDb(ausDb, bestand)) : []),
    ...(
      [
        ['mitglied-werden', ta('mitglied'), tm('kennung'), '/mitglied-werden'],
        ['meldung', ta('meldung'), tme('kennung'), '/meldung'],
        ['grusskarte', tg('titel'), tg('kennung'), '/grusskarte'],
        ['urkunde', tu('titel'), tu('kennung'), '/urkunde'],
        ['zehn-fragen', tko('titel'), tko('suche'), '/zehn-fragen'],
        ['alle-seiten', ta('titel'), ta('kennung'), '/alle-seiten'],
      ] as const
    ).map(([schluessel, label, beschreibung, ziel]) => ({ schluessel, label, beschreibung, href: weg(ziel), bereich: 'moschee' })),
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
        schluessel: p.schluessel,
        bereich: p.bereich,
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
        fremd: surenName(s.nr, '', 'tr'),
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
