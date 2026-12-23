'use client';

import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useContext, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useReihenzug, Zuggeist, Zuggriff } from '@/components/verwaltung/bewegung/Reihenzug';
import { useWandern } from '@/components/verwaltung/bewegung/useWandern';
import { fokussiereSichtbar } from '@/components/verwaltung/speicherleiste';
import { cn } from '@/lib/utils';
import { benenne, ersteReihe, feldId, naechsteReihe, sprachstand, stelleIn, versetze, zaehlePlatzhalter } from './hilfen';
import { FehlerKontext, NurLesenKontext, OHNE_FEHLER, SprachKontext, SprungKontext, type Sprung } from './kontext';
import { Sprachsterne, Sprachwahl } from './Sprachwahl';

/** Name und Beizeile einer Zeile, wenn das erste Textfeld allein nicht genügt. */
type Benennung<T> = {
  /** Name aus dem Inhalt; ohne Angabe das erste ausgefüllte Textfeld */
  nameVon?: (eintrag: T) => string;
  /** Kurze Beizeile, z. B. Jahr oder Amt */
  zusatzVon?: (eintrag: T) => string | undefined;
};

/**
 * Ein Eintrag: geschlossen eine Zeile mit seinem Namen und dem Stand der Übersetzung, offen das Blatt mit den Feldern. Die Felder
 * entstehen erst beim ersten Öffnen; ihre Werte liegen im Formular, nicht hier.
 */
function Eintrag({
  pfad,
  nr,
  name,
  zusatz,
  wert,
  offen,
  sofort,
  neu,
  mitSprachen,
  erster,
  letzter,
  umschalten,
  abgleichen,
  bewege,
  entferne,
  griff,
  children,
  ...reihe
}: Omit<ComponentProps<'li'>, 'children'> & {
  pfad: string;
  nr: number;
  name: string;
  zusatz?: string;
  wert: unknown;
  offen: boolean;
  /** Ohne Bewegung auf- oder zuklappen (Sprung zu einem Feld, Platz halten) */
  sofort: boolean;
  neu: boolean;
  mitSprachen: boolean;
  erster: boolean;
  letzter: boolean;
  umschalten: (kopf: HTMLElement) => void;
  /** Der Browser hat selbst aufgeklappt (Suche auf der Seite, Sprungmarke) */
  abgleichen: (offen: boolean) => void;
  bewege: (richtung: -1 | 1) => void;
  entferne: () => void;
  griff: ComponentProps<'span'>;
  children: () => ReactNode;
}) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const nurLesen = useContext(NurLesenKontext);
  const { sprache } = useContext(SprachKontext);
  const fehler = Object.keys(useContext(FehlerKontext)).some((p) => p === pfad || p.startsWith(`${pfad}.`));
  const [gesehen, setGesehen] = useState(offen);
  if (offen && !gesehen) setGesehen(true);
  const id = feldId(pfad);
  const stelle = t('eintrag', { nr });
  const stand = mitSprachen ? sprachstand(wert) : null;
  const platzhalter = zaehlePlatzhalter(wert);
  return (
    <li {...reihe} data-offen={offen || undefined} data-fest={nurLesen || undefined} className={cn('eintrag zugreihe', neu && 'tritt-auf')}>
      {nurLesen ? (
        <span aria-hidden className="eintrag-nr">
          {nr}
        </span>
      ) : (
        <Zuggriff {...griff} className="eintrag-nr">
          {nr}
          <GripVertical className="size-4" />
        </Zuggriff>
      )}
      <details
        open={offen}
        data-sofort={sofort || undefined}
        onToggle={(e) => {
          if (e.target === e.currentTarget && e.currentTarget.open !== offen) abgleichen(e.currentTarget.open);
        }}
      >
        <summary
          id={`${id}-kopf`}
          onClick={(e) => {
            e.preventDefault();
            umschalten(e.currentTarget);
          }}
        >
          <span className="sr-only">{stelle}: </span>
          <span className={cn('eintrag-name', !name && 'font-normal text-tinte-2')}>{name || t('ohneText')}</span>
          <span className="eintrag-stand">
            {zusatz && !fehler ? <span className="eintrag-zusatz">{zusatz}</span> : null}
            {fehler ? (
              <span className="flex items-center gap-1.5 font-bold text-fehler">
                <CircleAlert aria-hidden className="size-5" />
                {t('stand.fehler')}
              </span>
            ) : null}
            {platzhalter > 0 ? (
              <span className="flex">
                <span aria-hidden className="platzhalterpunkt" />
                <span className="sr-only">{t('offenePlatzhalter', { anzahl: platzhalter })}.</span>
              </span>
            ) : null}
            {stand ? <Sprachsterne stand={stand} pfad={pfad} /> : null}
          </span>
          <ChevronDown aria-hidden />
        </summary>
        {gesehen ? (
          <div className={cn('eintrag-blatt', stand && !zusatz && !fehler && platzhalter === 0 && 'max-md:-mt-4')}>
            {stand ? <Sprachwahl stand={stand} pfad={pfad} /> : null}
            {stand && sprache !== 'de' ? <p className="-mt-2 text-16 text-tinte-2">{t('uebersetzungenHinweis')}</p> : null}
            {children()}
            {nurLesen ? null : (
              <Button type="button" variant="outline" aria-label={`${t('entfernen')}: ${stelle}`} onClick={entferne} className="self-end">
                <Trash2 aria-hidden />
                {t('entfernen')}
              </Button>
            )}
          </div>
        ) : null}
      </details>
      {nurLesen ? null : (
        <div className="eintrag-pfeile">
          <Button
            id={`${id}-oben`}
            type="button"
            variant="ghost"
            size="icon"
            className="disabled:border-0 disabled:bg-transparent disabled:opacity-40"
            disabled={erster}
            aria-label={`${t('nachOben')}: ${stelle}`}
            onClick={() => bewege(-1)}
          >
            <ArrowUp aria-hidden />
          </Button>
          <Button
            id={`${id}-unten`}
            type="button"
            variant="ghost"
            size="icon"
            className="disabled:border-0 disabled:bg-transparent disabled:opacity-40"
            disabled={letzter}
            aria-label={`${t('nachUnten')}: ${stelle}`}
            onClick={() => bewege(1)}
          >
            <ArrowDown aria-hidden />
          </Button>
        </div>
      )}
    </li>
  );
}

/**
 * Wiederholbare Gruppe als Zeilen zum Aufklappen (ADR 0055): Jede Zeile heißt nach ihrem Inhalt, höchstens eine ist offen. Alle
 * Werte liegen im Formular und gehen im verborgenen Feld `inhalt` mit, ob eine Zeile offen ist oder nicht. Geordnet wird mit den
 * Pfeilen oder am Griff, die Zeilen wandern an ihren Platz. Ein Fehler nach dem Speichern öffnet den betroffenen Eintrag, ein
 * Sprung aus der Fehlerliste ebenso (`SprungKontext`).
 */
export function Liste<T>({
  pfad,
  titel,
  titelVerborgen,
  eintraege,
  onChange,
  neu,
  maximal,
  mitSprachen = true,
  vorn,
  nameVon = benenne,
  zusatzVon,
  renderEintrag,
}: Benennung<T> & {
  pfad: string;
  titel: string;
  /** Überschrift nur für Hilfstechnik, wenn sie den Abschnittstitel wiederholt (DP-C2 Befund 7). */
  titelVerborgen?: boolean;
  eintraege: readonly T[];
  onChange: (neue: T[]) => void;
  neu: () => T;
  maximal?: number;
  /** Aus, wenn die Einträge nur Adressen je Sprache enthalten */
  mitSprachen?: boolean;
  /** Eigener Knopf über der Liste, der einen vorbereiteten Eintrag oben anlegt; `ansage` steht danach darunter */
  vorn?: { symbol: ReactNode; text: string; neu: () => T; ansage: string };
  renderEintrag: (eintrag: T, index: number, aendern: (neu: T) => void) => ReactNode;
}) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const id = feldId(pfad);
  const nurLesen = useContext(NurLesenKontext);
  const { setze: setzeSprache } = useContext(SprachKontext);
  const feldfehler = useContext(FehlerKontext);
  const sprung = useContext(SprungKontext);
  const fehler = feldfehler[pfad] ? t(`fehler.${feldfehler[pfad]}`) : undefined;

  const [reihe, setReihe] = useState(() => ersteReihe(eintraege));
  const [offen, setOffen] = useState<string | null>(null);
  /** Diese Einträge klappen ohne Bewegung */
  const [sofort, setSofort] = useState<readonly (string | null)[]>([]);
  const [frisch, setFrisch] = useState<string | 'erwartet' | null>(null);
  const [letzteFehler, setLetzteFehler] = useState(OHNE_FEHLER);
  const [letzterSprung, setLetzterSprung] = useState<Sprung | null>(null);

  const oeffneSofort = (stelle: number) => {
    const schluessel = reihe.schluessel[stelle];
    if (schluessel === undefined) return;
    setSofort([offen, schluessel]);
    setOffen(schluessel);
  };
  if (reihe.eintraege !== eintraege) {
    const naechste = naechsteReihe(reihe, eintraege);
    setReihe(naechste);
    const dazu = naechste.schluessel.find((s) => !reihe.schluessel.includes(s));
    if (frisch === 'erwartet' && dazu) {
      setFrisch(dazu);
      setSofort([offen, dazu]);
      setOffen(dazu);
    }
  }
  if (feldfehler !== letzteFehler) {
    setLetzteFehler(feldfehler);
    const stellen = Object.keys(feldfehler)
      .map((p) => stelleIn(pfad, p))
      .filter((s) => s >= 0);
    if (stellen.length > 0) oeffneSofort(Math.min(...stellen));
  }
  if (sprung !== letzterSprung) {
    setLetzterSprung(sprung);
    if (sprung) oeffneSofort(stelleIn(pfad, sprung.pfad));
  }

  // Fokus nach dem Zeichnen, vor `useWandern`: Noch liegen alle Zeilen unbewegt an ihrem neuen Platz
  const fokus = useRef<readonly string[]>([]);
  useLayoutEffect(() => {
    const ziele = fokus.current;
    if (ziele.length === 0) return;
    fokus.current = [];
    const ziel = ziele.map((z) => document.getElementById(z)).find((el) => el && !(el as HTMLButtonElement).disabled && el.offsetParent);
    fokussiereSichtbar(ziel ?? document.getElementById(id));
  });
  const kasten = useRef<HTMLOListElement>(null);
  const merke = useWandern(kasten);
  const wandert = (schluessel: string) => `${id}:${schluessel}`;

  const versetzeNach = (von: number, nach: number, geist?: Element | null) => {
    if (von < 0 || nach < 0 || nach >= eintraege.length) return;
    merke(wandert(reihe.schluessel[von]), { ab: geist });
    onChange(versetze(eintraege, von, nach));
  };
  const bewege = (index: number, richtung: -1 | 1) => {
    const ziel = feldId(`${pfad}.${index + richtung}`);
    const [zuerst, sonst] = richtung === -1 ? ['oben', 'unten'] : ['unten', 'oben'];
    fokus.current = [`${ziel}-${zuerst}`, `${ziel}-${sonst}`, `${ziel}-kopf`];
    versetzeNach(index, index + richtung);
  };
  const { gezogen, geistRef, griff, reihe: zugreihe } = useReihenzug(reihe.schluessel.map(wandert), versetzeNach);

  const umschalten = (index: number, kopf: HTMLElement) => {
    const schluessel = reihe.schluessel[index];
    const bisher = offen === null ? -1 : reihe.schluessel.indexOf(offen);
    // Schließt darüber ein Eintrag, bleibt die angetippte Zeile stehen und die oberen rücken von oben nach
    const daruber = offen !== schluessel && bisher >= 0 && bisher < index;
    if (daruber) merke(null, { halte: kopf });
    setSofort(daruber ? [offen] : []);
    setOffen(offen === schluessel ? null : schluessel);
  };
  const entferne = (index: number) => {
    const nachbar = feldId(`${pfad}.${Math.min(index, eintraege.length - 2)}`);
    fokus.current = [`${nachbar}-kopf`, `${id}-hinzu`];
    merke();
    setOffen(null);
    onChange(eintraege.filter((_, j) => j !== index));
  };
  /** Neue Einträge öffnen sich und beginnen auf Deutsch: Nur diese Fassung ist Pflicht */
  const fuegeEin = (eintrag: T, oben: boolean) => {
    fokus.current = [`${feldId(`${pfad}.${oben ? 0 : eintraege.length}`)}-kopf`];
    merke();
    setzeSprache('de');
    setFrisch('erwartet');
    onChange(oben ? [eintrag, ...eintraege] : [...eintraege, eintrag]);
  };
  const voll = maximal !== undefined && eintraege.length >= maximal;

  return (
    <div
      role="group"
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-titel`}
      aria-describedby={fehler ? `${id}-fehler` : undefined}
      className="flex flex-col gap-3"
    >
      <h3 id={`${id}-titel`} className={cn('font-bold', titelVerborgen && 'sr-only')}>
        {titel}
      </h3>
      {fehler ? (
        <p id={`${id}-fehler`} className="flex items-start gap-1.5 text-16 font-bold text-fehler">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{fehler}</span>
        </p>
      ) : null}
      {vorn && !nurLesen ? (
        <div className="flex flex-col gap-2">
          <div>
            <Button type="button" variant="outline" disabled={voll} onClick={() => fuegeEin(vorn.neu(), true)}>
              {vorn.symbol}
              {vorn.text}
            </Button>
          </div>
          <p role="status" aria-live="polite" className="text-16 text-tinte-2">
            {vorn.ansage}
          </p>
        </div>
      ) : null}
      {eintraege.length === 0 ? <p className="text-16 text-tinte-2">{t('keineEintraege')}</p> : null}
      <ol ref={kasten} className="eintragsliste">
        {eintraege.map((eintrag, index) => {
          const schluessel = reihe.schluessel[index] ?? `${index}`;
          return (
            <Eintrag
              key={schluessel}
              {...zugreihe(wandert(schluessel))}
              griff={griff(wandert(schluessel))}
              pfad={`${pfad}.${index}`}
              nr={index + 1}
              name={nameVon(eintrag)}
              zusatz={zusatzVon?.(eintrag)}
              wert={eintrag}
              offen={schluessel === offen}
              sofort={sofort.includes(schluessel)}
              neu={schluessel === frisch}
              mitSprachen={mitSprachen}
              erster={index === 0}
              letzter={index === eintraege.length - 1}
              umschalten={(kopf) => umschalten(index, kopf)}
              abgleichen={(auf) => setOffen(auf ? schluessel : null)}
              bewege={(richtung) => bewege(index, richtung)}
              entferne={() => entferne(index)}
            >
              {() => renderEintrag(eintrag, index, (geaendert) => onChange(eintraege.map((x, j) => (j === index ? geaendert : x))))}
            </Eintrag>
          );
        })}
      </ol>
      {nurLesen ? null : voll ? (
        <p className="text-16 text-tinte-2">{t('maximal', { anzahl: maximal ?? 0 })}</p>
      ) : (
        <div>
          <Button id={`${id}-hinzu`} type="button" variant="outline" onClick={() => fuegeEin(neu(), false)}>
            <Plus aria-hidden />
            {t('hinzufuegen')}
          </Button>
        </div>
      )}
      {gezogen >= 0 ? <Zuggeist geistRef={geistRef}>{nameVon(eintraege[gezogen]) || t('ohneText')}</Zuggeist> : null}
    </div>
  );
}
