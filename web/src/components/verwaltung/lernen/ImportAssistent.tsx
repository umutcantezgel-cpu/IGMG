'use client';

import { CircleAlert, FileSearch, FileUp, HeartPulse, LoaderCircle, RotateCcw, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { feldKlein, karte, pilleGut, pilleNeutral } from '@/components/verwaltung/lernen/stil';
import { Meldung } from '@/components/verwaltung/Meldung';
import { IMPORT_FELDER, type DatumsReihenfolge, type ImportFeld, type Zuordnung } from '@/lib/lernen/import';
import { KLASSEN_VERWALTUNG, type ElternRolle, type KlasseVerwaltung } from '@/lib/lernen/schueler';
import { datumDe, GESCHLECHTER_TABELLE, type GeschlechtTabelle } from '@/lib/lernen/tabelle';
import { cn } from '@/lib/utils';
import { pruefeSchuelerImport, uebernehmeSchuelerImport, type ImportZustand, type VorschauZeile } from '@/server/actions/schuelertabelle';

/**
 * Import der bisherigen Google-Tabelle (ADR 0054) in drei Schritten: CSV hochladen → Vorschau mit Spaltenzuordnung und
 * Fehlern je Zeile → „Übernehmen“. Nichts wird gespeichert, bevor die Vorschau zu sehen war; der Server prüft beim
 * Übernehmen alles erneut. Danach geht es zurück in die Tabelle. Gesundheitsangaben ordnet der Import nie selbst zu;
 * von Hand zugeordnet verlangen sie das Häkchen „Einwilligung liegt auf Papier vor“. Bei Geburtsdaten mit Schrägstrich
 * wählt die Vorschau die Schreibweise (Tag/Monat oder Monat/Tag); ein Wechsel prüft sofort neu.
 */
export function ImportAssistent({ mitGesundheit }: { mitGesundheit: boolean }) {
  // „Andere Datei wählen“ beginnt von vorn (neuer Zustand der Actions)
  const [runde, setRunde] = useState(0);
  return <Ablauf key={runde} mitGesundheit={mitGesundheit} neuBegonnen={runde > 0} vonVorn={() => setRunde((r) => r + 1)} />;
}

function Ablauf({ mitGesundheit, neuBegonnen, vonVorn }: { mitGesundheit: boolean; neuBegonnen: boolean; vonVorn: () => void }) {
  const t = useTranslations('verwaltung.schuelertabelle.import');
  // Nach „Andere Datei wählen“ (nicht beim ersten Aufruf) steht der Fokus gleich im Dateifeld statt im Leeren
  const dateiFeld = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (neuBegonnen) dateiFeld.current?.focus();
  }, [neuBegonnen]);
  const [pruefung, pruefen, prueft] = useActionState<ImportZustand, FormData>(pruefeSchuelerImport, {});
  const [uebernahme, uebernehmen, uebernimmt] = useActionState<ImportZustand, FormData>(uebernehmeSchuelerImport, {});
  // Welche Rückmeldung ist die jüngste? (Ein Fehler beim Übernehmen gilt nicht mehr, sobald neu geprüft wird.)
  const [zuletzt, setZuletzt] = useState<'pruefung' | 'uebernahme'>('pruefung');
  // Neu geprüft, weil die Schreibweise der Geburtsdaten gewechselt wurde? Dann bleibt der Fokus an der Auswahl und die
  // neue Zusammenfassung wird angesagt (statt den Fokus zur Zusammenfassung zu ziehen).
  const datumGewechselt = useRef(false);
  const [ansageNachDatum, setAnsageNachDatum] = useState(false);
  const pruefeNeu = (fd: FormData) => {
    setZuletzt('pruefung');
    setAnsageNachDatum(datumGewechselt.current);
    pruefen(fd);
  };
  const uebernimm = (fd: FormData) => {
    setZuletzt('uebernahme');
    setAnsageNachDatum(false);
    uebernehmen(fd);
  };
  const v = pruefung.vorschau;
  const ergebnis = useRef<HTMLDivElement>(null);
  // Nach jeder Prüfung (und jedem Fehler) den Fokus auf die Rückmeldung – Bildschirmleser lesen sie vor; nach einem
  // Wechsel der Schreibweise zurück auf die gewählte Schreibweise
  useEffect(() => {
    if (!(pruefung.vorschau || pruefung.fehler || uebernahme.fehler)) return;
    const wurzel = ergebnis.current;
    const auswahl = datumGewechselt.current ? wurzel?.querySelector<HTMLElement>('input[name="datumsReihenfolge"]:checked') : null;
    datumGewechselt.current = false;
    (auswahl ?? wurzel?.querySelector<HTMLElement>('[tabindex="-1"]'))?.focus();
  }, [pruefung, uebernahme]);
  const fehler = zuletzt === 'uebernahme' ? uebernahme.fehler : v ? undefined : pruefung.fehler;
  const ansage =
    ansageNachDatum && v && !prueft
      ? `${t('datum.ansage', { schreibweise: t(`datum.kurz.${v.datumsReihenfolge}`) })} ${t('zusammenfassung', {
          zeilen: v.anzahl.zeilen,
          gut: v.anzahl.uebernehmbar,
          fehler: v.anzahl.fehler,
          dubletten: v.anzahl.dubletten,
          leer: v.anzahl.leer,
        })}`
      : '';

  return (
    <div className="flex flex-col gap-6">
      <ol className="grid gap-3 md:grid-cols-3">
        {(['eins', 'zwei', 'drei'] as const).map((s, i) => (
          <li
            key={s}
            className={cn(karte, 'flex-row items-start gap-3 p-4 md:p-4', (i === 0 && !v) || (i === 2 && v) ? 'border-gruen-700' : '')}
          >
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-gruen-700 font-display text-20 font-bold text-weiss"
            >
              {i + 1}
            </span>
            <span className="text-16">{t(`schritte.${s}`)}</span>
          </li>
        ))}
      </ol>

      {!v ? <DateiWaehlen aktion={pruefeNeu} laeuft={prueft} feldRef={dateiFeld} /> : null}

      {/* Ansage nach einem Wechsel der Schreibweise (der Fokus bleibt an der Auswahl) */}
      <p aria-live="polite" className="sr-only">
        {ansage}
      </p>

      <div ref={ergebnis} className="flex flex-col gap-4">
        {fehler ? (
          <Meldung art="fehler" fokus>
            {t(`fehler.${fehler}`)}
          </Meldung>
        ) : null}
        {v ? (
          <Vorschau
            key={v.kennung}
            v={v}
            mitGesundheit={mitGesundheit}
            pruefen={pruefeNeu}
            prueft={prueft}
            uebernehmen={uebernimm}
            uebernimmt={uebernimmt}
            vonVorn={vonVorn}
            beimDatumWechsel={() => {
              datumGewechselt.current = true;
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function Optionen({ geschlecht, klasse }: { geschlecht: string; klasse: string }) {
  const t = useTranslations('verwaltung.schuelertabelle');
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <label className="flex min-w-0 flex-col gap-1 font-bold">
        {t('import.geschlecht')}
        <select name="geschlecht" defaultValue={geschlecht} className={feldKlein}>
          <option value="">{t('import.geschlechtKeins')}</option>
          {GESCHLECHTER_TABELLE.map((g) => (
            <option key={g} value={g}>
              {t(`geschlecht.${g}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col gap-1 font-bold">
        {t('import.klasseWennLeer')}
        <select name="klasseWennLeer" defaultValue={klasse} className={feldKlein}>
          <option value="">{t('import.klasseKeine')}</option>
          {KLASSEN_VERWALTUNG.map((k) => (
            <option key={k} value={k}>
              {t(`klasse.${k}`)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

/**
 * React setzt ein Formular nach jeder Action zurück (`form.reset()`) – auch nach einer Fehlermeldung. Die Auswahlen
 * zeigten dann „nicht übernehmen“, obwohl der Zustand (und damit die Übernahme) unverändert blieb, und Geschlecht und
 * Klasse gingen verloren. Die Eingaben bleiben deshalb stehen; eine neue Datei beginnt mit einer neuen Vorschau.
 */
const behalteEingaben = (e: FormEvent<HTMLFormElement>) => e.preventDefault();

/** Schritt 1: Datei und Optionen. */
function DateiWaehlen({
  aktion,
  laeuft,
  feldRef,
}: {
  aktion: (fd: FormData) => void;
  laeuft: boolean;
  feldRef: RefObject<HTMLInputElement | null>;
}) {
  const t = useTranslations('verwaltung.schuelertabelle.import');
  const hinweis = useId();
  return (
    <form action={aktion} onReset={behalteEingaben} className={cn(karte, 'gap-5')} noValidate>
      <label className="flex min-w-0 flex-col gap-2 font-bold">
        <span className="flex items-center gap-2">
          <FileUp aria-hidden className="size-5 text-gruen-700" />
          {t('datei')}
        </span>
        <input
          ref={feldRef}
          type="file"
          name="datei"
          accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
          required
          aria-describedby={hinweis}
          className="min-h-12 w-full max-w-full min-w-0 rounded-md border-2 border-dashed border-rand bg-papier p-3 text-18 font-normal file:mr-4 file:min-h-12 file:cursor-pointer file:rounded-md file:border-0 file:bg-gruen-700 file:px-4 file:font-bold file:text-weiss hover:border-gruen-700"
        />
      </label>
      <p id={hinweis} className="-mt-3 text-16 text-tinte-2">
        {t('dateiHinweis')}
      </p>
      <Optionen geschlecht="" klasse="" />
      <Button type="submit" className="druck self-start" disabled={laeuft}>
        {laeuft ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : <FileSearch aria-hidden />}
        {laeuft ? t('prueft') : t('pruefen')}
      </Button>
    </form>
  );
}

type VorschauDaten = NonNullable<ImportZustand['vorschau']>;

/** Schreibweisen der Schrägstrich-Daten in der Auswahl. */
const REIHENFOLGEN: readonly DatumsReihenfolge[] = ['tm', 'mt'];

/** Schritt 2 und 3: Vorschau, Zuordnung ändern und neu prüfen, übernehmen. */
function Vorschau({
  v,
  mitGesundheit,
  pruefen,
  prueft,
  uebernehmen,
  uebernimmt,
  vonVorn,
  beimDatumWechsel,
}: {
  v: VorschauDaten;
  mitGesundheit: boolean;
  pruefen: (fd: FormData) => void;
  prueft: boolean;
  uebernehmen: (fd: FormData) => void;
  uebernimmt: boolean;
  vonVorn: () => void;
  beimDatumWechsel: () => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const [zuordnung, setZuordnung] = useState<Zuordnung>(v.zuordnung);
  const felder = IMPORT_FELDER.filter((f) => mitGesundheit || f !== 'gesundheit');
  const ordne = (i: number, f: ImportFeld | null) =>
    // Jedes Feld höchstens einmal: die andere Spalte mit diesem Feld wird frei
    setZuordnung((alt) => alt.map((x, j) => (j === i ? f : f !== null && x === f ? null : x)));
  const laeuft = prueft || uebernimmt;
  const a = v.anzahl;
  const neuPruefenKnopf = useRef<HTMLButtonElement>(null);
  // Schreibweise wählbar, sobald die Datei Schrägstrich-Daten hat – außer sie mischt beide (dann entscheidet keine Wahl)
  const erkennung = v.datumsErkennung;
  const datumWahl = erkennung === 'tm' || erkennung === 'mt' || erkennung === 'unklar';
  // Gesundheit von Hand zugeordnet (Stand der Auswahl, auch vor dem Neu-Prüfen): Zahl der Zeilen und Pflicht-Häkchen
  const gesundheitZugeordnet = mitGesundheit && zuordnung.includes('gesundheit');
  const geprueft = zuordnung.length === v.zuordnung.length && zuordnung.every((f, i) => f === v.zuordnung[i]);
  const gesundheitZeilen = geprueft ? a.gesundheit : null;
  // Übernehmen nur, was die Vorschau gezeigt hat: nach geänderter Zuordnung erst neu prüfen
  const erstNeuPruefen = !geprueft;

  return (
    <form onReset={behalteEingaben} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="inhalt" value={v.inhalt} />
      <input type="hidden" name="dateiname" value={v.dateiname} />
      <input type="hidden" name="zuordnung" value={JSON.stringify(zuordnung)} />

      <Meldung art={a.uebernehmbar > 0 ? 'info' : 'fehler'} fokus>
        <span className="flex flex-col gap-1">
          <span>{t('import.vorschau', { datei: v.dateiname || '–' })}</span>
          <span className="font-normal">
            {t('import.kopfZeile', { zeile: v.kopfZeile })}{' '}
            {t('import.zusammenfassung', { zeilen: a.zeilen, gut: a.uebernehmbar, fehler: a.fehler, dubletten: a.dubletten, leer: a.leer })}
          </span>
        </span>
      </Meldung>
      {v.gesundheitIgnoriert ? <Meldung art="info">{t('import.gesundheitIgnoriert')}</Meldung> : null}
      {v.gesundheitNichtZugeordnet && !gesundheitZugeordnet ? <Meldung art="info">{t('import.gesundheit.nichtZugeordnet')}</Meldung> : null}
      {erkennung === 'gemischt' ? <Meldung art="info">{t('import.datumGemischt')}</Meldung> : null}

      {datumWahl ? (
        <section className={karte} aria-labelledby="import-datum">
          <h2 id="import-datum" className="font-display text-24 font-bold">
            {t('import.datum.titel')}
          </h2>
          {erkennung === 'unklar' ? (
            <Warnung titel={t('import.datum.unklar')}>{t('import.datum.unklarText')}</Warnung>
          ) : erkennung !== v.datumsReihenfolge ? (
            <Warnung titel={t('import.datum.widerspruch', { schreibweise: t(`import.datum.kurz.${erkennung}`) })} />
          ) : (
            <p className="text-16">{t('import.datum.erkannt', { schreibweise: t(`import.datum.kurz.${erkennung}`) })}</p>
          )}
          <div
            role="radiogroup"
            aria-labelledby="import-datum"
            aria-describedby="import-datum-hinweis"
            className="grid gap-2 sm:grid-cols-2"
          >
            {REIHENFOLGEN.map((r) => (
              <label
                key={r}
                className="flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-md border border-rand bg-weiss p-3.5 has-checked:border-gruen-700 has-checked:bg-gruen-50 has-disabled:cursor-wait"
              >
                <input
                  type="radio"
                  name="datumsReihenfolge"
                  value={r}
                  defaultChecked={v.datumsReihenfolge === r}
                  disabled={laeuft}
                  onChange={(e) => {
                    // Sofort neu prüfen – derselbe Weg wie „Zuordnung übernehmen und neu prüfen“ (nie ohne diesen Knopf:
                    // das Formular hat selbst keine Aktion)
                    const knopf = neuPruefenKnopf.current;
                    if (!knopf) return;
                    beimDatumWechsel();
                    e.currentTarget.form?.requestSubmit(knopf);
                  }}
                  className="size-5 shrink-0 accent-gruen-700"
                />
                <span className="font-bold">{t(`import.datum.${r}`)}</span>
              </label>
            ))}
          </div>
          <p id="import-datum-hinweis" className="text-16 text-tinte-2">
            {t('import.datum.hinweis')}
          </p>
        </section>
      ) : null}

      <section className={karte} aria-labelledby="import-zuordnung">
        <h2 id="import-zuordnung" className="font-display text-24 font-bold">
          {t('import.zuordnung')}
        </h2>
        <p className="text-16 text-tinte-2">{t('import.zuordnungHinweis')}</p>
        <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
          {v.koepfe.map((kopf, i) => (
            <label key={i} className="flex min-w-0 flex-col gap-1">
              <span className="font-bold break-words">
                {kopf.trim() || t('import.spalteLeer')}
                <span className="sr-only"> – {t('import.spalteFeld')}</span>
              </span>
              <select
                value={zuordnung[i] ?? ''}
                onChange={(e) => ordne(i, (e.currentTarget.value || null) as ImportFeld | null)}
                className={cn(feldKlein, zuordnung[i] ? 'border-gruen-700' : '')}
              >
                <option value="">{t('import.nichtUebernehmen')}</option>
                {felder.map((f) => (
                  <option key={f} value={f}>
                    {t(`import.feld.${f}`)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <Optionen geschlecht={v.geschlecht} klasse={v.klasseWennLeer} />
        <Button ref={neuPruefenKnopf} type="submit" variant="outline" formAction={pruefen} disabled={laeuft} className="druck self-start">
          {prueft ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : <RotateCcw aria-hidden />}
          {prueft ? t('import.prueft') : t('import.neuPruefen')}
        </Button>
      </section>

      {v.pruefen.length ? (
        <section className={cn(karte, 'border-warnung')} aria-labelledby="import-pruefen">
          <h2 id="import-pruefen" className="flex items-center gap-2 font-display text-24 font-bold">
            <CircleAlert aria-hidden className="size-6 text-warnung" />
            {t('import.pruefenTitel', { anzahl: a.fehler + a.dubletten })}
          </h2>
          <p className="text-16 text-tinte-2">{t('import.pruefenText')}</p>
          <ZeilenTabelle zeilen={v.pruefen} mitHinweisen beschriftung={t('import.pruefenTitel', { anzahl: a.fehler + a.dubletten })} />
        </section>
      ) : null}

      {v.beispiele.length ? (
        <section className={karte} aria-labelledby="import-beispiele">
          <h2 id="import-beispiele" className="font-display text-24 font-bold">
            {t('import.beispieleTitel', { anzahl: v.beispiele.length })}
          </h2>
          <ZeilenTabelle zeilen={v.beispiele} beschriftung={t('import.beispieleTitel', { anzahl: v.beispiele.length })} />
        </section>
      ) : null}

      {gesundheitZugeordnet ? (
        <section className={cn(karte, 'border-warnung')} aria-labelledby="import-gesundheit">
          <h2 id="import-gesundheit" className="flex items-center gap-2 font-display text-24 font-bold">
            <HeartPulse aria-hidden className="size-6 text-warnung" />
            {t('import.gesundheit.titel')}
          </h2>
          <p className="text-16 font-bold">
            {gesundheitZeilen === null ? t('import.gesundheit.neuPruefen') : t('import.gesundheit.anzahl', { anzahl: gesundheitZeilen })}
          </p>
          {gesundheitZeilen ? (
            <>
              <label className="flex min-h-12 cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  name="gesundheitBestaetigt"
                  value="ja"
                  aria-describedby="import-gesundheit-hinweis"
                  className="mt-1 size-6 shrink-0 accent-gruen-700"
                />
                <span className="font-bold">
                  {t('import.gesundheit.bestaetigen')} <span className="font-normal text-tinte-2">{t('import.gesundheit.pflicht')}</span>
                </span>
              </label>
              <p id="import-gesundheit-hinweis" className="text-16 text-tinte-2">
                {t('import.gesundheit.hinweis')}
              </p>
            </>
          ) : null}
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          size="lg"
          formAction={uebernehmen}
          disabled={laeuft || a.uebernehmbar === 0 || erstNeuPruefen}
          aria-describedby={erstNeuPruefen ? 'import-erst-pruefen' : undefined}
          className="druck"
        >
          {uebernimmt ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Upload aria-hidden />}
          {uebernimmt ? t('import.uebernimmt') : t('import.uebernehmen', { anzahl: a.uebernehmbar })}
        </Button>
        <Button type="button" variant="ghost" onClick={vonVorn} disabled={laeuft}>
          {t('import.andereDatei')}
        </Button>
      </div>
      {/* Steht immer im Dokument, damit der Hinweis beim Erscheinen angesagt wird */}
      <p id="import-erst-pruefen" role="status" className="-mt-3 text-16 font-bold text-warnung">
        {erstNeuPruefen ? t('import.erstNeuPruefen') : null}
      </p>
    </form>
  );
}

/** Deutlicher Hinweis (Warnfarbe) in der Vorschau; als Status für Bildschirmleser. */
function Warnung({ titel, children }: { titel: string; children?: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-md border border-warnung bg-warnung-toenung px-4 py-3 text-16 text-warnung"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="flex flex-col gap-1">
        <span className="font-bold">{titel}</span>
        {children ? <span>{children}</span> : null}
      </div>
    </div>
  );
}

/** Zeilen der Vorschau: so kommen sie an (Beispiele) bzw. was nicht passt (Prüfen). */
function ZeilenTabelle({
  zeilen,
  mitHinweisen = false,
  beschriftung,
}: {
  zeilen: VorschauZeile[];
  mitHinweisen?: boolean;
  beschriftung: string;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const ts = useTranslations('verwaltung.shell');
  const angaben = (z: VorschauZeile) =>
    [
      z.geburtsdatum ? datumDe(z.geburtsdatum) : null,
      z.klasse ? t(`klasseKurz.${z.klasse as KlasseVerwaltung}`) : null,
      z.geschlecht ? t(`geschlecht.${z.geschlecht as GeschlechtTabelle}`) : null,
      ...z.eltern.map(
        (e) => [e.name, e.telefon].filter(Boolean).join(' · ') + (e.rolle ? ` (${t(`rolle.${e.rolle as ElternRolle}`)})` : ''),
      ),
    ].filter(Boolean);
  // Scrollbarer Rahmen wie TabellenRahmen (Muster 7): per Tastatur erreichbar, benannt, Hinweis unter 768 px
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-16 text-tinte-2 md:hidden">{ts('wischen')}</p>
      <div role="region" aria-label={beschriftung} tabIndex={0} className="relative min-w-0 overflow-x-auto rounded-md border border-linie">
        <table className="w-full min-w-176 border-separate border-spacing-0 text-left text-16">
          <caption className="sr-only">{beschriftung}</caption>
          <thead>
            <tr>
              {(['zeile', 'name', 'angaben', ...(mitHinweisen ? (['hinweise'] as const) : [])] as const).map((s) => (
                <th key={s} scope="col" className="border-b border-linie bg-sand px-3 py-2 font-bold">
                  {t(`import.${s}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {zeilen.map((z) => (
              <tr key={z.zeile} className="even:bg-papier">
                <td className="border-b border-linie px-3 py-2 align-top tabular-nums">{z.zeile}</td>
                <th scope="row" className="border-b border-linie px-3 py-2 align-top font-bold">
                  {`${z.vorname} ${z.nachname}`.trim() || '–'}
                </th>
                <td className="border-b border-linie px-3 py-2 align-top">
                  <span className="flex flex-wrap gap-x-3 gap-y-1">
                    {angaben(z).map((x, i) => (
                      <span key={i}>{x}</span>
                    ))}
                    {z.formular ? <span className={pilleGut}>{t('import.formularZurueck')}</span> : null}
                    {z.abgemeldet ? <span className={pilleNeutral}>{t('import.abgemeldetMarke')}</span> : null}
                    {z.notiz ? <span className={pilleNeutral}>{t('import.notizMarke')}</span> : null}
                    {z.gesundheit ? <span className={pilleNeutral}>{t('import.gesundheitMarke')}</span> : null}
                  </span>
                </td>
                {mitHinweisen ? (
                  <td className="border-b border-linie px-3 py-2 align-top">
                    <ul className="flex flex-col gap-1">
                      {z.fehler.map((f, i) => (
                        <li key={i} className="font-bold text-fehler">
                          {t(`import.fehlerArt.${f.art}`, { feld: t(`import.feld.${f.feld}`) })}
                        </li>
                      ))}
                      {z.dublette ? <li className="font-bold text-warnung">{t('import.dublette')}</li> : null}
                    </ul>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
