'use client';

import { ChevronLeft, ChevronRight, Lock, Printer } from 'lucide-react';
import {
  cloneElement,
  type CSSProperties,
  type ReactElement,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { SpeicherBalken } from '@/components/verwaltung/SpeicherBalken';
import { Gitter } from '@/components/website/ornament/Gitter';
import { type Vorlage, type Zustand } from '@/lib/druckwerkstatt/angaben';
import type { Mittevorschlag } from '@/lib/druckwerkstatt/faltblatt';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { cn } from '@/lib/utils';
import { type Absender, BRIEF_SEITEN, briefbogenSeiten, Briefmass, type BriefTexte } from './Briefbogen';
import {
  BriefbogenEingaben,
  GirlandeEingaben,
  LaterneEingaben,
  LesezeichenEingaben,
  ListeEingaben,
  NamensschildEingaben,
  QrschildEingaben,
  RegalnummerEingaben,
  TischkarteEingaben,
  TuerschildEingaben,
  UmschlagEingaben,
  UrkundeEingaben,
} from './Eingaben';
import { faltblattSeiten } from './faltblatt/Faltblatt';
import { FaltblattEingaben } from './faltblatt/FaltblattEingaben';
import { type FaltSeite, Faltvorschau, STAND } from './faltblatt/Faltvorschau';
import { KNOPF } from './Felder';
import { girlandeSeiten } from './Girlande';
import { laterneSeiten } from './Laterne';
import { lesezeichenSeiten } from './Lesezeichen';
import { listeSeiten } from './Listenblatt';
import { A4, type Lage } from './mass';
import { Musterwand } from './Musterwand';
import { namensschildSeiten } from './Namensschild';
import { qrschildSeiten } from './QrSchild';
import { regalnummerSeiten } from './Regalnummer';
import { type Texte, setzeEin } from './texte';
import { tischkarteSeiten } from './Tischkarte';
import { tuerschildSeiten } from './Tuerschild';
import { umschlagSeiten } from './Umschlag';
import { urkundeSeiten } from './Urkunde';

const nieAendern = () => () => {};
/** Vorlagen, in die eine Gruppe ihre Namen mitbringt */
const MIT_NAMEN: ReadonlySet<Vorlage> = new Set(['urkunde', 'namensschild', 'lesezeichen', 'umschlag']);

const mehrzahl = (muster: string, n: number) => {
  const teil = (k: string) => new RegExp(`${k} \\{([^}]*)\\}`).exec(muster)?.[1];
  return ((n === 0 ? teil('=0') : undefined) ?? (n === 1 ? teil('one') : undefined) ?? teil('other') ?? '').replace('#', String(n));
};

/**
 * Druckwerkstatt (ADR 0055): Platte antippen, Text eintippen, das fertige Blatt sehen, drucken. Alles entsteht im Browser;
 * nichts wird gespeichert oder verschickt, denn Namen sind Personendaten. Gedruckt werden nur die Blätter
 * (`gestaltung/druckwerkstatt.css`). Beim Wechsel der Vorlage bleibt der Text der anderen erhalten, bis man die Seite verlässt.
 */
export function Druckwerkstatt({
  vorlage: anfang,
  start,
  absender,
  website,
  gruppe,
  faltmitte,
  texte: t,
}: {
  vorlage: Vorlage;
  start: Zustand;
  absender: Absender;
  website: string;
  /** Unterrichtsgruppe, deren Namen schon in den Feldern stehen */
  gruppe: { id: string; name: string } | null;
  /** Angebote, Kurse und Termine aus der Datenbank für die Mitte des Faltblatts */
  faltmitte: readonly Mittevorschlag[];
  texte: Texte;
}) {
  const [vorlage, setVorlage] = useState(anfang);
  const [stand, setAlle] = useState(start);
  // Heute kennt nur der Browser: Die Wochenliste beginnt mit diesem Tag, bis jemand einen anderen wählt
  const heute = useSyncExternalStore(
    nieAendern,
    () => berlinerDatum(new Date()),
    () => '',
  );
  const alle = useMemo(
    () => ({
      ...stand,
      liste: { ...stand.liste, ab: stand.liste.ab || heute },
      urkunde: { ...stand.urkunde, datum: stand.urkunde.datum || heute },
    }),
    [stand, heute],
  );
  const muster = useMemo(() => ({ ...start, liste: { ...start.liste, ab: heute } }), [start, heute]);
  const [blatt, setBlatt] = useState(0);
  const [briefseiten, setBriefseiten] = useState(1);
  const setze =
    <V extends Vorlage>(v: V) =>
    (neu: Partial<Zustand[V]>) =>
      setAlle((alt) => ({ ...alt, [v]: { ...alt[v], ...neu } }));

  // Viele Schilder oder Nummern: Das Feld bleibt flüssig, die Blätter folgen einen Augenblick später
  const spaeter = useDeferredValue(alle);
  const zeigt = useDeferredValue(vorlage);
  const seiten = useMemo((): ReactElement<{ lage?: Lage }>[] => {
    const s = spaeter;
    switch (zeigt) {
      case 'faltblatt':
        return faltblattSeiten(s.faltblatt, website, t.faltblatt);
      case 'tuerschild':
        return tuerschildSeiten(s.tuerschild, t.leer.tuerschild);
      case 'namensschild':
        return namensschildSeiten(s.namensschild, t.marke);
      case 'regalnummer':
        return regalnummerSeiten(s.regalnummer);
      case 'tischkarte':
        return tischkarteSeiten(s.tischkarte, t.tischkarte.tisch);
      case 'briefbogen':
        return briefbogenSeiten(s.briefbogen, Math.min(briefseiten, BRIEF_SEITEN), absender, t.briefbogen.felder satisfies BriefTexte);
      case 'liste':
        return listeSeiten(s.liste, t.leer.liste, t.liste.ersteTitel);
      case 'girlande':
        return girlandeSeiten(s.girlande, t.leer.girlande);
      case 'qrschild':
        return qrschildSeiten(s.qrschild, t.qrschild.titelLeer[s.qrschild.ziel], website, t.qrschild);
      case 'urkunde':
        return urkundeSeiten(s.urkunde, t.leer.urkunde);
      case 'lesezeichen':
        return lesezeichenSeiten(s.lesezeichen);
      case 'laterne':
        return laterneSeiten(s.laterne, t.laterne);
      case 'umschlag':
        return umschlagSeiten(s.umschlag, { ...t.umschlag, von: t.umschlag.vonFeld });
    }
  }, [spaeter, zeigt, briefseiten, absender, website, t]);
  const nr = Math.min(blatt, seiten.length - 1);
  const mass = A4[seiten[nr]?.props.lage ?? 'hoch'];

  function waehle(v: Vorlage) {
    setVorlage(v);
    setBlatt(0);
    // Nur die Vorlage steht in der Adresse, nie ein Text
    window.history.replaceState(null, '', `?vorlage=${v}${gruppe ? `&gruppe=${gruppe.id}` : ''}`);
  }

  // Nach dem Antippen einer Platte rücken Eingaben und Blatt ins Bild; mit den Pfeiltasten bleibt man bei den Platten
  const werkbank = useRef<HTMLDivElement>(null);
  const zurWerkbank = () => {
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => werkbank.current?.scrollIntoView({ block: 'start', behavior: ruhig ? 'instant' : 'smooth' }));
  };

  // Bei Türschildern gehört zu jedem Schild ein Blatt: Wer eines antippt, sieht es auch
  const schilder = alle.tuerschild;
  const [schildNr, setSchildNr] = useState(0);
  const waehleSchild = (n: number) => {
    setSchildNr(n);
    setBlatt(schilder.format === 'a4' ? n : Math.floor(n / 2));
  };

  // Faltblatt: Wer eine Seite bearbeitet, sieht sie auch – die Vorschau klappt dorthin
  const [faltSeite, setFaltSeite] = useState<FaltSeite>('titel');
  const [faltstand, setFaltstand] = useState(STAND.titel);
  const [flach, setFlach] = useState(false);
  const waehleFaltSeite = (s: FaltSeite) => {
    setFaltSeite(s);
    setFaltstand(STAND[s]);
    setBlatt(s === 'links' || s === 'mitte' || s === 'rechts' ? 1 : 0);
  };
  const gefaltet = zeigt === 'faltblatt' && !flach;

  return (
    <div className="flex flex-col gap-8">
      <Musterwand aktuell={vorlage} waehle={waehle} angetippt={zurWerkbank} texte={t} absender={absender} start={muster} />

      <div ref={werkbank} className="grid scroll-mt-6 items-start gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
        <div className="flex min-w-0 flex-col gap-7">
          <div className="flex flex-col gap-2">
            <h2 className="text-display-2 font-bold">{t.vorlagen[vorlage]}</h2>
            <p className="flex items-start gap-2.5 text-16 text-pretty text-tinte-2">
              <Lock aria-hidden className="mt-1 size-4 shrink-0" />
              {t.privat}
            </p>
            {gruppe && MIT_NAMEN.has(vorlage) ? (
              <p className="mt-2 border-l-6 border-koralle pl-4 text-18 font-bold text-pretty">
                {setzeEin(t.gruppe.hinweis, { gruppe: gruppe.name })}
              </p>
            ) : null}
          </div>
          {vorlage === 'faltblatt' ? (
            <FaltblattEingaben
              a={alle.faltblatt}
              setze={setze('faltblatt')}
              seite={faltSeite}
              setSeite={waehleFaltSeite}
              vorschlaege={faltmitte}
              t={t}
            />
          ) : null}
          {vorlage === 'tuerschild' ? (
            <TuerschildEingaben a={alle.tuerschild} setze={setze('tuerschild')} t={t} nr={schildNr} setNr={waehleSchild} />
          ) : null}
          {vorlage === 'namensschild' ? (
            <NamensschildEingaben
              a={alle.namensschild}
              setze={setze('namensschild')}
              t={t}
              anzahlText={(n) => mehrzahl(t.namensschild.anzahl, n)}
            />
          ) : null}
          {vorlage === 'regalnummer' ? <RegalnummerEingaben a={alle.regalnummer} setze={setze('regalnummer')} t={t} /> : null}
          {vorlage === 'tischkarte' ? <TischkarteEingaben a={alle.tischkarte} setze={setze('tischkarte')} t={t} /> : null}
          {vorlage === 'briefbogen' ? (
            <BriefbogenEingaben a={alle.briefbogen} setze={setze('briefbogen')} t={t} zuLang={briefseiten > BRIEF_SEITEN} />
          ) : null}
          {vorlage === 'liste' ? <ListeEingaben a={alle.liste} setze={setze('liste')} t={t} /> : null}
          {vorlage === 'girlande' ? <GirlandeEingaben a={alle.girlande} setze={setze('girlande')} t={t} /> : null}
          {vorlage === 'qrschild' ? <QrschildEingaben a={alle.qrschild} setze={setze('qrschild')} t={t} /> : null}
          {vorlage === 'urkunde' ? <UrkundeEingaben a={alle.urkunde} setze={setze('urkunde')} t={t} /> : null}
          {vorlage === 'lesezeichen' ? <LesezeichenEingaben a={alle.lesezeichen} setze={setze('lesezeichen')} t={t} /> : null}
          {vorlage === 'laterne' ? <LaterneEingaben a={alle.laterne} setze={setze('laterne')} t={t} /> : null}
          {vorlage === 'umschlag' ? <UmschlagEingaben a={alle.umschlag} setze={setze('umschlag')} t={t} /> : null}
        </div>

        <div className="dw-bank">
          <Gitter art="acht" groesse={130} winkel={67.5} strich={1.5} className="dw-bank-gitter" />
          {zeigt === 'faltblatt' ? (
            <div role="radiogroup" data-taglicht aria-label={t.faltblatt.ansicht} className="flex justify-center gap-6 text-weiss">
              {([false, true] as const).map((f) => (
                <label key={String(f)} className={ANSICHT}>
                  <input type="radio" name="faltansicht" checked={flach === f} onChange={() => setFlach(f)} className="sr-only" />
                  {t.faltblatt.ansichten[f ? 'bogen' : 'modell']}
                </label>
              ))}
            </div>
          ) : null}
          {gefaltet ? (
            <Faltvorschau a={spaeter.faltblatt} website={website} stand={faltstand} setStand={setFaltstand} texte={t.faltblatt} />
          ) : null}
          <div
            className="dw-stapel"
            data-mehr={(seiten.length > 1 && zeigt !== 'faltblatt') || undefined}
            data-verborgen={gefaltet || undefined}
            style={{ '--v': mass.b / mass.h } as CSSProperties}
          >
            <div
              role="img"
              aria-label={setzeEin(t.vorschau, { vorlage: t.vorlagen[zeigt], nr: nr + 1, anzahl: seiten.length })}
              data-druckbild="druckwerkstatt"
              className="dw-blaetter"
            >
              {seiten.map((s, i) => (
                <div key={i} data-aktiv={i === nr || undefined}>
                  {cloneElement(s, { key: undefined })}
                </div>
              ))}
            </div>
          </div>
          {seiten.length > 1 && !gefaltet ? (
            <div className="flex items-center justify-center gap-3 text-weiss">
              <button type="button" aria-label={t.blattZurueck} disabled={nr === 0} onClick={() => setBlatt(nr - 1)} className={BLAETTERN}>
                <ChevronLeft aria-hidden className="size-6" />
              </button>
              <p aria-live="polite" className="min-w-32 text-center zeit text-18 font-bold">
                {zeigt === 'faltblatt' ? t.faltblatt.druckseiten[nr] : setzeEin(t.blattVon, { nr: nr + 1, anzahl: seiten.length })}
              </p>
              <button
                type="button"
                aria-label={t.blattVor}
                disabled={nr === seiten.length - 1}
                onClick={() => setBlatt(nr + 1)}
                className={BLAETTERN}
              >
                <ChevronRight aria-hidden className="size-6" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {vorlage === 'briefbogen' && alle.briefbogen.mitText ? <Briefmass a={alle.briefbogen} onSeiten={setBriefseiten} /> : null}

      <SpeicherBalken>
        <button
          type="button"
          onClick={() => window.print()}
          className={cn(KNOPF, 'min-h-14 bg-gruen-950 px-7 text-weiss hover:bg-gruen-800')}
        >
          <Printer aria-hidden className="size-5" />
          {t.drucken}
        </button>
        <p className="font-display text-20 font-bold">
          {zeigt === 'faltblatt' ? t.faltblatt.umfang[spaeter.faltblatt.papier] : mehrzahl(t.blaetter, seiten.length)}
        </p>
        <p className="text-16 text-tinte-2 max-md:basis-full max-md:leading-snug">{t.massstab}</p>
      </SpeicherBalken>
    </div>
  );
}

const ANSICHT =
  'relative flex min-h-12 cursor-pointer items-end border-b-6 border-gruen-700 pb-1.5 text-18 font-bold outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:border-gruen-100 has-checked:border-gold has-focus-visible:outline-3 has-focus-visible:outline-offset-2';
const BLAETTERN =
  'grid size-12 druck cursor-pointer place-items-center rounded-pill border-2 border-weiss outline-weiss transition-colors duration-(--dauer-rueckmeldung) enabled:hover:bg-weiss enabled:hover:text-tinte disabled:cursor-default disabled:opacity-40';
