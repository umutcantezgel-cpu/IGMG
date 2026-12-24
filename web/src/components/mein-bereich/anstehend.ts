import 'server-only';
import { and, asc, eq, gte, inArray } from 'drizzle-orm';
import { getTranslations } from 'next-intl/server';
import { uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { elternpost, type Elternpost, geraeteKennung } from '@/lib/chat/dienst';
import { db, schema } from '@/lib/db';
import { funktionAn } from '@/lib/funktionen';
import { istSpeise } from '@/lib/ehrenamt/symbole';
import { berlinerDatum, uhrzeitBerlin, zeitpunkt } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { vornameAus } from '@/lib/konto/regeln';
import { localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { tagPlus } from '@/lib/lernen/termine';
import { ladeGruppenKontext, type Konto } from '@/lib/rechte/gemeinde';
import { darfInGruppe } from '@/lib/rechte/gruppen';
import type { Zeitraum } from '@/lib/termine/stand';
import { ladeEigeneDienste } from '@/server/queries/mein-bereich/ehrenamt';
import { kinderDerEltern } from '@/server/queries/mein-bereich/kinder';
import { erfassteAnwesenheiten, geplanteStufen } from '@/server/queries/mein-bereich/unterricht';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import {
  type Abmeldeworte,
  type Anstehend,
  type Anstehendes,
  ausschnitt,
  type Brett,
  istOffen,
  type Stundenkind,
  type Zeilenworte,
} from './tagesfolge';

/** So viele Zeilen stehen höchstens an; was heute schon vorbei ist, zählt nicht mit */
const ZEILEN = 4;

/** Schlüssel einer Speise für die gemeinsame Tafel, und so viele Tage vorher steht sie sicher da: Einkaufen und kochen braucht Zeit */
const MITBRINGEN = 'mitbringen-';
const MITBRINGEN_TAGE = 7;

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
      kursart: schema.gruppe.kursart,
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

/** Dienste, für die dieses Konto zugesagt hat (Ehrenamt), ab heute früh; der Weg führt an die Wand zu genau diesem Dienst */
async function eigeneDienste(k: Konto, sprache: Locale, heute: string): Promise<Roh[]> {
  if (k.istKind || !(await funktionAn('ehrenamt'))) return [];
  const [t, tt, dienste] = await Promise.all([
    getTranslations('ehrenamt'),
    getTranslations('tafel'),
    ladeEigeneDienste(k.benutzerId, zeitpunkt(heute, '00:00')),
  ]);
  return dienste.map((d) => {
    const [beginn, ende] = [uhrzeitBerlin(d.beginn), uhrzeitBerlin(d.ende)];
    const datum = berlinerDatum(d.beginn);
    // Was man zur gemeinsamen Tafel mitbringt; ganztägig ist die Uhrzeit der Zeile nur technisch, ohne Ende im Termin das Ende
    if (istSpeise(d.symbol) && d.terminId) {
      const zeit = d.ganztaegig
        ? { zeit: '', zeitraum: null }
        : {
            zeit: beginn,
            zeitraum: { von: d.beginn.getTime(), bis: d.mitEnde ? d.ende.getTime() : null },
            beginn,
            ende: d.mitEnde ? ende : undefined,
          };
      return {
        schluessel: `${MITBRINGEN}${d.id}`,
        datum,
        ...zeit,
        titel: tt('stehtAn', { speise: tt(`speise.${d.symbol}`) }),
        href: pfadFuer({ pathname: '/mein-bereich/ehrenamt', hash: `tafel-${d.terminId}-${datum}` }, sprache),
      };
    }
    return {
      schluessel: `dienst-${d.id}`,
      datum,
      zeit: zeitspanne(beginn, ende),
      zeitraum: { von: d.beginn.getTime(), bis: d.ende.getTime() },
      beginn,
      ende,
      titel: text(d.titel, sprache),
      zusatz: t('dabei'),
      href: pfadFuer({ pathname: '/mein-bereich/ehrenamt', hash: `dienst-${d.id}` }, sprache),
    };
  });
}

/** „Stufe 4 [Bezeichnung …]“: Was die Lehrkraft noch nicht benannt hat, steht Eltern und Kindern nicht im Weg */
export const ohneOffenes = (titel: string) => titel.replace(/\s*\[[^\]]*\]/g, '').trim();

/** Eingeplante Stufen dieser Stunden, je Stunde nur die Titel */
async function stufenDer(stunden: Stunde[], sprache: Locale) {
  const jeKursart = Map.groupBy(stunden, (s) => s.kursart);
  const plaene = await Promise.all(
    [...jeKursart].map(([kursart, termine]) =>
      geplanteStufen(
        termine.map((s) => s.id),
        kursart,
      ),
    ),
  );
  return new Map(
    plaene.flatMap((plan) => [...plan].map(([id, stufen]) => [id, stufen.map((x) => ohneOffenes(text(x.titel, sprache))).filter(Boolean)])),
  );
}

const kanalPfad = (id: string, sprache: Locale) =>
  pfadFuer({ pathname: '/mein-bereich/gruppen/[id]/chat', params: { id }, query: { kanal: 'eltern' } }, sprache);

/** Umschläge der Elternkanäle: je Gruppe höchstens einer, nur mit der Uhrzeit der letzten fremden Nachricht */
async function brettAus(post: Elternpost[], benutzerId: string, sprache: Locale): Promise<Brett> {
  const t = await getTranslations('meinBereich.start.brett');
  const tag = new Intl.DateTimeFormat(localeFuer(sprache), { day: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin' });
  return {
    briefe: post.flatMap(({ gruppeId, gruppe, letzte }) =>
      letzte === null
        ? []
        : [
            {
              kennung: geraeteKennung(benutzerId, gruppeId),
              href: kanalPfad(gruppeId, sprache),
              gruppe: post.length > 1 ? text(gruppe, sprache) : undefined,
              letzte,
              uhr: uhrzeitBerlin(new Date(letzte)),
              tag: tag.format(letzte),
            },
          ],
    ),
    worte: { dran: t('dran'), neu: t('neu'), kanal: t('kanal'), zuletzt: t('zuletzt'), heute: t('heute'), gestern: t('gestern') },
  };
}

async function abmeldeworte(sprache: Locale): Promise<Abmeldeworte> {
  const [t, tg] = await Promise.all([getTranslations('kinder.abmelden'), getTranslations('kinder.detail.fehlen.gruende')]);
  // {namen} und {tag} setzt der Browser ein
  const roh = (s: 'senden' | 'eins' | 'mehrere' | 'nicht') => t(s, { namen: '{namen}', tag: '{tag}' });
  return {
    gebiet: localeFuer(sprache),
    hinweis: t('hinweis'),
    abgemeldet: t('abgemeldet'),
    warum: t('warum'),
    gruende: { krank: tg('krank'), familie: tg('familie'), schule: tg('schule'), sonstiges: tg('sonstiges') },
    senden: roh('senden'),
    laeuft: t('laeuft'),
    eins: roh('eins'),
    mehrere: roh('mehrere'),
    nicht: roh('nicht'),
    doch: t('doch'),
    schreiben: t('schreiben'),
    mitleser: t('mitleser'),
    gesehen: t('gesehen'),
    sagen: t('sagen'),
    heute: t('heute'),
    morgen: t('morgen'),
  };
}

/**
 * Was für dieses Konto ansteht: der Unterricht der eigenen Kinder, der geleiteten oder der eigenen Gruppe, dazu (außer bei Kindern)
 * die eigenen Zusagen an der Dienstwand und die nächsten Veranstaltungen der Gemeinde. Jede Zeile bringt Beginn, Ende, Ort und die
 * Handlungen mit, die dieses Konto darf (`darfInGruppe`); was davon gerade dasteht, wählt der Browser nach der Uhr (`tagesfolge`,
 * Welle 19, E8).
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
  const [stunden, kinder, veranstaltungen, dienste] = await Promise.all([
    unterrichtAb([...new Set([...geleitet, ...vonKindern, ...(hat('schueler') ? kontext.eigeneGruppen : [])])], heute),
    hat('eltern') ? kinderDerEltern(kontext, heute) : [],
    k.istKind ? [] : ladeVeranstaltungen(),
    eigeneDienste(k, sprache, heute),
  ]);
  const heutige = stunden.filter((s) => s.datum === heute).map((s) => s.id);
  const [erfasst, dabei, post] = await Promise.all([
    geleitet.length ? erfassteAnwesenheiten(heutige) : new Map<string, number>(),
    anwesenheitDerKinder(
      heutige,
      kinder.map((x) => x.id),
    ),
    hat('eltern') && (await funktionAn('chat')) ? elternpost(kontext) : [],
  ]);

  // Kinder in derselben Stunde stehen in einer Zeile; bei mehreren führt sie zu „Meine Kinder“. Wer abgemeldet ist, steht als solches
  // dabei; für das Kind zählt dann die nächste Stunde danach.
  const jetzt = Date.now();
  const jeStunde = new Map<Stunde, { da: typeof kinder; weg: typeof kinder }>();
  const merke = (s: Stunde, wo: 'da' | 'weg', kind: (typeof kinder)[number]) => {
    const wer = jeStunde.get(s) ?? { da: [], weg: [] };
    jeStunde.set(s, { ...wer, [wo]: [...wer[wo], kind] });
  };
  for (const kind of kinder) {
    const eigene = stunden.filter((s) => kontext.kinder.get(kind.id)?.has(s.gruppeId));
    const fehlt = (s: Stunde) => kind.fehltAm.includes(s.datum);
    for (const s of heuteUndNaechste(
      eigene.filter((x) => !fehlt(x)),
      heute,
    ))
      merke(s, 'da', kind);
    for (const s of heuteUndNaechste(eigene, heute).filter(fehlt)) merke(s, 'weg', kind);
  }
  // Eine vorbeie Stunde, in der keines der Kinder war, sagt niemandem mehr etwas
  for (const [s, { da }] of jeStunde) {
    const zeit = stundenzeit(s).zeitraum;
    if (!da.length && zeit && (zeit.bis ?? zeit.von) <= jetzt) jeStunde.delete(s);
  }
  const dran = await stufenDer([...jeStunde.keys()], sprache);
  const stundenkind = ({ name }: (typeof kinder)[number]): Stundenkind => ({ name, vorname: vornameAus(name) });
  const kindPfad = (id: string) => pfadFuer({ pathname: '/mein-bereich/kinder/[id]', params: { id } }, sprache);
  const roh = (s: Stunde) => ({ datum: s.datum, zeit: zeitspanne(s.beginn, s.ende), ort: s.ort?.trim() || undefined, ...stundenzeit(s) });
  const alleEigenen: Roh[] = [
    ...[...jeStunde].map(([s, { da: dieKinder, weg }]) => ({
      ...roh(s),
      schluessel: `kinder-${s.id}`,
      titel: text(s.gruppe, sprache),
      kinder: dieKinder.map((x) => {
        const status = dabei.get(`${s.id} ${x.id}`);
        return { ...stundenkind(x), eingetragen: status && td(`status.${status}`) };
      }),
      abgemeldet: weg.length ? weg.map(stundenkind) : undefined,
      dran: dran.get(s.id),
      termin: s.id,
      kanal: post.some((x) => x.gruppeId === s.gruppeId) ? kanalPfad(s.gruppeId, sprache) : undefined,
      handlungen: dieKinder
        .filter((x) => darfInGruppe(kontext, 'fehlmeldung.anlegen', s.gruppeId, { lernendeId: x.id }) && !dabei.has(`${s.id} ${x.id}`))
        .map((x) => ({
          art: 'abmelden' as const,
          href: `${kindPfad(x.id)}#kind-fehlt-heute`,
          text: ts('fehlt', { name: vornameAus(x.name) }),
          kind: x.name,
          kindId: x.id,
        })),
      href: dieKinder.length + weg.length === 1 ? kindPfad([...dieKinder, ...weg][0]!.id) : pfadFuer('/mein-bereich/kinder', sprache),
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
    ...dienste,
  ].sort((a, b) => (a.datum + a.zeit).localeCompare(b.datum + b.zeit));
  const naechste = new Set(ausschnitt(alleEigenen, jetzt, ZEILEN - 1));
  // Die nächste Speise, die man mitbringt, fällt nie hinter Stunden und Dienste zurück; dafür weicht ein Termin der Gemeinde
  const speise = alleEigenen.find((z) => z.schluessel.startsWith(MITBRINGEN) && z.datum >= heute && istOffen(z, jetzt));
  if (speise && speise.datum <= tagPlus(heute, MITBRINGEN_TAGE)) naechste.add(speise);
  const eigene = alleEigenen.filter((z) => naechste.has(z));
  const termine: Roh[] = veranstaltungen
    .filter((v) => !v.vergangen)
    .slice(0, ZEILEN - eigene.filter((z) => istOffen(z, jetzt)).length)
    .map((v) => ({
      schluessel: `v-${v.id}`,
      gemeinde: true,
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
    abgemeldet: ts('abgemeldet'),
    gewesen: ts('gewesen'),
    stand: { heute: ts('stand.heute'), laeuft: ts('stand.laeuft'), begonnen: ts('stand.begonnen') },
    kurz: { laeuft: ts('kurz.laeuft'), begonnen: ts('kurz.begonnen') },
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
    brett: hat('eltern') ? await brettAus(post, k.benutzerId, sprache) : undefined,
    abmelden: jeStunde.size ? await abmeldeworte(sprache) : undefined,
  };
}
