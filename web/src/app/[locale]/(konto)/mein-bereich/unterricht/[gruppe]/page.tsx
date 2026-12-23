import {
  CalendarDays,
  ClipboardCheck,
  History,
  Languages,
  type LucideIcon,
  MessagesSquare,
  ShieldCheck,
  TrendingUp,
  UserRound,
  Users,
} from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { DatumsMarke, KNOPF_LEISE, KNOPF_SEKUNDAER, Pille, ZurueckLink } from '@/components/mein-bereich/Bausteine';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Platte } from '@/components/mein-bereich/Platte';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text, waehle } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText, wochentagKurz, wochentageText, zeitspanne } from '@/lib/lernen/ansicht';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { terminAusfallSetzen } from '@/server/actions/lehrkraft';
import { gruppeFuerLeitung, type TerminZeile } from '@/server/queries/mein-bereich/unterricht';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('gruppe') };
}

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Lehrkraft › Gruppe (AUFTRAG 3.5): Kopf mit Zeiten und Chat-Stand, Werkzeuge (Fortschritt nur Lehrkraft, Moderation und
 * Kanäle nur mit Funktion `chat`), nächste Termine mit „ausfallen lassen“, letzte Termine, Lernende (Vorname + Initial,
 * S-14) und Leitung. Fremde Gruppe → 404 (kein Unterschied zu „gibt es nicht“).
 */
export default async function GruppeSeite({ params }: PageProps<'/[locale]/mein-bereich/unterricht/[gruppe]'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['lehrkraft']);
  const { gruppe: gruppeId } = await params;
  if (!UUID.test(gruppeId)) notFound();
  const heute = berlinerDatum(new Date());
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const [g, chatAn, lernappAn, t] = await Promise.all([
    gruppeFuerLeitung(gruppeId, kontext, heute),
    funktionAn('chat'),
    funktionAn('lernapp_gruppen'),
    getTranslations('unterricht'),
  ]);
  if (!g) notFound();
  const name = text(g.name, sprache);
  const tg = (s: string, w?: Record<string, string | number>) => t(`gruppe.${s}`, w);

  const werkzeuge: { schluessel: string; Icon: LucideIcon; titel: string; text: string; ziel: Ziel; zusatz?: string }[] = [
    ...(g.rolle === 'lehrkraft'
      ? [
          {
            schluessel: 'fortschritt',
            Icon: TrendingUp,
            titel: tg('fortschritt'),
            text: tg('fortschrittText'),
            ziel: { pathname: '/mein-bereich/unterricht/[gruppe]/fortschritt', params: { gruppe: g.id } } as Ziel,
          },
          // Lern-App der Gruppe (L7-02): nur mit dem Schalter `lernapp_gruppen`
          ...(lernappAn
            ? [
                {
                  schluessel: 'lernapp',
                  Icon: Languages,
                  titel: tg('lernapp'),
                  text: tg('lernappText'),
                  ziel: { pathname: '/mein-bereich/unterricht/[gruppe]/lern-app', params: { gruppe: g.id } } as Ziel,
                },
              ]
            : []),
        ]
      : []),
    ...(chatAn
      ? [
          {
            schluessel: 'moderation',
            Icon: ShieldCheck,
            titel: tg('moderation'),
            text: tg('moderationText'),
            ziel: { pathname: '/mein-bereich/unterricht/[gruppe]/moderation', params: { gruppe: g.id } } as Ziel,
            zusatz: g.offeneMeldungen ? t('gruppen.meldungen', { anzahl: g.offeneMeldungen }) : undefined,
          },
          {
            schluessel: 'chatGruppe',
            Icon: MessagesSquare,
            titel: tg('chatGruppe'),
            text: tg('chatGruppeText'),
            ziel: { pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: g.id } } as Ziel,
          },
          {
            schluessel: 'chatEltern',
            Icon: Users,
            titel: tg('chatEltern'),
            text: tg('chatElternText'),
            ziel: { pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: g.id }, query: { kanal: 'eltern' } } as Ziel,
          },
        ]
      : []),
  ];

  const anwesenheitsLink = (termin: TerminZeile) => (
    <Link
      href={{ pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]', params: { gruppe: g.id, termin: termin.id } }}
      prefetch={false}
      aria-label={tg('anwesenheitAria', { datum: datumText(termin.datum, sprache, 'tag') })}
      className={KNOPF_SEKUNDAER}
    >
      <ClipboardCheck aria-hidden className="size-5" />
      {tg('anwesenheit')}
    </Link>
  );

  const terminZeile = (termin: TerminZeile, vergangen: boolean) => (
    <li key={termin.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <DatumsMarke tag={wochentagKurz(termin.datum, sprache)} datum={termin.datum.slice(8, 10)} hervor={termin.datum === heute} />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-20 leading-tight font-bold">{datumText(termin.datum, sprache, 'tag')}</span>
          <span className="flex flex-wrap items-center gap-2 text-16 text-tinte-2 tabular-nums">
            {zeitspanne(termin.beginn, termin.ende)}
            {termin.ausgefallen ? <Pille ton="warnung">{tg('ausgefallen')}</Pille> : null}
            {termin.datum <= heute ? (
              termin.erfasst ? (
                <Pille ton="gruen">{tg('erfasst', { anzahl: termin.erfasst })}</Pille>
              ) : (
                <Pille>{tg('nichtErfasst')}</Pille>
              )
            ) : null}
          </span>
          {/* Im Lehrplan-Planer der Verwaltung eingeplant (ADR 0054); nur ansehen */}
          {termin.stufen.length ? (
            <div className="flex flex-wrap items-center gap-2 text-16">
              <span className="text-tinte-2">{tg('geplant')}</span>
              <ul className="flex flex-wrap gap-2">
                {termin.stufen.map((s) => {
                  const titel = waehle(s.titel, sprache);
                  return (
                    <li key={s.id} className="flex min-w-0">
                      <Pille ton="info" className="text-pretty whitespace-normal">
                        <span lang={titel.rueckfall ? 'de' : undefined}>{titel.text}</span>
                      </Pille>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {termin.thema ? <p className="text-16 text-pretty text-tinte-2">{tg('thema', { thema: termin.thema })}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {termin.datum <= heute ? anwesenheitsLink(termin) : null}
        {!vergangen ? (
          <form action={terminAusfallSetzen}>
            <input type="hidden" name="terminId" value={termin.id} />
            <input type="hidden" name="ausgefallen" value={termin.ausgefallen ? '0' : '1'} />
            <button
              type="submit"
              aria-label={tg(termin.ausgefallen ? 'findetStattAria' : 'ausfallAria', { datum: datumText(termin.datum, sprache, 'tag') })}
              className={KNOPF_LEISE}
            >
              {tg(termin.ausgefallen ? 'findetStatt' : 'ausfall')}
            </button>
          </form>
        ) : null}
      </div>
    </li>
  );

  const zeiten = [wochentageText(g.wochentage, sprache), zeitspanne(g.uhrzeitVon, g.uhrzeitBis)].filter(Boolean).join(' · ');

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={name}
      untertitel={[zeiten, g.ort].filter(Boolean).join(' · ') || undefined}
      sprachZiel={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: g.id } }}
      zwischen={[{ label: t('titel'), ziel: '/mein-bereich/unterricht' }]}
    >
      <ZurueckLink ziel="/mein-bereich/unterricht" text={tg('zurueck')} />
      {/* Kopfwand: die Fliese der Gruppe (dieselbe wie in der Übersicht) und die Zahl der Lernenden */}
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-1.5">
        <div className="min-h-44 overflow-clip md:min-h-60">
          <Fliese kennung={g.id} className="size-full object-cover" />
        </div>
        <div className="flex flex-col justify-between gap-6 bg-gruen-950 p-5 text-weiss md:p-7">
          <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="zeit text-ziffer leading-[0.8] text-gold">{g.lernende.length}</span>
            <span className="font-display text-24 leading-none font-bold">{tg('lernendeTitel')}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Pille ton="gruen">{t(`rolle.${g.rolle}`)}</Pille>
            {chatAn ? (
              <Pille ton={g.chatModus === 'offen' ? 'info' : 'sand'} className="whitespace-normal">
                {tg(`chatModus.${g.chatModus}`, { von: g.chatVon, bis: g.chatBis })}
              </Pille>
            ) : null}
          </div>
        </div>
      </div>

      {werkzeuge.length ? (
        <section aria-labelledby="werkzeuge-titel">
          <h2 id="werkzeuge-titel" className="sr-only">
            {tg('werkzeuge')}
          </h2>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {werkzeuge.map((w, i) => (
              <Platte
                key={w.schluessel}
                nr={i}
                Icon={w.Icon}
                titel={w.titel}
                text={w.text}
                ziel={w.ziel}
                zusatz={w.zusatz}
                breit={i === 0 && werkzeuge.length % 2 === 1}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <Abschnitt id="termine" Icon={CalendarDays} titel={tg('termineTitel')}>
        {g.kommende.length ? (
          <ul className="flex flex-col divide-y-2 divide-tinte">{g.kommende.map((x) => terminZeile(x, false))}</ul>
        ) : (
          <p className="text-tinte-2">{tg('termineLeer')}</p>
        )}
      </Abschnitt>

      {g.vergangene.length ? (
        <Abschnitt id="vergangen" Icon={History} titel={tg('vergangeneTitel')}>
          <ul className="flex flex-col divide-y-2 divide-tinte">{g.vergangene.map((x) => terminZeile(x, true))}</ul>
        </Abschnitt>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Abschnitt id="lernende" Icon={UserRound} titel={tg('lernendeTitel')}>
            {g.lernende.length ? (
              <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {g.lernende.map((l) => (
                  <li key={l.id} className="flex items-center gap-4">
                    <Sternmarke name={l.name} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-20 font-bold">{l.name}</span>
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
          </Abschnitt>
        </div>
      </div>
    </MeinBereichRahmen>
  );
}
