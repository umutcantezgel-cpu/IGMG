'use client';

import { ArrowDown, ArrowUp, GripVertical, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, Fragment, type ReactNode, useActionState, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useReihenzug, Zuggeist, Zuggriff } from '@/components/verwaltung/bewegung/Reihenzug';
import { useWandern } from '@/components/verwaltung/bewegung/useWandern';
import { PILLE } from '@/components/verwaltung/seiten/Ansichten';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Speichergriff } from '@/components/verwaltung/Speichergriff';
import { fokussiereSichtbar, useLeistenAbstand } from '@/components/verwaltung/speicherleiste';
import { cn } from '@/lib/utils';
import type { ReihenfolgeZustand } from './typen';

export type ReihenfolgeEintrag = {
  schluessel: string;
  titel: string;
  beschreibung?: string;
  sichtbar?: boolean;
  marke?: string;
  /** Als Band im Bücherstapel zeigen (Wissen): Farbe des Rückens, `blass` = nicht öffentlich */
  band?: { farbe: number; blass: boolean };
  /** Schema des Abschnitts: Die Liste wird damit zur Seite im Kleinen */
  bild?: ReactNode;
};
type Aktion = (vorher: ReihenfolgeZustand, fd: FormData) => Promise<ReihenfolgeZustand>;

const STAPELZEILE =
  'zugreihe grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 bg-weiss pr-3 shadow-s1 max-sm:py-0 md:gap-x-6 md:pr-5';
const ZEILE = 'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-3 md:gap-x-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]';

/** Stelle in der Reihenfolge als große Ziffer */
function Stelle({ nr, className }: { nr: number; className?: string }) {
  return (
    <span aria-hidden className={cn('w-12 text-center zeit text-36 leading-none text-gruen-800 md:text-48', className)}>
      {nr}
    </span>
  );
}

const LEDER = ['bg-zypresse text-weiss', 'bg-gruen-700 text-weiss', 'bg-koralle text-weiss', 'bg-salbei text-weiss', 'bg-gold text-tinte'];

/**
 * Buchrücken mit Bandnummer: Die Farbe gehört zum Thema und wandert beim Verschieben mit; nicht Öffentliches ist ungefärbt. Am
 * Rücken lässt sich der Band ziehen (`griff`).
 */
function Buchruecken({ nr, farbe, blass, rastet, griff }: { nr: number; farbe: number; blass?: boolean; rastet: boolean; griff: Griff }) {
  return (
    <span
      data-griff
      aria-hidden
      {...griff}
      className={cn(
        'buchruecken flex w-16 cursor-grab touch-none flex-col items-center justify-center gap-1 self-stretch zeit text-24 leading-none font-bold select-none md:w-28 md:flex-row md:gap-0 md:text-48',
        blass ? 'bg-linie text-tinte-2' : LEDER[farbe % LEDER.length],
      )}
    >
      <GripVertical className="size-5 shrink-0 opacity-70 md:size-6" />
      <span className={cn(rastet && 'plan-rastet')}>{nr}</span>
    </span>
  );
}
type Griff = Pick<ComponentProps<'span'>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onLostPointerCapture'>;

/** Der Abschnitt im Kleinen; ausgeblendet blass */
function Bild({ children, blass = false, rastet = false }: { children: ReactNode; blass?: boolean; rastet?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'block aspect-20/11 w-26 overflow-clip md:-my-3 md:w-64',
        'motion-safe:transition motion-safe:duration-(--dauer-wechsel)',
        blass && 'opacity-30 grayscale',
        rastet && 'plan-rastet',
      )}
    >
      {children}
    </span>
  );
}

/**
 * Reihenfolge per Tastatur (F-40; Muster wie der Menü-Editor): „Nach oben“ und „Nach unten“ je Eintrag (48 px), der
 * Fokus bleibt am verschobenen Knopf (am Rand wechselt er auf den Gegenknopf) und der Knopf bleibt über der klebenden
 * Speicherleiste im Bild (`speicherleiste.ts`, WCAG 2.4.11), eine Live-Region sagt die neue Stelle an. Die Zeilen wandern
 * an ihren neuen Platz (`useWandern`); am Griff lassen sie sich auch ziehen, nötig ist das nie. Optional je Eintrag „anzeigen“ (Startseite). Gespeichert wird erst mit „Speichern“: Die Liste geht als JSON
 * (Feld `ordnung`) an die Action, die sie erneut prüft. Texte aus dem Namensraum des Moduls.
 * Mit Bildern (Startseite) liegen die Einträge wie auf der echten Seite untereinander: Beim Verschieben wandert der Abschnitt
 * samt Bild, ausgeblendet wird er blass (ADR 0055). Die Themen des Wissens liegen als Bücherstapel (`band`).
 * Überschriften: Die Seite trägt die h1, der Editor eine h2 (nur für Screenreader) über der Liste, die Einträge h3 – so
 * springt die Folge nicht von h1 auf h3 (axe „heading-order“).
 */
export function ReihenfolgeEditor({
  aktion,
  eintraege,
  namensraum,
  mitSichtbarkeit = false,
  fest,
}: {
  aktion: Aktion;
  eintraege: ReihenfolgeEintrag[];
  /** Namensraum mit den Schlüsseln ueberschrift, nachOben, nachUnten, verschoben, stelle, speichern, speichert, gespeichert, ungespeichert, hinweis, fehler.* (und sichtbar, sichtbarName, eingeblendet, ausgeblendet, ausgeblendetMarke) */
  namensraum: string;
  mitSichtbarkeit?: boolean;
  /** Fester erster Eintrag (nicht verschiebbar), z. B. der Kopf der Startseite. */
  fest?: { titel: string; beschreibung: string; marke: string; bild?: ReactNode };
}) {
  const t = useTranslations(namensraum);
  const ts = useTranslations('verwaltung.editor.stand');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const [liste, setListe] = useState(eintraege);
  const [ansage, setAnsage] = useState('');
  // Ungespeicherte Änderungen: Zähler der Änderungen und Stand beim letzten Absenden (ohne setState im Effekt)
  const [aenderungen, setAenderungen] = useState(0);
  const [gesendet, setGesendet] = useState(0);
  const geaendert = zustand.gespeichert ? aenderungen !== gesendet : aenderungen > 0;
  const basis = useId();
  const fokusZiel = useRef<string | null>(null);
  const meldungRef = useRef<HTMLDivElement>(null);
  const leisteRef = useRef<HTMLDivElement>(null);
  const listeRef = useRef<HTMLOListElement>(null);
  /** Zuletzt abgelegte Zeile: Ihre Stelle rastet ein; `nr` spielt das bei jedem Ablegen neu */
  const [abgelegt, setAbgelegt] = useState<{ schluessel: string; nr: number }>();
  const versatz = fest ? 1 : 0;
  const anzahl = liste.length + versatz;
  const alsSeite = eintraege.some((e) => e.bild);
  const alsStapel = eintraege.some((e) => e.band);
  const kid = (schluessel: string, knopf: 'oben' | 'unten') => `${basis}-${schluessel}-${knopf}`;

  useEffect(() => {
    if (zustand.fehler) meldungRef.current?.focus();
  }, [zustand]);
  // Klebende Speicherleiste (WCAG 2.4.11): `scroll-padding-bottom` hält fokussierte Elemente über der Leiste
  useLeistenAbstand(leisteRef);
  // Nach dem Verschieben: Fokus am Knopf (am Rand auf dem Gegenknopf) und Knopf ganz ins Bild, über der Leiste
  useLayoutEffect(() => {
    const ziel = fokusZiel.current;
    if (!ziel) return;
    fokusZiel.current = null;
    const el = document.getElementById(ziel) as HTMLButtonElement | null;
    fokussiereSichtbar(
      el && !el.disabled
        ? el
        : document.getElementById(ziel.endsWith('-oben') ? ziel.replace(/-oben$/, '-unten') : ziel.replace(/-unten$/, '-oben')),
    );
  }, [liste]);
  const merke = useWandern(listeRef);

  const setzeAn = (i: number, j: number, geist?: Element | null) => {
    if (i < 0 || j < 0 || j >= liste.length) return;
    const e = liste[i];
    const neu = liste.filter((_, k) => k !== i);
    neu.splice(j, 0, e);
    merke(e.schluessel, { ab: geist });
    setListe(neu);
    setAenderungen((n) => n + 1);
    setAnsage(t('verschoben', { name: e.titel, nr: j + 1 + versatz, anzahl }));
    return e;
  };
  const bewege = (i: number, richtung: -1 | 1) => {
    const e = setzeAn(i, i + richtung);
    if (e) fokusZiel.current = kid(e.schluessel, richtung === -1 ? 'oben' : 'unten');
  };
  const { gezogen, geistRef, griff, reihe } = useReihenzug(
    liste.map((e) => e.schluessel),
    (von, nach, geist) => {
      const e = setzeAn(von, nach, geist);
      if (e) setAbgelegt((alt) => ({ schluessel: e.schluessel, nr: (alt?.nr ?? 0) + 1 }));
    },
  );
  const geist = liste[gezogen];
  const schalte = (i: number, sichtbar: boolean) => {
    const e = liste[i];
    setListe(liste.map((x, k) => (k === i ? { ...x, sichtbar } : x)));
    setAenderungen((n) => n + 1);
    setAnsage(t(sichtbar ? 'eingeblendet' : 'ausgeblendet', { name: e.titel }));
  };
  const wert = mitSichtbarkeit
    ? liste.map((e) => ({ schluessel: e.schluessel, sichtbar: e.sichtbar !== false }))
    : liste.map((e) => e.schluessel);

  return (
    <form action={absenden} onSubmit={() => setGesendet(aenderungen)} className="flex flex-col gap-5" noValidate>
      <p role="status" aria-live="polite" className="sr-only">
        {ansage}
      </p>
      <div ref={meldungRef} tabIndex={-1} className="outline-none">
        {zustand.fehler ? <Meldung art="fehler">{t(`fehler.${zustand.fehler}`)}</Meldung> : null}
      </div>
      <input type="hidden" name="ordnung" value={JSON.stringify(wert)} />
      <h2 id={`${basis}-titel`} className="sr-only">
        {t('ueberschrift')}
      </h2>
      <ol
        ref={listeRef}
        aria-labelledby={`${basis}-titel`}
        className={cn(
          'flex flex-col',
          alsSeite && 'border-2 border-tinte bg-weiss shadow-s2 max-md:-mx-4 max-md:border-x-0',
          alsStapel && 'gap-1.5 max-md:-mx-4',
          !alsSeite && !alsStapel && 'border-b-2 border-tinte',
        )}
      >
        {fest ? (
          <li className={cn(ZEILE, alsSeite && 'max-md:px-4 md:pr-5')}>
            {fest.bild ? <Bild>{fest.bild}</Bild> : <Stelle nr={1} />}
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-20 font-bold md:text-24">
                <span className="sr-only">{t('stelle', { nr: 1, anzahl })}: </span>
                {fest.titel}
              </h3>
              <p className="text-16 leading-snug text-tinte-2">{fest.beschreibung}</p>
            </div>
            <span className="inline-flex items-center gap-2 text-16 font-bold text-tinte-2 max-lg:col-span-2 lg:justify-self-end">
              <Lock aria-hidden className="size-5" />
              {fest.marke}
            </span>
          </li>
        ) : null}
        {liste.map((e, i) => {
          const sichtbar = e.sichtbar !== false;
          const nr = i + 1 + versatz;
          const rastet = abgelegt?.schluessel === e.schluessel;
          return (
            <li
              key={e.schluessel}
              {...reihe(e.schluessel)}
              className={cn(
                alsStapel ? STAPELZEILE : cn(ZEILE, 'zugreihe border-t-2 border-tinte'),
                alsSeite ? 'bg-weiss max-md:px-4 md:pr-5' : !alsStapel && 'bg-papier',
                !sichtbar && 'bg-papier',
              )}
            >
              <Fragment key={rastet ? abgelegt.nr : 0}>
                {e.bild ? (
                  <Bild blass={!sichtbar} rastet={rastet}>
                    {e.bild}
                  </Bild>
                ) : e.band ? (
                  <Buchruecken nr={nr} rastet={rastet} griff={griff(e.schluessel)} {...e.band} />
                ) : (
                  <Stelle nr={nr} className={cn(rastet && 'plan-rastet')} />
                )}
              </Fragment>
              <div className={cn('flex min-w-0 flex-col gap-1', alsStapel && 'py-3')}>
                <h3 className={cn('text-20 leading-tight font-bold md:text-24', !sichtbar && 'text-tinte-2')}>
                  <span className="sr-only">{t('stelle', { nr, anzahl })}: </span>
                  {e.titel}
                </h3>
                {e.beschreibung ? <p className="text-16 leading-snug wrap-anywhere text-tinte-2">{e.beschreibung}</p> : null}
                {e.marke || (mitSichtbarkeit && !sichtbar) ? (
                  <span className="mt-1 flex flex-wrap gap-2">
                    {e.marke ? <span className={cn(PILLE, 'bg-sand text-tinte-2')}>{e.marke}</span> : null}
                    {mitSichtbarkeit && !sichtbar ? (
                      <span className={cn(PILLE, 'bg-warnung-toenung text-warnung')}>{t('ausgeblendetMarke')}</span>
                    ) : null}
                  </span>
                ) : null}
              </div>
              <div className={cn('flex items-center justify-between gap-5 lg:justify-end', !alsStapel && 'max-lg:col-span-2')}>
                {mitSichtbarkeit ? (
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 font-bold">
                    <input
                      type="checkbox"
                      checked={sichtbar}
                      onChange={(ev) => schalte(i, ev.target.checked)}
                      aria-label={t('sichtbarName', { name: e.titel })}
                      className="size-6 shrink-0 accent-gruen-700"
                    />
                    <span>{t('sichtbar')}</span>
                  </label>
                ) : null}
                <div className={cn('ml-auto flex gap-2', alsStapel && 'max-sm:flex-col max-sm:gap-1')}>
                  {alsStapel ? null : <Zuggriff {...griff(e.schluessel)} />}
                  <Button
                    id={kid(e.schluessel, 'oben')}
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={i === 0}
                    aria-label={t('nachOben', { name: e.titel })}
                    onClick={() => bewege(i, -1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    id={kid(e.schluessel, 'unten')}
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={i === liste.length - 1}
                    aria-label={t('nachUnten', { name: e.titel })}
                    onClick={() => bewege(i, 1)}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <div
        ref={leisteRef}
        className="sticky bottom-0 z-(--ebene-kopf) -mx-4 flex flex-wrap items-center gap-3 border-t-2 border-tinte bg-papier px-4 py-3 md:mx-0 md:px-0"
      >
        <Speichergriff
          gross
          offen={geaendert}
          laeuft={laeuft}
          gespeichert={zustand.gespeichert}
          fertig={ts('fertig')}
          className="max-md:w-full"
        >
          {t('speichern')}
        </Speichergriff>
        <p className="text-16 text-tinte-2">
          {laeuft ? t('speichert') : geaendert ? t('ungespeichert') : zustand.gespeichert ? t('gespeichert') : t('hinweis')}
        </p>
        <span role="status" className="sr-only">
          {zustand.gespeichert && !laeuft ? <span key={zustand.gespeichert}>{t('gespeichert')}</span> : null}
        </span>
      </div>
      {geist ? <Zuggeist geistRef={geistRef}>{geist.titel}</Zuggeist> : null}
    </form>
  );
}
