'use client';

import { ChevronDown, KeyRound } from 'lucide-react';
import { Fragment, useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { passwortVorschlag } from '@/lib/lernen/ansicht';
import { kinderPasswortSetzen, kinderzugangAnlegen, type ZugangZustand } from '@/server/actions/kinder';

export type KinderzugangTexte = {
  benutzername: string;
  benutzernameHilfe: string;
  passwort: string;
  passwortHilfe: string;
  vorschlag: string;
  anlegen: string;
  neuesPasswort: string;
  zuruecksetzenTitel: string;
  zuruecksetzenText: string;
  zuruecksetzen: string;
  gesperrt: string;
  angelegt: string;
  gesetzt: string;
  fehler: Record<string, string>;
  karteTitel: string;
  karteText: string;
  karteEinmal: string;
  karteOhnePasswort: string;
  karteKopf: string;
  karteFuer: string;
  anmeldung: string;
  passwortZeile: string;
  passwortLeer: string;
  drucken: string;
  /** Zeile, hinter der Karte und Passwortformular liegen */
  karteUndPasswort: string;
};

type Ergebnis = ZugangZustand & { passwort?: string };

const FELD = 'min-h-12 w-full rounded-md border-2 border-rand bg-weiss px-3 font-mono text-18 tracking-wide';
const KNOPF =
  'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-pill px-5 text-18 font-bold transition duration-(--dauer-rueckmeldung) druck disabled:cursor-wait disabled:opacity-60';

/** Ergebnis um das eben gesetzte Passwort ergänzen – nur im Browser, aus dem eigenen Formular. */
function mitPasswort(aktion: (v: ZugangZustand, fd: FormData) => Promise<ZugangZustand>) {
  return async (vorher: Ergebnis, fd: FormData): Promise<Ergebnis> => {
    const r = await aktion(vorher, fd).catch((): ZugangZustand => ({ fehler: 'unbekannt' }));
    return r.ok ? { ...r, passwort: String(fd.get('passwort') ?? '') } : r;
  };
}
const anlegenMitPasswort = mitPasswort(kinderzugangAnlegen);
const setzenMitPasswort = mitPasswort(kinderPasswortSetzen);

function vorschlag(): string {
  return passwortVorschlag(crypto.getRandomValues(new Uint8Array(12)));
}

/**
 * Anmeldeadresse für die Karte (Sichtabnahme X-5): ohne „https://“, Umbruch nur nach „/“ und „?“ – nie mitten im Wort.
 * Der Host bleibt stehen: Auf der gedruckten Karte muss das Kind die Seite finden.
 */
function adresseZeile(adresse: string) {
  const teile = adresse.replace(/^https?:\/\//, '').split(/(?<=[/?])/);
  return teile.map((t, i) => (
    <Fragment key={i}>
      {i ? <wbr /> : null}
      {t}
    </Fragment>
  ));
}

/** Passwortfeld mit „Passwort vorschlagen“ (Zufall im Browser, drei Vierergruppen). Sichtbar, damit es abgeschrieben werden kann. */
function PasswortFeld({ id, label, hilfe, knopf }: { id: string; label: string; hilfe: string; knopf: string }) {
  const [wert, setWert] = useState('');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          name="passwort"
          type="text"
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
          spellCheck={false}
          autoCapitalize="none"
          value={wert}
          onChange={(e) => setWert(e.currentTarget.value)}
          aria-describedby={`${id}-hilfe`}
          className={FELD}
        />
        <button
          type="button"
          onClick={() => setWert(vorschlag())}
          className={klassen(
            KNOPF,
            'shrink-0 border-2 border-gruen-950 whitespace-nowrap text-gruen-950 hover:bg-gruen-950 hover:text-weiss',
          )}
        >
          {knopf}
        </button>
      </div>
      <p id={`${id}-hilfe`} className="text-16 text-tinte-2">
        {hilfe}
      </p>
    </div>
  );
}

/**
 * Kinderzugang (ADR 0026): anlegen (Benutzername + Passwort) bzw. Passwort neu setzen, dazu die druckbare Zugangskarte
 * mit Benutzername und Anmeldeadresse. Das Passwort erscheint nur einmal direkt nach dem Setzen (es stammt aus dem
 * Formular, der Server schickt es nie zurück); nach dem Neuladen steht dort wieder der Hinweis. Ein bestehender Zugang ist eine
 * Zeile mit dem Benutzernamen; Karte und neues Passwort klappen auf, nach dem Anlegen oder Setzen stehen sie offen.
 */
export function Kinderzugang({
  lernendeId,
  sprache,
  kindName,
  benutzername,
  gesperrt,
  adresse,
  texte,
  bild,
}: {
  lernendeId: string;
  /** Persönliche Fliese des Kindes auf der Zugangskarte */
  bild?: ReactNode;
  sprache: string;
  kindName: string;
  benutzername: string | null;
  gesperrt: boolean;
  adresse: string;
  texte: KinderzugangTexte;
}) {
  const [anlage, anlegen, legtAn] = useActionState<Ergebnis, FormData>(anlegenMitPasswort, {});
  const [neu, setzen, setzt] = useActionState<Ergebnis, FormData>(setzenMitPasswort, {});
  const ergebnis = (neu.zeit ?? 0) > (anlage.zeit ?? 0) ? neu : anlage.ok ? anlage : neu;
  const karte = useRef<HTMLDivElement>(null);
  const [gewaehlt, setGewaehlt] = useState('');
  const name = benutzername ?? ergebnis.benutzername ?? null;

  useEffect(() => {
    if (ergebnis.ok) karte.current?.focus();
  }, [ergebnis.ok, ergebnis.zeit]);

  const fehler = (z: Ergebnis) =>
    z.fehler ? (
      <p role="alert" className="border-l-6 border-fehler bg-fehler-toenung px-5 py-4 text-16 font-bold text-fehler">
        {texte.fehler[z.fehler] ?? texte.fehler.unbekannt}
      </p>
    ) : null;

  if (!name) {
    return (
      <form action={anlegen} className="flex flex-col gap-5 print:hidden">
        <input type="hidden" name="lernendeId" value={lernendeId} />
        <input type="hidden" name="sprache" value={sprache} />
        {fehler(anlage)}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="kind-benutzername" className="font-bold">
            {texte.benutzername}
          </label>
          <input
            id="kind-benutzername"
            name="benutzername"
            required
            minLength={4}
            maxLength={32}
            pattern="[a-z0-9._]+"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={gewaehlt}
            onChange={(e) => setGewaehlt(e.currentTarget.value.toLowerCase())}
            aria-describedby="kind-benutzername-hilfe"
            className={klassen(FELD, 'sm:max-w-md')}
          />
          <p id="kind-benutzername-hilfe" className="text-16 text-tinte-2">
            {texte.benutzernameHilfe}
          </p>
        </div>
        <PasswortFeld
          key={anlage.zeit ?? 0}
          id="kind-passwort"
          label={texte.passwort}
          hilfe={texte.passwortHilfe}
          knopf={texte.vorschlag}
        />
        <button type="submit" disabled={legtAn} className={klassen(KNOPF, 'self-start bg-gruen-950 text-weiss hover:bg-gruen-800')}>
          {texte.anlegen}
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {ergebnis.ok ? (
        <p role="status" className="border-l-6 border-gruen-700 bg-gruen-100 px-5 py-4 text-18 font-bold print:hidden">
          {ergebnis.ok === 'angelegt' ? texte.angelegt : texte.gesetzt}
        </p>
      ) : null}
      <details open={Boolean(ergebnis.ok)} className="klappblatt border-y-2 border-tinte">
        <summary className="klappzeile">
          <span aria-hidden className="grid size-10 place-items-center bg-gold text-tinte sternform">
            <KeyRound className="size-5" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-mono text-18 font-bold wrap-break-word">{name}</span>
            <span className="text-16 leading-snug text-tinte-2">{texte.karteUndPasswort}</span>
          </span>
          <ChevronDown aria-hidden className="klapppfeil" />
        </summary>
        <div className="flex flex-col gap-6 pt-2 pb-6">
          <div
            ref={karte}
            tabIndex={-1}
            id="zugangskarte"
            aria-labelledby="zugangskarte-titel"
            role="group"
            className="grid max-w-(--container-inhalt) border-2 border-tinte bg-weiss outline-none md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <div aria-hidden className="overflow-clip bg-zypresse max-md:h-24 md:min-h-full [&>svg]:size-full">
              {bild}
            </div>
            <div className="flex min-w-0 flex-col gap-5 p-5 md:p-8">
              <div className="flex flex-col">
                <p id="zugangskarte-titel" className="font-display text-30 leading-tight font-bold md:text-36">
                  {texte.karteKopf}
                </p>
                <p className="text-18">{texte.karteFuer.replace('{name}', kindName)}</p>
              </div>
              <dl className="grid gap-x-6 border-y-2 border-tinte py-4 sm:grid-cols-3 sm:gap-y-3">
                <dt className="text-16 text-tinte-2 max-sm:not-first:mt-3">{texte.anmeldung}</dt>
                <dd className="text-18 font-bold wrap-break-word sm:col-span-2">{adresseZeile(adresse)}</dd>
                <dt className="text-16 text-tinte-2 max-sm:not-first:mt-3">{texte.benutzername}</dt>
                <dd className="font-mono text-24 font-bold sm:col-span-2">{name}</dd>
                <dt className="text-16 text-tinte-2 max-sm:not-first:mt-3">{texte.passwortZeile}</dt>
                <dd
                  className={klassen(
                    'font-mono sm:col-span-2',
                    ergebnis.passwort ? 'text-24 font-bold tracking-wide' : 'text-16 text-tinte-2',
                  )}
                >
                  {ergebnis.passwort ?? texte.passwortLeer}
                </dd>
              </dl>
              <p className="text-16 text-tinte-2 print:hidden">{ergebnis.passwort ? texte.karteEinmal : texte.karteOhnePasswort}</p>
              <button
                type="button"
                onClick={() => window.print()}
                className={klassen(
                  KNOPF,
                  'self-start border-2 border-gruen-950 text-gruen-950 hover:bg-gruen-950 hover:text-weiss print:hidden',
                )}
              >
                {texte.drucken}
              </button>
            </div>
          </div>
          {gesperrt ? (
            <p className="text-16 font-bold text-warnung print:hidden">{texte.gesperrt}</p>
          ) : (
            <form action={setzen} className="flex flex-col gap-4 pt-2 print:hidden">
              <input type="hidden" name="lernendeId" value={lernendeId} />
              <div className="flex flex-col gap-1">
                <h3 className="text-24 font-bold">{texte.zuruecksetzenTitel}</h3>
                <p className="text-16 text-tinte-2">{texte.zuruecksetzenText}</p>
              </div>
              {fehler(neu)}
              <PasswortFeld
                key={neu.zeit ?? 0}
                id="kind-passwort-neu"
                label={texte.neuesPasswort}
                hilfe={texte.passwortHilfe}
                knopf={texte.vorschlag}
              />
              <button
                type="submit"
                disabled={setzt}
                className={klassen(KNOPF, 'self-start border-2 border-gruen-950 text-gruen-950 hover:bg-gruen-950 hover:text-weiss')}
              >
                {texte.zuruecksetzen}
              </button>
            </form>
          )}
        </div>
      </details>
    </div>
  );
}
