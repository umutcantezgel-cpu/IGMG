'use client';

import { useRouter } from 'next/navigation';
import { useId, useRef, useState, useSyncExternalStore } from 'react';
import { type Grund, GRUENDE, TASTE } from '@/components/kinder/FehlmeldungFormular';
import { klassen } from '@/lib/klassen';
import { meldeKinderAb } from '@/server/actions/unterricht';
import { Sternmarke, Sternumriss } from './Sternmarke';
import type { Abmeldeworte, Handlung, Stundenkind } from './tagesfolge';

const STERN = 'size-9 text-16 md:size-11 md:text-18';
const nie = () => () => {};

/**
 * Sterne der Kinder als Schalter (Welle 20, B3): Ein Tipp dreht den Stern um, er liegt als Umriss da („Emre fehlt“). Darunter klappt ein
 * Streifen auf: Grund wählen, einmal senden – für alle umgedrehten Kinder zusammen. Vorher dreht ein zweiter Tipp zurück; danach führt der
 * Weg in den Elternkanal, und dabei steht, wer dort mitliest. Das Recht prüft der Server je Kind: Klappt es nur bei einem, steht das da,
 * und der andere Stern bleibt umgedreht.
 * Ohne Browser-Programm führt der Stern auf die Seite des Kindes.
 */
export function Sternabmeldung({
  termin,
  tag,
  handlungen,
  kinder,
  abgemeldet,
  kanal,
  worte,
  className,
}: {
  termin: string;
  /** „heute“, „morgen“, „Samstag“ */
  tag: string;
  /** Je Kind, das abgemeldet werden darf */
  handlungen: Handlung[];
  kinder: Stundenkind[];
  abgemeldet: Stundenkind[];
  kanal?: string;
  worte: Abmeldeworte;
  className?: string;
}) {
  const id = useId();
  const router = useRouter();
  const imBrowser = useSyncExternalStore(
    nie,
    () => true,
    () => false,
  );
  const [umgedreht, setUmgedreht] = useState<readonly string[]>([]);
  const [grund, setGrund] = useState<Grund | null>(null);
  const [sendet, setSendet] = useState(false);
  const [gemeldet, setGemeldet] = useState<readonly string[]>([]);
  /** Vornamen für die Bestätigung: Sie bleibt stehen, wenn der Server die Zeile neu geschickt hat */
  const [fertig, setFertig] = useState<string[]>([]);
  const [nicht, setNicht] = useState<readonly string[]>([]);
  const status = useRef<HTMLDivElement>(null);

  const offen = handlungen.filter((h) => h.kindId && !gemeldet.includes(h.kindId));
  const fehlen = offen.filter((h) => umgedreht.includes(h.kindId!));
  const vorname = (h: Handlung) => kinder.find((k) => k.name === h.kind)?.vorname ?? h.kind ?? '';
  const liste = (namen: string[]) => new Intl.ListFormat(worte.gebiet, { type: 'conjunction' }).format(namen);
  const satz = (vorlage: string, namen: string[]) => vorlage.replace('{namen}', liste(namen)).replace('{tag}', tag);
  const misslungen = fehlen.filter((h) => nicht.includes(h.kindId!)).map(vorname);

  async function senden() {
    if (!grund || sendet || !fehlen.length) return;
    const ids = fehlen.map((h) => h.kindId!);
    setSendet(true);
    setNicht([]);
    const r = await meldeKinderAb({ terminId: termin, kinder: ids, grund }).catch(() => null);
    setSendet(false);
    const da = r?.ok ? r.wert.gemeldet : [];
    setGemeldet((alt) => [...alt, ...da]);
    setFertig((alt) => [...alt, ...fehlen.filter((h) => da.includes(h.kindId!)).map(vorname)]);
    setNicht(ids.filter((x) => !da.includes(x)));
    // Der Knopf verschwindet: Der Fokus geht dorthin, wo steht, was geschehen ist
    status.current?.focus();
    if (da.length) router.refresh();
  }

  return (
    <div className={klassen('flex flex-col', className)}>
      <ul className="-ms-1 flex flex-wrap gap-x-1.5 md:gap-x-3">
        {/* Jedes Kind behält seinen Platz, auch wenn es abgemeldet ist */}
        {[...kinder, ...abgemeldet]
          .toSorted((a, b) => a.name.localeCompare(b.name, 'tr'))
          .map((k, i) => {
            if (abgemeldet.includes(k)) return <Zeichen key={`weg-${k.name}-${i}`} kind={k} umriss zusatz={worte.abgemeldet} />;
            const h = handlungen.find((x) => x.kind === k.name && x.kindId);
            if (!h) return <Zeichen key={`${k.name}-${i}`} kind={k} />;
            if (gemeldet.includes(h.kindId!)) return <Zeichen key={h.kindId} kind={k} umriss zusatz={worte.abgemeldet} />;
            const weg = umgedreht.includes(h.kindId!);
            const inhalt = (
              <>
                <span className="kippstern" data-weg={weg || undefined}>
                  <Sternmarke name={k.name} className={STERN} />
                  <Sternumriss name={k.name} className={STERN} />
                </span>
                <span>{weg ? h.text : k.vorname}</span>
              </>
            );
            return (
              <li key={h.kindId}>
                {imBrowser ? (
                  <button
                    type="button"
                    aria-pressed={weg}
                    aria-describedby={`${id}-hinweis`}
                    disabled={sendet}
                    onClick={() => {
                      setUmgedreht((alt) => (weg ? alt.filter((x) => x !== h.kindId) : [...alt, h.kindId!]));
                      setNicht((alt) => alt.filter((x) => x !== h.kindId));
                    }}
                    className="sternschalter"
                  >
                    {inhalt}
                  </button>
                ) : (
                  <a href={h.href} aria-describedby={`${id}-hinweis`} className="sternschalter">
                    {inhalt}
                  </a>
                )}
              </li>
            );
          })}
      </ul>
      {offen.length ? (
        <p id={`${id}-hinweis`} className={klassen('text-16 leading-snug text-tinte-2 print:hidden', fehlen.length > 0 && 'sr-only')}>
          {worte.hinweis}
        </p>
      ) : null}

      {fehlen.length ? (
        <form
          className="absagestreifen"
          onSubmit={(e) => {
            e.preventDefault();
            void senden();
          }}
        >
          <fieldset disabled={sendet}>
            <legend className="mb-2 text-18 font-bold">{worte.warum}</legend>
            <div className="grid grid-cols-2 gap-2 @3xl:grid-cols-4">
              {GRUENDE.map(({ grund: g, Icon }) => (
                <label key={g} className={klassen(TASTE, 'min-h-14 flex-row! items-center gap-2.5 px-3 py-2 text-start')}>
                  <input
                    type="radio"
                    name={`${id}-grund`}
                    value={g}
                    required
                    checked={grund === g}
                    onChange={() => setGrund(g)}
                    className="absolute inset-0 -z-1 size-full cursor-pointer opacity-0"
                  />
                  <Icon aria-hidden className="size-5 shrink-0" strokeWidth={2.25} />
                  <span className="text-18 leading-tight font-bold">{worte.gruende[g]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="submit"
            disabled={!grund || sendet}
            className="mt-3 inline-flex min-h-14 w-full druck cursor-pointer items-center justify-center rounded-pill border-2 border-gruen-950 bg-gruen-950 px-5 py-2 text-18 leading-tight font-bold text-balance text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 disabled:cursor-not-allowed disabled:border-rand disabled:bg-transparent disabled:text-tinte-2 @xl:w-auto @xl:px-8"
          >
            {sendet ? worte.laeuft : satz(worte.senden, fehlen.map(vorname))}
          </button>
        </form>
      ) : null}

      <div ref={status} role="status" tabIndex={-1} className="text-18 leading-snug outline-offset-4">
        {fertig.length ? (
          <>
            <p className="pt-2 font-bold">{satz(fertig.length === 1 ? worte.eins : worte.mehrere, fertig)}</p>
            <p className="pt-1 text-16">{worte.gesehen}</p>
          </>
        ) : null}
        {misslungen.length ? <p className="pt-2 font-bold text-fehler">{satz(worte.nicht, misslungen)}</p> : null}
      </div>
      {fertig.length || abgemeldet.length ? (
        <p className="flex flex-wrap items-center gap-x-2 text-16 print:hidden">
          {worte.doch}{' '}
          {kanal ? (
            <>
              <a href={kanal} aria-describedby={`${id}-mitleser`} className="inline-flex min-h-12 items-center font-bold">
                {worte.schreiben}
              </a>
              <span id={`${id}-mitleser`} className="basis-full leading-snug text-tinte-2">
                {worte.mitleser}
              </span>
            </>
          ) : (
            <span className="py-2 font-bold">{worte.sagen}</span>
          )}
        </p>
      ) : null}
    </div>
  );
}

/** Stern ohne Schalter: schon abgemeldet oder schon erfasst */
export function Zeichen({ kind, umriss, zusatz }: { kind: Stundenkind; umriss?: boolean; zusatz?: string }) {
  const wort = zusatz ?? kind.eingetragen;
  return (
    <li className="flex min-h-12 items-center gap-2 px-1 text-16 font-bold md:text-18">
      {umriss ? <Sternumriss name={kind.name} className={STERN} /> : <Sternmarke name={kind.name} className={STERN} />}
      <span>
        {kind.vorname}
        {wort ? <span className="font-normal text-tinte-2">: {wort}</span> : null}
      </span>
    </li>
  );
}
