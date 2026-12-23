import 'server-only';
import { getTranslations } from 'next-intl/server';
import { uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { vornameAus } from '@/lib/konto/regeln';
import { localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { termineDerLeitung } from '@/lib/lernen/dienst';
import { tagPlus } from '@/lib/lernen/termine';
import { ladeGruppenKontext, type Konto } from '@/lib/rechte/gemeinde';
import { meineGruppen } from '@/server/queries/mein-bereich/gruppe';
import { kinderDerEltern } from '@/server/queries/mein-bereich/kinder';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { terminbuendel } from './buendel';
import type { Anstehend } from './Hausbuehne';

const ZEILEN = 4;

type Roh = Omit<Anstehend, 'wann' | 'detail'> & { datum: string; zeit: string; zusatz?: string };

/**
 * Was für dieses Konto ansteht: der nächste Unterricht der eigenen Kinder, der geleiteten oder der eigenen Gruppe, dazu
 * (außer bei Kindern) die nächsten Veranstaltungen der Gemeinde. Nur vorhandene Abfragen, jede prüft ihr Recht selbst.
 */
export async function ladeAnstehendes(k: Konto, sprache: Locale, heute: string, lernplattform: boolean): Promise<Anstehend[]> {
  const [t, tk, kontext] = await Promise.all([getTranslations('unterricht'), getTranslations('karten'), ladeGruppenKontext(k.benutzerId)]);
  const hat = (r: Konto['gemeindeRollen'][number]) => lernplattform && k.gemeindeRollen.includes(r);
  const [kinder, leitung, gruppen, veranstaltungen] = await Promise.all([
    hat('eltern') ? kinderDerEltern(kontext, heute) : [],
    hat('lehrkraft') ? termineDerLeitung(kontext, heute, tagPlus(heute, 27)) : [],
    hat('schueler') ? meineGruppen(kontext, heute) : [],
    k.istKind ? [] : ladeVeranstaltungen(),
  ]);
  const eigene: Roh[] = [
    // Kinder mit demselben Termin stehen in einer Zeile; bei mehreren führt sie zu „Meine Kinder“
    ...terminbuendel(kinder, (n) => text(n, sprache)).map((b) => ({
      schluessel: `kinder-${b.schluessel}`,
      datum: b.termin.datum,
      zeit: zeitspanne(b.termin.beginn, b.termin.ende),
      titel: text(b.termin.gruppe, sprache),
      kinder: b.kinder.map((x) => ({ name: x.name, vorname: vornameAus(x.name) })),
      href:
        b.kinder.length === 1
          ? pfadFuer({ pathname: '/mein-bereich/kinder/[id]', params: { id: b.kinder[0]!.id } }, sprache)
          : pfadFuer('/mein-bereich/kinder', sprache),
    })),
    ...leitung
      .filter((x) => !x.ausgefallen)
      .map((x) => ({
        schluessel: `termin-${x.id}`,
        datum: x.datum,
        zeit: zeitspanne(x.beginn, x.ende),
        titel: text(x.name, sprache),
        zusatz: t('titel'),
        href: pfadFuer({ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: x.gruppeId } }, sprache),
      })),
    ...gruppen.flatMap((g) =>
      g.naechster
        ? [
            {
              schluessel: `gruppe-${g.id}`,
              datum: g.naechster.datum,
              zeit: zeitspanne(g.naechster.beginn, g.naechster.ende),
              titel: t('stunde'),
              href: pfadFuer({ pathname: '/mein-bereich/gruppen/[id]', params: { id: g.id } }, sprache),
            },
          ]
        : [],
    ),
  ]
    .sort((a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit))
    .slice(0, ZEILEN - 1);
  const termine: Roh[] = veranstaltungen
    .filter((v) => !v.vergangen)
    .slice(0, ZEILEN - eigene.length)
    .map((v) => ({
      schluessel: `v-${v.id}`,
      datum: berlinerDatum(new Date(v.beginn)),
      zeit: uhrzeitText(v, sprache, tk('ganztaegig')) ?? '',
      titel: text(v.titel, sprache),
      href: pfadFuer({ pathname: '/veranstaltungen/[slug]', params: { slug: v.slug } }, sprache),
    }));
  const tag = new Intl.DateTimeFormat(localeFuer(sprache), { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  const wochentag = new Intl.DateTimeFormat(localeFuer(sprache), { weekday: 'long', timeZone: 'UTC' });
  // Das Eigene steht vor den Terminen der Gemeinde
  return [...eigene, ...termine].map(({ datum, zeit, zusatz, ...rest }) => {
    const d = new Date(`${datum}T12:00:00Z`);
    return {
      ...rest,
      wann: tag.format(d),
      detail: [datum === heute ? t('heute.titel') : wochentag.format(d), zeit, zusatz].filter(Boolean).join(' · '),
    };
  });
}
