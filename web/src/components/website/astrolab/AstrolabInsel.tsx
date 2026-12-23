'use client';

import '@/app/gestaltung/astrolab.css';
import { type CSSProperties, type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  hoeheBeiSchatten,
  mod360,
  sonne,
  stand,
  sternzeit,
  stundenwinkelDerSonne,
  uhrzeitBei,
  uhrzeitInRichtung,
  zeitpunkt,
  zonenMinuten,
} from '@/lib/astrolab/himmel';
import { klassen } from '@/lib/klassen';
import { useInSicht } from '@/lib/zeit/useInSicht';

export type AstrolabTexte = {
  bild: string;
  uhrzeit: string;
  uhr: string;
  tag: string;
  ueber: string;
  unter: string;
  phasen: Record<'nacht' | 'morgen' | 'tag' | 'abend', string>;
  richtungen: string[];
  jetzt: string;
  heute: string;
  gebete: string;
  hinweis: string;
  entdecken: string;
  laengster: string;
  laengsterText: string;
  kuerzester: string;
  kuerzesterText: string;
  gleiche: string;
  gleicheText: string;
  qibla: string;
  qiblaText: string;
  qiblaNie: string;
  sterne: string;
  sterneTag: string;
};
type Stern = { id: string; name: string; ra: number; dekl: number };
type Licht = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

const uhr = (m: number) => {
  const g = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(g / 60)).padStart(2, '0')}:${String(g % 60).padStart(2, '0')}`;
};
const minuten = (z: string) => Number(z.slice(0, 2)) * 60 + Number(z.slice(3));
const setze = (s: string, w: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(w[k] ?? ''));
const grad = (x: number) => `${x.toFixed(2)}deg`;
/** Uhrzeit in Berlin in Minuten seit Mitternacht */
const jetztInBerlin = () => {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date())
    .split(':');
  return Number(h) * 60 + Number(m);
};
const tagImJahr = (d: string) => Math.round((Date.parse(d) - Date.parse(`${d.slice(0, 4)}-01-01`)) / 86_400_000);

/**
 * Das bewegliche Astrolabium (ADR 0055, Welle 6). Die Zeichnung kommt fertig vom Server (`children`); hier werden nur die
 * Winkel als CSS-Variablen gesetzt: Netz (Sternzeit), Lineal (Stundenwinkel der Sonne), Stundenrand und Ort der Sonne auf
 * ihrer Bahn. Bedienung über zwei Regler, Knöpfe oder Ziehen an der Scheibe. Der Himmel der Bühne geht mit der Uhrzeit.
 */
export function AstrolabInsel({
  breite,
  laenge,
  qibla,
  heute,
  zeiten,
  sterne,
  sprache,
  texte: t,
  children,
  verweis,
}: {
  breite: number;
  laenge: number;
  qibla: number;
  heute: string;
  zeiten: { schluessel: string; name: string; zeit: string }[];
  sterne: Stern[];
  sprache: string;
  texte: AstrolabTexte;
  children: ReactNode;
  verweis: ReactNode;
}) {
  const [min, setMin] = useState(() => minuten(zeiten[2].zeit));
  const [tag, setTag] = useState(() => tagImJahr(heute));
  const [meldung, setMeldung] = useState('');
  const [gleitet, setGleitet] = useState(false);
  const griff = useRef<{ winkel: number; min: number } | null>(null);
  const rahmen = useRef<HTMLDivElement>(null);
  const inSicht = useInSicht(rahmen, '0px');
  const gestellt = useRef(false);

  // Beim ersten Blick auf die Scheibe dreht sich der Himmel vom Mittag auf die laufende Uhrzeit
  useEffect(() => {
    if (!inSicht || gestellt.current) return;
    const id = setTimeout(() => {
      gestellt.current = true;
      setGleitet(true);
      setMin(jetztInBerlin());
    }, 500);
    return () => clearTimeout(id);
  }, [inSicht]);

  const jahr = heute.slice(0, 4);
  const datum = new Date(Date.parse(`${jahr}-01-01`) + tag * 86_400_000).toISOString().slice(0, 10);
  const lage = useMemo(() => {
    const v = zonenMinuten(datum);
    const ms = zeitpunkt(datum, min, v);
    const s = sonne(ms);
    const h = stundenwinkelDerSonne(ms, laenge);
    const w = stand(h, s.deklination, breite);
    const mittag = uhrzeitBei(0, datum, laenge, v);
    const lst = sternzeit(ms, laenge);
    const asr = hoeheBeiSchatten(s.deklination, breite);
    const vormittag = h < 0;
    const licht: Licht =
      w.hoehe < -18
        ? 'yatsi'
        : w.hoehe < -0.8
          ? vormittag
            ? 'imsak'
            : 'aksam'
          : vormittag
            ? w.hoehe < 12 && min < mittag - 90
              ? 'gunes'
              : 'ogle'
            : w.hoehe < asr
              ? 'ikindi'
              : 'ogle';
    return {
      v,
      s,
      h,
      w,
      mittag,
      lst,
      licht,
      phase: licht === 'yatsi' ? 'nacht' : licht === 'imsak' ? 'morgen' : licht === 'aksam' ? 'abend' : 'tag',
    };
  }, [datum, min, breite, laenge]) as {
    v: number;
    s: ReturnType<typeof sonne>;
    h: number;
    w: ReturnType<typeof stand>;
    mittag: number;
    lst: number;
    licht: Licht;
    phase: keyof AstrolabTexte['phasen'];
  };

  // Winkel ohne Sprung über 360°: das Netz dreht mit der Uhrzeit weiter, statt zurückzuspulen
  const netz = lage.h + mod360(lage.s.rektaszension + 180) - 180;
  const istHeute = datum === heute;
  const sichtbar = lage.w.hoehe < -4 ? sterne.filter((x) => stand(lage.lst - x.ra, x.dekl, breite).hoehe > 5) : [];
  const satz = setze(lage.w.hoehe >= 0 ? t.ueber : t.unter, {
    hoehe: Math.abs(Math.round(lage.w.hoehe)),
    richtung: t.richtungen[Math.round(lage.w.richtung / 45) % 8],
  });
  const datumText = new Intl.DateTimeFormat(sprache, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(datum));

  const stelle = (m: number, d = tag, text = '') => {
    gestellt.current = true;
    setGleitet(true);
    setMin(m);
    setTag(d);
    setMeldung(text);
  };
  const vonHand = (m: number) => {
    gestellt.current = true;
    setGleitet(false);
    setMin(((Math.round(m) % 1440) + 1440) % 1440);
  };
  const winkel = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientX - r.left - r.width / 2, r.top + (r.height * 664) / 1168 - e.clientY) * 180) / Math.PI;
  };
  const zurQibla = () => {
    const m = uhrzeitInRichtung(qibla, datum, breite, laenge, lage.v);
    if (m === null) setMeldung(t.qiblaNie);
    else stelle(m, tag, setze(t.qiblaText, { zeit: uhr(m) }));
  };

  const regler = 'as-regler h-12 w-full cursor-pointer';
  const chip =
    'inline-flex min-h-12 druck cursor-pointer items-center rounded-pill border-2 border-licht-text/70 px-5 text-18 font-bold text-licht-text transition-colors duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1';

  return (
    <div data-licht={lage.licht} className="as-buehne relative isolate overflow-clip bg-(image:--licht-himmel) text-licht-text">
      <div
        ref={rahmen}
        data-gleitet={gleitet || undefined}
        className="mx-auto grid max-w-(--container-inhalt) gap-8 px-4 py-10 md:px-8 md:py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-14"
        style={
          {
            '--as-netz': grad(netz),
            '--as-lineal': grad(lage.h),
            '--as-stunden': grad(-lage.mittag / 4),
            '--as-ra': grad(-lage.s.rektaszension),
            '--as-dekl': lage.s.deklination.toFixed(3),
          } as CSSProperties
        }
      >
        <div
          className="as-scheibe -mx-2 cursor-grab touch-pan-y select-none active:cursor-grabbing md:mx-0"
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            griff.current = { winkel: winkel(e), min };
          }}
          onPointerMove={(e) => {
            const g = griff.current;
            if (!g) return;
            const w = winkel(e);
            let d = w - g.winkel;
            if (d > 180) d -= 360;
            if (d < -180) d += 360;
            const m = g.min + d * 4;
            griff.current = { winkel: w, min: m };
            vonHand(m);
          }}
          onPointerUp={() => (griff.current = null)}
          onPointerCancel={() => (griff.current = null)}
        >
          {children}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-20 font-bold">
              {datumText} · {t.phasen[lage.phase]}
            </p>
            <p className="zeit text-ziffer font-bold">{uhr(min)}</p>
            <p className="max-w-text text-24 leading-snug">{satz}</p>
          </div>
          <div className="flex flex-col gap-1 max-lg:order-first">
            <label htmlFor="as-uhrzeit" className="text-18 font-bold">
              {t.uhrzeit}
            </label>
            <input
              id="as-uhrzeit"
              type="range"
              min={0}
              max={1439}
              value={Math.round(min)}
              onChange={(e) => vonHand(Number(e.target.value))}
              aria-valuetext={`${setze(t.uhr, { zeit: uhr(min) })}. ${satz}`}
              className={regler}
            />
            <label htmlFor="as-tag" className="text-18 font-bold">
              {t.tag}
            </label>
            <input
              id="as-tag"
              type="range"
              min={0}
              max={364}
              value={tag}
              onChange={(e) => {
                setGleitet(false);
                setMeldung('');
                setTag(Number(e.target.value));
              }}
              aria-valuetext={datumText}
              className={regler}
            />
          </div>
          <ul aria-label={t.gebete} className="grid grid-cols-3 gap-1.5">
            {zeiten.map((z) => {
              const aktiv = istHeute && Math.round(min) === minuten(z.zeit);
              return (
                <li key={z.schluessel} className="flex">
                  <button
                    type="button"
                    aria-pressed={aktiv}
                    onClick={() => stelle(minuten(z.zeit), tagImJahr(heute))}
                    className={klassen(
                      'flex min-h-16 w-full druck cursor-pointer flex-col items-start justify-center rounded-sm px-3 py-2 text-left leading-tight transition-colors duration-(--dauer-rueckmeldung) md:px-4',
                      aktiv
                        ? 'bg-licht-knopf text-licht-knopf-text'
                        : 'bg-licht-text/12 text-licht-text hover:bg-licht-text hover:text-licht-1',
                    )}
                  >
                    <span className="text-18">{z.name}</span>
                    <span className="zeit text-24 font-bold">{z.zeit}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div role="group" aria-label={t.entdecken} className="flex flex-wrap gap-2">
            <button type="button" className={chip} onClick={() => stelle(jetztInBerlin(), tagImJahr(heute))}>
              {t.jetzt}
            </button>
            <button type="button" className={chip} onClick={zurQibla}>
              {t.qibla}
            </button>
            <button type="button" className={chip} onClick={() => stelle(88, tagImJahr(`${jahr}-06-21`), t.laengsterText)}>
              {t.laengster}
            </button>
            <button type="button" className={chip} onClick={() => stelle(720, tagImJahr(`${jahr}-12-21`), t.kuerzesterText)}>
              {t.kuerzester}
            </button>
            <button type="button" className={chip} onClick={() => stelle(390, tagImJahr(`${jahr}-03-20`), t.gleicheText)}>
              {t.gleiche}
            </button>
          </div>
          <p role="status" className={klassen('max-w-text border-l-4 border-licht-glanz pl-4 text-20 leading-snug', !meldung && 'sr-only')}>
            {meldung}
          </p>
          <p className="max-w-text text-18 leading-snug">
            {sichtbar.length ? (
              <>
                <strong>{t.sterne}</strong> {sichtbar.map((x) => x.name).join(', ')}.
              </>
            ) : (
              t.sterneTag
            )}
          </p>
          <p className="max-w-text text-18 leading-snug">
            {t.hinweis} {verweis}
          </p>
        </div>
      </div>
    </div>
  );
}
