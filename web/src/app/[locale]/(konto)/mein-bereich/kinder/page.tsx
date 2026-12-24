import { ArrowRight, Languages } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { KNOPF_SEKUNDAER, LeerHinweis, Pille } from '@/components/mein-bereich/Bausteine';
import { terminbuendel } from '@/components/mein-bereich/buendel';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Sternmarke, Sternumriss } from '@/components/mein-bereich/Sternmarke';
import { Sternreihe } from '@/components/mein-bereich/Sternreihe';
import { Teppichstreifen } from '@/components/mein-bereich/Teppichstreifen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { vornameAus } from '@/lib/konto/regeln';
import { datumText, localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { lernendenUebersicht } from '@/lib/lernen/dienst';
import { familienBestenlisteAn, hatBestaetigtesKind } from '@/lib/lernapp/gruppe/dienst';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { cn } from '@/lib/utils';
import { lernappFamilienBestenlisteSetzen } from '@/server/actions/lernapp-gruppe';
import { lernwegVon } from '@/server/queries/mein-bereich/gruppe';
import { kinderDerEltern } from '@/server/queries/mein-bereich/kinder';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('kinder.meta');
  return { title: t('uebersicht') };
}

/**
 * Eltern › Meine Kinder (AUFTRAG 3.5): oben die nächsten zwei Termine der Familie mit allen Kindern der Gruppe, darunter je Kind ein Blatt mit Gruppe,
 * gemeldeten Fehltagen, Fortschritt als Teppichstreifen und den letzten Terminen als Sternreihe. Nur eigene Kinder (Eltern-Kind-Bezug, ADR 0026). Funktion `lernplattform` aus → 404.
 * Mit `lernapp_rangliste` und bestätigtem, sorgeberechtigtem Bezug zusätzlich der Schalter „Bestenliste der Familie“ in der
 * Lern-App (L7-02, ADR 0043 Nr. 8): Er gilt nur für Familienmitglieder ab 16 mit eigener Zustimmung; Kinder unter 16
 * erscheinen nie (Sperre im Code).
 */
export default async function KinderSeite({ searchParams }: PageProps<'/[locale]/mein-bereich/kinder'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['eltern']);
  const heute = berlinerDatum(new Date());
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const [kinder, t, tu, rangliste, sp] = await Promise.all([
    kinderDerEltern(kontext, heute, uhrzeitBerlin(new Date())),
    getTranslations('kinder'),
    getTranslations('unterricht'),
    funktionAn('lernapp_rangliste'),
    searchParams,
  ]);
  // Den Familienschalter gibt es nur mit bestätigtem, sorgeberechtigtem Bezug (wie im Dienst)
  const [familieMoeglich, familieAn] = rangliste
    ? await Promise.all([hatBestaetigtesKind(k.benutzerId), familienBestenlisteAn(k.benutzerId)])
    : [false, false];
  const familieOk = sp.familie === 'an' || sp.familie === 'aus' ? sp.familie : null;

  // Fortschritt und letzte Termine je Kind; beide Abfragen prüfen den Eltern-Kind-Bezug selbst
  const blaetter = await Promise.all(
    kinder.map(async (kind) => {
      const [weg, uebersicht] = await Promise.all([lernwegVon(kind.id, kontext), lernendenUebersicht(kind.id, kontext)]);
      return {
        kind,
        weg: uebersicht.fortschritt.length ? weg : null,
        sterne: uebersicht.anwesenheit
          .slice(0, 6)
          .reverse()
          .map((a, i) => ({
            schluessel: `${a.datum}-${i}`,
            datum: datumText(a.datum, sprache),
            status: a.status,
            statusText: t(`detail.status.${a.status}`),
          })),
      };
    }),
  );
  const buendel = terminbuendel(kinder);
  const teil = (datum: string, art: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(localeFuer(sprache), { ...art, timeZone: 'UTC' }).format(new Date(`${datum}T12:00:00Z`));

  return (
    <MeinBereichRahmen konto={k} aktuell="kinder" titel={t('titel')} untertitel={t('untertitel')} sprachZiel="/mein-bereich/kinder">
      {kinder.length ? (
        <div className="flex flex-col gap-8 md:gap-12">
          {/* Was als Nächstes ansteht: je Tag und Gruppe ein Bündel; ein abgemeldetes Kind steht als leerer Stern dabei */}
          <section aria-labelledby="termine-titel" className="-mx-4 -mt-6 bg-gruen-950 px-4 pt-4 pb-5 text-weiss md:mx-0 md:mt-0 md:p-8">
            <h2 id="termine-titel" className="text-18 font-bold text-minze">
              {buendel.length > 1 ? tu('gruppe.termineTitel') : t('karte.naechster')}
            </h2>
            {buendel.length ? (
              <ul
                className={cn('mt-3 grid divide-gruen-700 max-xl:divide-y-2 md:mt-5', buendel.length > 1 && 'xl:grid-cols-2 xl:divide-x-2')}
              >
                {buendel.map((b) => (
                  <li
                    key={b.schluessel}
                    className="grid grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 md:gap-x-6 md:gap-y-5 md:py-6 xl:py-0 xl:not-first:ps-8 xl:not-last:pe-8"
                  >
                    <p className="flex flex-col items-center">
                      <span className="sr-only">{datumText(b.termin.datum, sprache, 'tag')}</span>
                      <span aria-hidden className="zeit text-48 leading-[0.9] text-gold md:text-anzeige-96">
                        {Number(b.termin.datum.slice(8))}
                      </span>
                      <span aria-hidden className="font-display text-16 leading-tight font-bold md:text-20">
                        {teil(b.termin.datum, { month: 'short' })}
                      </span>
                    </p>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="flex flex-wrap items-baseline gap-x-2.5 font-display text-20 leading-tight font-bold md:text-24">
                        <span aria-hidden>{teil(b.termin.datum, { weekday: 'long' })}</span>
                        {b.termin.beginn ? (
                          <span className="zeit text-24 leading-tight whitespace-nowrap md:text-30">
                            {zeitspanne(b.termin.beginn, b.termin.ende)}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-18 leading-snug text-pretty">{text(b.termin.gruppe, sprache)}</p>
                    </div>
                    <ul className="col-span-full flex flex-wrap gap-x-5 gap-y-2">
                      {b.kinder.map((kind) => (
                        <li
                          key={kind.id}
                          className={cn('flex items-center gap-2 text-18', kind.abgemeldet ? 'text-gruen-100' : 'font-bold')}
                        >
                          {kind.abgemeldet ? (
                            <Sternumriss name={kind.name} className="size-9 text-16 md:size-10 md:text-18" />
                          ) : (
                            <Sternmarke name={kind.name} className="size-9 text-16 md:size-10 md:text-18" />
                          )}
                          <span>{kind.abgemeldet ? tu('gruppe.abgemeldet', { namen: vornameAus(kind.name) }) : vornameAus(kind.name)}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-20">{t('karte.keinTermin')}</p>
            )}
          </section>

          <ul className="flex flex-col gap-6 md:gap-8">
            {blaetter.map(({ kind, weg, sterne }) => (
              <li key={kind.id}>
                <article aria-labelledby={`kind-${kind.id}`} className="kinderblatt group">
                  {/* Dieselbe Fliese und derselbe Stern wie auf dem Blatt des Kindes */}
                  <div aria-hidden className="kinderblatt-bild">
                    <Fliese
                      kennung={kind.id}
                      ausschnitt={200}
                      className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110"
                    />
                    <span className="relative grid size-22 place-items-center bg-weiss sternform md:size-38">
                      <Sternmarke name={kind.name} className="size-19 text-36 md:size-34 md:text-anzeige-64" />
                    </span>
                  </div>
                  <div className="kinderblatt-name">
                    <h2 id={`kind-${kind.id}`} className="text-30 leading-tight font-bold hyphens-auto md:text-display-2">
                      {kind.name}
                    </h2>
                    <p className="text-16 leading-snug text-pretty text-tinte-2 md:text-18">
                      {kind.gruppen.length ? kind.gruppen.map((g) => text(g.name, sprache)).join(', ') : t('karte.keineGruppe')}
                    </p>
                    {kind.status !== 'aktiv' ? (
                      <Pille ton="warnung" className="self-start">
                        {t(`karte.status.${kind.status}`)}
                      </Pille>
                    ) : null}
                  </div>
                  <div className="kinderblatt-stand">
                    {kind.fehltAm.length ? (
                      <Pille ton="info" className="self-start whitespace-normal">
                        {t('karte.fehltAm', { daten: kind.fehltAm.map((d) => datumText(d, sprache)).join(', ') })}
                      </Pille>
                    ) : null}
                    <div className="grid gap-x-10 gap-y-5 xl:grid-cols-2">
                      {weg ? (
                        <div className="flex flex-col gap-2">
                          <p className="text-18 leading-snug font-bold">
                            {t('detail.fortschrittStand', {
                              kursart: tu(`fortschritt.kursart.${weg.kursart}`),
                              aktuell: weg.aktuell + 1,
                              gesamt: weg.stationen.length,
                            })}
                          </p>
                          <Teppichstreifen gesamt={weg.stationen.length} fertig={weg.geschafft ? weg.stationen.length : weg.aktuell} />
                        </div>
                      ) : null}
                      {sterne.length ? (
                        <div className="flex flex-col gap-2">
                          <p className="text-18 leading-snug font-bold">{t('detail.anwesenheitTitel')}</p>
                          <Sternreihe sterne={sterne} label={t('detail.anwesenheitReihe')} />
                        </div>
                      ) : null}
                    </div>
                    <Link
                      href={{ pathname: '/mein-bereich/kinder/[id]', params: { id: kind.id } }}
                      prefetch={false}
                      aria-label={t('karte.oeffnenAria', { name: kind.name })}
                      className="inline-flex min-h-12 druck items-center justify-center gap-3 rounded-pill bg-gruen-700 px-6 text-18 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-gruen-800 after:absolute after:inset-0 hover:text-weiss md:self-start"
                    >
                      {t('karte.oeffnen')}
                      <ArrowRight
                        aria-hidden
                        className="size-5 transition-transform duration-(--dauer-rueckmeldung) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <LeerHinweis titel={t('leer.titel')} text={t('leer.text')} rahmen />
      )}
      {familieMoeglich && kinder.length ? (
        <Abschnitt
          id="lern-app"
          Icon={Languages}
          titel={t('familie.titel')}
          text={t('familie.text')}
          rechts={<Pille ton={familieAn ? 'gruen' : 'sand'}>{t(familieAn ? 'familie.an' : 'familie.aus')}</Pille>}
        >
          <div className="flex flex-col gap-4">
            {familieOk ? (
              <Meldung art="erfolg" fokus>
                {t(`familie.ok.${familieOk}`)}
              </Meldung>
            ) : null}
            <form action={lernappFamilienBestenlisteSetzen}>
              <input type="hidden" name="sprache" value={sprache} />
              <input type="hidden" name="an" value={familieAn ? '0' : '1'} />
              <button type="submit" className={KNOPF_SEKUNDAER}>
                {t(familieAn ? 'familie.ausschalten' : 'familie.einschalten')}
              </button>
            </form>
          </div>
        </Abschnitt>
      ) : null}
    </MeinBereichRahmen>
  );
}
