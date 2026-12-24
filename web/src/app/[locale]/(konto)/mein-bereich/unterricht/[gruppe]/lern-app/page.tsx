import { ClipboardList, LibraryBig, MessageSquareText, PenLine } from 'lucide-react';
import type { Metadata } from 'next';
import { Link } from '@/i18n/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { FELD, KNOPF_PRIMAER, KNOPF_SEKUNDAER, LeerHinweis, Pille } from '@/components/mein-bereich/Bausteine';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Aufgabenregal, buchStil, Einheitenplatten, Klappteil } from '@/components/unterricht/Aufgabenregal';
import { Lektionswahl } from '@/components/unterricht/Lektionswahl';
import { wochenText } from '@/components/unterricht/Terminwochen';
import { Meldung } from '@/components/verwaltung/Meldung';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText } from '@/lib/lernen/ansicht';
import {
  einheitenVon,
  KeinGruppenZugang,
  lektionsblaetter,
  naechsterUnterricht,
  standDerGruppe,
  zuweisungsDetails,
} from '@/lib/lernapp/gruppe/dienst';
import { WOCHENZIELE } from '@/lib/lernapp/gruppe/regeln';
import { RICHTUNGEN, istRichtung, richtung, zerlegeRichtung } from '@/lib/lernapp/kurse';
import type { AufgabenText, Stufen } from '@/lib/lernapp/schreiben/abgabe';
import { abgabeFuerLehrkraft, abgabenDerGruppe, KeinZugang } from '@/lib/lernapp/schreiben/dienst';
import { EINSTUFUNGEN, KOMMENTAR_MAX_ZEICHEN, STUFEN } from '@/lib/lernapp/schreiben/regeln';
import { KRITERIEN } from '@/lib/lernapp/aufgaben/auswertung/schreiben';
import type { LernText } from '@/lib/db/schema/lernapp';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { cn } from '@/lib/utils';
import { darfInGruppe } from '@/lib/rechte/gruppen';
import {
  lernappGruppenBestenlisteSetzen,
  lernappGruppenzielSetzen,
  lernappZuweisen,
  lernappZuweisungEntfernen,
} from '@/server/actions/lernapp-gruppe';
import { lernappAbgabeZurueckgeben } from '@/server/actions/lernapp-schreiben';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('lernapp') };
}

const UUID = /^[0-9a-f-]{36}$/i;
const OK = [
  'zugewiesen',
  'entfernt',
  'ziel',
  'bestenliste',
  'doppelt',
  'grenze',
  'ungueltig',
  'zurueckgegeben',
  'abgabeLeer',
  'abgabeWeg',
  'kommentarKind',
] as const;
/** Rückmeldungen, die über der Liste der Zuweisungen stehen: Dorthin springt die Seite nach dem Geben und Entfernen */
const BEI_ZUWEISUNGEN: ReadonlySet<string> = new Set(['zugewiesen', 'entfernt', 'doppelt', 'grenze', 'ungueltig']);
/** Arten einer Lektion, die ihr Schild nennt; gewöhnliche Lektionen tragen nur ihre Nummer */
const BENANNT = ['schrift', 'geschichte', 'wiederholung', 'pruefstein'] as const;
/** Zahlen je Person im „Stand dieser Woche“ */
const STANDSPALTEN = ['lerntage', 'lektionen', 'xp', 'erledigt'] as const;
const FEHLER_OK: ReadonlySet<string> = new Set(['doppelt', 'grenze', 'ungueltig', 'abgabeLeer', 'abgabeWeg', 'kommentarKind']);

/**
 * Lehrkraft › Lern-App der Gruppe (L7-02; PLAN §3.1 Konto-Seite; ADR 0043 Nr. 7/8; KERN 4.0 §5; Welle 20): Aufgabe geben als
 * Regal – Buch des Kurses (`?kurs=`), Einheit (`?einheit=`), dann ganze Einheit oder eine Lektion; alles Verweise, auch ohne
 * JavaScript. Die Frist steht schon auf dem nächsten Unterricht. Darunter Zuweisungen mit Stand; eingeklappt Gruppenziel,
 * Bestenliste (nur mit `lernapp_rangliste`) und der Stand der Woche – Zahlen nur von Lernenden mit Einwilligung `lernapp`. Nur die Lehrkraft der Gruppe (`aufgabe.bearbeiten`, nicht die Aufsicht) und nur mit
 * `lernapp_gruppen`; sonst 404 wie „gibt es nicht“.
 *
 * Korrekturweg (L5-03, ADR 0042 Nr. 11): Liste der Schreibabgaben der Gruppe ohne Texte; mit `?abgabe=<id>` die eine Abgabe
 * mit Text, Selbsteinschätzung und dem Formular für die Rückmeldung (Kommentar, Prüfliste, Einstufung ohne Note). Sichtbar
 * nur, solange die lernende Person laufendes Mitglied ist und ihre Einwilligung gilt (`schreiben/dienst.ts`). Bei Abgaben von
 * Kindern fehlt das Kommentarfeld mit kurzer Begründung, solange D-L16 offen ist (S-L2 M-1, `schreiben/kinderschutz.ts`).
 */
export default async function LernAppGruppe({ params, searchParams }: PageProps<'/[locale]/mein-bereich/unterricht/[gruppe]/lern-app'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform')) || !(await funktionAn('lernapp_gruppen'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['lehrkraft']);
  const [{ gruppe: gruppeId }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(gruppeId)) notFound();
  const kontext = await ladeGruppenKontext(k.benutzerId);
  if (!darfInGruppe(kontext, 'aufgabe.bearbeiten', gruppeId)) notFound();
  const heute = berlinerDatum(new Date());
  const abgabeId = typeof sp.abgabe === 'string' && UUID.test(sp.abgabe) ? sp.abgabe : null;
  const [stand, rangliste, t, einheiten, unterricht, abgaben, abgabe] = await Promise.all([
    standDerGruppe(kontext, gruppeId, heute).catch((e: unknown) => {
      if (e instanceof KeinGruppenZugang) return null;
      throw e;
    }),
    funktionAn('lernapp_rangliste'),
    getTranslations('unterricht'),
    Promise.all(RICHTUNGEN.map(async (kurs) => ({ kurs, einheiten: await einheitenVon(kurs) }))),
    naechsterUnterricht(gruppeId, heute),
    abgabenDerGruppe(kontext, gruppeId),
    abgabeId
      ? abgabeFuerLehrkraft(kontext, gruppeId, abgabeId).catch((e: unknown) => {
          if (e instanceof KeinZugang) return null;
          throw e;
        })
      : null,
  ]);
  if (!stand) notFound();
  const tl = (s: string, w?: Record<string, string | number>) => t(`lernapp.${s}`, w);
  const name = text(stand.name, sprache);
  const themaIn = (thema: LernText | null | undefined) => (thema ? (thema[sprache === 'tr' ? 'tr' : 'de'] ?? thema.de ?? '') : '');
  const kursName = (kurs: string) => (istRichtung(kurs) ? tl(`kurs.${kurs}`) : kurs);
  const ok = typeof sp.ok === 'string' && (OK as readonly string[]).includes(sp.ok) ? sp.ok : abgabeId && !abgabe ? 'abgabeWeg' : null;
  const tag = (d: Date) => datumText(berlinerDatum(d), sprache);
  const stufeText = (w: number | undefined) => (w === undefined ? tl('korrektur.keineAngabe') : tl(`korrektur.stufe.s${w}`));
  const aufgabeAnzeige = (a: AufgabenText | null) =>
    a ? (
      <span lang={a.sprache} dir={richtung(a.sprache)} className={a.sprache === 'ar' ? 'font-arabic' : undefined}>
        {a.text}
      </span>
    ) : (
      <span className="text-tinte-2">{tl('abgaben.aufgabeFehlt')}</span>
    );
  const stufenListe = (stufen: Stufen) => (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
      {KRITERIEN.map((k) => (
        <div key={k} className="flex flex-wrap gap-2">
          <dt className="font-bold">{tl(`korrektur.kriterium.${k}`)}:</dt>
          <dd>{stufeText(stufen[k])}</dd>
        </div>
      ))}
    </dl>
  );
  const seitenZiel = (query?: Record<string, string>, hash?: string) =>
    ({
      pathname: '/mein-bereich/unterricht/[gruppe]/lern-app',
      params: { gruppe: gruppeId },
      ...(query ? { query } : {}),
      ...(hash ? { hash } : {}),
    }) as const;

  // Aufgeschlagen ist das Buch aus der Adresse, sonst das der zuletzt gegebenen Aufgabe
  const buecher = einheiten.filter((e) => e.einheiten.length);
  const zuletzt = stand.zuweisungen[0];
  const buch =
    buecher.find((e) => e.kurs === sp.kurs) ?? (sp.kurs === undefined ? buecher.find((e) => e.kurs === zuletzt?.kurs) : undefined);
  const platz = buch && typeof sp.einheit === 'string' ? buch.einheiten.findIndex((e) => e.schluessel === sp.einheit) : -1;
  const gewaehlt = buch?.einheiten[platz];
  const [lektionen, details] = await Promise.all([
    buch && gewaehlt ? lektionsblaetter(buch.kurs, gewaehlt.schluessel) : [],
    zuweisungsDetails(stand.zuweisungen),
  ]);
  const zuletztHier = buch && zuletzt?.kurs === buch.kurs ? buch.einheiten.find((e) => e.schluessel === zuletzt.einheit) : undefined;
  const stufen = [...new Set(buch?.einheiten.map((e) => e.stufe))];
  const themaLang = sprache === 'en' ? 'de' : undefined;
  const mitEinwilligung = stand.zeilen.filter((z) => z.einwilligung).length;
  /** Thema und Lektion; der Kurs steht als eigene Zeile darüber */
  const zuweisungsTitel = (z: (typeof stand.zuweisungen)[number]) => {
    const d = details.get(z.id);
    const teil = d?.nr ? tl('zuweisungen.lektion', { nr: d.nr }).replaceAll(' ', '\u00a0') : z.lektion ? null : tl('zuweisungen.ganze');
    return [themaIn(d?.thema) || z.einheit, teil].filter(Boolean).join(' · ');
  };
  const meldung = ok ? (
    <Meldung art={FEHLER_OK.has(ok) ? 'fehler' : 'erfolg'} fokus>
      {tl(`ok.${ok}`)}
    </Meldung>
  ) : null;
  const gruppeZiel = { pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: gruppeId } } as const;

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={tl('titel')}
      untertitel={name}
      sprachZiel={{ pathname: '/mein-bereich/unterricht/[gruppe]/lern-app', params: { gruppe: gruppeId } }}
      zwischen={[{ label: t('meta.gruppe'), ziel: { ...gruppeZiel, hash: sp.von === 'abschluss' ? 'abschluss' : undefined } }]}
    >
      {ok && !BEI_ZUWEISUNGEN.has(ok) ? meldung : null}

      <Abschnitt id="zuweisen" Icon={LibraryBig} titel={tl('zuweisen.titel')}>
        {buecher.length ? (
          <div className="aufgabenplatz">
            <p className="aufgabenfrage" data-buch-offen={buch ? '' : undefined}>
              {tl('zuweisen.text')}
            </p>
            <Aufgabenregal
              titel={tl('zuweisen.titel')}
              offen={buch?.kurs ?? null}
              buecher={buecher.map((e) => ({
                kurs: e.kurs,
                ziel: zerlegeRichtung(e.kurs).ziel,
                name: kursName(e.kurs),
                adresse: seitenZiel({ kurs: e.kurs }, 'zuweisen'),
              }))}
            />
            {buch && gewaehlt && lektionen.length ? (
              <Lektionswahl
                id="lektionen"
                kurs={buch.kurs}
                einheit={gewaehlt.schluessel}
                thema={themaIn(gewaehlt.thema) || gewaehlt.schluessel}
                themaLang={themaLang}
                zeile={[kursName(buch.kurs), gewaehlt.stufe.toUpperCase(), tl('zuweisen.einheitNr', { nr: platz + 1 })].join(' · ')}
                zurueck={seitenZiel({ kurs: buch.kurs }, 'zuweisen')}
                lektionen={lektionen.map((l) => ({
                  ...l,
                  name: tl('zuweisen.lektion', { nr: l.nr }),
                  art: (BENANNT as readonly string[]).includes(l.art) ? tl(`zuweisen.art.${l.art}`) : undefined,
                  ansehenAria: tl('zuweisen.ansehenAria', { nr: l.nr }),
                }))}
                umfang={tl('zuweisen.lektionen', { anzahl: lektionen.length })}
                faellig={unterricht}
                heute={heute}
                hinweisFrist={unterricht ? tl('zuweisen.unterricht', { datum: datumText(unterricht, sprache, 'tag') }) : undefined}
                aktion={lernappZuweisen}
                verborgen={{ sprache, gruppe: gruppeId }}
                quellen={`/lern-app/${sprache === 'tr' ? 'tr' : 'de'}/quellen`}
                texte={{
                  andere: tl('zuweisen.andere'),
                  wahl: tl('zuweisen.lektionWahl'),
                  ganze: tl('zuweisen.ganze'),
                  faellig: tl('zuweisen.faellig'),
                  knopf: tl('zuweisen.knopf'),
                  ansehen: tl('zuweisen.ansehen'),
                  inhalt: tl('zuweisen.inhalt'),
                  quellen: tl('zuweisen.quellen'),
                  schliessen: tl('zuweisen.schliessen'),
                }}
              />
            ) : buch ? (
              <Einheitenplatten
                key={buch.kurs}
                id="einheiten"
                kurs={buch.kurs}
                name={kursName(buch.kurs)}
                zuletzt={tl('zuweisen.zuletzt')}
                stufen={stufen.map((stufe) => {
                  const inStufe = buch.einheiten.filter((e) => e.stufe === stufe);
                  return {
                    stufe: stufe.toUpperCase(),
                    anzahl: tl('zuweisen.einheiten', { anzahl: inStufe.length }),
                    offen: stufe === (zuletztHier?.stufe ?? stufen[0]),
                    einheiten: inStufe.map((e) => ({
                      schluessel: e.schluessel,
                      nr: String(buch.einheiten.indexOf(e) + 1),
                      thema: themaIn(e.thema) || e.schluessel,
                      lang: themaLang,
                      adresse: seitenZiel({ kurs: buch.kurs, einheit: e.schluessel }, 'lektionen'),
                      zuletzt: e === zuletztHier,
                    })),
                  };
                })}
              />
            ) : null}
          </div>
        ) : (
          <LeerHinweis text={tl('zuweisen.keineEinheiten')} />
        )}
      </Abschnitt>

      <Abschnitt id="zuweisungen" Icon={ClipboardList} titel={tl('zuweisungen.titel')} text={tl('zuweisungen.hinweis')}>
        {ok && BEI_ZUWEISUNGEN.has(ok) ? <div className="mb-5">{meldung}</div> : null}
        {stand.zuweisungen.length ? (
          <ul className="flex flex-col divide-y-2 divide-tinte">
            {stand.zuweisungen.map((z) => {
              const titel = zuweisungsTitel(z);
              return (
                <li key={z.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                  <div className="relative flex min-w-0 flex-1 flex-col gap-1 ps-9">
                    <span aria-hidden className="buchmarke" style={buchStil(z.kurs)} />
                    <span className="text-16 text-tinte-2">{kursName(z.kurs)}</span>
                    <span className="font-bold text-pretty">{titel}</span>
                    <span className="flex flex-wrap items-center gap-2 text-16 text-tinte-2">
                      <Pille ton={z.erledigt ? 'gruen' : 'sand'}>
                        {tl('zuweisungen.erledigt', { anzahl: z.erledigt, gesamt: mitEinwilligung })}
                      </Pille>
                      {z.faellig ? <span>{tl('zuweisungen.faellig', { datum: datumText(z.faellig, sprache) })}</span> : null}
                    </span>
                  </div>
                  <form action={lernappZuweisungEntfernen}>
                    <input type="hidden" name="sprache" value={sprache} />
                    <input type="hidden" name="gruppe" value={gruppeId} />
                    <input type="hidden" name="aufgabe" value={z.id} />
                    <button
                      type="submit"
                      aria-label={tl('zuweisungen.entfernenAria', { titel: `${kursName(z.kurs)}, ${titel}` })}
                      className={KNOPF_SEKUNDAER}
                    >
                      {tl('zuweisungen.entfernen')}
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-tinte-2">{tl('zuweisungen.leer')}</p>
        )}
      </Abschnitt>

      <Abschnitt id="abgaben" Icon={PenLine} titel={tl('abgaben.titel')} text={tl('abgaben.text')}>
        {abgaben.length ? (
          <ul className="flex flex-col divide-y-2 divide-tinte">
            {abgaben.map((a) => (
              <li key={a.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-bold">{a.name}</span>
                  <span className="text-16">
                    {kursName(a.kurs)} · {aufgabeAnzeige(a.aufgabe)}
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-16 text-tinte-2">
                    <Pille ton={a.zustand === 'offen' ? 'sand' : 'gruen'}>
                      {tl(a.zustand === 'offen' ? 'abgaben.offen' : 'abgaben.zurueckgegeben')}
                    </Pille>
                    <span>{tl('abgaben.gesendet', { datum: tag(a.eingereichtAm) })}</span>
                  </span>
                </div>
                <Link
                  href={seitenZiel({ abgabe: a.id }, 'korrektur')}
                  prefetch={false}
                  aria-label={tl('abgaben.oeffnenAria', { name: a.name })}
                  aria-current={abgabe?.id === a.id ? 'true' : undefined}
                  className={KNOPF_SEKUNDAER}
                >
                  {tl('abgaben.oeffnen')}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <LeerHinweis text={tl('abgaben.leer')} />
        )}
      </Abschnitt>

      {abgabe ? (
        <Abschnitt
          id="korrektur"
          Icon={MessageSquareText}
          titel={tl('korrektur.titel')}
          text={tl('korrektur.von', { name: abgabe.name, datum: tag(abgabe.eingereichtAm) })}
        >
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 rounded-md bg-sand p-4">
              <h3 className="text-18 font-bold">{tl('korrektur.aufgabe')}</h3>
              <p className="text-18">
                {kursName(abgabe.kurs)} · {aufgabeAnzeige(abgabe.aufgabe)}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-18 font-bold">{tl('korrektur.text')}</h3>
              <p
                lang={abgabe.aufgabe?.sprache}
                dir={abgabe.aufgabe ? richtung(abgabe.aufgabe.sprache) : 'auto'}
                className={`rounded-md border-2 border-linie bg-weiss p-4 text-18 whitespace-pre-wrap ${abgabe.aufgabe?.sprache === 'ar' ? 'font-arabic' : ''}`}
              >
                {abgabe.text}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-18 font-bold">{tl('korrektur.selbst')}</h3>
              {Object.keys(abgabe.selbst).length ? (
                stufenListe(abgabe.selbst)
              ) : (
                <p className="text-tinte-2">{tl('korrektur.selbstLeer')}</p>
              )}
            </div>
            {abgabe.korrigiertAm ? (
              <p className="flex flex-wrap items-center gap-2">
                <Pille ton="gruen">{tl('abgaben.zurueckgegeben')}</Pille>
                {tl('korrektur.bisher', { datum: tag(abgabe.korrigiertAm) })}
              </p>
            ) : null}
            <form action={lernappAbgabeZurueckgeben} className="flex flex-col gap-5 rounded-md bg-papier p-4 md:p-5">
              <input type="hidden" name="sprache" value={sprache} />
              <input type="hidden" name="gruppe" value={gruppeId} />
              <input type="hidden" name="abgabe" value={abgabe.id} />
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-2 font-bold">{tl('korrektur.pruefliste')}</legend>
                {KRITERIEN.map((k) => (
                  <fieldset key={k} className="flex flex-col gap-1">
                    <legend className="mb-1 font-bold">{tl(`korrektur.kriterium.${k}`)}</legend>
                    <div className="flex flex-wrap gap-x-5">
                      <label className="flex min-h-11 cursor-pointer items-center gap-3">
                        <input
                          type="radio"
                          name={`pruefliste.${k}`}
                          value=""
                          defaultChecked={abgabe.pruefliste[k] === undefined}
                          className="size-5 accent-gruen-700"
                        />
                        {tl('korrektur.keineAngabe')}
                      </label>
                      {STUFEN.map((st) => (
                        <label key={st} className="flex min-h-11 cursor-pointer items-center gap-3">
                          <input
                            type="radio"
                            name={`pruefliste.${k}`}
                            value={st}
                            defaultChecked={abgabe.pruefliste[k] === st}
                            className="size-5 accent-gruen-700"
                          />
                          {stufeText(st)}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </fieldset>
              <fieldset className="flex flex-col gap-1">
                <legend className="mb-2 font-bold">{tl('korrektur.einstufung')}</legend>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="radio" name="einstufung" value="" defaultChecked={!abgabe.einstufung} className="size-5 accent-gruen-700" />
                  {tl('korrektur.keineAngabe')}
                </label>
                {EINSTUFUNGEN.map((e) => (
                  <label key={e} className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name="einstufung"
                      value={e}
                      defaultChecked={abgabe.einstufung === e}
                      className="size-5 accent-gruen-700"
                    />
                    {tl(`korrektur.einstufungen.${e}`)}
                  </label>
                ))}
              </fieldset>
              {abgabe.kommentarErlaubt ? (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lernapp-kommentar" className="font-bold">
                    {tl('korrektur.kommentar')}
                  </label>
                  <textarea
                    id="lernapp-kommentar"
                    name="kommentar"
                    rows={6}
                    maxLength={KOMMENTAR_MAX_ZEICHEN}
                    defaultValue={abgabe.kommentar ?? ''}
                    aria-describedby="lernapp-kommentar-hilfe"
                    className="w-full rounded-md border-2 border-rand bg-weiss p-3 text-18"
                  />
                  <p id="lernapp-kommentar-hilfe" className="text-16 text-tinte-2">
                    {tl('korrektur.kommentarHilfe')}
                  </p>
                </div>
              ) : (
                <p id="lernapp-kommentar-kind" className="text-16 text-tinte-2">
                  {tl('korrektur.kommentarKind')}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                <button type="submit" className={KNOPF_PRIMAER}>
                  {tl(abgabe.korrigiertAm ? 'korrektur.aendern' : 'korrektur.zurueckgeben')}
                </button>
                <Link href={seitenZiel(undefined, 'abgaben')} prefetch={false} className={KNOPF_SEKUNDAER}>
                  {tl('korrektur.schliessen')}
                </Link>
              </div>
            </form>
          </div>
        </Abschnitt>
      ) : null}

      <div className="flex flex-col">
        <Klappteil
          id="gruppenziel"
          titel={tl('ziel.titel')}
          offen={ok === 'ziel'}
          stand={stand.einstellung.wochenzielXp ? tl('ziel.xp', { n: stand.einstellung.wochenzielXp }) : tl('ziel.keins')}
        >
          <p className="max-w-text text-pretty text-tinte-2">{tl('ziel.text')}</p>
          {stand.ziel ? (
            stand.ziel.zuWenige ? (
              <p className="text-tinte-2">{tl('ziel.zuWenige')}</p>
            ) : (
              <p className="flex flex-wrap items-center gap-2 font-bold tabular-nums">
                {tl('ziel.stand', { summe: stand.ziel.summe, ziel: stand.ziel.ziel })}
                {stand.ziel.erreicht ? <Pille ton="gruen">{tl('ziel.erreicht')}</Pille> : null}
              </p>
            )
          ) : null}
          <form action={lernappGruppenzielSetzen} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <input type="hidden" name="sprache" value={sprache} />
            <input type="hidden" name="gruppe" value={gruppeId} />
            <div className="flex max-w-80 flex-1 flex-col gap-1.5">
              <label htmlFor="lernapp-ziel" className="font-bold">
                {tl('ziel.wahl')}
              </label>
              <select id="lernapp-ziel" name="ziel" defaultValue={String(stand.einstellung.wochenzielXp ?? '')} className={FELD}>
                <option value="">{tl('ziel.keins')}</option>
                {WOCHENZIELE.map((n) => (
                  <option key={n} value={n}>
                    {tl('ziel.xp', { n })}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={KNOPF_SEKUNDAER}>
              {tl('ziel.speichern')}
            </button>
          </form>
        </Klappteil>

        {rangliste ? (
          <Klappteil
            id="bestenliste"
            titel={tl('bestenliste.titel')}
            offen={ok === 'bestenliste'}
            stand={tl(stand.einstellung.bestenliste ? 'bestenliste.an' : 'bestenliste.aus')}
          >
            <p className="max-w-text text-pretty text-tinte-2">{tl('bestenliste.text')}</p>
            <form action={lernappGruppenBestenlisteSetzen}>
              <input type="hidden" name="sprache" value={sprache} />
              <input type="hidden" name="gruppe" value={gruppeId} />
              <input type="hidden" name="an" value={stand.einstellung.bestenliste ? '0' : '1'} />
              <button type="submit" className={KNOPF_SEKUNDAER}>
                {tl(stand.einstellung.bestenliste ? 'bestenliste.ausschalten' : 'bestenliste.einschalten')}
              </button>
            </form>
          </Klappteil>
        ) : null}

        <Klappteil id="stand" titel={tl('stand.titel')} stand={wochenText(stand.woche.von, sprache)}>
          <p className="max-w-text text-pretty text-tinte-2">{tl('stand.text', { woche: wochenText(stand.woche.von, sprache) })}</p>
          {stand.zeilen.length ? (
            // Am Telefon steht jede Person über ihren vier Zahlen (Rollen ausdrücklich: `display` nimmt der Tabelle sonst die Semantik)
            <table role="table" className="w-full border-collapse text-start text-16 max-md:block">
              <caption className="sr-only">{tl('stand.tabelle')}</caption>
              <thead className="max-md:sr-only">
                <tr role="row" className="border-b-2 border-linie">
                  <th role="columnheader" scope="col" className="py-2 pe-4 text-start">
                    {tl('stand.name')}
                  </th>
                  {STANDSPALTEN.map((s) => (
                    <th key={s} role="columnheader" scope="col" className="py-2 pe-4 text-end last:pe-0">
                      {tl(`stand.${s}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="max-md:block">
                {stand.zeilen.map((z) => (
                  <tr
                    key={z.lernendeId}
                    role="row"
                    className="border-b border-linie max-md:grid max-md:grid-cols-[4.5rem_4.75rem_4rem_minmax(0,1fr)] max-md:items-baseline max-md:gap-x-3 max-md:gap-y-2 max-md:py-3"
                  >
                    <th
                      role="rowheader"
                      scope="row"
                      className={cn(
                        'text-start font-bold max-md:text-18 md:py-2 md:pe-4',
                        z.woche ? 'max-md:col-span-full' : 'max-md:col-span-2',
                      )}
                    >
                      {z.name}
                    </th>
                    {z.woche ? (
                      STANDSPALTEN.map((s) => (
                        <td
                          key={s}
                          role="cell"
                          data-wort={tl(`stand.${s}`)}
                          className="wochenzahl tabular-nums md:py-2 md:pe-4 md:text-end md:last:pe-0"
                        >
                          {s === 'erledigt' ? (z.erledigt ?? 0) : z.woche![s]}
                        </td>
                      ))
                    ) : (
                      <td role="cell" colSpan={STANDSPALTEN.length} className="text-end text-tinte-2 max-md:col-span-2 md:py-2">
                        {tl(z.konto ? 'stand.keineEinwilligung' : 'stand.keinKonto')}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <LeerHinweis text={tl('stand.leer')} />
          )}
        </Klappteil>
      </div>
    </MeinBereichRahmen>
  );
}
