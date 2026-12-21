'use client';

import { LoaderCircle, UserMinus, UserPlus, UserRoundCheck } from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { feldKlein, pilleFehlerLang } from '@/components/verwaltung/lernen/stil';
import { ELTERN_ROLLEN, KLASSEN_VERWALTUNG } from '@/lib/lernen/schueler';
import { datumDe, GESCHLECHTER_TABELLE, type ElternZelle, type SchuelerZeile } from '@/lib/lernen/tabelle';
import { cn } from '@/lib/utils';
import { NAME_MAX, neueZeileSchema, NOTIZ_MAX, notizSchema, zellenEingabe, type NeueZeile } from '@/lib/validierung/schuelertabelle';

/**
 * Dialoge der Schülertabelle (ADR 0054): neue Zeile vom Papierformular, Elternteil, Notiz, Abmelden/Wiederaufnehmen.
 * Geprüft wird mit denselben Schemata wie auf dem Server (ADR 0005); Fehler bleiben im Dialog sichtbar. Nach dem
 * Schließen setzt `zurueck` den Fokus (in der Tabelle: auf die Zelle bzw. die neue Zeile).
 */

/** Letzter Wert ungleich null: Beim Schließen (Ausblenden) zeigt der Dialog weiter Titel und Name der Zeile. */
function useBehalten<T>(wert: T | null): T | null {
  const [letzter, setLetzter] = useState(wert);
  if (wert !== null && wert !== letzter) setLetzter(wert);
  return wert ?? letzter;
}

/** Antwort des Speicherns an den Dialog: null = gelungen (Dialog schließt), sonst Fehlerschlüssel und Feldfehler. */
export type DialogErgebnis = null | { grund: string; felder?: Record<string, string> };

type FehlerSchluessel =
  'pruefen' | 'pflicht' | 'zuLang' | 'datum' | 'telefon' | 'ungueltig' | 'nichtGefunden' | 'nrVergeben' | 'nichtVerfuegbar' | 'unbekannt';
const FEHLER: readonly string[] = [
  'pruefen',
  'pflicht',
  'zuLang',
  'datum',
  'telefon',
  'ungueltig',
  'nichtGefunden',
  'nrVergeben',
  'nichtVerfuegbar',
  'unbekannt',
];
const alsFehler = (s: string | undefined): FehlerSchluessel => (s && FEHLER.includes(s) ? (s as FehlerSchluessel) : 'pruefen');

/**
 * Antwort des Servers zeigen: Feldfehler am Feld (erst ins DOM, dann das erste ungültige Feld fokussieren – so liest der
 * Bildschirmleser den Fehler mit), sonst – oder wenn kein Feld passt – als Meldung. Vor dem Senden ist die alte Meldung
 * schon weg (`setAllgemein(null)`), damit auch eine gleichlautende neu erscheint und erneut angesagt wird.
 */
function zeigeAntwort(
  form: HTMLFormElement,
  r: { grund: string; felder?: Record<string, string> },
  setFehler: (f: Record<string, string>) => void,
  setAllgemein: (a: string | null) => void,
) {
  const felder = r.felder && Object.keys(r.felder).length ? r.felder : null;
  flushSync(() => {
    setFehler(felder ?? {});
    setAllgemein(felder ? null : r.grund);
  });
  if (!felder) return;
  const feld = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (feld) feld.focus();
  else setAllgemein(r.grund);
}

function Huelle({
  offen,
  titel,
  text,
  onSchliessen,
  zurueck,
  startFokus,
  children,
}: {
  offen: boolean;
  titel: string;
  text: string;
  onSchliessen: () => void;
  zurueck: () => void;
  /** Feld, das beim Öffnen den Fokus bekommt (sonst das erste) */
  startFokus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  return (
    <Dialog open={offen} onOpenChange={(o) => (o ? undefined : onSchliessen())}>
      <DialogContent
        showCloseButton={false}
        className="max-h-svh gap-5 overflow-y-auto border-linie bg-weiss p-6 text-tinte sm:max-w-xl"
        onOpenAutoFocus={(e) => {
          if (!startFokus?.current) return;
          e.preventDefault();
          startFokus.current.focus();
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          zurueck();
        }}
      >
        <DialogHeader className="gap-2 text-left">
          <DialogTitle className="font-display text-24 leading-tight font-bold">{titel}</DialogTitle>
          <DialogDescription className="text-16 text-tinte-2">{text}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function Feld({
  label,
  fehler,
  hinweis,
  children,
}: {
  label: string;
  fehler?: string;
  hinweis?: string;
  children: (a11y: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode;
}) {
  const id = useId();
  const beschreibung = [hinweis ? `${id}-h` : null, fehler ? `${id}-f` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {children({ id, 'aria-invalid': fehler ? true : undefined, 'aria-describedby': beschreibung })}
      {hinweis ? (
        <span id={`${id}-h`} className="text-16 text-tinte-2">
          {hinweis}
        </span>
      ) : null}
      {fehler ? (
        <span id={`${id}-f`} className="text-16 font-bold text-fehler">
          {fehler}
        </span>
      ) : null}
    </div>
  );
}

function Fuss({
  laufend,
  abbrechen,
  speichern,
  icon,
  onAbbrechen,
}: {
  laufend: boolean;
  abbrechen: string;
  speichern: string;
  icon?: ReactNode;
  onAbbrechen: () => void;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  return (
    <DialogFooter className="gap-3">
      <Button type="button" variant="outline" onClick={onAbbrechen}>
        {abbrechen}
      </Button>
      <Button type="submit" disabled={laufend}>
        {laufend ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : icon}
        {laufend ? t('tabelle.speichert') : speichern}
      </Button>
    </DialogFooter>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */

/** „Schüler/in hinzufügen“: Name und Klasse genügen, der Rest in der Tabelle. */
export function NeuDialog({
  offen,
  onSchliessen,
  zurueck,
  onAnlegen,
}: {
  offen: boolean;
  onSchliessen: () => void;
  zurueck: () => void;
  onAnlegen: (w: NeueZeile) => Promise<DialogErgebnis>;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const [laufend, setLaufend] = useState(false);
  const [fehler, setFehler] = useState<Record<string, string>>({});
  const [allgemein, setAllgemein] = useState<string | null>(null);
  const erstes = useRef<HTMLInputElement>(null);
  const absenden = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (laufend) return;
    const fd = new FormData(e.currentTarget);
    const p = neueZeileSchema.safeParse({
      vorname: fd.get('vorname'),
      nachname: fd.get('nachname'),
      klasse: fd.get('klasse'),
      geschlecht: fd.get('geschlecht'),
      geburtsdatum: fd.get('geburtsdatum'),
    });
    if (!p.success) {
      const f: Record<string, string> = {};
      for (const i of p.error.issues) f[String(i.path[0])] ??= i.message;
      flushSync(() => {
        setFehler(f);
        setAllgemein(null);
      });
      e.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    const form = e.currentTarget;
    // Alte Meldung weg: eine gleichlautende erscheint neu und wird erneut angesagt
    setFehler({});
    setAllgemein(null);
    setLaufend(true);
    const r = await onAnlegen(p.data);
    setLaufend(false);
    if (r) zeigeAntwort(form, r, setFehler, setAllgemein);
  };
  const f = (n: string) => (fehler[n] ? t(`fehler.${alsFehler(fehler[n])}`) : undefined);
  const schliessen = () => {
    setFehler({});
    setAllgemein(null);
    onSchliessen();
  };
  return (
    <Huelle offen={offen} titel={t('neu.titel')} text={t('neu.text')} onSchliessen={schliessen} zurueck={zurueck} startFokus={erstes}>
      <form noValidate onSubmit={absenden} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld label={t('neu.vorname')} fehler={f('vorname')}>
            {(a) => <input {...a} ref={erstes} name="vorname" required maxLength={NAME_MAX} autoComplete="off" className={feldKlein} />}
          </Feld>
          <Feld label={t('neu.nachname')} fehler={f('nachname')}>
            {(a) => <input {...a} name="nachname" required maxLength={NAME_MAX} autoComplete="off" className={feldKlein} />}
          </Feld>
          <Feld label={t('neu.klasse')} fehler={f('klasse')}>
            {(a) => (
              <select {...a} name="klasse" defaultValue="" className={feldKlein}>
                <option value="">{t('neu.keine')}</option>
                {KLASSEN_VERWALTUNG.map((k) => (
                  <option key={k} value={k}>
                    {t(`klasse.${k}`)}
                  </option>
                ))}
              </select>
            )}
          </Feld>
          <Feld label={t('neu.geschlecht')} fehler={f('geschlecht')}>
            {(a) => (
              <select {...a} name="geschlecht" defaultValue="" className={feldKlein}>
                <option value="">{t('neu.keine')}</option>
                {GESCHLECHTER_TABELLE.map((g) => (
                  <option key={g} value={g}>
                    {t(`geschlecht.${g}`)}
                  </option>
                ))}
              </select>
            )}
          </Feld>
          <Feld label={t('neu.geburtsdatum')} fehler={f('geburtsdatum')}>
            {(a) => <input {...a} type="date" name="geburtsdatum" className={feldKlein} />}
          </Feld>
        </div>
        {allgemein ? (
          <p role="alert" className={pilleFehlerLang}>
            {t(`fehler.${alsFehler(allgemein)}`)}
          </p>
        ) : null}
        <Fuss
          laufend={laufend}
          abbrechen={t('neu.abbrechen')}
          speichern={t('neu.speichern')}
          icon={<UserPlus aria-hidden />}
          onAbbrechen={schliessen}
        />
      </form>
    </Huelle>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */

/** Elternteil 1 oder 2: Name, Telefon, Rolle. Die E-Mail-Adresse bleibt unberührt (Detailansicht, Vier-Augen-Regel). */
export function ElternDialog({
  zeile,
  nr,
  onSchliessen,
  zurueck,
  onSpeichern,
}: {
  zeile: SchuelerZeile | null;
  nr: 1 | 2;
  onSchliessen: () => void;
  zurueck: () => void;
  onSpeichern: (wert: { name: string; telefon: string; rolle: string }) => Promise<DialogErgebnis>;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const [laufend, setLaufend] = useState(false);
  const [fehler, setFehler] = useState<Record<string, string>>({});
  const [allgemein, setAllgemein] = useState<string | null>(null);
  const anzeige = useBehalten(zeile);
  const vorher: ElternZelle | null = anzeige ? (nr === 1 ? anzeige.eltern1 : anzeige.eltern2) : null;
  const name = anzeige ? `${anzeige.vorname} ${anzeige.nachname}`.trim() : '';
  const schliessen = () => {
    setFehler({});
    setAllgemein(null);
    onSchliessen();
  };
  const absenden = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (laufend || !zeile) return;
    const fd = new FormData(e.currentTarget);
    const wert = { name: String(fd.get('name') ?? ''), telefon: String(fd.get('telefon') ?? ''), rolle: String(fd.get('rolle') ?? '') };
    const p = zellenEingabe.safeParse({ id: zeile.id, feld: nr === 1 ? 'eltern1' : 'eltern2', wert });
    if (!p.success) {
      const f: Record<string, string> = {};
      for (const i of p.error.issues) f[String(i.path.at(-1))] ??= i.message;
      flushSync(() => {
        setFehler(f);
        setAllgemein(null);
      });
      e.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    const form = e.currentTarget;
    // Alte Meldung weg: eine gleichlautende erscheint neu und wird erneut angesagt
    setFehler({});
    setAllgemein(null);
    setLaufend(true);
    const r = await onSpeichern(wert);
    setLaufend(false);
    if (!r) return schliessen();
    zeigeAntwort(form, r, setFehler, setAllgemein);
  };
  const f = (n: string) => (fehler[n] ? t(`fehler.${alsFehler(fehler[n])}`) : undefined);
  return (
    <Huelle offen={!!zeile} titel={t('eltern.titel', { nr, name })} text={t('eltern.text')} onSchliessen={schliessen} zurueck={zurueck}>
      {/* key: frische Vorbelegung je Zeile und Elternteil */}
      <form key={`${anzeige?.id}-${nr}`} noValidate onSubmit={absenden} className="flex flex-col gap-4">
        <Feld label={t('eltern.name')} fehler={f('name')}>
          {(a) => (
            <input {...a} name="name" defaultValue={vorher?.name ?? ''} maxLength={NAME_MAX} autoComplete="off" className={feldKlein} />
          )}
        </Feld>
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld label={t('eltern.telefon')} fehler={f('telefon')}>
            {(a) => (
              <input
                {...a}
                type="tel"
                inputMode="tel"
                name="telefon"
                defaultValue={vorher?.telefon ?? ''}
                maxLength={30}
                autoComplete="off"
                className={feldKlein}
              />
            )}
          </Feld>
          <Feld label={t('eltern.rolle')} fehler={f('rolle')}>
            {(a) => (
              <select {...a} name="rolle" defaultValue={vorher?.rolle ?? ''} className={feldKlein}>
                <option value="">{t('eltern.keine')}</option>
                {ELTERN_ROLLEN.map((r) => (
                  <option key={r} value={r}>
                    {t(`rolle.${r}`)}
                  </option>
                ))}
              </select>
            )}
          </Feld>
        </div>
        {allgemein ? (
          <p role="alert" className={pilleFehlerLang}>
            {t(`fehler.${alsFehler(allgemein)}`)}
          </p>
        ) : null}
        <Fuss laufend={laufend} abbrechen={t('eltern.abbrechen')} speichern={t('eltern.speichern')} onAbbrechen={schliessen} />
      </form>
    </Huelle>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */

/** Neue Notiz (Spalte „Not“): Datum und Kürzel setzt der Server; die letzte Notiz steht zum Nachlesen darüber. */
export function NotizDialog({
  zeile,
  onSchliessen,
  zurueck,
  onSpeichern,
}: {
  zeile: SchuelerZeile | null;
  onSchliessen: () => void;
  zurueck: () => void;
  onSpeichern: (text: string) => Promise<DialogErgebnis>;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const [laufend, setLaufend] = useState(false);
  const [text, setText] = useState('');
  /** Prüffehler am Feld (vor dem Senden, dasselbe Schema wie der Server) */
  const [fehler, setFehler] = useState<string | null>(null);
  /** Fehler des Servers (z. B. nicht gefunden, nicht erreichbar): als Meldung wie in den anderen Dialogen */
  const [allgemein, setAllgemein] = useState<string | null>(null);
  const anzeige = useBehalten(zeile);
  const name = anzeige ? `${anzeige.vorname} ${anzeige.nachname}`.trim() : '';
  const feld = useRef<HTMLTextAreaElement>(null);
  const schliessen = () => {
    setText('');
    setFehler(null);
    setAllgemein(null);
    onSchliessen();
  };
  const absenden = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (laufend || !zeile) return;
    const p = notizSchema.safeParse({ id: zeile.id, text });
    if (!p.success) {
      // Erst Fehler und aria-invalid ins DOM, dann fokussieren – so liest der Bildschirmleser den Fehler mit
      flushSync(() => {
        setFehler(p.error.issues[0]?.message ?? 'pruefen');
        setAllgemein(null);
      });
      feld.current?.focus();
      return;
    }
    setFehler(null);
    // Alte Meldung weg: eine gleichlautende erscheint neu und wird erneut angesagt
    setAllgemein(null);
    setLaufend(true);
    const r = await onSpeichern(p.data.text);
    setLaufend(false);
    if (!r) return schliessen();
    setAllgemein(r.grund);
  };
  const fehlerText = fehler ? t(`fehler.${alsFehler(fehler)}`) : undefined;
  return (
    <Huelle
      offen={!!zeile}
      titel={t('notiz.titel', { name })}
      text={t('notiz.hinweis')}
      onSchliessen={schliessen}
      zurueck={zurueck}
      startFokus={feld}
    >
      <form noValidate onSubmit={absenden} className="flex flex-col gap-4">
        {anzeige?.notiz ? (
          <figure className="flex flex-col gap-1 rounded-md border border-linie bg-papier p-4">
            <figcaption className="text-16 font-bold text-tinte-2">
              {t('notiz.letzte')} · {t('notiz.von', { datum: datumDe(anzeige.notiz.am), kuerzel: anzeige.notiz.kuerzel })}
            </figcaption>
            <p className="break-words whitespace-pre-wrap">{anzeige.notiz.text}</p>
            {anzeige.notizen > 1 ? (
              <NextLink
                href={`/verwaltung/lernende/${anzeige.id}#notizen`}
                className="inline-flex min-h-12 items-center self-start text-16 font-bold"
              >
                {t('notiz.alle', { anzahl: anzeige.notizen })}
              </NextLink>
            ) : null}
          </figure>
        ) : null}
        <Feld label={t('notiz.feld')} fehler={fehlerText} hinweis={t('notiz.zeichen', { anzahl: text.length })}>
          {(a) => (
            <textarea
              {...a}
              ref={feld}
              name="text"
              rows={4}
              maxLength={NOTIZ_MAX}
              spellCheck={false}
              value={text}
              onChange={(e) => setText(e.currentTarget.value)}
              className={cn(feldKlein, 'min-h-32 py-2')}
            />
          )}
        </Feld>
        {allgemein ? (
          <p role="alert" className={pilleFehlerLang}>
            {t(`fehler.${alsFehler(allgemein)}`)}
          </p>
        ) : null}
        <Fuss laufend={laufend} abbrechen={t('notiz.abbrechen')} speichern={t('notiz.speichern')} onAbbrechen={schliessen} />
      </form>
    </Huelle>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */

/** Abmelden (mit allen Folgen) oder Wiederaufnehmen – mit Rückfrage; „Abbrechen“ hat den Fokus zuerst. */
export function AbmeldenDialog({
  zeile,
  onSchliessen,
  zurueck,
  onBestaetigen,
}: {
  zeile: SchuelerZeile | null;
  onSchliessen: () => void;
  zurueck: () => void;
  onBestaetigen: (abmelden: boolean) => Promise<DialogErgebnis>;
}) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const [laufend, setLaufend] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const abbrechen = useRef<HTMLButtonElement>(null);
  const anzeige = useBehalten(zeile);
  const abmelden = anzeige?.status !== 'beendet';
  const name = anzeige ? `${anzeige.vorname} ${anzeige.nachname}`.trim() : '';
  const schliessen = () => {
    setFehler(null);
    onSchliessen();
  };
  const absenden = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (laufend || !zeile) return;
    // Alte Meldung weg: eine gleichlautende erscheint neu und wird erneut angesagt
    setFehler(null);
    setLaufend(true);
    const r = await onBestaetigen(abmelden);
    setLaufend(false);
    if (!r) return schliessen();
    setFehler(r.grund);
  };
  return (
    <Huelle
      offen={!!zeile}
      titel={abmelden ? t('abmelden.titelAb', { name }) : t('abmelden.titelWieder', { name })}
      text={abmelden ? t('abmelden.textAb') : t('abmelden.textWieder')}
      onSchliessen={schliessen}
      zurueck={zurueck}
      startFokus={abbrechen}
    >
      <form onSubmit={absenden} className="flex flex-col gap-4">
        {fehler ? (
          <p role="alert" className={pilleFehlerLang}>
            {t(`fehler.${alsFehler(fehler)}`)}
          </p>
        ) : null}
        <DialogFooter className="gap-3">
          <Button ref={abbrechen} type="button" variant="outline" onClick={schliessen}>
            {t('abmelden.abbrechen')}
          </Button>
          <Button type="submit" variant={abmelden ? 'destructive' : 'default'} disabled={laufend}>
            {laufend ? (
              <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" />
            ) : abmelden ? (
              <UserMinus aria-hidden />
            ) : (
              <UserRoundCheck aria-hidden />
            )}
            {laufend ? t('tabelle.speichert') : abmelden ? t('abmelden.bestaetigenAb') : t('abmelden.bestaetigenWieder')}
          </Button>
        </DialogFooter>
      </form>
    </Huelle>
  );
}
