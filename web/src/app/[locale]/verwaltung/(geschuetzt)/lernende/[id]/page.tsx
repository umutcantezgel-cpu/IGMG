import { ArrowLeft, ArrowRight, CreditCard, ExternalLink, StickyNote, UserMinus, UserPlus } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { HilfeBand } from '@/components/verwaltung/HilfeBand';
import { Button } from '@/components/ui/button';
import { Kontaktgriffe } from '@/components/verwaltung/eingaenge/Voranmeldeblatt';
import { Klappe } from '@/components/verwaltung/Klappe';
import { EinladungFormular } from '@/components/verwaltung/lernen/EinladungFormular';
import { GesundheitAnzeigen, IbanAnzeigen } from '@/components/verwaltung/lernen/IbanAnzeigen';
import { NotizVerlauf } from '@/components/verwaltung/lernen/NotizVerlauf';
import {
  alsTag,
  feldKlein,
  karte,
  pilleFehler,
  pilleFehlerLang,
  pilleGut,
  pilleNeutral,
  pilleWarnung,
} from '@/components/verwaltung/lernen/stil';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Karteikopf } from '@/components/verwaltung/konten/Karteikopf';
import { gruppenTon } from '@/components/verwaltung/lernen/gruppenton';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { pfadFuer } from '@/i18n/navigation';
import { alterAus } from '@/lib/chat/regeln';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { leseTextVersion } from '@/lib/konto/einwilligung';
import { ibanMaskiert } from '@/lib/lernen/schueler';
import { istDatum, kalendertagBerlin } from '@/lib/lernen/verwaltung';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { elternBezugBeenden, gemeindeEinladen, gemeindeEinladungWiderrufen } from '@/server/actions/gemeinde-konten';
import { mitgliedEntfernen, mitgliedHinzufuegen } from '@/server/actions/gruppen';
import { setzeLernendeStatus } from '@/server/actions/lernende';
import { ladeGruppenAuswahl } from '@/server/queries/verwaltung/gruppen';
import { ladeLernendeDetail } from '@/server/queries/verwaltung/lernende';

const MELDUNGEN = ['status', 'mitglied', 'mitgliedEntfernt', 'widerrufen', 'elternBeendet', 'elternBeendenBeantragt'] as const;
const verweis =
  'inline-flex min-h-12 items-center gap-2 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6';
const zeitpunkt = (d: Date) => `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;

/**
 * Verwaltung › Lernende (H-L02): entschlüsselte Angaben (jeder Abruf im Audit-Log), Gruppen, Eltern-Bezüge und
 * Einladungen, Einwilligungen mit Textfassung, Zeit und erteilender Person (Widerruf sichtbar), Kinderzugang, Status.
 * Erst die Eltern erreichen, dann verwalten (Welle 21): Unter der Karte mit dem Namen stehen die Griffe zum Anrufen und
 * Schreiben. Leere Felder stehen in einer Zeile; Einladung und Einwilligungen liegen in Klappen.
 */
export default async function LernendeAnsehen({ params, searchParams }: PageProps<'/[locale]/verwaltung/lernende/[id]'>) {
  const a = await verlangeSeitenRecht('lernende.lesen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const l = await ladeLernendeDetail(id, a);
  if (!l) notFound();
  const bearbeiten = darf(a.rollen, 'lernende.bearbeiten');
  const gruppeBearbeiten = darf(a.rollen, 'gruppe.bearbeiten');
  const einladen = darf(a.rollen, 'gemeindekonto.bearbeiten') && (await funktionAn('konten'));
  // Schülertabelle (ADR 0054): Gesundheit und SEPA nur mit dem Schalter, volle IBAN nur mit eigenem Recht (Audit)
  const mitBeitrag = await funktionAn('anmeldung_beitrag');
  const bankdaten = mitBeitrag && darf(a.rollen, 'lernende.bankdaten.lesen');
  const [t, tk, ts, gruppen] = await Promise.all([
    getTranslations('verwaltung.lernende'),
    getTranslations('verwaltung.gemeindeKonten'),
    getTranslations('verwaltung.schuelertabelle'),
    ladeGruppenAuswahl(),
  ]);
  const heute = berlinerDatum(new Date());
  const meldung = MELDUNGEN.find((m) => m === sp.meldung);
  const d = l.daten;
  // Tag des SEPA-Mandats in Berliner Zeit: gespeichert ist der UTC-Zeitpunkt (nachts sonst der Vortag), im Altbestand
  // nur der Tag
  const mandatTag = kalendertagBerlin(d.sepa?.erteiltAm);
  const alter = l.sechzehnAm ? alterAus(l.sechzehnAm, heute) : null;
  const freieGruppen = gruppen.filter((g) => !l.gruppen.some((x) => x.id === g.id));
  const leer = t('detail.leer');
  const angaben: [string, ReactNode][] = [
    [t('detail.vorname'), d.vorname],
    [t('detail.nachname'), d.nachname],
    [
      t('detail.geburtsdatum'),
      // Nur ein gültiger Kalendertag wird formatiert; ein anderer gespeicherter Wert zeigt „unbekannt“ statt abzustürzen
      d.geburtsdatum
        ? istDatum(d.geburtsdatum)
          ? `${datumLang(alsTag(d.geburtsdatum), 'de')}${alter !== null ? ` (${t('alter', { alter })})` : ''}`
          : t('detail.datumUnbekannt')
        : null,
    ],
    [
      t('detail.geschlecht'),
      d.geschlecht
        ? t.has(`detail.geschlechtWert.${d.geschlecht}`)
          ? t(`detail.geschlechtWert.${d.geschlecht}` as never)
          : d.geschlecht
        : null,
    ],
    [t('detail.anschrift'), [d.strasse, [d.plz, d.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')],
    [
      t('detail.klasse'),
      d.klasse ? (t.has(`detail.klasseWert.${d.klasse}`) ? t(`detail.klasseWert.${d.klasse}` as never) : d.klasse) : null,
    ],
    [t('detail.geschwister'), d.geschwister],
    [ts('detail.mitgliedsnummer'), l.mitgliedsnummer],
    [
      ts('detail.formularZurueck'),
      l.formularZurueckAm && istDatum(l.formularZurueckAm) ? datumLang(alsTag(l.formularZurueckAm), 'de') : ts('detail.formularNein'),
    ],
    ...(l.abgemeldetAm && istDatum(l.abgemeldetAm)
      ? [[ts('detail.abgemeldetAm'), datumLang(alsTag(l.abgemeldetAm), 'de')] as [string, ReactNode]]
      : []),
    // Die Gesundheitsangabe steht nicht im Dokument, nur dass es eine gibt: geholt wird sie hinter dem Gitter (Audit)
    ...(mitBeitrag
      ? [[ts('detail.gesundheit'), d.gesundheit?.trim() ? <GesundheitAnzeigen key="gesundheit" id={l.id} /> : null] as [string, ReactNode]]
      : []),
  ];
  // Ein verknüpftes Elternkonto zählt mit: Es steht weiter unten auf derselben Seite
  const fehlend = [...(d.eltern?.length || l.eltern.length ? [] : [t('detail.eltern')]), ...angaben.filter(([, w]) => !w).map(([k]) => k)];
  const rolle = (r: string | null | undefined) => (r === 'mutter' || r === 'vater' || r === 'sorgeberechtigt' ? ts(`rolle.${r}`) : null);
  // Notizen neueste zuerst; Zeitpunkt als ISO für die Client-Insel
  const notizen = [...l.notizen]
    .reverse()
    .map((n) => ({ id: n.id, text: n.text, erstelltAm: n.erstelltAm.toISOString(), autorName: n.autorName }));

  return (
    <>
      <NextLink href="/verwaltung/lernende" className="inline-flex min-h-12 items-center gap-2 self-start font-bold">
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurueck')}
      </NextLink>
      <HilfeBand />
      <Karteikopf
        id={l.id}
        name={l.anzeigename}
        kennung={alter === null ? t('alterUnbekannt') : t('alter', { alter })}
        reiter={
          l.gruppen.length
            ? l.gruppen.map((g) => ({ label: g.name, ton: gruppenTon(gruppen, g.id) }))
            : [{ label: t('keineGruppe'), ton: gruppenTon(gruppen, undefined) }]
        }
        angaben={[
          <Statusstern key="status" ton={l.status === 'aktiv' ? 'gut' : l.status === 'pausiert' ? 'warnung' : 'offen'}>
            {t(`status.${l.status}`)}
          </Statusstern>,
          t('detail.aufgenommen', { datum: datumLang(l.aufgenommenAm, 'de') }),
        ]}
      />
      {meldung ? <Meldung art="erfolg">{t(`meldung.${meldung}`)}</Meldung> : null}
      {d.eltern?.length ? (
        <section aria-labelledby="lernende-elternkontakt" className="flex flex-col gap-3">
          <h2 id="lernende-elternkontakt" className="text-24">
            {t('detail.eltern')}
          </h2>
          <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
            {d.eltern.map((e, i) => (
              <li key={i} className="flex min-w-0 flex-col gap-2">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-20 font-bold wrap-anywhere">{e.name}</span>
                  {rolle(e.rolle) ? <span className="text-16 text-tinte-2">{rolle(e.rolle)}</span> : null}
                </span>
                {e.telefon || e.email ? (
                  <Kontaktgriffe name={e.name} telefon={e.telefon || undefined} email={e.email || undefined} />
                ) : (
                  <span className="text-16 text-tinte-2">{t('detail.ohneKontakt')}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <section aria-labelledby="lernende-angaben" className={karte}>
            <h2 id="lernende-angaben" className="text-24">
              {t('detail.angaben')}
            </h2>
            <dl className="grid gap-x-6 gap-y-3 sm:raster-stammdaten">
              {angaben.map(([k, w]) =>
                w ? (
                  <div key={k} className="flex flex-col sm:contents">
                    <dt className="font-bold">{k}</dt>
                    <dd className="break-words">{w}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            {fehlend.length ? <p className="text-16 text-tinte-2">{t('detail.nochLeer', { felder: fehlend.join(', ') })}</p> : null}
            <p className="flex flex-wrap gap-x-6">
              <NextLink href="/verwaltung/lernende/tabelle" className={verweis}>
                {ts('zurTabelle')}
                <ArrowRight aria-hidden className="size-5" />
              </NextLink>
              {l.eingangId && darf(a.rollen, 'eingang.voranmeldung.lesen') ? (
                <NextLink href={`/verwaltung/eingaenge/${l.eingangId}`} className={verweis}>
                  {t('detail.zurVoranmeldung')}
                  <ArrowRight aria-hidden className="size-5" />
                </NextLink>
              ) : null}
              {/* Der Name steht nur hinter „#“: Er geht nicht an den Server, die Seite entfernt ihn sofort aus der Adresse */}
              <a
                href={`${pfadFuer('/urkunde', 'de')}#${new URLSearchParams({ anlass: 'elifbe', name: l.anzeigename }).toString()}`}
                target="_blank"
                rel="noreferrer"
                className={verweis}
              >
                {ts('urkunde')}
                <ExternalLink aria-hidden className="size-5" />
              </a>
            </p>
            <p className="text-16 text-tinte-2">{t('detail.protokolliert')}</p>
          </section>

          <section id="notizen" aria-labelledby="lernende-notizen" className={karte}>
            <h2 id="lernende-notizen" className="flex items-center gap-2 text-24">
              <StickyNote aria-hidden className="size-6 text-gruen-700" />
              {ts('detail.notizen')}
            </h2>
            <NotizVerlauf id={l.id} start={notizen} darfSchreiben={bearbeiten} />
          </section>

          <section id="eltern" aria-labelledby="lernende-eltern" className={karte}>
            <h2 id="lernende-eltern" className="text-24">
              {t('detail.elternkonten')}
            </h2>
            {l.eltern.length ? (
              <ul className="flex flex-col divide-y divide-linie">
                {l.eltern.map((e) => (
                  <li key={e.benutzerId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-bold">{e.name}</span>
                      <span className="text-16 break-all text-tinte-2">{e.email}</span>
                      <span className="flex flex-wrap gap-1.5">
                        {e.sorgeberechtigt ? <span className={pilleGut}>{t('detail.sorgeberechtigt')}</span> : null}
                        {e.bestaetigtAm ? (
                          <span className={pilleNeutral}>{t('detail.bestaetigtAm', { datum: datumLang(e.bestaetigtAm, 'de') })}</span>
                        ) : (
                          <span className={pilleWarnung}>{t('detail.unbestaetigt')}</span>
                        )}
                        {e.beendenBeantragtAm ? <span className={pilleWarnung}>{t('detail.beendenBeantragt')}</span> : null}
                        {e.gesperrt ? <span className={pilleFehler}>{t('detail.gesperrt')}</span> : null}
                      </span>
                    </span>
                    {einladen && !e.beendenBeantragtAm ? (
                      <form action={elternBezugBeenden}>
                        <input type="hidden" name="lernendeId" value={l.id} />
                        <input type="hidden" name="elternId" value={e.benutzerId} />
                        <Button type="submit" variant="outline" size="sm" aria-label={t('detail.bezugBeendenLabel', { name: e.name })}>
                          {t('detail.bezugBeenden')}
                        </Button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{t('detail.keineEltern')}</p>
            )}
            {einladen && l.eltern.length ? <p className="text-16 text-tinte-2">{t('detail.bezugBeendenHinweis')}</p> : null}
            {einladen || l.einladungen.length ? (
              <Klappe
                titel={einladen ? t('detail.elternEinladen') : t('detail.einladungen')}
                stand={l.einladungen.length ? t('detail.einladungenStand', { anzahl: l.einladungen.length }) : undefined}
                open={meldung === 'widerrufen'}
                className="border-t border-linie"
              >
                {l.einladungen.length ? (
                  <ul aria-label={t('detail.einladungen')} className="flex flex-col divide-y divide-linie">
                    {l.einladungen.map((e) => (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="font-bold">{e.name}</span>
                          <span className="text-16 break-all text-tinte-2">{e.email}</span>
                          <span className="flex flex-wrap items-center gap-1.5 text-16">
                            <span
                              className={
                                e.stand === 'angenommen'
                                  ? pilleGut
                                  : e.stand === 'offen'
                                    ? pilleNeutral
                                    : e.stand === 'abgelaufen' || e.stand === 'wartet'
                                      ? pilleWarnung
                                      : pilleFehler
                              }
                            >
                              {t(`detail.einladungStand.${e.stand}`)}
                            </span>
                            {e.stand === 'offen' ? (
                              <span className="text-tinte-2">{t('detail.gueltigBis', { datum: zeitpunkt(e.laeuftAb) })}</span>
                            ) : null}
                          </span>
                        </span>
                        {(e.stand === 'offen' || e.stand === 'wartet') && einladen ? (
                          <form action={gemeindeEinladungWiderrufen}>
                            <input type="hidden" name="id" value={e.id} />
                            <input type="hidden" name="lernende" value={l.id} />
                            <Button
                              type="submit"
                              variant="outline"
                              size="sm"
                              aria-label={tk('einladungen.widerrufenLabel', { name: e.name })}
                            >
                              {tk('einladungen.widerrufen')}
                            </Button>
                          </form>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {einladen ? (
                  <div className="flex flex-col gap-3 pt-2">
                    <p className="text-16 text-tinte-2">{t('detail.elternEinladenHinweis')}</p>
                    <EinladungFormular aktion={gemeindeEinladen} lernende={[]} fest={{ art: 'eltern', lernendeId: l.id }} />
                  </div>
                ) : null}
              </Klappe>
            ) : null}
          </section>

          <section aria-labelledby="lernende-einwilligungen" className="border-t-2 border-tinte pt-2 pb-2">
            <Klappe
              titel={
                <h2 id="lernende-einwilligungen" className="text-24">
                  {t('detail.einwilligungen')}
                </h2>
              }
              stand={t('detail.einwilligungenStand', {
                gueltig: l.einwilligungen.filter((e) => !e.widerrufenAm).length,
                widerrufen: l.einwilligungen.filter((e) => e.widerrufenAm).length,
              })}
            >
              {l.einwilligungen.length ? (
                <ul className="flex flex-col divide-y divide-linie">
                  {l.einwilligungen.map((e) => {
                    const fassung = leseTextVersion(e.textVersion);
                    return (
                      <li key={e.id} className="flex flex-col gap-1 py-3">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">
                            {t.has(`einwilligungArt.${e.art}`) ? t(`einwilligungArt.${e.art}` as never) : e.art}
                          </span>
                          {e.widerrufenAm ? (
                            <span className={pilleFehlerLang}>{t('detail.widerrufenAm', { datum: zeitpunkt(e.widerrufenAm) })}</span>
                          ) : (
                            <span className={pilleGut}>{t('detail.gueltig')}</span>
                          )}
                        </span>
                        <span className="text-16 text-tinte-2">
                          {t('detail.erteilt', { datum: zeitpunkt(e.erteiltAm), von: e.erteiltVon ?? t('detail.kontoGeloescht') })}
                        </span>
                        <span className="text-16 text-tinte-2">
                          {t('detail.fassung', {
                            version: fassung ? fassung.version : e.textVersion.slice(0, 24),
                            hash: fassung ? fassung.sha256.slice(0, 12) : '–',
                            sprache: e.sprache,
                          })}
                          {e.einvernehmen ? ` · ${t('detail.einvernehmen')}` : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>{t('detail.keineEinwilligungen')}</p>
              )}
            </Klappe>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="lernende-status" className={karte}>
            <h2 id="lernende-status" className="text-24">
              {t('detail.status')}
            </h2>
            {l.loeschenAb ? <p className="font-bold">{t('detail.loeschenAb', { datum: datumLang(l.loeschenAb, 'de') })}</p> : null}
            {bearbeiten ? (
              <form action={setzeLernendeStatus} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={l.id} />
                <label className="flex min-w-0 flex-col font-bold">
                  {/* Die Überschrift darüber sagt schon „Status“ */}
                  <span className="sr-only">{t('detail.status')}</span>
                  <select name="status" defaultValue={l.status} className={feldKlein}>
                    {(['aktiv', 'pausiert', 'beendet'] as const).map((s) => (
                      <option key={s} value={s}>
                        {t(`status.${s}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-16 text-tinte-2">{t('detail.statusHinweis')}</p>
                <Button type="submit" variant="secondary" className="self-start">
                  {t('detail.statusSpeichern')}
                </Button>
              </form>
            ) : (
              <p>{t(`status.${l.status}`)}</p>
            )}
          </section>

          {mitBeitrag ? (
            <section aria-labelledby="lernende-sepa" className={karte}>
              <h2 id="lernende-sepa" className="flex items-center gap-2 text-24">
                <CreditCard aria-hidden className="size-6 text-gruen-700" />
                {ts('detail.beitrag')}
              </h2>
              {d.sepa?.iban ? (
                <dl className="grid gap-1">
                  <dt className="font-bold">{ts('detail.kontoinhaber')}</dt>
                  <dd className="break-words">{d.sepa.kontoinhaber || leer}</dd>
                  <dt className="font-bold">{ts('detail.bank')}</dt>
                  <dd className="break-words">{d.sepa.bank || leer}</dd>
                  <dt className="font-bold">{ts('detail.iban')}</dt>
                  <dd>
                    {bankdaten ? (
                      <IbanAnzeigen id={l.id} maskiert={ibanMaskiert(d.sepa.iban)} />
                    ) : (
                      <span className="font-bold tabular-nums">{ibanMaskiert(d.sepa.iban)}</span>
                    )}
                  </dd>
                  {d.sepa.erteiltAm ? (
                    <>
                      <dt className="font-bold">{ts('detail.erteiltAm')}</dt>
                      <dd>{mandatTag ? datumLang(alsTag(mandatTag), 'de') : t('detail.datumUnbekannt')}</dd>
                    </>
                  ) : null}
                </dl>
              ) : (
                <p className="text-16 text-tinte-2">{ts('detail.keinMandat')}</p>
              )}
            </section>
          ) : null}

          <section id="gruppen" aria-labelledby="lernende-gruppen" className={karte}>
            <h2 id="lernende-gruppen" className="text-24">
              {t('detail.gruppen')}
            </h2>
            {l.gruppen.length ? (
              <ul className="flex flex-col divide-y divide-linie">
                {l.gruppen.map((g) => (
                  <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="flex min-w-0 flex-col">
                      <NextLink href={`/verwaltung/gruppen/${g.id}`} className="font-bold underline underline-offset-4">
                        {g.name}
                      </NextLink>
                      <span className="text-16 text-tinte-2">{t('detail.seit', { datum: datumLang(alsTag(g.seit), 'de') })}</span>
                    </span>
                    {gruppeBearbeiten ? (
                      <form action={mitgliedEntfernen}>
                        <input type="hidden" name="gruppeId" value={g.id} />
                        <input type="hidden" name="lernendeId" value={l.id} />
                        <input type="hidden" name="zurueck" value="lernende" />
                        <Button type="submit" variant="outline" size="sm" aria-label={t('detail.gruppeVerlassenLabel', { gruppe: g.name })}>
                          <UserMinus aria-hidden />
                          {t('detail.gruppeVerlassen')}
                        </Button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{t('keineGruppe')}</p>
            )}
            {gruppeBearbeiten && l.status === 'aktiv' && freieGruppen.length ? (
              <form action={mitgliedHinzufuegen} className="flex flex-col gap-3 border-t border-linie pt-4">
                <input type="hidden" name="lernendeId" value={l.id} />
                <input type="hidden" name="zurueck" value="lernende" />
                <label className="flex min-w-0 flex-col gap-1 font-bold">
                  {t('detail.gruppeWaehlen')}
                  <select name="gruppeId" required className={feldKlein}>
                    {freieGruppen.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Button type="submit" variant="secondary" className="self-start">
                  <UserPlus aria-hidden />
                  {t('detail.gruppeZuordnen')}
                </Button>
              </form>
            ) : null}
          </section>

          <section aria-labelledby="lernende-zugang" className={karte}>
            <h2 id="lernende-zugang" className="text-24">
              {t('detail.kinderzugang')}
            </h2>
            {l.kinderkonto ? (
              <>
                <p className="flex flex-wrap items-center gap-2">
                  <span className={l.kinderkonto.gesperrtAm ? pilleFehler : pilleGut}>
                    {l.kinderkonto.gesperrtAm ? t('detail.zugangGesperrt') : t('detail.zugangAktiv')}
                  </span>
                </p>
                <dl className="grid gap-x-4 gap-y-2 text-16 sm:raster-stammdaten-kurz">
                  <dt className="font-bold">{t('detail.benutzername')}</dt>
                  <dd className="break-all">{l.kinderkonto.benutzername ?? leer}</dd>
                  <dt className="font-bold">{t('detail.angelegt')}</dt>
                  <dd>{datumLang(l.kinderkonto.erstelltAm, 'de')}</dd>
                  <dt className="font-bold">{t('detail.letzteAnmeldung')}</dt>
                  <dd>{l.kinderkonto.letzteSitzung ? zeitpunkt(l.kinderkonto.letzteSitzung) : t('detail.nie')}</dd>
                </dl>
                {darf(a.rollen, 'gemeindekonto.lesen') ? (
                  <NextLink
                    href={`/verwaltung/gemeinde-konten/${l.kinderkonto.benutzerId}`}
                    className="self-start font-bold underline underline-offset-4"
                  >
                    {t('detail.zumKonto')}
                  </NextLink>
                ) : null}
              </>
            ) : (
              <p className="text-16 text-tinte-2">{t('detail.keinZugang')}</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
