import { ArrowUpRight, ClipboardCheck, MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { LeerHinweis, Pille } from '@/components/mein-bereich/Bausteine';
import { FliesenZeile } from '@/components/mein-bereich/FliesenZeile';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Wochenband } from '@/components/mein-bereich/Wochenband';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { localeFuer, wochenFenster, wochentageText, zeitspanne } from '@/lib/lernen/ansicht';
import { termineDerLeitung } from '@/lib/lernen/dienst';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { erfassteAnwesenheiten, gruppenDerLeitung } from '@/server/queries/mein-bereich/unterricht';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('uebersicht') };
}

/**
 * Lehrkraft › Unterricht (AUFTRAG 3.5): „Heute“ mit dem Weg zur Anwesenheit (ein Bildschirm, B-23), die nächsten Tage
 * und die eigenen Gruppen. Nur Konten der Kontoart Lehrkraft mit zweitem Faktor (`verlangeMeinBereich`); Gruppen und
 * Termine nur aus der eigenen Leitung (ADR 0026). Funktion `lernplattform` aus → 404.
 */
export default async function UnterrichtSeite() {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['lehrkraft']);
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const heute = berlinerDatum(new Date());
  const { von, bis } = wochenFenster(heute);
  const [t, termine, gruppen] = await Promise.all([
    getTranslations('unterricht'),
    termineDerLeitung(kontext, von, bis),
    gruppenDerLeitung(kontext, heute),
  ]);
  const heuteTermine = termine.filter((x) => x.datum === heute);
  const spaeter = termine.filter((x) => x.datum > heute);
  const erfasst = await erfassteAnwesenheiten(heuteTermine.map((x) => x.id));
  const name = new Map(gruppen.map((g) => [g.id, text(g.name, sprache)]));
  const ort = new Map(gruppen.map((g) => [g.id, g.ort]));
  const teil = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(localeFuer(sprache), { ...o, timeZone: 'UTC' }).format(new Date(`${heute}T12:00:00Z`));

  return (
    <MeinBereichRahmen konto={k} aktuell="unterricht" titel={t('titel')} untertitel={t('untertitel')} sprachZiel="/mein-bereich/unterricht">
      <section id="heute" aria-labelledby="heute-titel" className="grid scroll-mt-6 gap-1.5 menu:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div className="relative isolate flex min-h-56 flex-col justify-between gap-6 overflow-clip bg-gruen-950 p-5 text-weiss md:p-7">
          <Gitter
            art="acht"
            groesse={140}
            winkel={67.5}
            strich={1.6}
            className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
          />
          <h2 id="heute-titel" className="text-30 font-bold text-weiss">
            {t('heute.titel')}
          </h2>
          <time dateTime={heute} className="flex items-end gap-4">
            <span className="zeit text-ziffer leading-[0.8] text-gold">{Number(heute.slice(8, 10))}</span>
            <span className="flex flex-col font-display text-24 leading-tight font-bold">
              {teil({ weekday: 'long' })}
              <span className="font-text text-18 font-normal text-gruen-100">{teil({ month: 'long', year: 'numeric' })}</span>
              <span className="font-text text-18 font-normal text-gruen-100">{hijriText(heute, sprache)}</span>
            </span>
          </time>
        </div>
        {heuteTermine.length ? (
          <ul className="grid gap-1.5">
            {heuteTermine.map((termin) => {
              const gruppe = name.get(termin.gruppeId) ?? termin.gruppe;
              const zeit = zeitspanne(termin.beginn, termin.ende);
              const anzahl = erfasst.get(termin.id) ?? 0;
              return (
                <li key={termin.id} className="flex flex-col justify-between gap-6 bg-gold p-5 text-tinte md:p-7">
                  <div className="flex min-w-0 flex-col gap-2">
                    {zeit ? <p className="zeit text-display-2 leading-none">{zeit}</p> : null}
                    <p className="text-24 leading-tight font-bold text-balance">{gruppe}</p>
                    <p className="flex flex-wrap items-center gap-2 text-18">
                      {ort.get(termin.gruppeId) ? (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin aria-hidden className="size-5" />
                          {ort.get(termin.gruppeId)}
                        </span>
                      ) : null}
                      {termin.ausgefallen ? <Pille ton="warnung">{t('heute.ausgefallen')}</Pille> : null}
                      {anzahl ? <Pille ton="gruen">{t('heute.erfasst', { anzahl })}</Pille> : null}
                    </p>
                  </div>
                  <Link
                    href={{
                      pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]',
                      params: { gruppe: termin.gruppeId, termin: termin.id },
                    }}
                    prefetch={false}
                    aria-label={t(anzahl ? 'heute.korrigierenAria' : 'heute.anwesenheitAria', { gruppe, zeit })}
                    className="inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-tinte px-6 text-20 font-bold text-weiss no-underline outline-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
                  >
                    <ClipboardCheck aria-hidden className="size-6" />
                    {t(anzahl ? 'heute.korrigieren' : 'heute.anwesenheit')}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-center bg-gruen-100 p-5 md:p-7">
            <p className="max-w-text font-display text-30 leading-tight font-bold text-balance md:text-36">{t('heute.leer')}</p>
          </div>
        )}
      </section>

      <section aria-labelledby="woche-titel" className="flex flex-col gap-6">
        <h2 id="woche-titel" className="text-display-2 font-bold">
          {t('woche.titel')}
        </h2>
        {spaeter.length ? (
          <Wochenband
            heute={heute}
            sprache={sprache}
            ausfall={t('heute.ausgefallen')}
            termine={spaeter.map((x) => ({
              id: x.id,
              gruppeId: x.gruppeId,
              gruppe: name.get(x.gruppeId) ?? x.gruppe,
              datum: x.datum,
              zeit: zeitspanne(x.beginn, x.ende),
              ausgefallen: x.ausgefallen,
            }))}
          />
        ) : (
          <p className="text-20 text-tinte-2">{t('woche.leer')}</p>
        )}
      </section>

      <section aria-labelledby="gruppen-titel" className="flex flex-col gap-6">
        <h2 id="gruppen-titel" className="text-display-2 font-bold">
          {t('gruppen.titel')}
        </h2>
        {gruppen.length ? (
          <ul className="border-b-2 border-tinte">
            {gruppen.map((g) => (
              <li key={g.id}>
                <FliesenZeile kennung={g.id}>
                  <div className="flex items-start justify-between gap-4">
                    {/* Name = sichtbarer Text mit Zusatz für Screenreader (WCAG 2.5.3: sichtbare Beschriftung im Namen) */}
                    <Link
                      href={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: g.id } }}
                      prefetch={false}
                      className="font-display text-30 leading-tight font-bold text-balance text-tinte no-underline decoration-gold decoration-3 underline-offset-6 group-hover:underline after:absolute after:inset-0 hover:text-tinte md:text-36"
                    >
                      <span className="sr-only">{t('gruppen.oeffnen')}: </span>
                      {text(g.name, sprache)}
                    </Link>
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-pill border-2 border-tinte motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45 max-sm:hidden"
                    >
                      <ArrowUpRight className="size-5" />
                    </span>
                  </div>
                  <p className="text-20 text-tinte-2">
                    {[wochentageText(g.wochentage, sprache), zeitspanne(g.uhrzeitVon, g.uhrzeitBis)].filter(Boolean).join(' · ')}
                  </p>
                  <p className="flex flex-wrap gap-2">
                    <Pille ton="gruen">{t(`rolle.${g.rolle}`)}</Pille>
                    <Pille>{t('gruppen.lernende', { anzahl: g.lernende })}</Pille>
                    {g.offeneMeldungen ? <Pille ton="warnung">{t('gruppen.meldungen', { anzahl: g.offeneMeldungen })}</Pille> : null}
                  </p>
                </FliesenZeile>
              </li>
            ))}
          </ul>
        ) : (
          <LeerHinweis text={t('gruppen.leer')} rahmen />
        )}
      </section>
    </MeinBereichRahmen>
  );
}
