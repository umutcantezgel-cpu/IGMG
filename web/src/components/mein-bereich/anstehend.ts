import 'server-only';
import { and, asc, eq, gte, inArray } from 'drizzle-orm';
import { getTranslations } from 'next-intl/server';
import { uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { db, schema } from '@/lib/db';
import { berlinerDatum, uhrzeitBerlin, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { vornameAus } from '@/lib/konto/regeln';
import { localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { ladeGruppenKontext, type Konto } from '@/lib/rechte/gemeinde';
import { darfInGruppe } from '@/lib/rechte/gruppen';
import type { Zeitraum } from '@/lib/termine/stand';
import { kinderDerEltern } from '@/server/queries/mein-bereich/kinder';
import { erfassteAnwesenheiten } from '@/server/queries/mein-bereich/unterricht';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { type Anstehend, type Anstehendes, ausschnitt, type Zeilenworte } from './tagesfolge';

const ZEILEN = 4;

type Roh = Omit<Anstehend, 'wann' | 'wochentag' | 'einzelheit'> & { zeit: string; zusatz?: string };
type Stunde = Awaited<ReturnType<typeof unterrichtAb>>[number];

/** Stunden dieser Gruppen ab heute, ohne ausgefallene, mit Ort. Die Gruppen kommen nur aus dem eigenen Gruppenkontext. */
async function unterrichtAb(gruppen: string[], heute: string) {
  if (!gruppen.length) return [];
  return db
    .select({
      id: schema.unterrichtstermin.id,
      gruppeId: schema.unterrichtstermin.gruppeId,
      gruppe: schema.gruppe.name,
      ort: schema.gruppe.ort,
      datum: schema.unterrichtstermin.datum,
      beginn: schema.unterrichtstermin.beginn,
      ende: schema.unterrichtstermin.ende,
    })
    .from(schema.unterrichtstermin)
    .innerJoin(schema.gruppe, eq(schema.gruppe.id, schema.unterrichtstermin.gruppeId))
    .where(
      and(
        inArray(schema.unterrichtstermin.gruppeId, gruppen),
        eq(schema.gruppe.status, 'aktiv'),
        eq(schema.unterrichtstermin.ausgefallen, false),
        gte(schema.unterrichtstermin.datum, heute),
      ),
    )
    .orderBy(asc(schema.unterrichtstermin.datum), asc(schema.unterrichtstermin.beginn))
    .limit(80);
}

/** Alle Stunden von heute und die nächste danach: Ist die von heute vorbei, rückt die nächste nach. */
const heuteUndNaechste = (stunden: Stunde[], heute: string) => [
  ...stunden.filter((s) => s.datum === heute),
  ...stunden.filter((s) => s.datum > heute).slice(0, 1),
];

/** Beginn und Ende einer Stunde in Berliner Zeit; ein fehlendes oder unmögliches Ende bleibt offen. */
function stundenzeit({ datum, beginn, ende }: Stunde): Pick<Anstehend, 'zeitraum' | 'beginn' | 'ende'> {
  const ms = (zeit: string | null) => (zeit && /^\d{1,2}:\d{2}$/.test(zeit) ? zeitpunkt(datum, zeit).getTime() : null);
  const von = ms(beginn);
  if (von === null) return { zeitraum: null };
  const bis = ms(ende);
  const zeitraum: Zeitraum = { von, bis: bis !== null && bis > von ? bis : null };
  return { zeitraum, beginn: beginn!, ende: zeitraum.bis === null ? undefined : ende! };
}

/** Heute schon eingetragene Anwesenheit der eigenen Kinder, je Termin und Kind */
async function anwesenheitDerKinder(termine: string[], kinder: string[]) {
  if (!termine.length || !kinder.length) return new Map<string, 'anwesend' | 'fehlt' | 'entschuldigt' | 'verspaetet'>();
  const zeilen = await db
    .select({ termin: schema.anwesenheit.terminId, kind: schema.anwesenheit.lernendeId, status: schema.anwesenheit.status })
    .from(schema.anwesenheit)
    .where(and(inArray(schema.anwesenheit.terminId, termine), inArray(schema.anwesenheit.lernendeId, kinder)));
  return new Map(zeilen.map((z) => [`${z.termin} ${z.kind}`, z.status]));
}

/**
 * Was für dieses Konto ansteht: der Unterricht der eigenen Kinder, der geleiteten oder der eigenen Gruppe, dazu (außer bei Kindern)
 * die nächsten Veranstaltungen der Gemeinde. Jede Zeile bringt Beginn, Ende, Ort und die Handlungen mit, die dieses Konto darf
 * (`darfInGruppe`); was davon gerade dasteht, wählt der Browser nach der Uhr (`tagesfolge`, Welle 19, E8).
 */
export async function ladeAnstehendes(k: Konto, sprache: Locale, heute: string, lernplattform: boolean): Promise<Anstehendes> {
  const [t, tk, ts, td, kontext] = await Promise.all([
    getTranslations('unterricht'),
    getTranslations('karten'),
    getTranslations('meinBereich.start.tag'),
    getTranslations('kinder.detail'),
    ladeGruppenKontext(k.benutzerId),
  ]);
  const hat = (r: Konto['gemeindeRollen'][number]) => lernplattform && k.gemeindeRollen.includes(r);
  const geleitet = hat('lehrkraft') ? [...kontext.leitung.keys()] : [];
  const vonKindern = hat('eltern') ? [...kontext.kinder.values()].flatMap((g) => [...g]) : [];
  const [stunden, kinder, veranstaltungen] = await Promise.all([
    unterrichtAb([...new Set([...geleitet, ...vonKindern, ...(hat('schueler') ? kontext.eigeneGruppen : [])])], heute),
    hat('eltern') ? kinderDerEltern(kontext, heute) : [],
    k.istKind ? [] : ladeVeranstaltungen(),
  ]);
  const heutige = stunden.filter((s) => s.datum === heute).map((s) => s.id);
  const [erfasst, dabei] = await Promise.all([
    geleitet.length ? erfassteAnwesenheiten(heutige) : new Map<string, number>(),
    anwesenheitDerKinder(
      heutige,
      kinder.map((x) => x.id),
    ),
  ]);

  // Kinder in derselben Stunde stehen in einer Zeile; bei mehreren führt sie zu „Meine Kinder“. Abgemeldete Tage zählen nicht.
  const jeStunde = new Map<Stunde, typeof kinder>();
  for (const kind of kinder) {
    const eigene = stunden.filter((s) => kontext.kinder.get(kind.id)?.has(s.gruppeId) && !kind.fehltAm.includes(s.datum));
    for (const s of heuteUndNaechste(eigene, heute)) jeStunde.set(s, [...(jeStunde.get(s) ?? []), kind]);
  }
  const kindPfad = (id: string) => pfadFuer({ pathname: '/mein-bereich/kinder/[id]', params: { id } }, sprache);
  const roh = (s: Stunde) => ({ datum: s.datum, zeit: zeitspanne(s.beginn, s.ende), ort: s.ort?.trim() || undefined, ...stundenzeit(s) });
  const alleEigenen: Roh[] = [
    ...[...jeStunde].map(([s, dieKinder]) => ({
      ...roh(s),
      schluessel: `kinder-${s.id}`,
      titel: text(s.gruppe, sprache),
      kinder: dieKinder.map((x) => {
        const status = dabei.get(`${s.id} ${x.id}`);
        return { name: x.name, vorname: vornameAus(x.name), eingetragen: status && td(`status.${status}`) };
      }),
      handlungen: dieKinder
        .filter((x) => darfInGruppe(kontext, 'fehlmeldung.anlegen', s.gruppeId, { lernendeId: x.id }) && !dabei.has(`${s.id} ${x.id}`))
        .map((x) => ({
          art: 'abmelden' as const,
          href: `${kindPfad(x.id)}#kind-fehlt-heute`,
          text: ts('fehltHeute', { name: vornameAus(x.name) }),
          kind: x.name,
        })),
      href: dieKinder.length === 1 ? kindPfad(dieKinder[0]!.id) : pfadFuer('/mein-bereich/kinder', sprache),
    })),
    ...stunden
      .filter((s) => geleitet.includes(s.gruppeId))
      .map((s) => {
        const anzahl = erfasst.get(s.id) ?? 0;
        return {
          ...roh(s),
          schluessel: `termin-${s.id}`,
          titel: text(s.gruppe, sprache),
          zusatz: t('titel'),
          handlungen: darfInGruppe(kontext, 'anwesenheit.erfassen', s.gruppeId)
            ? [
                {
                  art: 'anwesenheit' as const,
                  href: pfadFuer(
                    { pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]', params: { gruppe: s.gruppeId, termin: s.id } },
                    sprache,
                  ),
                  text: ts('anwesenheit'),
                  zu: text(s.gruppe, sprache),
                },
              ]
            : [],
          eingetragen: anzahl ? ts('eingetragen', { anzahl }) : undefined,
          href: pfadFuer({ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: s.gruppeId } }, sprache),
        };
      }),
    ...(hat('schueler') ? [...kontext.eigeneGruppen] : []).flatMap((id) =>
      heuteUndNaechste(
        stunden.filter((s) => s.gruppeId === id),
        heute,
      ).map((s) => ({
        ...roh(s),
        schluessel: `gruppe-${s.id}`,
        titel: t('stunde'),
        href: pfadFuer({ pathname: '/mein-bereich/gruppen/[id]', params: { id } }, sprache),
      })),
    ),
  ].sort((a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit));
  const jetzt = Date.now();
  const eigene = ausschnitt(alleEigenen, jetzt, ZEILEN - 1);
  const termine: Roh[] = veranstaltungen
    .filter((v) => !v.vergangen)
    .slice(0, ZEILEN - eigene.length)
    .map((v) => ({
      schluessel: `v-${v.id}`,
      datum: berlinerDatum(new Date(v.beginn)),
      zeit: uhrzeitText(v, sprache, tk('ganztaegig')) ?? '',
      zeitraum: { von: Date.parse(v.beginn), bis: v.ende ? Date.parse(v.ende) : null },
      ganztaegig: v.ganztaegig,
      beginn: uhrzeitBerlin(new Date(v.beginn)),
      ende: v.ende ? uhrzeitBerlin(new Date(v.ende)) : undefined,
      ort: angabe(text(v.ort, sprache)) ?? undefined,
      titel: text(v.titel, sprache),
      href: pfadFuer({ pathname: '/veranstaltungen/[slug]', params: { slug: v.slug } }, sprache),
    }));

  const tag = new Intl.DateTimeFormat(localeFuer(sprache), { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  const wochentag = new Intl.DateTimeFormat(localeFuer(sprache), { weekday: 'long', timeZone: 'UTC' });
  const worte: Zeilenworte = {
    heute: ts('heute'),
    ort: ts('ort'),
    stand: { heute: ts('stand.heute'), laeuft: ts('stand.laeuft'), begonnen: ts('stand.begonnen'), vorbei: ts('stand.vorbei') },
    kurz: { laeuft: ts('kurz.laeuft'), begonnen: ts('kurz.begonnen'), vorbei: ts('kurz.vorbei') },
  };
  return {
    // Das Eigene steht vor den Terminen der Gemeinde
    zeilen: [...eigene, ...termine].map(({ zeit, zusatz, ...rest }) => {
      const d = new Date(`${rest.datum}T12:00:00Z`);
      return {
        ...rest,
        wann: tag.format(d),
        wochentag: wochentag.format(d),
        einzelheit: [zeit, zusatz].filter(Boolean).join(' · '),
      };
    }),
    worte,
    jetzt,
  };
}
