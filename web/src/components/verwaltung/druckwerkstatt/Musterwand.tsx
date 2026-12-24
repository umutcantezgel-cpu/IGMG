import { type CSSProperties, memo, type ReactNode, useEffect, useId, useRef } from 'react';
import { GLASUREN, type Glasur, VORLAGEN, type Vorlage, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { cn } from '@/lib/utils';
import { type Absender, Briefseite, type BriefTexte } from './Briefbogen';
import { AussenBlatt } from './faltblatt/Faltblatt';
import { Wimpel } from './Girlande';
import { LATERNE, Laternenblatt } from './Laterne';
import { LESE_B, LESE_H, Lesezeichen } from './Lesezeichen';
import { Listenblatt } from './Listenblatt';
import { Stueck } from './mass';
import { Namensschild } from './Namensschild';
import { QrSchild } from './QrSchild';
import { Regalnummer } from './Regalnummer';
import type { Texte } from './texte';
import { Kartenseite } from './Tischkarte';
import { Tuerschild } from './Tuerschild';
import { UMSCHLAG, Umschlagseite } from './Umschlag';
import { Urkunde } from './Urkunde';

/** Glasur der Platte; das Stück darauf liegt immer in einer anderen Farbe */
const PLATTE: Record<Vorlage, Glasur> = {
  faltblatt: 'salbei',
  tuerschild: 'zypresse',
  namensschild: 'gold',
  regalnummer: 'nacht',
  tischkarte: 'koralle',
  briefbogen: 'minze',
  liste: 'salbei',
  girlande: 'zypresse',
  qrschild: 'gold',
  urkunde: 'salbei',
  lesezeichen: 'koralle',
  umschlag: 'nacht',
  laterne: 'minze',
};

/** Ein Stück Papier auf der Platte: Lage in Hundertsteln der Plattenbreite, `breite` in Millimetern des Entwurfs */
function Papier({
  x,
  y,
  w,
  b,
  h,
  dreh = 0,
  leer,
  children,
}: {
  x: number;
  y: number;
  w: number;
  b: number;
  h: number;
  dreh?: number;
  leer?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className="dw-papier"
      data-leer={leer || undefined}
      style={
        {
          left: `${x}cqi`,
          top: `${y}cqi`,
          width: `${w}cqi`,
          height: `${(w * h) / b}cqi`,
          rotate: `${dreh}deg`,
          '--mm': `${w / b}cqi`,
        } as CSSProperties
      }
    >
      <Stueck b={b} h={h}>
        {children}
      </Stueck>
    </span>
  );
}

const Bild = memo(function Bild({
  vorlage,
  texte: t,
  absender,
  start,
}: {
  vorlage: Vorlage;
  texte: Texte;
  absender: Absender;
  start: Zustand;
}) {
  const raum = t.tuerschild.raeume;
  const person = (() => {
    const [name = '', aufgabe = ''] = t.namensschild.beispiel.split('; ');
    return { name, aufgabe };
  })();
  switch (vorlage) {
    case 'faltblatt':
      return (
        <>
          <Papier x={52} y={6} w={37} b={98.5} h={210} dreh={7}>
            <AussenBlatt blatt="klappe" a={start.faltblatt} website="https://igmg.example" id="platte-klappe" />
          </Papier>
          <Papier x={14} y={8} w={39} b={100} h={210} dreh={-4}>
            <AussenBlatt blatt="titel" a={start.faltblatt} website="https://igmg.example" id="platte-titel" />
          </Papier>
        </>
      );
    case 'tuerschild':
      return (
        <>
          <Papier x={34} y={5} w={60} b={297} h={210} dreh={5}>
            <Tuerschild schild={{ ...raum[5]!, pfeil: 'keiner' }} glasur="salbei" leer="" />
          </Papier>
          <Papier x={6} y={14} w={70} b={297} h={210} dreh={-4}>
            <Tuerschild schild={{ ...raum[4]!, pfeil: 'rechts' }} glasur="koralle" leer="" />
          </Papier>
        </>
      );
    case 'namensschild':
      return [
        { x: 30, y: 6, dreh: 6, nr: 1 },
        { x: 8, y: 21, dreh: -5, nr: 0 },
      ].map((p) => (
        <Papier key={p.nr} {...p} w={62} b={85} h={54}>
          <Namensschild person={person} farbe={p.nr ? 'koralle' : 'zypresse'} nr={p.nr} marke={t.marke} />
        </Papier>
      ));
    case 'regalnummer':
      return [7, 8, 9, 10, 11, 12].map((nr, i) => (
        <Papier key={nr} x={4 + (i % 3) * 31} y={-5 + Math.floor(i / 3) * 31} w={30} b={60} h={60} dreh={i === 4 ? 7 : 0}>
          <Regalnummer nr={nr} wort="" farbe={i % 2 ? 'salbei' : 'gold'} />
        </Papier>
      ));
    case 'tischkarte':
      return (
        <>
          <Papier x={30} y={4} w={62} b={105} h={74.25} dreh={4}>
            <Kartenseite
              karte={{ zeichen: '8', text: t.tischkarte.tisch }}
              gruss={t.tischkarte.gruesse[1]!}
              breite={105}
              glasur="zypresse"
            />
          </Papier>
          <Papier x={7} y={16} w={66} b={105} h={74.25} dreh={-3}>
            <Kartenseite karte={{ zeichen: '7', text: t.tischkarte.tisch }} gruss={t.tischkarte.gruesse[0]!} breite={105} glasur="nacht" />
          </Papier>
        </>
      );
    case 'briefbogen':
      return (
        <Papier x={16} y={6} w={68} b={210} h={297} dreh={-3}>
          <Briefseite a={start.briefbogen} absender={absender} texte={t.briefbogen.felder as BriefTexte} />
        </Papier>
      );
    case 'liste':
      return (
        <Papier x={16} y={6} w={68} b={210} h={297} dreh={3}>
          <Listenblatt a={{ ...start.liste, zeilen: '14' }} je={14} von={0} titelLeer="" erste={t.liste.ersteTitel} />
        </Papier>
      );
    case 'girlande':
      return (
        <>
          <svg viewBox="0 0 100 20" aria-hidden="true" className="dw-schnur">
            <path d="M0 4Q50 15 100 4" />
          </svg>
          {['H', 'O', 'Ş'].map((z, i) => (
            <Papier key={z} leer x={3 + i * 31} y={i === 1 ? 8.5 : 5.5} w={32} b={105} h={148.5} dreh={(i - 1) * -5}>
              <Wimpel zeichen={z} nr={i} farbe={(['koralle', 'gold', 'salbei'] as const)[i]!} />
            </Papier>
          ))}
        </>
      );
    case 'qrschild':
      return (
        <Papier x={19} y={5} w={62} b={210} h={297} dreh={-3}>
          <QrSchild a={start.qrschild} titel={t.qrschild.titelLeer.gebetszeiten} website="https://igmg.example" texte={t.qrschild} />
        </Papier>
      );
    case 'urkunde':
      return (
        <Papier x={16} y={6} w={68} b={210} h={297} dreh={-3}>
          <Urkunde a={start.urkunde} name="" leer={t.leer.urkunde} />
        </Papier>
      );
    case 'lesezeichen':
      return (['salbei', 'gold', 'zypresse'] as const).map((farbe, i) => (
        <Papier key={farbe} x={9 + i * 29} y={i === 1 ? 4 : 9} w={25} b={LESE_B} h={LESE_H} dreh={(i - 1) * 6}>
          <Lesezeichen name="" spruch={start.lesezeichen.spruch} nr={i} farbe={farbe} />
        </Papier>
      ));
    case 'laterne':
      return (
        <Papier x={7} y={10} w={86} b={LATERNE.b} h={LATERNE.h} dreh={-4}>
          <Laternenblatt glasur="nacht" />
        </Papier>
      );
    case 'umschlag':
      return (
        <>
          <Papier x={24} y={8} w={72} b={UMSCHLAG.b} h={UMSCHLAG.h} dreh={5}>
            <Umschlagseite a={{ gruss: t.umschlag.gruesse[1]!, von: '', glasur: 'salbei' }} name="" fuer={t.umschlag.fuer} />
          </Papier>
          <Papier x={5} y={25} w={78} b={UMSCHLAG.b} h={UMSCHLAG.h} dreh={-4}>
            <Umschlagseite a={{ gruss: t.umschlag.gruesse[0]!, von: '', glasur: 'koralle' }} name="" fuer={t.umschlag.fuer} />
          </Papier>
        </>
      );
  }
});

/** Auswahl der Vorlage: Glasurplatten, auf jeder liegt das Stück selbst. Am Telefon eine Reihe zum Wischen. */
export function Musterwand({
  aktuell,
  waehle,
  angetippt,
  texte: t,
  absender,
  start,
}: {
  aktuell: Vorlage;
  waehle: (v: Vorlage) => void;
  /** Mit Finger oder Maus gewählt, nicht mit den Pfeiltasten */
  angetippt: () => void;
  texte: Texte;
  absender: Absender;
  start: Zustand;
}) {
  const id = useId();
  // Am Telefon steht die gewählte Platte beim Öffnen sichtbar in der Reihe
  const reihe = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const platte = reihe.current?.querySelector<HTMLElement>(':scope > :has(:checked)');
    if (platte && reihe.current) reihe.current.scrollLeft = platte.offsetLeft - reihe.current.offsetLeft - 16;
  }, []);
  return (
    <fieldset className="min-w-0 print:hidden">
      <legend className="mb-4 font-display text-24 font-bold">{t.vorlage}</legend>
      <div ref={reihe} className="dw-wand">
        {VORLAGEN.map((v) => {
          const g = GLASUREN[PLATTE[v]];
          return (
            <label
              key={v}
              onClick={(e) => {
                // Pfeiltasten klicken das Feld selbst an, Finger und Maus die Platte
                if (!(e.target instanceof HTMLInputElement)) angetippt();
              }}
              data-taglicht={g.schrift === 'weiss' ? undefined : true}
              className={cn('dw-platte group', g.schrift === 'weiss' ? 'text-weiss' : 'text-tinte')}
              style={{ backgroundColor: `var(--color-${g.grund})` }}
            >
              <input type="radio" name={id} checked={aktuell === v} onChange={() => waehle(v)} className="sr-only" />
              <span aria-hidden className="dw-platte-bild">
                <Bild vorlage={v} texte={t} absender={absender} start={start} />
              </span>
              <span className="dw-platte-name" style={{ backgroundColor: `var(--color-${g.grund})` }}>
                <span className="font-display text-20 leading-tight font-bold min-[90rem]:text-24">{t.vorlagen[v]}</span>
                <span className="text-16 leading-tight max-md:hidden">{t.mass[v]}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
