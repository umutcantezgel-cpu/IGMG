import { ArrowRight, ClipboardCheck, MapPin, UserMinus } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { LeerHinweis, Pille } from '@/components/mein-bereich/Bausteine';
import { FliesenZeile } from '@/components/mein-bereich/FliesenZeile';
import { holeHilfeband } from '@/components/mein-bereich/Hilfeband';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Wochenband } from '@/components/mein-bereich/Wochenband';
import { KNOPF_BLATT, Tagesblatt } from '@/components/unterricht/Tagesblatt';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText, wochenFenster, wochentageText, zeitspanne } from '@/lib/lernen/ansicht';
import { termineDerLeitung } from '@/lib/lernen/dienst';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { cn } from '@/lib/utils';
import { abgemeldeteJeTermin, erfassteAnwesenheiten, gruppenDerLeitung } from '@/server/queries/mein-bereich/unterricht';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('uebersicht') };
}

/**
 * Lehrkraft › Unterricht (AUFTRAG 3.5): „Heute“ mit dem Weg zur Anwesenheit (ein Bildschirm, B-23), die nächsten Tage
 * und die eigenen Gruppen. Wen die Eltern abgemeldet haben, steht gleich beim Termin; offene Meldungen hängen unter der
 * Perforation des Blatts. Nur Konten der Kontoart Lehrkraft mit zweitem Faktor (`verlangeMeinBereich`); Gruppen und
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
  const [t, tm, termine, gruppen, abgemeldete] = await Promise.all([
    getTranslations('unterricht'),
    getTranslations('meinBereich'),
    termineDerLeitung(kontext, von, bis),
    gruppenDerLeitung(kontext, heute),
    abgemeldeteJeTermin(kontext, heute, bis),
  ]);
  const heuteTermine = termine.filter((x) => x.datum === heute);
  const spaeter = termine.filter((x) => x.datum > heute);
  const erfasst = await erfassteAnwesenheiten(heuteTermine.map((x) => x.id));
  const name = new Map(gruppen.map((g) => [g.id, text(g.name, sprache)]));
  const ort = new Map(gruppen.map((g) => [g.id, g.ort]));
  const naechster = spaeter.find((x) => !x.ausgefallen);
  const mitMeldungen = gruppen.filter((g) => g.offeneMeldungen);
  /** „Abgemeldet: Ali K., Zeynep B.“ – Vorname und Initial bleiben beim Umbruch zusammen */
  const abgemeldet = (terminId: string) => {
    const namen = abgemeldete.get(terminId);
    return namen ? t('gruppe.abgemeldet', { namen: namen.map((n) => n.replaceAll(' ', '\u00a0')).join(', ') }) : null;
  };

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={t('titel')}
      sprachZiel="/mein-bereich/unterricht"
      kopf={
        <Tagesblatt
          id="heute"
          band={await holeHilfeband(k, '/mein-bereich/unterricht', 'blatt')}
          zurueck={{ label: tm('kennung'), ziel: '/mein-bereich' }}
          titel={t('titel')}
          untertitel={t('untertitel')}
          blattTitel={t('heute.titel')}
          datum={heute}
          sprache={sprache}
          fuss={
            mitMeldungen.length ? (
              <ul className="divide-y divide-linie">
                {mitMeldungen.map((g) => (
                  <li key={g.id}>
                    <Link
                      href={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: g.id } }}
                      prefetch={false}
                      className="group flex min-h-14 items-center gap-3 py-3 text-18 leading-snug text-tinte no-underline hover:text-tinte"
                    >
                      <span aria-hidden className="size-4 shrink-0 bg-koralle sternform" />
                      <span className="min-w-0 flex-1">
                        <span className="font-bold underline decoration-minze decoration-2 underline-offset-6 group-hover:decoration-current">
                          {t('gruppen.meldungen', { anzahl: g.offeneMeldungen })}
                        </span>
                        <span className="sr-only">: </span>
                        <span className="block text-tinte-2">{text(g.name, sprache)}</span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="size-6 shrink-0 transition-transform duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null
          }
        >
          {heuteTermine.length ? (
            <ul className="divide-y-2 divide-tinte">
              {heuteTermine.map((termin) => {
                const gruppe = name.get(termin.gruppeId) ?? termin.gruppe;
                const zeit = zeitspanne(termin.beginn, termin.ende);
                const anzahl = erfasst.get(termin.id) ?? 0;
                const fehlen = abgemeldet(termin.id);
                return (
                  <li key={termin.id} className="flex flex-col gap-2 py-5">
                    {zeit ? <p className="zeit text-48 leading-none gross:text-24">{zeit}</p> : null}
                    <p className="font-display text-24 leading-tight font-bold text-balance">{gruppe}</p>
                    {fehlen ? (
                      <p className="flex gap-1.5 text-18 leading-snug font-bold">
                        <UserMinus aria-hidden className="mt-0.5 size-5 shrink-0" />
                        <span className="min-w-0 wrap-break-word">{fehlen}</span>
                      </p>
                    ) : null}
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
                      className={cn(KNOPF_BLATT, 'mt-2')}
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
                    {abgemeldet(naechster.id) ? <span className="mt-1 text-18 font-bold">{abgemeldet(naechster.id)}</span> : null}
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
              abgemeldet: abgemeldet(x.id),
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
                      className="font-display text-24 leading-tight font-bold text-balance hyphens-auto text-tinte no-underline decoration-gold decoration-3 underline-offset-6 group-hover:underline after:absolute after:inset-0 hover:text-tinte sm:text-30 md:text-36"
                    >
                      <span className="sr-only">{t('gruppen.oeffnen')}: </span>
                      {text(g.name, sprache)}
                    </Link>
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-pill border-2 border-tinte motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 max-sm:hidden"
                    >
                      <ArrowRight className="size-5" />
                    </span>
                  </div>
                  <p className="text-18 text-tinte-2 md:text-20">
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
