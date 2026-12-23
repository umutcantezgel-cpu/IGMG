'use client';

import '@/app/gestaltung/mediathek.css';
import { type ChangeEvent, type RefObject, useActionState, useEffect, useRef, useState } from 'react';
import { CircleAlert, ImageUp, RefreshCw, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Feld } from '@/components/verwaltung/Feld';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Gitter } from '@/components/website/ornament/Gitter';
import { LadeStern } from '@/components/website/ornament/LadeStern';
import { DIREKT_MAX_BYTES, DIREKT_PFAD, neuerEingangsSchluessel } from '@/lib/medien/direkt';
import { aendern, hochladen, type MedienZustand } from '@/server/actions/medien';
import { Medienbild, dateigroesse } from './Medienkachel';

type Start = { altDe: string; altTr: string; altEn: string; bildrechte: string };

function useFokus(z: MedienZustand) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (z.fehler || z.ok) ref.current?.querySelector<HTMLElement>('[tabindex="-1"]')?.focus();
  }, [z]);
  return ref;
}

function TextFelder({ z, start, tv }: { z: MedienZustand; start: Start; tv: string }) {
  const t = useTranslations('verwaltung.medien');
  const fehler = (f: string) => (z.feldFehler?.[f] ? t(`fehler.${z.feldFehler[f]}` as never) : undefined);
  const wert = (f: keyof Start) => z.werte?.[f] ?? start[f];
  return (
    <>
      <Feld
        id="medium-alt-de"
        name="altDe"
        required
        label={t('hochladen.altDe')}
        pflicht={tv}
        hinweis={t('hochladen.altHinweis')}
        defaultValue={wert('altDe')}
        fehler={fehler('altDe')}
      />
      <details className="klapp" open={Boolean(start.altTr || start.altEn)}>
        <summary>{t('hochladen.uebersetzungen')}</summary>
        <div className="flex flex-col gap-4 py-3">
          <Feld
            id="medium-alt-tr"
            name="altTr"
            lang="tr"
            label={t('hochladen.altTr')}
            defaultValue={wert('altTr')}
            fehler={fehler('altTr')}
          />
          <Feld
            id="medium-alt-en"
            name="altEn"
            lang="en"
            label={t('hochladen.altEn')}
            defaultValue={wert('altEn')}
            fehler={fehler('altEn')}
          />
        </div>
      </details>
      <Feld
        id="medium-bildrechte"
        name="bildrechte"
        label={t('hochladen.bildrechte')}
        hinweis={t('hochladen.bildrechteHinweis')}
        defaultValue={wert('bildrechte')}
        fehler={fehler('bildrechte')}
      />
    </>
  );
}

/** Längste Kante beim Verkleinern im Browser (wie auf dem Server, `MAX_KANTE`). */
const KANTE = 2560;

/**
 * Verkleinert ein Bild im Browser auf höchstens `KANTE` px als WebP, bis es unter `grenze` Bytes liegt (ADR 0020:
 * Vercel nimmt höchstens 4,5 MB je Anfrage an). Der Server verarbeitet die Datei danach wie jede andere.
 */
async function verkleinere(datei: File, grenze: number): Promise<File | null> {
  const bild = await createImageBitmap(datei);
  const faktor = Math.min(1, KANTE / Math.max(bild.width, bild.height));
  const leinwand = document.createElement('canvas');
  leinwand.width = Math.round(bild.width * faktor);
  leinwand.height = Math.round(bild.height * faktor);
  leinwand.getContext('2d')?.drawImage(bild, 0, 0, leinwand.width, leinwand.height);
  bild.close();
  for (const qualitaet of [0.9, 0.82, 0.72]) {
    const blob = await new Promise<Blob | null>((fertig) => leinwand.toBlob(fertig, 'image/webp', qualitaet));
    if (blob && blob.size <= grenze) return new File([blob], `${datei.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' });
  }
  return null;
}

/** Was der Server annimmt (`MedienTyp`). `accept` gilt nur im Auswahldialog, nicht für hineingezogene Dateien. */
const ARTEN: readonly string[] = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

type Wahl = { name: string; groesse: number; typ: string; url?: string; antwort: MedienZustand };

const alsListe = (datei: File) => {
  const liste = new DataTransfer();
  liste.items.add(datei);
  return liste.files;
};

/**
 * Ziehen über das Fenster: Die Ablage leuchtet, und wo die Datei auch fällt, sie landet im Dateifeld. Das Feld nimmt eine Datei;
 * `mehrere` meldet, ob es mehr waren.
 */
function useDateiZiehen(feld: RefObject<HTMLInputElement | null>, mehrere: (ja: boolean) => void) {
  const [schwebt, setSchwebt] = useState(false);
  useEffect(() => {
    const ende = new AbortController();
    const mitDatei = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes('Files'));
    const drueber = (e: DragEvent) => {
      if (!mitDatei(e)) return;
      setSchwebt(true);
      e.preventDefault();
    };
    const weg = (e: DragEvent) => {
      if (!e.relatedTarget) setSchwebt(false);
    };
    const faellt = (e: DragEvent) => {
      setSchwebt(false);
      const dateien = e.dataTransfer?.files;
      if (!dateien || !mitDatei(e)) return;
      e.preventDefault();
      if (!dateien.length || !feld.current || feld.current.disabled) return;
      feld.current.files = alsListe(dateien[0]);
      feld.current.dispatchEvent(new Event('change', { bubbles: true }));
      mehrere(dateien.length > 1);
    };
    window.addEventListener('dragover', drueber, { signal: ende.signal });
    window.addEventListener('dragleave', weg, { signal: ende.signal });
    window.addEventListener('drop', faellt, { signal: ende.signal });
    return () => ende.abort();
  }, [feld, mehrere]);
  return schwebt;
}

/**
 * Hochladen (C11, ADR 0007): große Ablage, danach Vorschau und Angaben nebeneinander. Datei, Alt-Text (Pflicht), Bildrechte; nach Erfolg zur Detailseite. Liegt die Grenze des
 * Servers unter der Dateigröße (Vercel), werden Bilder vorher im Browser verkleinert. Große PDF-Dateien lädt der Browser
 * mit Vercel Blob direkt in den Speicher (`direkt`, ADR 0020, V-05); das Formular schickt dann nur den Eingangsschlüssel.
 * Ohne Direkt-Upload (andere Speicher) werden zu große PDF-Dateien wie bisher abgelehnt.
 */
export function HochladenFormular({ grenzeBytes, direkt = false }: { grenzeBytes: number; direkt?: boolean }) {
  const t = useTranslations('verwaltung.medien');
  const tv = useTranslations('verwaltung');
  // Erfolg leitet die Action selbst zur Detailseite weiter (kein router.push im Effekt, siehe hochladen())
  const [z, absenden, laeuft] = useActionState<MedienZustand, FormData>(hochladen, {});
  const ref = useFokus(z);
  const feld = useRef<HTMLInputElement>(null);
  const [wahl, setWahl] = useState<Wahl | null>(null);
  const [vorab, setVorab] = useState<{ fehler?: string; hinweis?: string }>({});
  const [eingang, setEingang] = useState<{ schluessel: string; name: string } | null>(null);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const [mehrere, setMehrere] = useState(false);
  const [ohneVorschau, setOhneVorschau] = useState<string>();
  const schwebt = useDateiZiehen(feld, setMehrere);
  const mb = Math.floor(grenzeBytes / 1_000_000);
  // Eine neue Auswahl löscht die Antwort des Servers zur vorigen Datei
  const dateiFehler = vorab.fehler ?? (z.feldFehler?.datei && wahl?.antwort !== z ? t(`fehler.${z.feldFehler.datei}` as never) : undefined);

  const vorschau = wahl?.url;
  useEffect(() => () => void (vorschau && URL.revokeObjectURL(vorschau)), [vorschau]);

  function zeige(neu: File | null) {
    setWahl(
      neu && {
        name: neu.name,
        groesse: neu.size,
        typ: neu.type,
        url: neu.type.startsWith('image/') ? URL.createObjectURL(neu) : undefined,
        antwort: z,
      },
    );
  }
  function ablehnen(eingabe: HTMLInputElement, fehler: string) {
    eingabe.value = '';
    zeige(null);
    setVorab({ fehler });
  }
  async function gewaehlt(e: ChangeEvent<HTMLInputElement>) {
    const eingabe = e.currentTarget;
    const neu = eingabe.files?.[0] ?? null;
    setVorab({});
    setMehrere(false);
    setEingang(null);
    if (neu && !ARTEN.includes(neu.type)) return ablehnen(eingabe, t('fehler.datei_typ'));
    zeige(neu);
    if (!neu || neu.size <= grenzeBytes) return;
    if (direkt && neu.type === 'application/pdf') {
      if (neu.size > DIREKT_MAX_BYTES) return ablehnen(eingabe, t('fehler.datei_zuGross'));
      setBeschaeftigt(true);
      setVorab({ hinweis: t('hochladen.direktLaeuft', { mb }) });
      try {
        const { upload } = await import('@vercel/blob/client');
        const ergebnis = await upload(neuerEingangsSchluessel(), neu, {
          access: 'private',
          handleUploadUrl: DIREKT_PFAD,
          contentType: 'application/pdf',
        });
        // Die große Datei geht nicht mehr über die Server Action, nur ihr Eingangsschlüssel
        eingabe.value = '';
        setEingang({ schluessel: ergebnis.pathname, name: neu.name });
        setVorab({ hinweis: t('hochladen.direktFertig', { name: neu.name }) });
      } catch {
        ablehnen(eingabe, t('fehler.direktFehlgeschlagen'));
      } finally {
        setBeschaeftigt(false);
      }
      return;
    }
    setBeschaeftigt(true);
    const kleiner = neu.type.startsWith('image/') ? await verkleinere(neu, grenzeBytes).catch(() => null) : null;
    setBeschaeftigt(false);
    if (!kleiner) return ablehnen(eingabe, t('fehler.datei_zuGrossServer', { mb }));
    eingabe.files = alsListe(kleiner);
    zeige(kleiner);
    setVorab({ hinweis: t('hochladen.verkleinert', { mb }) });
  }

  const beschriftung = (
    <label htmlFor="medium-datei" className="font-bold">
      {t('hochladen.datei')} <span className="font-normal">{tv('pflichtfeld')}</span>
    </label>
  );
  const meldungen = (
    <>
      {dateiFehler ? (
        <p id="medium-datei-fehler" className="flex items-start gap-2 bg-weiss p-3 text-16 font-bold text-fehler">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{dateiFehler}</span>
        </p>
      ) : null}
      {vorab.hinweis ? (
        <p role="status" className="text-16 text-lampe">
          {vorab.hinweis}
        </p>
      ) : null}
      {mehrere ? (
        <p role="status" className="text-16 text-lampe">
          {t('hochladen.nurEine')}
        </p>
      ) : null}
    </>
  );
  const titel = (
    <h2 id="medien-hochladen" className="text-30 leading-tight font-bold md:text-36">
      {t('hochladen.titel')}
    </h2>
  );
  const offen = Boolean(wahl || eingang || z.fehler);
  return (
    // React leert ein Formular nach jeder Antwort. Hier bliebe dann „Personen erkennbar“ offen, aber ohne Haken; darum bleibt alles stehen
    <form action={absenden} onReset={(e) => e.preventDefault()} className="ablage" data-offen={offen || undefined} noValidate>
      <div className="ablage-feld" data-schwebt={schwebt || undefined}>
        <Gitter art="acht" groesse={96} strich={1} className="ablage-muster" />
        {offen ? (
          <div className="ablage-vorschau">
            <Medienbild
              typ={wahl?.typ || 'application/pdf'}
              url={wahl?.url === ohneVorschau ? undefined : wahl?.url}
              onError={() => setOhneVorschau(wahl?.url)}
            />
            <div className="flex flex-col items-start gap-3">
              <div className="flex min-w-0 flex-col">
                {beschriftung}
                {wahl ? (
                  <span role="status" className="text-20 leading-tight font-bold wrap-anywhere">
                    {wahl.name} <span className="text-16 font-normal whitespace-nowrap">{dateigroesse(wahl.groesse)}</span>
                  </span>
                ) : null}
                <span id="medium-datei-hinweis" className="sr-only">
                  {t('hochladen.dateiHinweis')}
                </span>
              </div>
              {meldungen}
              {wahl?.typ === 'application/pdf' ? <p className="text-16">{t('hochladen.pdfHinweis')}</p> : null}
              <span aria-hidden className="ablage-knopf rounded-pill px-6">
                <RefreshCw className="size-5" />
                {t(wahl ? 'hochladen.andere' : 'hochladen.auswaehlen')}
              </span>
            </div>
          </div>
        ) : (
          <div className="ablage-saum">
            <span aria-hidden className="ablage-stern sternform">
              <ImageUp strokeWidth={1.5} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {titel}
              {beschriftung}
              <p id="medium-datei-hinweis" className="max-w-text text-16">
                {t('hochladen.dateiHinweis')}
              </p>
              {meldungen}
            </div>
            <div aria-hidden className="flex flex-col items-start gap-2 lg:items-center">
              <span className="ablage-knopf rounded-pill px-6">
                <Upload className="size-5" />
                {t('hochladen.auswaehlen')}
              </span>
              <span className="text-16 pointer-coarse:hidden">{t('hochladen.ablegen')}</span>
            </div>
          </div>
        )}
        <input
          ref={feld}
          id="medium-datei"
          type="file"
          name="datei"
          required
          accept={ARTEN.join(',')}
          onChange={gewaehlt}
          // Beim Verkleinern und beim Direkt-Upload gesperrt: sonst überschriebe das Ergebnis eine neue Auswahl
          disabled={beschaeftigt}
          aria-invalid={dateiFehler ? true : undefined}
          aria-describedby={['medium-datei-hinweis', dateiFehler ? 'medium-datei-fehler' : ''].filter(Boolean).join(' ')}
        />
      </div>
      <div className="ablage-angaben flex flex-col gap-5">
        {offen ? titel : null}
        <div ref={ref} className="empty:hidden">
          {z.fehler ? (
            <Meldung art="fehler" fokus>
              {t(`fehler.${z.fehler}` as never)}
            </Meldung>
          ) : null}
        </div>
        {eingang ? (
          <>
            <input type="hidden" name="eingang" value={eingang.schluessel} />
            <input type="hidden" name="eingangName" value={eingang.name} />
          </>
        ) : null}
        <TextFelder z={z} start={{ altDe: '', altTr: '', altEn: '', bildrechte: '' }} tv={tv('pflichtfeld')} />
        <PersonenFelder z={z} />
        <Button type="submit" size="lg" className="self-start max-sm:w-full" disabled={laeuft || beschaeftigt}>
          {laeuft || beschaeftigt ? <LadeStern /> : <Upload aria-hidden />}
          {laeuft ? t('hochladen.sendet') : t('hochladen.senden')}
        </Button>
      </div>
    </form>
  );
}

/**
 * K-29: Sind Personen erkennbar, bestätigt die hochladende Person die Einwilligung der Abgebildeten (bei Kindern die der
 * Eltern). Ohne Bestätigung lehnt der Server den Upload ab; die Angabe steht im Audit-Log. Das versteckte Feld sagt immer „ja“
 * oder „nein“: Ein verlorener Haken fällt dem Server auf, statt als „keine Personen“ zu gelten.
 */
function PersonenFelder({ z }: { z: MedienZustand }) {
  const t = useTranslations('verwaltung.medien');
  const [personen, setPersonen] = useState(z.werte?.personen === 'ja');
  const fehler = z.feldFehler?.einwilligung ? t(`fehler.${z.feldFehler.einwilligung}` as never) : undefined;
  return (
    <fieldset className="flex flex-col gap-1 border-t border-linie pt-4">
      <legend className="float-left w-full font-bold">{t('hochladen.personenTitel')}</legend>
      <input type="hidden" name="personen" value={personen ? 'ja' : 'nein'} />
      <label className="flex min-h-12 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          name="personen"
          value="ja"
          checked={personen}
          onChange={(e) => setPersonen(e.currentTarget.checked)}
          className="size-5 accent-gruen-700"
        />
        <span>{t('hochladen.personen')}</span>
      </label>
      {personen ? (
        <div className="flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="einwilligung"
              value="ja"
              required
              defaultChecked={z.werte?.einwilligung === 'ja'}
              aria-invalid={fehler ? true : undefined}
              aria-describedby={fehler ? 'medium-einwilligung-fehler' : undefined}
              className="mt-1 size-5 shrink-0 accent-gruen-700"
            />
            <span>{t('hochladen.einwilligung')}</span>
          </label>
          {fehler ? (
            <p id="medium-einwilligung-fehler" className="text-16 font-bold text-fehler">
              {fehler}
            </p>
          ) : null}
        </div>
      ) : null}
      <p className="text-16 text-tinte-2">{t('hochladen.personenHinweis')}</p>
    </fieldset>
  );
}

/** Alt-Text und Bildrechte ändern (C11). */
export function MediumTextFormular({ id, start, darf }: { id: string; start: Start; darf: boolean }) {
  const t = useTranslations('verwaltung.medien');
  const tv = useTranslations('verwaltung');
  const [z, absenden, laeuft] = useActionState<MedienZustand, FormData>(aendern, {});
  const ref = useFokus(z);
  return (
    <form action={absenden} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="id" value={id} />
      <div ref={ref}>
        {z.fehler ? (
          <Meldung art="fehler" fokus>
            {t(`fehler.${z.fehler}` as never)}
          </Meldung>
        ) : z.ok ? (
          <Meldung art="erfolg" fokus>
            {t('detail.gespeichert')}
          </Meldung>
        ) : null}
      </div>
      <fieldset disabled={!darf} className="flex flex-col gap-4">
        <TextFelder z={z} start={start} tv={tv('pflichtfeld')} />
      </fieldset>
      {darf ? (
        <Button type="submit" className="self-start" disabled={laeuft}>
          {t('detail.speichern')}
        </Button>
      ) : null}
    </form>
  );
}
