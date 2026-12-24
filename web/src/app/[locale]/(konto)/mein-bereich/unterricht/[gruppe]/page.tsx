import { ArrowRight, BookMarked, CalendarDays, CalendarX, ClipboardCheck, Flag, History, UserRound, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { DatumsMarke, KNOPF_SEKUNDAER, Pille } from '@/components/mein-bereich/Bausteine';
import { holeHilfeband } from '@/components/mein-bereich/Hilfeband';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Schlussblatt } from '@/components/unterricht/Schlussblatt';
import { KNOPF_BLATT, Tagesblatt } from '@/components/unterricht/Tagesblatt';
import { Terminwochen } from '@/components/unterricht/Terminwochen';
import { Werkzeugwand, type Werkzeug } from '@/components/unterricht/Werkzeugwand';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { text, waehle } from '@/lib/i18n/inhalt';
import { klassen } from '@/lib/klassen';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText, wochentagKurz, wochentageText, zeitspanne } from '@/lib/lernen/ansicht';
import { fortschrittDerGruppe } from '@/lib/lernen/dienst';
import { SCHLUSS_TAGE } from '@/lib/lernen/stundenschluss';
import { tagPlus } from '@/lib/lernen/termine';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { terminAusfallSetzen } from '@/server/actions/lehrkraft';
import { gruppeFuerLeitung, standDerStunde, type TerminZeile } from '@/server/queries/mein-bereich/unterricht';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('gruppe') };
}

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Lehrkraft › Gruppe (AUFTRAG 3.5): oben das Tagesblatt der laufenden oder nächsten Stunde mit „Anwesenheit erfassen“ und den
 * Terminen, die noch warten; ist die Stunde gehalten, stehen dort die Zeilen ihres Abschlusses (`Schlussblatt`). Werkzeuge (Fortschritt nur Lehrkraft, Moderation und Kanäle nur mit Funktion `chat`), Termine als
 * Wochenband („Ausfallen lassen“ auf dem Blatt des Tages), letzte Termine, Lernende (Vorname + Initial, S-14) und Leitung.
 * Fremde Gruppe → 404 (kein Unterschied zu „gibt es nicht“).
 */
export default async function GruppeSeite({ params }: PageProps<'/[locale]/mein-bereich/unterricht/[gruppe]'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['lehrkraft']);
  const { gruppe: gruppeId } = await params;
  if (!UUID.test(gruppeId)) notFound();
  const jetzt = new Date();
  const heute = berlinerDatum(jetzt);
  const uhr = uhrzeitBerlin(jetzt);
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const [g, chatAn, lernappAn, t] = await Promise.all([
    gruppeFuerLeitung(gruppeId, kontext, heute),
    funktionAn('chat'),
    funktionAn('lernapp_gruppen'),
    getTranslations('unterricht'),
  ]);
  if (!g) notFound();
  const lehrt = g.rolle === 'lehrkraft';
  const mosaik = lehrt ? await fortschrittDerGruppe(g.id, g.kursart ?? 'elifbe', kontext) : null;
  const name = text(g.name, sprache);
  const tg = (s: string, w?: Record<string, string | number>) => t(`gruppe.${s}`, w);
  const tagText = (datum: string) => datumText(datum, sprache, 'tag');

  // Das Blatt: die Stunde von heute bleibt den ganzen Tag hängen (die Anwesenheit kommt oft danach), sonst die nächste
  const heutige = g.kommende.filter((x) => x.datum === heute && !x.ausgefallen);
  const stunde =
    heutige.find((x) => !x.ende || x.ende.slice(0, 5) > uhr) ?? heutige.at(-1) ?? g.kommende.find((x) => x.datum > heute && !x.ausgefallen);
  const istHeute = stunde?.datum === heute;
  const laeuft = Boolean(istHeute && stunde?.beginn && stunde.beginn.slice(0, 5) <= uhr && stunde.ende && uhr < stunde.ende.slice(0, 5));
  const abgemeldet = stunde ? g.lernende.filter((l) => l.fehltAm.includes(stunde.datum)) : [];
  const danach = g.kommende.find((x) => x.datum > heute && !x.ausgefallen);

  // Abschluss (nur Lehrkraft): die zuletzt gehaltene Stunde, bis am nächsten Unterrichtstag die neue dran ist
  const letzte = !lehrt
    ? undefined
    : heutige.length
      ? heutige.findLast((x) => x.erfasst > 0 || (x.ende ?? x.beginn ?? '').slice(0, 5) <= uhr)
      : g.vergangene.find((x) => !x.ausgefallen && x.datum > tagPlus(heute, -SCHLUSS_TAGE));
  const stand = letzte ? await standDerStunde(g.id, letzte.id, kontext, danach?.datum ?? null) : null;
  // An dem Tag war noch niemand in der Gruppe: nichts zu fragen, und es wartet auch keine Anwesenheit
  const schluss = stand?.gesamt ? stand : null;
  const schlussAmBlatt = Boolean(schluss && letzte?.id === stunde?.id);
  const wartend = [...heutige.toReversed(), ...g.vergangene].filter(
    (x) => !x.ausgefallen && !x.erfasst && x.id !== stunde?.id && !(stand && x.id === letzte?.id),
  );
  const anwesenheit = (termin: TerminZeile): Ziel => ({
    pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]',
    params: { gruppe: g.id, termin: termin.id },
  });

  const stufenListe = (termin: TerminZeile) =>
    termin.stufen.map((s) => {
      const titel = waehle(s.titel, sprache);
      return { id: s.id, titel: titel.text, lang: titel.rueckfall ? 'de' : undefined };
    });
  /** Im Lehrplan-Planer der Verwaltung eingeplant (ADR 0054); nur ansehen */
  const planung = (termin: TerminZeile) => (
    <>
      {termin.stufen.length ? (
        <div className="flex flex-col gap-1">
          <span className="text-16 text-tinte-2">{tg('geplant')}</span>
          <ul className="flex flex-col gap-1">
            {stufenListe(termin).map((s) => (
              <li key={s.id} lang={s.lang} className="flex gap-2.5 text-18 leading-snug font-bold text-pretty">
                <span aria-hidden className="mt-1.5 size-3 shrink-0 bg-salbei sternform" />
                {s.titel}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {termin.thema ? <p className="text-18 text-pretty text-tinte-2">{tg('thema', { thema: termin.thema })}</p> : null}
    </>
  );

  // Aufgabe geben: hängt am Blatt der nächsten Stunde, die Frist steht dort schon auf dem nächsten Unterricht
  const aufgabeGeben = (klasse: string) =>
    lehrt && lernappAn ? (
      <Link
        href={{ pathname: '/mein-bereich/unterricht/[gruppe]/lern-app', params: { gruppe: g.id }, hash: 'zuweisen' }}
        prefetch={false}
        aria-label={danach ? tg('aufgabeAria', { datum: tagText(danach.datum) }) : undefined}
        className={klasse}
      >
        <BookMarked aria-hidden className="size-5 shrink-0" />
        {tg('aufgabe')}
      </Link>
    ) : null;

  const pfad = { gruppe: g.id };
  const werkzeuge: Werkzeug[] = [
    // Lern-App der Gruppe (L7-02): nur mit dem Schalter `lernapp_gruppen`
    ...(lehrt && lernappAn
      ? [
          {
            schluessel: 'lernapp',
            ding: 'tafel',
            titel: tg('lernapp'),
            text: tg('lernappText'),
            ziel: { pathname: '/mein-bereich/unterricht/[gruppe]/lern-app', params: pfad },
          } satisfies Werkzeug,
        ]
      : []),
    ...(chatAn
      ? ([
          {
            schluessel: 'chatGruppe',
            ding: 'tee',
            titel: tg('chatGruppe'),
            text: tg('chatGruppeText'),
            ziel: { pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: g.id } },
          },
          {
            schluessel: 'chatEltern',
            ding: 'brief',
            titel: tg('chatEltern'),
            text: tg('chatElternText'),
            ziel: { pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: g.id }, query: { kanal: 'eltern' } },
          },
          {
            schluessel: 'moderation',
            ding: 'laterne',
            titel: tg('moderation'),
            text: tg('moderationText'),
            ziel: { pathname: '/mein-bereich/unterricht/[gruppe]/moderation', params: pfad },
            zusatz: g.offeneMeldungen ? t('gruppen.meldungen', { anzahl: g.offeneMeldungen }) : undefined,
          },
        ] satisfies Werkzeug[])
      : []),
  ];

  const zeiten = [wochentageText(g.wochentage, sprache), zeitspanne(g.uhrzeitVon, g.uhrzeitBis)].filter(Boolean).join(' · ');
  // Eine Meldung aus dem Chat betrifft ein Kind: Sie steht auf dem Tagesblatt und wartet nicht unten in einer Kachel
  const meldung =
    chatAn && g.offeneMeldungen ? (
      <div className="flex flex-col gap-2.5 py-3.5 not-last:border-b not-last:border-linie sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="flex items-center gap-2.5 text-18 font-bold">
          <Flag aria-hidden className="size-6 shrink-0 text-koralle" />
          {t('gruppen.meldungen', { anzahl: g.offeneMeldungen })}
        </p>
        <Link
          href={{ pathname: '/mein-bereich/unterricht/[gruppe]/moderation', params: pfad, hash: 'meldungen' }}
          prefetch={false}
          className={`${KNOPF_SEKUNDAER} max-sm:w-full`}
        >
          {t('moderation.ansehen')}
        </Link>
      </div>
    ) : null;
  const chatStand = chatAn ? tg(`chatModus.${g.chatModus}`, { von: g.chatVon, bis: g.chatBis }) : null;

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={name}
      sprachZiel={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: g.id } }}
      zwischen={[{ label: t('titel'), ziel: '/mein-bereich/unterricht' }]}
      kopf={
        <Tagesblatt
          id="stunde"
          band={await holeHilfeband(k, { pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: g.id } }, 'blatt')}
          ankunft="abschluss"
          zurueck={{ label: t('titel'), ziel: '/mein-bereich/unterricht' }}
          titel={name}
          untertitel={[zeiten, g.ort].filter(Boolean).join(' · ') || undefined}
          untertitelImmer
          neben={
            g.lernende.length ? (
              <p className="flex items-baseline gap-5">
                <span className="zeit text-anzeige-144 leading-[0.8] text-gold">{g.lernende.length}</span>
                <span className="font-display text-30 leading-none font-bold">{tg('lernendeTitel')}</span>
              </p>
            ) : null
          }
          blattTitel={laeuft ? tg('laeuft') : t(stunde && !istHeute ? 'heute.naechster' : 'heute.titel')}
          datum={stunde?.datum ?? heute}
          sprache={sprache}
          schluss={
            meldung || (schluss && letzte) ? (
              <>
                {meldung}
                {schluss && letzte ? (
                  <Schlussblatt
                    gruppe={g.id}
                    stunde={letzte}
                    stand={schluss}
                    mitAufgaben={lernappAn}
                    naechste={heutige.find((x) => (x.beginn ?? '') > (letzte.beginn ?? '')) ?? danach}
                    aufgabeBis={danach?.datum}
                    heute={heute}
                    sprache={sprache}
                    tagNennen={!schlussAmBlatt}
                    nonce={(await headers()).get('x-nonce') ?? undefined}
                  />
                ) : null}
              </>
            ) : null
          }
          fuss={
            wartend.length ? (
              <div className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <p className="flex items-center gap-2.5 text-18 font-bold">
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-pill bg-koralle text-16 text-weiss tabular-nums"
                  >
                    {wartend.length}
                  </span>
                  <span className="sr-only">{wartend.length} </span>
                  {tg('nichtErfasst')}
                </p>
                <ul className="flex flex-wrap gap-2 max-sm:flex-col">
                  {wartend.map((x, i) => (
                    <li key={x.id} className="flex">
                      <Link
                        href={anwesenheit(x)}
                        prefetch={false}
                        aria-label={`${t('heute.anwesenheit')}: ${tagText(x.datum)}`}
                        className={i === 0 && !istHeute && !schluss ? KNOPF_BLATT : `${KNOPF_SEKUNDAER} max-sm:w-full`}
                      >
                        <ClipboardCheck aria-hidden className="size-5 shrink-0" />
                        {i === 0 && !istHeute && !schluss ? t('heute.anwesenheit') : tagText(x.datum)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null
          }
        >
          {stunde ? (
            <div className="flex flex-col gap-4 max-md:pt-5">
              <p className="zeit text-36 leading-none md:text-48 gross:text-24">{zeitspanne(stunde.beginn, stunde.ende)}</p>
              {planung(stunde)}
              {abgemeldet.length ? (
                <p className="text-18 text-pretty">{tg('abgemeldet', { namen: abgemeldet.map((l) => l.name).join(', ') })}</p>
              ) : null}
              {istHeute && stunde.erfasst && !schlussAmBlatt ? (
                <p>
                  <Pille ton="gruen">{tg('erfasst', { anzahl: stunde.erfasst })}</Pille>
                </p>
              ) : null}
              {/*
                Leer entfällt die Zeile: Aufsicht vor dem Unterrichtstag, oder dieselben Wege stehen schon im Abschluss. Fragt der noch nach
                der Aufgabe, tritt der Knopf nur zurück, solange er zu sehen ist (`im-abschluss`): Ob er sich verabschiedet hat, weiß das Gerät.
              */}
              <div className={klassen('flex flex-wrap gap-3 empty:hidden', !istHeute && schluss && !schluss.aufgabe && 'im-abschluss')}>
                {istHeute && !schlussAmBlatt ? (
                  <Link
                    href={anwesenheit(stunde)}
                    prefetch={false}
                    aria-label={`${t(stunde.erfasst ? 'heute.korrigieren' : 'heute.anwesenheit')}: ${tagText(stunde.datum)}`}
                    className={stunde.erfasst ? `${KNOPF_SEKUNDAER} min-h-14` : KNOPF_BLATT}
                  >
                    <ClipboardCheck aria-hidden className="size-6 shrink-0" />
                    {t(stunde.erfasst ? 'heute.korrigieren' : 'heute.anwesenheit')}
                  </Link>
                ) : null}
                {schlussAmBlatt ? null : aufgabeGeben(`${KNOPF_SEKUNDAER} min-h-14 max-sm:flex-1`)}
              </div>
            </div>
          ) : (
            <p className="text-18 text-pretty text-tinte-2 max-md:pt-5">{tg('termineLeer')}</p>
          )}
        </Tagesblatt>
      }
    >
      {mosaik || werkzeuge.length ? (
        <Werkzeugwand
          titel={tg('werkzeuge')}
          fortschritt={
            mosaik
              ? {
                  titel: tg('fortschritt'),
                  text: tg('fortschrittText'),
                  ziel: { pathname: '/mein-bereich/unterricht/[gruppe]/fortschritt', params: pfad },
                  mosaik: { stufen: mosaik.stufen.map((s) => s.id), lernende: mosaik.lernende },
                }
              : undefined
          }
          werkzeuge={werkzeuge}
        />
      ) : null}

      <Abschnitt id="termine" Icon={CalendarDays} titel={tg('termineTitel')}>
        {g.kommende.length ? (
          <Terminwochen
            heute={heute}
            sprache={sprache}
            texte={{ ausgefallen: tg('ausgefallen'), schliessen: tg('schliessen') }}
            termine={g.kommende.map((x) => ({
              id: x.id,
              datum: x.datum,
              beginn: x.beginn?.slice(0, 5) ?? null,
              zeit: zeitspanne(x.beginn, x.ende),
              ausgefallen: x.ausgefallen,
              geplant: stufenListe(x),
              blatt: (
                <>
                  {x.ausgefallen ? (
                    <p>
                      <Pille ton="warnung">{tg('ausgefallen')}</Pille>
                    </p>
                  ) : null}
                  {planung(x)}
                  <div className="mt-2 flex flex-col gap-2">
                    {x.datum === heute ? (
                      <Link
                        href={anwesenheit(x)}
                        prefetch={false}
                        aria-label={tg('anwesenheitAria', { datum: tagText(x.datum) })}
                        className={KNOPF_SEKUNDAER}
                      >
                        <ClipboardCheck aria-hidden className="size-5" />
                        {tg('anwesenheit')}
                      </Link>
                    ) : null}
                    {x.id === danach?.id ? aufgabeGeben(KNOPF_SEKUNDAER) : null}
                    <form action={terminAusfallSetzen} className="flex">
                      <input type="hidden" name="terminId" value={x.id} />
                      <input type="hidden" name="ausgefallen" value={x.ausgefallen ? '0' : '1'} />
                      <button
                        type="submit"
                        aria-label={tg(x.ausgefallen ? 'findetStattAria' : 'ausfallAria', { datum: tagText(x.datum) })}
                        className={`${KNOPF_SEKUNDAER} flex-1`}
                      >
                        {x.ausgefallen ? <CalendarDays aria-hidden className="size-5" /> : <CalendarX aria-hidden className="size-5" />}
                        {tg(x.ausgefallen ? 'findetStatt' : 'ausfall')}
                      </button>
                    </form>
                  </div>
                </>
              ),
            }))}
          />
        ) : (
          <p className="text-tinte-2">{tg('termineLeer')}</p>
        )}
      </Abschnitt>

      {g.vergangene.length ? (
        <Abschnitt id="vergangen" Icon={History} titel={tg('vergangeneTitel')}>
          <ul className="flex flex-col divide-y-2 divide-tinte border-b-2 border-tinte">
            {g.vergangene.map((x) => (
              <li key={x.id} className="group relative flex items-center gap-4 py-3">
                <DatumsMarke tag={wochentagKurz(x.datum, sprache)} datum={x.datum.slice(8, 10)} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={anwesenheit(x)}
                    prefetch={false}
                    aria-label={tg('anwesenheitAria', { datum: tagText(x.datum) })}
                    className="text-20 leading-tight font-bold text-tinte no-underline after:absolute after:inset-0 hover:text-tinte hover:underline"
                  >
                    {tagText(x.datum)}
                  </Link>
                  <span className="flex flex-wrap items-center gap-2 text-16 text-tinte-2 tabular-nums">
                    {zeitspanne(x.beginn, x.ende)}
                    {x.ausgefallen ? <Pille ton="warnung">{tg('ausgefallen')}</Pille> : null}
                    {x.erfasst ? (
                      <Pille ton="gruen">{tg('erfasst', { anzahl: x.erfasst })}</Pille>
                    ) : x.ausgefallen ? null : (
                      <Pille>{tg('nichtErfasst')}</Pille>
                    )}
                  </span>
                  {x.thema || x.stufen.length ? (
                    <span className="text-16 text-pretty text-tinte-2">
                      {x.thema ? tg('thema', { thema: x.thema }) : null}
                      {x.thema && x.stufen.length ? ' · ' : null}
                      {stufenListe(x).map((s, i) => (
                        <span key={s.id} lang={s.lang}>
                          {i ? ', ' : ''}
                          {s.titel}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1"
                />
              </li>
            ))}
          </ul>
        </Abschnitt>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Abschnitt id="lernende" Icon={UserRound} titel={tg('lernendeTitel')}>
            {g.lernende.length ? (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-8 gross:grid-cols-1">
                {g.lernende.map((l) => (
                  <li key={l.id} className="flex min-w-0 items-center gap-2.5 sm:gap-4">
                    <Sternmarke name={l.name} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-18 leading-tight font-bold sm:text-20">{l.name}</span>
                      {l.fehltAm.length ? (
                        <span className="text-16 text-tinte-2">
                          {tg('fehltAm', { daten: l.fehltAm.map((d) => datumText(d, sprache)).join(', ') })}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-tinte-2">{tg('lernendeLeer')}</p>
            )}
          </Abschnitt>
        </div>
        <div className="min-w-0 xl:col-span-2">
          <Abschnitt id="leitung" Icon={Users} titel={tg('leitungTitel')}>
            <ul className="flex flex-col gap-4">
              {g.leitung.map((l, i) => (
                <li key={`${l.name}-${i}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-20">
                  <Sternmarke name={l.name} />
                  <span className="font-bold">{l.ich ? `${l.name} (${tg('ich')})` : l.name}</span>
                  <Pille>{t(`rolle.${l.rolle}`)}</Pille>
                </li>
              ))}
            </ul>
            {chatStand ? <p className="mt-5 border-t border-linie pt-4 text-18 text-tinte-2">{chatStand}</p> : null}
          </Abschnitt>
        </div>
      </div>
    </MeinBereichRahmen>
  );
}
