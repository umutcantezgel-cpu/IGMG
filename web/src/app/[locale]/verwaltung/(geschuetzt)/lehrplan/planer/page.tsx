import { ArrowLeft, ArrowRight, Users } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { stufenGlasur } from '@/components/verwaltung/lernen/planerfliesen';
import { LehrplanPlaner, type PlanerStufe, type PlanerTerminAnsicht } from '@/components/verwaltung/lernen/LehrplanPlaner';
import {
  ansichtAktiv,
  ansichtInaktiv,
  ansichtLink,
  karte,
  pilleGut,
  pilleNeutral,
  pilleWarnung,
} from '@/components/verwaltung/lernen/stil';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumText, zeitspanne } from '@/lib/lernen/ansicht';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { planSpeichern } from '@/server/actions/lehrplan-planer';
import { ladePlan, ladePlanerGruppen, type PlanerDaten } from '@/server/queries/verwaltung/lehrplan';

const linkKlasse = 'font-bold underline underline-offset-4';

/** „JJJJ-MM“ → „Januar 2027“ (zeitzonenfest, Mitte des Monats in UTC). */
function monatsName(monat: string): string {
  return new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${monat}-15T12:00:00Z`));
}

/** Daten der Abfrage → Props des Planers; Datumstexte entstehen hier, damit Server und Browser dasselbe zeigen. */
function fuerPlaner(daten: PlanerDaten) {
  const stufen: PlanerStufe[] = daten.stufen.map((s, i) => ({ id: s.id, nr: i + 1, titel: s.titel.de, titelTr: s.titel.tr ?? null }));
  const termine: PlanerTerminAnsicht[] = daten.termine.map((x) => ({
    id: x.id,
    datum: x.datum,
    zeit: zeitspanne(x.beginn, x.ende) || null,
    ausgefallen: x.ausgefallen,
    kurz: datumText(x.datum, 'de', 'kurz'),
    lang: datumText(x.datum, 'de', 'tag'),
    thema: x.thema ?? '',
    stufen: x.stufen,
  }));
  const monate = Object.fromEntries([...new Set(daten.termine.map((x) => x.datum.slice(0, 7)))].map((m) => [m, monatsName(m)]));
  return { stufen, termine, monate };
}

/**
 * Verwaltung › Lehrplan › Planer (ADR 0054): Stufen der Kursart einer Gruppe auf ihre Unterrichtstermine ziehen oder per
 * Auswahl einplanen. Lesen mit `gruppe.lesen` (auch Vorstand), Ändern mit `lehrplan.bearbeiten` – sonst nur Ansicht
 * ohne Ziehen. Ohne Gruppe in der Adresse: Auswahl der aktiven Gruppen; bei genau einer Gruppe gleich diese.
 */
export default async function LehrplanPlanerSeite({ searchParams }: PageProps<'/[locale]/verwaltung/lehrplan/planer'>) {
  const a = await verlangeSeitenRecht('gruppe.lesen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const sp = await searchParams;
  const heute = berlinerDatum(new Date());
  const [t, tl, tg, gruppen] = await Promise.all([
    getTranslations('verwaltung.planer'),
    getTranslations('verwaltung.lernen'),
    getTranslations('verwaltung.shell'),
    ladePlanerGruppen(heute),
  ]);
  const bearbeiten = darf(a.rollen, 'lehrplan.bearbeiten');
  const gewuenscht = typeof sp.gruppe === 'string' ? sp.gruppe : null;
  const gewaehlt = gewuenscht ?? (gruppen.length === 1 ? gruppen[0].id : null);
  const daten = gewaehlt ? await ladePlan(gewaehlt, heute) : null;
  const kursartName = (k: string | null) => (k ? tl(`kursart.${k}`) : t('gruppen.ohneKursart'));

  return (
    <>
      <NextLink
        href={daten?.gruppe.kursart ? `/verwaltung/lehrplan#kursart-${daten.gruppe.kursart}` : '/verwaltung/lehrplan'}
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('kopf.zumLehrplan')}
      </NextLink>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={daten ? undefined : t('einleitung')} />
      {!bearbeiten ? <Meldung art="info">{t('nurLesen')}</Meldung> : null}
      {gewuenscht && !daten ? <Meldung art="fehler">{t('gruppen.unbekannt')}</Meldung> : null}

      {!gruppen.length ? (
        <section aria-labelledby="planer-gruppen" className={karte}>
          <h2 id="planer-gruppen" className="text-24">
            {t('gruppen.titel')}
          </h2>
          <p>{t('gruppen.leer')}</p>
          {darf(a.rollen, 'gruppe.bearbeiten') ? (
            <NextLink href="/verwaltung/gruppen/neu" className={cn(ansichtLink, ansichtInaktiv, 'gap-2 self-start')}>
              <Users aria-hidden className="size-5" />
              {t('gruppen.anlegen')}
            </NextLink>
          ) : null}
        </section>
      ) : daten ? (
        gruppen.length > 1 ? (
          <nav aria-label={t('gruppen.navigation')}>
            {/* Am Telefon eine Wischreihe, die gewählte Gruppe steht gleich im Bild */}
            <ul className="flex gap-2 max-md:-mx-4 max-md:[scrollbar-width:none] max-md:overflow-x-auto max-md:px-4 md:flex-wrap">
              {gruppen.map((g) => (
                <li key={g.id} className={cn('max-md:shrink-0', g.id === daten.gruppe.id && 'max-md:[scroll-initial-target:nearest]')}>
                  <NextLink
                    href={`/verwaltung/lehrplan/planer?gruppe=${g.id}`}
                    aria-current={g.id === daten.gruppe.id ? 'page' : undefined}
                    className={cn(ansichtLink, g.id === daten.gruppe.id ? ansichtAktiv : ansichtInaktiv)}
                  >
                    <span lang="de">{g.name.de}</span>
                  </NextLink>
                </li>
              ))}
            </ul>
          </nav>
        ) : null
      ) : (
        <section aria-labelledby="planer-gruppen" className="flex flex-col gap-4">
          <h2 id="planer-gruppen" className="text-24">
            {t('gruppen.titel')}
          </h2>
          <ul className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
            {gruppen.map((g, i) => (
              <li
                key={g.id}
                className={cn(
                  'group relative isolate flex min-h-64 flex-col justify-between gap-6 overflow-clip p-5 md:p-6',
                  stufenGlasur(i + 1),
                )}
              >
                <Gitter
                  art="quadrat10"
                  groesse={210}
                  winkel={54}
                  strich={1.6}
                  className="absolute inset-0 -z-10 size-full platte-auslauf opacity-35"
                />
                <div className="flex flex-col gap-1">
                  <h3 lang="de" className="text-24 leading-tight font-bold text-balance">
                    {g.name.de}
                  </h3>
                  <p className="text-16">
                    {kursartName(g.kursart)}
                    {g.schuljahr ? ` · ${t('kopf.schuljahr', { schuljahr: g.schuljahr })}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <p className="text-16">
                    {g.stufen ? (
                      <>
                        <span aria-hidden className="block zeit text-48 leading-none">
                          {g.eingeplant}/{g.stufen}
                        </span>
                        <span className="block">{t('gruppen.stand', { eingeplant: g.eingeplant, gesamt: g.stufen })}</span>
                      </>
                    ) : null}
                    {t('gruppen.termine', { anzahl: g.termineKuenftig })}
                  </p>
                  <NextLink
                    href={`/verwaltung/lehrplan/planer?gruppe=${g.id}`}
                    aria-label={t(bearbeiten ? 'gruppen.oeffnenAria' : 'gruppen.ansehenAria', { gruppe: g.name.de })}
                    className={cn(ansichtLink, ansichtAktiv, 'gap-2 outline-current after:absolute after:inset-0')}
                  >
                    {t(bearbeiten ? 'gruppen.oeffnen' : 'gruppen.ansehen')}
                    <ArrowRight aria-hidden className="size-5" />
                  </NextLink>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {daten ? <Plan daten={daten} heute={heute} bearbeiten={bearbeiten} kursartName={kursartName} /> : null}
    </>
  );
}

async function Plan({
  daten,
  heute,
  bearbeiten,
  kursartName,
}: {
  daten: PlanerDaten;
  heute: string;
  bearbeiten: boolean;
  kursartName: (k: string | null) => string;
}) {
  const t = await getTranslations('verwaltung.planer');
  const g = daten.gruppe;
  const aktiv = g.status === 'aktiv';
  const { stufen, termine, monate } = fuerPlaner(daten);
  const gruppenLink = `/verwaltung/gruppen/${g.id}`;

  return (
    <section aria-labelledby="planer-gruppe" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id="planer-gruppe" lang="de" className="text-30">
            {g.name.de}
          </h2>
          <p className="flex flex-wrap gap-2">
            <span className={g.kursart ? pilleGut : pilleWarnung}>{kursartName(g.kursart)}</span>
            {g.schuljahr ? <span className={pilleNeutral}>{t('kopf.schuljahr', { schuljahr: g.schuljahr })}</span> : null}
          </p>
        </div>
        <p className="flex flex-wrap gap-2">
          <NextLink href={gruppenLink} className={cn(ansichtLink, ansichtInaktiv, 'gap-2')}>
            <Users aria-hidden className="size-5" />
            {t('kopf.zurGruppe')}
          </NextLink>
        </p>
      </div>

      {!aktiv ? <Meldung art="info">{t('kopf.archiviert')}</Meldung> : null}
      {!g.kursart ? (
        <Meldung art="info">
          {t('hinweis.ohneKursart')}{' '}
          <NextLink href={gruppenLink} className={linkKlasse}>
            {t('hinweis.kursartSetzen')}
          </NextLink>
        </Meldung>
      ) : !stufen.length ? (
        <Meldung art="info">
          {t('hinweis.ohneStufen', { kursart: kursartName(g.kursart) })}{' '}
          <NextLink href={`/verwaltung/lehrplan#kursart-${g.kursart}`} className={linkKlasse}>
            {t('hinweis.stufenAnlegen')}
          </NextLink>
        </Meldung>
      ) : null}
      {daten.gekuerzt ? <Meldung art="info">{t('hinweis.gekuerzt')}</Meldung> : null}
      {daten.fremd ? <Meldung art="info">{t('hinweis.fremd', { anzahl: daten.fremd })}</Meldung> : null}

      {termine.length ? (
        <LehrplanPlaner
          key={g.id}
          gruppeId={g.id}
          kursart={g.kursart ? kursartName(g.kursart) : null}
          stufen={stufen}
          termine={termine}
          monate={monate}
          heute={heute}
          stand={daten.stand}
          aktion={bearbeiten && aktiv ? planSpeichern : undefined}
        />
      ) : (
        <Meldung art="info">
          {t('hinweis.ohneTermine')}{' '}
          <NextLink href={`${gruppenLink}#termine`} className={linkKlasse}>
            {t('hinweis.termineAnlegen')}
          </NextLink>
        </Meldung>
      )}
    </section>
  );
}
