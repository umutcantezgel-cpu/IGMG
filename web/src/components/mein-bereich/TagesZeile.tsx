'use client';

import { ArrowRight, Check, ClipboardCheck, MapPin } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { kurve, ruhig, WECHSEL } from '@/lib/gestaltung/takt';
import { klassen } from '@/lib/klassen';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { Elternbrett } from './Elternbrett';
import { Sternabmeldung } from './Sternabmeldung';
import { Sternmarke, Sternumriss } from './Sternmarke';
import {
  type Abmeldeworte,
  type Anstehendes,
  type Handlung,
  handlungenJetzt,
  istNah,
  type Kommend,
  kommtNoch,
  mitAbmeldung,
  schalterZeilen,
  tagesfolge,
  tagwort,
  vergangen,
  type Zeile,
  type Zeilenworte,
} from './tagesfolge';

const PFEIL = 'size-7 transition-transform duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none';

/**
 * „Was ansteht“ geht mit dem Tag mit (Welle 19, E8), streng nach der Zeit (Welle 21, D6): Die oberste Zeile ist das Nächste und sagt groß,
 * wann es beginnt oder bis wann es läuft; darunter steht, was gerade hilft. Was heute schon vorbei ist, steht als eine Zeile „Heute gewesen“
 * am Ende. Bis der Browser rechnet, gilt die Zeit des Servers, danach die eigene Uhr – der Wechsel kommt von selbst. `buehne="kind"`: auf
 * Tannengrün, mit einer Tür statt Knöpfen. Eltern melden in der nächsten Stunde an den Sternen ab (`Sternabmeldung`); dort steht auch ihr
 * Brett mit „Dran ist“ und dem Elternkanal (`Elternbrett`, Welle 20).
 */
export function TagesZeilen({ anstehend, buehne, leer }: { anstehend: Anstehendes; buehne: 'haus' | 'kind'; leer: string }) {
  const { zeilen, worte, brett, abmelden } = anstehend;
  const jetzt = useJetzt()?.getTime() ?? anstehend.jetzt;
  const kind = buehne === 'kind';
  const alles = tagesfolge(zeilen, jetzt);
  const folge = alles.filter(kommtNoch);
  const gewesen = alles.filter((z) => !kommtNoch(z));
  const schalter = schalterZeilen(folge, jetzt);
  const reihe = folge.map((z) => z.zeile.schluessel).join(' ');
  // Das Brett gehört zur nächsten Stunde der Kinder
  const kinderstunde = brett && folge.find(({ zeile }) => zeile.kinder || zeile.abgemeldet);

  // Wechselt die Reihenfolge, gleitet jede Zeile von ihrem alten Platz an den neuen
  const liste = useRef<HTMLUListElement>(null);
  const vorher = useRef<{ reihe: string; oben: Map<string, number> } | null>(null);
  useLayoutEffect(() => {
    const li = [...(liste.current?.children ?? [])] as HTMLElement[];
    const oben = new Map(li.map((e) => [e.dataset.zeile ?? '', e.offsetTop]));
    const alt = vorher.current;
    vorher.current = { reihe, oben };
    if (!alt || alt.reihe === reihe || ruhig()) return;
    for (const e of li) {
      const weg = (alt.oben.get(e.dataset.zeile ?? '') ?? e.offsetTop) - e.offsetTop;
      if (weg) e.animate({ translate: [`0 ${weg}px`, '0 0'] }, { duration: WECHSEL, easing: kurve() });
    }
  });

  const linie = kind ? 'border-gruen-700' : 'border-tinte';
  return (
    <div className="@container">
      {folge.length ? null : (
        <p className={klassen('border-t-2 text-20', linie, gewesen.length === 0 && 'border-b-2', kind ? 'mt-2 py-5' : 'mt-3 py-6')}>
          {leer}
        </p>
      )}
      <ul ref={liste} className={klassen('relative', alles.length > 0 && 'border-b-2', folge.length > 0 && 'mt-2 md:mt-3', linie)}>
        {folge.map((z, i) => (
          <li
            key={z.zeile.schluessel}
            data-zeile={z.zeile.schluessel}
            data-stand={z.stand}
            data-nah={istNah(z, jetzt) || undefined}
            className={klassen('border-t-2', linie)}
          >
            <TagesZeile
              z={z}
              oben={i === 0}
              jetzt={jetzt}
              worte={worte}
              kind={kind}
              schalter={schalter.has(z.zeile.schluessel)}
              abmelden={mitAbmeldung(z, schalter) ? abmelden : undefined}
            />
            {brett && z === kinderstunde ? <Elternbrett brett={brett} dran={z.zeile.dran} jetzt={jetzt} /> : null}
          </li>
        ))}
        {gewesen.length ? (
          <li className={klassen('border-t-2', linie)}>
            <Gewesen zeilen={gewesen} jetzt={jetzt} worte={worte} kind={kind} />
          </li>
        ) : null}
      </ul>
      {brett && !kinderstunde ? <Elternbrett brett={brett} jetzt={jetzt} /> : null}
    </div>
  );
}

/** „Heute gewesen“: eine Zeile am Ende. Wer da war und was noch einzutragen ist, bleibt lesbar */
function Gewesen({ zeilen, jetzt, worte, kind }: { zeilen: Zeile[]; jetzt: number; worte: Zeilenworte; kind: boolean }) {
  return (
    <div
      className={klassen(
        'grid py-2.5 @xl:grid-cols-[12.5rem_minmax(0,1fr)] @xl:gap-x-3 @xl:py-1.5',
        kind ? 'text-minze' : 'text-tinte-2 md:text-18',
      )}
    >
      <p className="font-bold @xl:pt-2.5">{worte.gewesen}</p>
      <ul>
        {zeilen.map((z) => {
          const { zeile } = z;
          const wer = [
            ...(zeile.kinder ?? []).map((k) => (k.eingetragen ? `${k.vorname}: ${k.eingetragen}` : k.vorname)),
            ...(zeile.abgemeldet ?? []).map((k) => `${k.vorname}: ${worte.abgemeldet}`),
          ].join(', ');
          return (
            <li
              key={zeile.schluessel}
              data-zeile={zeile.schluessel}
              data-stand={z.stand}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 *:last:mb-1.5"
            >
              <a
                href={zeile.href}
                className={klassen(
                  'flex min-h-12 min-w-0 flex-col justify-center py-1.5 leading-snug no-underline hover:underline',
                  kind ? 'text-weiss outline-weiss hover:text-weiss' : 'text-tinte hover:text-tinte',
                )}
              >
                <span className="font-bold">{zeile.titel}</span>
                <span className={kind ? 'text-minze' : 'text-tinte-2'}>
                  {[zeile.einzelheit, wer, zeile.eingetragen].filter(Boolean).join(' · ')}
                </span>
              </a>
              {kind ? null : handlungenJetzt(z, jetzt).map((h) => <Griff key={h.href} h={h} laut />)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Knopf unter einer Stunde („Anwesenheit öffnen“): gefüllt, solange etwas einzutragen ist */
function Griff({ h, laut }: { h: Handlung; laut: boolean }) {
  return (
    <a
      href={h.href}
      className={klassen(
        'inline-flex min-h-12 druck items-center justify-center gap-2 rounded-pill px-5 py-1.5 text-18 leading-tight font-bold no-underline transition-colors duration-(--dauer-rueckmeldung) max-sm:flex-auto',
        laut
          ? 'bg-gruen-950 text-weiss hover:bg-gruen-800 hover:text-weiss'
          : 'border-2 border-gruen-950 text-gruen-950 hover:bg-gruen-950 hover:text-weiss',
      )}
    >
      <ClipboardCheck aria-hidden className="size-5 shrink-0" />
      <span>
        {h.text}
        {h.zu ? <span className="sr-only">: {h.zu}</span> : null}
      </span>
    </a>
  );
}

function TagesZeile({
  z,
  oben,
  jetzt,
  worte,
  kind,
  schalter,
  abmelden,
}: {
  z: Kommend;
  oben: boolean;
  jetzt: number;
  worte: Zeilenworte;
  kind: boolean;
  /** Hier lässt sich abmelden (`schalterZeilen`) */
  schalter: boolean;
  /** Nur wo die Sterne Schalter sind oder schon ein Kind abgemeldet ist */
  abmelden?: Abmeldeworte;
}) {
  const { zeile, stand } = z;
  const alle = kind ? [] : handlungenJetzt(z, jetzt);
  const handlungen = alle.filter((h) => h.art !== 'abmelden');
  const anteil = vergangen(z, jetzt);
  const tag = stand === 'spaeter' ? zeile.wochentag : worte.heute;
  const kurz = stand === 'spaeter' || stand === 'heute' ? null : worte.kurz[stand];
  // Oben steht der Stand schon groß da; in den übrigen Zeilen vor dem Tag
  const einzelheit = (
    <span className={klassen('text-16 leading-snug', kind ? 'text-minze' : 'text-tinte-2 md:text-18')}>
      {!oben && kurz ? <strong className={kind ? 'text-weiss' : 'text-tinte'}>{kurz} · </strong> : null}
      {[oben && stand === 'spaeter' ? null : tag, zeile.einzelheit].filter(Boolean).join(' · ')}
    </span>
  );
  const ort =
    zeile.ort && istNah(z, jetzt) ? (
      <span className={klassen('mt-1 flex items-center gap-1.5 text-16 leading-snug font-bold', !kind && 'md:text-18')}>
        <MapPin aria-hidden className="size-5 shrink-0" />
        <span>
          <span className="sr-only">{worte.ort}: </span>
          {zeile.ort}
        </span>
      </span>
    ) : null;
  const eingetragen =
    zeile.eingetragen && stand !== 'spaeter' ? (
      <span className="mt-1 flex items-center gap-1.5 text-16 leading-snug font-bold md:text-18">
        <Check aria-hidden strokeWidth={3} className="size-5 shrink-0 text-gruen-700" />
        {zeile.eingetragen}
      </span>
    ) : null;
  // Sind die Sterne Schalter, stehen sie neben dem Verweis, nicht darin
  const kinder =
    !abmelden && (zeile.kinder?.length || zeile.abgemeldet) ? (
      <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
        {[...(zeile.kinder ?? []).map((k) => ({ ...k, weg: false })), ...(zeile.abgemeldet ?? []).map((k) => ({ ...k, weg: true }))].map(
          (k, i) => {
            const wort = k.weg ? worte.abgemeldet : stand === 'spaeter' ? undefined : k.eingetragen;
            return (
              <span key={`${k.name}-${i}`} className="flex items-center gap-1.5 text-16 font-bold md:text-18">
                {k.weg ? <Sternumriss name={k.name} className="size-9 text-16" /> : <Sternmarke name={k.name} className="size-9 text-16" />}
                <span>
                  {k.vorname}
                  {wort ? <span className="font-normal text-tinte-2">: {wort}</span> : null}
                </span>
              </span>
            );
          },
        )}
      </span>
    ) : null;

  return (
    <>
      {oben ? (
        <a
          href={zeile.href}
          className={klassen(
            'group grid items-center no-underline transition-colors duration-(--dauer-rueckmeldung)',
            kind
              ? 'grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 py-4 text-weiss outline-weiss hover:bg-gruen-800 hover:text-weiss'
              : 'grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 pt-2.5 pb-4 text-tinte hover:bg-gruen-100 hover:text-tinte @xl:grid-cols-[12.5rem_minmax(0,1fr)_auto] @xl:py-5',
          )}
        >
          {kind ? <Stundentor /> : null}
          <span className={klassen('flex', kind ? 'min-w-0 flex-col gap-1' : 'items-baseline gap-2.5 @xl:flex-col @xl:gap-1')}>
            <Zeitansage z={z} worte={worte} kind={kind} />
            {kind ? (
              <span className="flex flex-col">
                <span className="font-display text-24 leading-tight font-bold">{zeile.titel}</span>
                {einzelheit}
                {ort}
              </span>
            ) : null}
          </span>
          <ArrowRight aria-hidden className={klassen(PFEIL, !kind && '@xl:order-last')} />
          {kind ? null : (
            <span className="flex min-w-0 flex-col @max-xl:col-span-2">
              <span className="font-display text-24 leading-tight font-bold text-balance md:text-30">{zeile.titel}</span>
              {einzelheit}
              {ort}
              {kinder}
              {eingetragen}
            </span>
          )}
        </a>
      ) : (
        <a
          href={zeile.href}
          className={klassen(
            'group grid min-h-18 items-center py-2.5 no-underline transition-colors duration-(--dauer-rueckmeldung) gross:grid-cols-[minmax(0,1fr)_auto]',
            kind
              ? 'grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 text-weiss outline-weiss hover:bg-gruen-800 hover:text-weiss'
              : 'grid-cols-[5.5rem_minmax(0,1fr)_auto] gap-x-3 text-tinte hover:bg-gruen-100 hover:text-tinte md:min-h-20 md:py-3 @xl:grid-cols-[12.5rem_minmax(0,1fr)_auto]',
          )}
        >
          <span className={klassen('zeit text-30 leading-none gross:col-span-2', kind ? 'text-gold' : '@xl:text-48')}>{zeile.wann}</span>
          <span className="flex min-w-0 flex-col">
            <span className={klassen('font-display text-20 leading-tight font-bold', !kind && 'md:text-24')}>{zeile.titel}</span>
            {einzelheit}
            {kinder}
            {eingetragen}
          </span>
          <ArrowRight aria-hidden className={PFEIL} />
        </a>
      )}
      {abmelden && zeile.termin ? (
        <Sternabmeldung
          termin={zeile.termin}
          tag={tagwort(zeile, jetzt, abmelden)}
          handlungen={schalter ? alle.filter((h) => h.art === 'abmelden') : []}
          kinder={zeile.kinder ?? []}
          abgemeldet={zeile.abgemeldet ?? []}
          kanal={zeile.kanal}
          worte={abmelden}
          className={klassen('pb-3 @xl:ps-[13.25rem]', oben ? '-mt-2 @xl:-mt-3 @xl:pb-5' : '@max-xl:ps-25')}
        />
      ) : null}
      {handlungen.length ? (
        <div className={klassen('flex flex-wrap gap-2.5 pb-4 @xl:ps-[13.25rem]', oben && '@xl:pb-5')}>
          {handlungen.map((h) => (
            <Griff key={h.href} h={h} laut={!zeile.eingetragen} />
          ))}
        </div>
      ) : null}
      {anteil === null ? null : (
        <span aria-hidden className={klassen('tagesstrich', kind ? 'tagesstrich-lampe bg-gruen-800' : 'bg-gruen-100')}>
          <span style={{ scale: `${anteil} 1` }} />
        </span>
      )}
    </>
  );
}

/** „beginnt um 16:00“, „läuft bis 17:30“ – an einem anderen Tag Wochentag und Datum */
function Zeitansage({ z: { zeile, stand }, worte, kind }: { z: Kommend; worte: Zeilenworte; kind: boolean }) {
  const uhr = zeile.ganztaegig ? undefined : stand === 'laeuft' ? zeile.ende : zeile.beginn;
  const wort = stand === 'spaeter' ? zeile.wochentag : uhr ? worte.stand[stand] : stand === 'heute' ? worte.heute : worte.kurz[stand];
  return (
    <span className={klassen('flex', kind ? 'flex-col gap-0.5' : 'items-baseline gap-2.5 @xl:flex-col @xl:gap-1 gross:flex-wrap')}>
      <span className={klassen('text-18 leading-tight font-bold', kind ? 'text-minze' : 'text-tinte-2')}>{wort} </span>
      <span className={klassen('zeit text-48 leading-none', kind ? 'text-gold' : '@xl:text-anzeige-64')}>
        {stand === 'spaeter' ? zeile.wann : (uhr ?? zeile.wann)}
      </span>
    </span>
  );
}

/** Tür der Kinderbühne: zu, kurz vorher Licht im Spalt, offen solange es läuft; den Stand liest CSS von der Zeile */
function Stundentor() {
  return (
    <span aria-hidden className="stundentor bogenform">
      <span className="bogenform">
        <span />
        <span />
      </span>
    </span>
  );
}
