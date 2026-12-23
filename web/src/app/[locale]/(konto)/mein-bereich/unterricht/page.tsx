import { ArrowRight, ArrowUpRight, ClipboardCheck, MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { LeerHinweis, Pille } from '@/components/mein-bereich/Bausteine';
import { FliesenZeile } from '@/components/mein-bereich/FliesenZeile';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Wochenband } from '@/components/mein-bereich/Wochenband';
import { Tagesblatt } from '@/components/unterricht/Tagesblatt';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText, localeFuer, wochenFenster, wochentageText, zeitspanne } from '@/lib/lernen/ansicht';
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
  const [t, tm, termine, gruppen] = await Promise.all([
    getTranslations('unterricht'),
    getTranslations('meinBereich'),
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

  const naechster = spaeter.find((x) => !x.ausgefallen);

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={t('titel')}
      sprachZiel="/mein-bereich/unterricht"
      kopf={
        <Tagesblatt
          kennung={tm('kennung')}
          titel={t('titel')}
          untertitel={t('untertitel')}
          heuteTitel={t('heute.titel')}
          datum={heute}
          tag={Number(heute.slice(8, 10))}
          wochentag={teil({ weekday: 'long' })}
          monat={teil({ month: 'long', year: 'numeric' })}
          hijri={hijriText(heute, sprache)}
        >
          {heuteTermine.length ? (
            <ul className="divide-y-2 divide-tinte">
              {heuteTermine.map((termin) => {
                const gruppe = name.get(termin.gruppeId) ?? termin.gruppe;
                const zeit = zeitspanne(termin.beginn, termin.ende);
                const anzahl = erfasst.get(termin.id) ?? 0;
                return (
                  <li key={termin.id} className="flex flex-col gap-2 py-5">
                    {zeit ? <p className="zeit text-48 leading-none">{zeit}</p> : null}
                    <p className="font-display text-24 leading-tight font-bold text-balance">{gruppe}</p>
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
                    <Link
                      href={{
                        pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]',
                        params: { gruppe: termin.gruppeId, termin: termin.id },
                      }}
                      prefetch={false}
                      aria-label={t(anzahl ? 'heute.korrigierenAria' : 'heute.anwesenheitAria', { gruppe, zeit })}
                      className="mt-2 inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-gruen-950 px-6 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
                    >
                      <ClipboardCheck aria-hidden className="size-6" />
                      {t(anzahl ? 'heute.korrigieren' : 'heute.anwesenheit')}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <>
              <p className="py-5 font-display text-24 leading-tight font-bold text-balance md:text-30">{t('heute.leer')}</p>
              {naechster ? (
                <Link
                  href={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: naechster.gruppeId } }}
                  prefetch={false}
                  className="group flex items-center justify-between gap-4 border-t-2 border-tinte pt-5 text-tinte no-underline hover:text-tinte"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="text-18 font-bold text-tinte-2">{t('heute.naechster')}</span>
                    <span className="mt-1 font-display text-24 leading-tight font-bold">
                      {datumText(naechster.datum, sprache, 'tag')},{' '}
                      <span className="whitespace-nowrap">{zeitspanne(naechster.beginn, naechster.ende)}</span>
                    </span>
                    <span className="text-18 text-tinte-2">{name.get(naechster.gruppeId) ?? naechster.gruppe}</span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-8 shrink-0 transition-transform duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </Link>
              ) : null}
            </>
          )}
        </Tagesblatt>
      }
    >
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
