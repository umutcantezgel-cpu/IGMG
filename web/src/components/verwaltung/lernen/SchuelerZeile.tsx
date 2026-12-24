'use client';

import { Check, CreditCard, Eye, Plus, StickyNote } from 'lucide-react';
import { LadeStern } from '@/components/website/ornament/LadeStern';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { KLASSEN_FARBE } from '@/components/verwaltung/lernen/Klassenbuch';
import { pille } from '@/components/verwaltung/lernen/stil';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { KLASSEN_VERWALTUNG } from '@/lib/lernen/schueler';
import { alterText, datumDe, GESCHLECHTER_TABELLE, type ElternZelle, type SchuelerZeile, type Spalte } from '@/lib/lernen/tabelle';
import { cn } from '@/lib/utils';
import { GESUNDHEIT_MAX, NAME_MAX, NR_MAX } from '@/lib/validierung/schuelertabelle';

/**
 * Eine Zeile der Schülertabelle (ADR 0054): Anzeige je Spalte und der Editor in der Zelle. Tastatur und Fokus steuert
 * die Tabelle selbst über Ereignis-Delegation (`SchuelerTabelle.tsx`, Attribut `data-zelle="zeile:spalte"`), damit eine
 * Zeile nur neu zeichnet, wenn sich ihre Daten, ihre aktive Zelle oder ihr Speicherstand ändern.
 */

/** Wie eine Spalte bearbeitet wird: in der Zelle (Text, Datum, Auswahl), als Haken, im Dialog oder gar nicht. */
export type SpaltenArt = 'text' | 'datum' | 'auswahl' | 'haken' | 'eltern' | 'notiz' | 'status' | 'fest';

export const SPALTEN_ART: Record<Spalte, SpaltenArt> = {
  nr: 'text',
  vorname: 'text',
  nachname: 'text',
  geburtsdatum: 'datum',
  alter: 'fest',
  klasse: 'auswahl',
  geschlecht: 'auswahl',
  eltern1: 'eltern',
  eltern2: 'eltern',
  formular: 'haken',
  gesundheit: 'text',
  sepa: 'fest',
  notiz: 'notiz',
  status: 'status',
};

/** Mindestbreiten je Spalte (Abstands-Skala der Tokens). */
export const SPALTEN_BREITE: Record<Spalte, string> = {
  nr: 'min-w-24',
  vorname: 'min-w-38',
  nachname: 'min-w-38',
  geburtsdatum: 'min-w-40',
  alter: 'min-w-24',
  klasse: 'min-w-48',
  geschlecht: 'min-w-36',
  eltern1: 'min-w-72',
  eltern2: 'min-w-72',
  formular: 'min-w-40',
  gesundheit: 'min-w-60',
  sepa: 'min-w-44',
  notiz: 'min-w-64',
  status: 'min-w-44',
};

/**
 * Feste Spalten beim seitlichen Blättern: ab 768 px Vor- und Nachname nebeneinander, am Telefon eine Spalte mit beiden.
 * Die feste Breite von „Vorname“ ist zugleich der Abstand des Nachnamens zum Rand.
 */
export const FESTE_SPALTE: Partial<Record<Spalte, string>> = {
  vorname: 'sticky left-0 z-1 w-38 max-w-38',
  nachname: 'md:sticky md:left-38 md:z-1 md:w-38 md:max-w-38',
};

/** Spalten, die „Gitter zu“ ganz verdeckt; bei den Eltern verdeckt es nur die Telefonnummer */
export const VERTRAULICH: ReadonlySet<Spalte> = new Set<Spalte>(['gesundheit', 'sepa', 'notiz']);

const MAX: Partial<Record<Spalte, number>> = { nr: NR_MAX, vorname: NAME_MAX, nachname: NAME_MAX, gesundheit: GESUNDHEIT_MAX };

/** Textspalten mit mehreren Zeilen (aus dem Textfeld der Voranmeldung): Editor ist ein Textbereich, Umschalt+Enter = neue Zeile. */
export const MEHRZEILIG: ReadonlySet<Spalte> = new Set<Spalte>(['gesundheit']);

/**
 * Wert zum Vergleichen und Speichern – auf Original und Eingabe gleich angewandt, damit Öffnen und Enter ohne Änderung
 * nie speichert: mehrzeilig mit einheitlichen Zeilenenden (der Textbereich liefert nur `\n`, die Datenbank kann `\r\n`
 * aus einem Formular enthalten), einzeilig ohne Zeilenumbrüche (wie das Textfeld des Browsers), außen ohne Leerraum.
 */
export function vergleichsWert(spalte: Spalte, wert: string): string {
  if (MEHRZEILIG.has(spalte)) return wert.replace(/\r\n?/g, '\n').trim();
  if (SPALTEN_ART[spalte] === 'text') return wert.replace(/[\r\n]/g, '').trim();
  return wert.trim();
}

/** Unvollständiges Datum im Datumsfeld: Der Browser meldet dann den Wert „“ – das ist kein Löschen. */
const datumUnvollstaendig = (el: Element) => el instanceof HTMLInputElement && el.type === 'date' && el.validity.badInput;

/** Richtung nach dem Speichern wie in einer Tabellenkalkulation: Enter nach unten, Tab nach rechts (mit Umschalt zurück). */
export type Richtung = 'runter' | 'hoch' | 'rechts' | 'links' | null;

/** Wert einer Zelle als Text für den Editor. */
export function editorWert(z: SchuelerZeile, s: Spalte): string {
  switch (s) {
    case 'nr':
      return z.nr ?? '';
    case 'vorname':
      return z.vorname;
    case 'nachname':
      return z.nachname;
    case 'geburtsdatum':
      return z.geburtsdatum ?? '';
    case 'klasse':
      return z.klasse ?? '';
    case 'geschlecht':
      return z.geschlecht ?? '';
    case 'gesundheit':
      return z.gesundheit ?? '';
    default:
      return '';
  }
}

/**
 * Editor in der Zelle: Enter/Tab speichert und geht weiter, Esc bricht ab, Verlassen speichert. Mehrzeilige Spalten
 * (Gesundheit) bekommen einen Textbereich: Enter speichert, Umschalt+Enter beginnt eine neue Zeile. Unverändert
 * (verglichen mit dem Wert beim Öffnen) meldet der Editor `null` – dann wird nichts gespeichert. Ein unvollständiges Datum
 * speichert nie: Enter/Tab lassen den Editor mit Fehlermeldung offen, Verlassen bricht ab (`onAbbruch(true)`).
 */
function ZellenEditor({
  spalte,
  wert,
  anfang,
  label,
  onFertig,
  onAbbruch,
}: {
  spalte: Spalte;
  wert: string;
  /** Beim Lostippen: das erste Zeichen ersetzt den Inhalt (leer = Inhalt löschen) */
  anfang?: string;
  label: string;
  /** `wert` null: unverändert, nichts zu speichern */
  onFertig: (wert: string | null, richtung: Richtung) => void;
  /** `ungueltigesDatum`: beim Verlassen war das Datum unvollständig (nicht gespeichert, Fokus bleibt, wo er hinging) */
  onAbbruch: (ungueltigesDatum?: boolean) => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const kennung = useId();
  const erledigt = useRef(false);
  // Auswahl mit der Maus übernimmt sofort; mit der Tastatur erst Enter, Tab oder Verlassen
  const zeiger = useRef(false);
  // Wert beim Öffnen: Nur eine echte Änderung wird gespeichert (auch wenn die Zeile inzwischen neu gezeichnet wurde)
  const [original] = useState(wert);
  // Zähler der Meldungen „ungültiges Datum“: jede neu eingehängt und damit erneut angesagt
  const [ungueltig, setUngueltig] = useState(0);
  const art = SPALTEN_ART[spalte];
  const mehrzeilig = MEHRZEILIG.has(spalte);
  const fertig = (w: string, r: Richtung) => {
    if (erledigt.current) return;
    erledigt.current = true;
    onFertig(vergleichsWert(spalte, w) === vergleichsWert(spalte, original) ? null : w, r);
  };
  const taste = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    e.stopPropagation();
    const el = e.currentTarget;
    if (e.key === 'Escape') {
      e.preventDefault();
      erledigt.current = true;
      onAbbruch();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      // Umschalt+Enter im Textbereich: neue Zeile (Standard des Browsers); Enter beim Zusammensetzen (IME) gehört dorthin
      if ((e.key === 'Enter' && mehrzeilig && e.shiftKey) || e.nativeEvent.isComposing) return;
      e.preventDefault();
      if (datumUnvollstaendig(el)) {
        setUngueltig((n) => n + 1);
        return;
      }
      fertig(el.value, e.key === 'Enter' ? (e.shiftKey ? 'hoch' : 'runter') : e.shiftKey ? 'links' : 'rechts');
    }
  };
  const verlassen = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (datumUnvollstaendig(e.currentTarget)) {
      if (erledigt.current) return;
      erledigt.current = true;
      onAbbruch(true);
      return;
    }
    fertig(e.currentTarget.value, null);
  };
  const markiere = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (art !== 'text') return;
    const ende = e.currentTarget.value.length;
    // Enter/F2: alles markiert (gleich überschreiben oder mit Pfeil ans Ende); Lostippen: Schreibmarke ans Ende
    if (anfang === undefined) e.currentTarget.select();
    else e.currentTarget.setSelectionRange(ende, ende);
  };
  const feld =
    'min-h-12 w-full min-w-0 rounded-sm border-2 border-gruen-700 bg-weiss px-2 text-16 font-normal text-tinte aria-invalid:border-fehler';
  if (art === 'auswahl') {
    return (
      <select
        // eslint-disable-next-line jsx-a11y/no-autofocus -- der Editor erscheint auf Wunsch der Person an Ort und Stelle
        autoFocus
        aria-label={label}
        defaultValue={wert}
        className={feld}
        onKeyDown={taste}
        onPointerDown={() => {
          zeiger.current = true;
        }}
        onChange={(e) => {
          if (zeiger.current) fertig(e.currentTarget.value, null);
        }}
        onBlur={verlassen}
      >
        <option value="">{t('tabelle.keineAngabe')}</option>
        {spalte === 'klasse'
          ? KLASSEN_VERWALTUNG.map((k) => (
              <option key={k} value={k}>
                {t(`klasse.${k}`)}
              </option>
            ))
          : GESCHLECHTER_TABELLE.map((g) => (
              <option key={g} value={g}>
                {t(`geschlecht.${g}`)}
              </option>
            ))}
      </select>
    );
  }
  if (mehrzeilig) {
    return (
      <>
        <textarea
          // eslint-disable-next-line jsx-a11y/no-autofocus -- der Editor erscheint auf Wunsch der Person an Ort und Stelle
          autoFocus
          aria-label={label}
          aria-describedby={`${kennung}-hinweis`}
          defaultValue={anfang ?? wert}
          maxLength={MAX[spalte]}
          rows={3}
          // aus: Manche Browser senden den Text dafür an ihren Anbieter (Gesundheitsangaben, Art. 9 DSGVO)
          spellCheck={false}
          autoComplete="off"
          className={cn(feld, 'block resize-y py-1.5')}
          onFocus={markiere}
          onKeyDown={taste}
          onBlur={verlassen}
        />
        <span id={`${kennung}-hinweis`} className="sr-only">
          {t('tabelle.mehrzeilig')}
        </span>
      </>
    );
  }
  return (
    <>
      <input
        // eslint-disable-next-line jsx-a11y/no-autofocus -- der Editor erscheint auf Wunsch der Person an Ort und Stelle
        autoFocus
        type={art === 'datum' ? 'date' : 'text'}
        aria-label={label}
        aria-invalid={ungueltig ? true : undefined}
        aria-describedby={ungueltig ? `${kennung}-fehler` : undefined}
        defaultValue={anfang ?? wert}
        maxLength={MAX[spalte]}
        spellCheck={false}
        autoComplete="off"
        className={feld}
        onFocus={markiere}
        onKeyDown={taste}
        onBlur={verlassen}
      />
      {ungueltig ? (
        // key: Auch dieselbe Meldung wird beim nächsten Enter/Tab neu eingehängt und erneut angesagt
        <span key={ungueltig} id={`${kennung}-fehler`} role="alert" className="mt-1 block text-16 font-bold text-fehler">
          {t('tabelle.datumUnvollstaendig')}
        </span>
      ) : null}
    </>
  );
}

function ElternAnzeige({ e, gitter }: { e: ElternZelle; gitter: boolean }) {
  const t = useTranslations('verwaltung.schuelertabelle');
  return (
    <span className="flex min-w-0 flex-col">
      <span className="font-bold">{e.name || t('tabelle.keineAngabe')}</span>
      {e.rolle || e.telefon ? (
        <span className="whitespace-nowrap text-tinte-2 tabular-nums">
          {e.rolle ? t(`rolle.${e.rolle}`) : null}
          {e.rolle && e.telefon ? ' · ' : null}
          {e.telefon && gitter ? (
            <span className="gitter-davor inline-block">
              <span>{e.telefon}</span>
              <span className="sr-only">{t('gitter.verdeckt')}</span>
            </span>
          ) : (
            e.telefon
          )}
        </span>
      ) : null}
    </span>
  );
}

/** Kleines Angebot in leeren Zellen und in der Statusspalte; sichtbar, sobald die Zeile berührt oder fokussiert ist. */
function Angebot({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      data-angebot
      className="inline-flex items-center gap-1 rounded-pill border border-dashed border-rand px-2 text-16 whitespace-nowrap text-tinte-2 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none"
    >
      {children}
    </span>
  );
}

/** Inhalt einer Zelle in der Anzeige. `offen`: aktive Zelle – lange Texte klappen auf. */
function ZellenInhalt({
  z,
  s,
  heute,
  offen,
  bearbeitbar,
  gitter,
}: {
  z: SchuelerZeile;
  s: Spalte;
  heute: string;
  offen: boolean;
  bearbeitbar: boolean;
  gitter: boolean;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const kurz = offen ? 'whitespace-pre-wrap break-words' : 'line-clamp-2 break-words';
  switch (s) {
    case 'nr':
      return <span className="tabular-nums">{z.nr}</span>;
    case 'vorname':
      return (
        <>
          <span className="block truncate">{z.vorname}</span>
          {/* Telefon: Der Nachname steht mit in der festen Spalte; vorgelesen wird er in seiner eigenen */}
          <span aria-hidden className="block truncate font-normal text-tinte-2 md:hidden">
            {z.nachname}
          </span>
        </>
      );
    case 'nachname':
      return <span>{z.nachname}</span>;
    case 'geburtsdatum':
      return <span className="tabular-nums">{datumDe(z.geburtsdatum)}</span>;
    case 'alter':
      return <span className="tabular-nums">{alterText(z.geburtsdatum, heute)}</span>;
    case 'klasse':
      return z.klasse ? <span className={cn(pille, KLASSEN_FARBE[z.klasse].flaeche)}>{t(`klasseKurz.${z.klasse}`)}</span> : null;
    case 'geschlecht':
      return z.geschlecht ? <span>{t(`geschlecht.${z.geschlecht}`)}</span> : null;
    case 'eltern1':
    case 'eltern2': {
      const e = s === 'eltern1' ? z.eltern1 : z.eltern2;
      if (e) return <ElternAnzeige e={e} gitter={gitter} />;
      return bearbeitbar ? (
        <Angebot>
          <Plus className="size-4" />
          {t('tabelle.elternPlus')}
        </Angebot>
      ) : null;
    }
    case 'formular':
      return (
        <span className="flex items-center gap-2">
          {/* Trefferfläche 48 × 48 px (WCAG 2.5.8, K-11) über ::after */}
          <span
            aria-hidden
            data-haken
            className={cn(
              'inline-flex size-6 shrink-0 items-center justify-center rounded-sm border-2 transition-colors motion-reduce:transition-none',
              z.formularZurueckAm ? 'border-gruen-950 bg-gruen-950 text-weiss' : 'border-rand bg-weiss',
              bearbeitbar && 'relative cursor-pointer after:absolute after:-inset-3',
            )}
          >
            {z.formularZurueckAm ? <Check className="size-4" strokeWidth={3} /> : null}
          </span>
          {z.formularZurueckAm ? (
            <span className="text-tinte-2 tabular-nums">
              <span className="sr-only">{t('tabelle.formularJa', { datum: datumDe(z.formularZurueckAm) })}</span>
              <span aria-hidden>{datumDe(z.formularZurueckAm)}</span>
            </span>
          ) : (
            <span className="sr-only">{t('tabelle.formularNein')}</span>
          )}
        </span>
      );
    case 'gesundheit':
      return z.gesundheit ? <span className={kurz}>{z.gesundheit}</span> : null;
    case 'sepa':
      return z.sepa ? (
        <span className="flex items-center gap-1.5">
          <CreditCard aria-hidden className="size-4 shrink-0 text-gruen-700" />
          <span className="sr-only">{t('tabelle.sepaJa')}:</span>
          <span className="whitespace-nowrap tabular-nums">{z.sepa}</span>
        </span>
      ) : (
        <span className="text-tinte-2">
          <span aria-hidden>{t('tabelle.keineAngabe')}</span>
          <span className="sr-only">{t('tabelle.sepaNein')}</span>
        </span>
      );
    case 'notiz':
      if (z.notiz)
        return (
          <span className="flex min-w-0 flex-col">
            <span className={offen ? kurz : 'line-clamp-1 break-all'}>{z.notiz.text}</span>
            <span className="flex items-center gap-1.5 whitespace-nowrap text-tinte-2">
              <StickyNote aria-hidden className="size-4 shrink-0" />
              <span className="tabular-nums">{t('notiz.von', { datum: datumDe(z.notiz.am), kuerzel: z.notiz.kuerzel })}</span>
              {z.notizen > 1 ? <span>· {t('tabelle.weitereNotizen', { anzahl: z.notizen - 1 })}</span> : null}
            </span>
          </span>
        );
      return bearbeitbar ? (
        <Angebot>
          <Plus className="size-4" />
          {t('tabelle.notizPlus')}
        </Angebot>
      ) : null;
    case 'status':
      return (
        <span className="flex items-center justify-between gap-3">
          <span className="flex flex-col whitespace-nowrap">
            <Statusstern ton={z.status === 'aktiv' ? 'gut' : z.status === 'pausiert' ? 'warnung' : 'offen'} className="font-bold">
              {t(`status.${z.status}`)}
            </Statusstern>
            {z.status === 'beendet' && z.abgemeldetAm ? (
              <span className="text-tinte-2 tabular-nums">{t('tabelle.abgemeldetAm', { datum: datumDe(z.abgemeldetAm) })}</span>
            ) : null}
          </span>
          {bearbeitbar ? <Angebot>{z.status === 'beendet' ? t('tabelle.wiederPlus') : t('tabelle.abmeldenPlus')}</Angebot> : null}
        </span>
      );
  }
}

export type ZeilenBearbeitung = { spalte: Spalte; anfang?: string } | null;

/** Eine Tabellenzeile. Der Vorname ist Zeilenkopf; der Name bleibt beim waagerechten Blättern links stehen. */
export function SchuelerZeile({
  zeile,
  zi,
  spalten,
  aktivSi,
  bearbeitung,
  laufend,
  gespeichert,
  neu,
  heute,
  bearbeitbar,
  gitter = false,
  onFertig,
  onAbbruch,
}: {
  zeile: SchuelerZeile;
  zi: number;
  spalten: readonly Spalte[];
  /** Spaltenindex der aktiven Zelle, wenn sie in dieser Zeile liegt (roving tabindex) */
  aktivSi: number | null;
  bearbeitung: ZeilenBearbeitung;
  /** Spalten dieser Zeile, deren Speichern gerade läuft (kommagetrennt, damit die Eigenschaft vergleichbar bleibt) */
  laufend: string;
  /** Spalte, deren Speichern gerade gelungen ist (kurzes Häkchen) */
  gespeichert: Spalte | null;
  neu: boolean;
  heute: string;
  /** Spalten, die diese Person bearbeiten darf */
  bearbeitbar: ReadonlySet<Spalte>;
  /** „Gitter zu“: Vertrauliches ist verdeckt, behält aber seinen Platz */
  gitter?: boolean;
  /** Editor fertig; `wert` null = unverändert */
  onFertig: (wert: string | null, richtung: Richtung) => void;
  /** Editor abgebrochen; `ungueltigesDatum`: beim Verlassen mit unvollständigem Datum */
  onAbbruch: (ungueltigesDatum?: boolean) => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const name = `${zeile.vorname} ${zeile.nachname}`.trim();
  const laeuft = laufend ? laufend.split(',') : [];
  return (
    <tr
      data-id={zeile.id}
      data-gleitet={zeile.id}
      className={cn('group even:bg-papier focus-within:bg-gruen-50 hover:bg-gruen-50', neu && 'tritt-auf')}
    >
      {spalten.map((s, si) => {
        const darf = bearbeitbar.has(s);
        const imEditor = bearbeitung?.spalte === s;
        const Zelle = s === 'vorname' ? 'th' : 'td';
        const speichert = laeuft.includes(s);
        const verdeckt = gitter && VERTRAULICH.has(s);
        return (
          <Zelle
            key={s}
            scope={s === 'vorname' ? 'row' : undefined}
            data-zelle={`${zi}:${si}`}
            // Solange der Editor offen ist, liegt nur er im Tab-Weg: Er verdeckt seine Zelle (WCAG 2.5.8)
            tabIndex={aktivSi === si && !imEditor ? 0 : -1}
            aria-readonly={darf ? undefined : true}
            aria-busy={speichert || undefined}
            className={cn(
              'relative h-12 border-b border-linie px-3 py-0.5 text-left align-middle text-16 leading-tight font-normal',
              'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gruen-950',
              SPALTEN_BREITE[s],
              darf && 'cursor-cell',
              // Editor und Zeile sind gleich hoch: Beim Bearbeiten springt nichts
              imEditor && 'px-1 py-0',
              speichert && 'text-tinte-2',
              verdeckt && 'gitter-davor',
              FESTE_SPALTE[s] && [
                FESTE_SPALTE[s],
                'bg-weiss font-bold group-even:bg-papier group-focus-within:bg-gruen-50 group-hover:bg-gruen-50',
              ],
              // Kante in der Farbe der Klasse, wie ihr Reiter im Register
              s === 'vorname' && ['border-l-8 max-md:border-r', KLASSEN_FARBE[zeile.klasse ?? 'ohne'].kante],
              // Am Telefon rückt der Nachname nach hinten; bis der Browser das weiß, bleibt er dort verborgen statt zu springen
              s === 'nachname' && ['md:border-r', si === 1 && 'max-md:hidden'],
            )}
          >
            {imEditor ? (
              <ZellenEditor
                spalte={s}
                wert={editorWert(zeile, s)}
                anfang={bearbeitung.anfang}
                label={t('tabelle.editor', { spalte: t(`spalte.${s}`), name })}
                onFertig={onFertig}
                onAbbruch={onAbbruch}
              />
            ) : (
              // Verdeckt klappt nichts auf: Auch die Länge eines Textes verrät sich nicht durch eine springende Zeile
              <ZellenInhalt z={zeile} s={s} heute={heute} offen={aktivSi === si && !verdeckt} bearbeitbar={darf} gitter={gitter} />
            )}
            {verdeckt ? <span className="sr-only">{t('gitter.verdeckt')}</span> : null}
            {speichert ? (
              <LadeStern className="absolute top-1 right-1 size-4 text-tinte-3" />
            ) : gespeichert === s ? (
              <Check aria-hidden className="blendet-ein absolute top-1 right-1 size-4 text-gruen-700" strokeWidth={3} />
            ) : null}
          </Zelle>
        );
      })}
      <td className="h-12 border-b border-linie px-2 align-middle leading-tight">
        <NextLink
          href={`/verwaltung/lernende/${zeile.id}`}
          data-zelle={`${zi}:${spalten.length}`}
          tabIndex={aktivSi === spalten.length ? 0 : -1}
          aria-label={t('tabelle.oeffnenLabel', { name })}
          className="flex min-h-12 w-fit items-center gap-1.5 rounded-pill px-3 font-bold whitespace-nowrap text-gruen-700 no-underline hover:bg-gruen-100 hover:text-gruen-800 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gruen-950"
        >
          <Eye aria-hidden className="size-5" />
          {t('tabelle.oeffnen')}
        </NextLink>
      </td>
    </tr>
  );
}
