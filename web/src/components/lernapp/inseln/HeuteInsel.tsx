'use client';

import { ArrowRight, CalendarCheck, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { formatiere } from '@/lib/lernapp/format';
import type { KursSlug, Oberflaeche } from '@/lib/lernapp/kurse';
import { beimOeffnen } from '@/lib/lernapp/oberflaeche/abgleich';
import {
  einstellungsSpeicher,
  EINSTELLUNGEN_SCHLUESSEL,
  STANDARD_EINSTELLUNGEN,
  type Einstellungen,
} from '@/lib/lernapp/oberflaeche/einstellungen';
import { STAND_GEAENDERT } from '@/lib/lernapp/oberflaeche/geraet';
import { LEERER_START_STAND, ladeStartStand, type StartStand } from '@/lib/lernapp/oberflaeche/stand';
import { merkeLernstand } from '../lernstand';
import { Serie, type SerieTexte } from '../Serie';

export type HeuteTexte = {
  titel: string;
  tagesziel: string;
  zielXp: string;
  zielLektionen: string;
  keinZiel: string;
  zielErreicht: string;
  geschafftXp: string;
  geschafftLektionen: string;
  zielAendern: string;
  weiter: string;
  weiterText: string;
  nochNichts: string;
  faellig: string;
  wiederholen: string;
};

/**
 * Insel „Heute“ auf der Startseite (PLAN §3.1, ADR 0043): Tagesziel, „Weiter lernen“ und fällige Wiederholungen aus
 * dem Stand auf dem Gerät (`ladeStartStand`: abgeleitete Speicher der lokalen Datenbank). Auf einem neuen Gerät – so rendert
 * auch der Server – steht nur ein Satz über der Kurswahl; ein selbst gewähltes Tagesziel steht darunter. „Heute“ kommt mit
 * der ersten Lektion. Wer schon gelernt hat (`data-lernstand`, vor dem ersten Zeichnen gesetzt), sieht bis dahin den leeren
 * Webstuhl in der Höhe des letzten Besuchs, damit nichts springt. Das Tagesziel ist
 * ein Stück Gewebe am Webstuhl (`webstuhl`, ADR 0055): Am Anfang sind nur die Kettfäden gespannt. Zahlen stehen
 * statisch (keine hochzählenden Zahlen, KERN 4.0 §1); kein Druck: Ein verfehltes Ziel hat keine Folge. Dazu das Wochenband
 * der Serie (B-33), sobald auf dem Gerät gelernt wurde. Mit gebundenem
 * Konto gleicht die Insel beim Öffnen ab (`beimOeffnen`, ohne Konto keine Anfrage).
 */
export function HeuteInsel({
  ui,
  texte,
  serieTexte,
  kurse,
  adressen,
}: {
  ui: Oberflaeche;
  texte: HeuteTexte;
  serieTexte: SerieTexte;
  /** Titel je Kurs (für „Weiter lernen“ und die Wiederholung) */
  kurse: Partial<Record<KursSlug, string>>;
  adressen: { einstellungen: string; kurs: Partial<Record<KursSlug, string>> };
}) {
  const [einstellungen, setEinstellungen] = useState<Einstellungen>(STANDARD_EINSTELLUNGEN);
  const [stand, setStand] = useState<StartStand>(LEERER_START_STAND);
  const [geladen, setGeladen] = useState(false);
  const flaeche = useRef<HTMLElement>(null);

  useEffect(() => {
    let aktiv = true;
    const speicher = einstellungsSpeicher(ui);
    const laden = () =>
      Promise.all([speicher.laden(), ladeStartStand()])
        .then(([e, s]) => {
          if (!aktiv) return;
          setEinstellungen(e);
          setStand(s);
          setGeladen(true);
        })
        .catch(() => aktiv && setGeladen(true));
    void laden();
    void beimOeffnen().catch(() => undefined);
    window.addEventListener(EINSTELLUNGEN_SCHLUESSEL, laden);
    window.addEventListener(STAND_GEAENDERT, laden);
    return () => {
      aktiv = false;
      window.removeEventListener(EINSTELLUNGEN_SCHLUESSEL, laden);
      window.removeEventListener(STAND_GEAENDERT, laden);
    };
  }, [ui]);

  const weiter = stand.weiter && adressen.kurs[stand.weiter.kurs] ? stand.weiter : null;
  const gelernt = stand.begonnen || weiter !== null;
  // Merker für den nächsten Besuch, mit der Höhe dieses Abschnitts
  useEffect(() => {
    if (geladen) merkeLernstand(gelernt, flaeche.current?.offsetHeight);
  }, [geladen, gelernt, stand, einstellungen]);

  const f = (text: string, werte: Record<string, number> = {}) => formatiere(text, werte, ui, einstellungen.ziffern);
  const ziel = einstellungen.tagesziel;
  const erreicht = ziel.art === 'xp' ? stand.heute.xp : ziel.art === 'lektionen' ? stand.heute.lektionen : 0;
  const anteil = ziel.art === 'kein' ? 0 : Math.min(1, erreicht / ziel.wert);
  const faellig = stand.faellig.filter((f) => f.anzahl > 0 && adressen.kurs[f.kurs]);
  // Ist das Ziel geschafft, zählt nur noch, was heute zusammengekommen ist („2 Lektionen heute“, nicht „2 von 1“)
  const zielText =
    ziel.art === 'kein'
      ? texte.keinZiel
      : anteil >= 1
        ? f(ziel.art === 'xp' ? texte.geschafftXp : texte.geschafftLektionen, { n: erreicht })
        : f(ziel.art === 'xp' ? texte.zielXp : texte.zielLektionen, { erreicht, ziel: ziel.wert });
  const gewebt = ziel.art === 'kein' ? (stand.heute.lektionen ? 1 : 0) : anteil;

  if (!gelernt)
    return (
      <div data-voll className="heute bg-gruen-950 text-weiss">
        <div className="heute-neu">
          <p className="text-16 leading-snug text-pretty text-gruen-100 md:text-20">{texte.nochNichts}</p>
          {JSON.stringify(ziel) === JSON.stringify(STANDARD_EINSTELLUNGEN.tagesziel) ? null : (
            <p className="flex flex-wrap items-center gap-x-6 text-16 md:text-18">
              <span className="font-bold">{ziel.art === 'kein' ? zielText : `${texte.tagesziel}: ${zielText}`}</span>
              <a
                href={adressen.einstellungen}
                className="inline-flex min-h-12 items-center text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
              >
                {texte.zielAendern}
              </a>
            </p>
          )}
        </div>
        {geladen ? null : (
          <div aria-hidden className="heute-platz">
            <div className="heute-raster">
              <p className="font-display text-display-2 font-bold">{texte.titel}</p>
            </div>
            <Webstuhl anteil={0} />
          </div>
        )}
      </div>
    );

  return (
    <section ref={flaeche} aria-labelledby="heute-titel" data-voll className="heute bg-gruen-950 text-weiss">
      <div className="heute-raster">
        <div className="flex min-w-0 flex-col items-start gap-3 md:gap-4">
          <h2 id="heute-titel" className="text-display-2 font-bold">
            {texte.titel}
          </h2>
          {weiter ? (
            <a
              // schon geschaffte Lektion gemerkt: zum Lernpfad, dort steht „Hier geht es weiter“
              href={
                weiter.geschafft
                  ? adressen.kurs[weiter.kurs]
                  : `${adressen.kurs[weiter.kurs]}/ueben?l=${encodeURIComponent(weiter.lektion)}`
              }
              className="flex w-full druck items-center justify-between gap-6 bg-gold p-5 text-tinte no-underline hover:bg-weiss hover:text-tinte md:p-8"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="font-display text-36 leading-ueberschrift font-bold md:text-48">{texte.weiter}</span>
                <span className="text-18 font-bold">{kurse[weiter.kurs] ?? texte.weiterText}</span>
                {weiter.titel && !weiter.geschafft ? <span className="text-18 text-pretty">{weiter.titel}</span> : null}
              </span>
              <ArrowRight aria-hidden className="size-10 shrink-0 md:size-14 rtl:rotate-180" />
            </a>
          ) : null}
          {faellig.length ? (
            <ul className="flex w-full flex-col">
              {faellig.map((k) => (
                <li key={k.kurs}>
                  <a
                    href={`${adressen.kurs[k.kurs]}/wiederholen`}
                    className="flex min-h-14 items-center gap-3 border-t-2 border-weiss py-3 font-bold text-weiss no-underline underline-offset-4 hover:text-weiss hover:underline"
                  >
                    <RotateCcw aria-hidden className="size-5 shrink-0 text-gold" />
                    <span className="flex flex-col">
                      <span>{kurse[k.kurs]}</span>
                      <span className="text-16 font-normal text-gruen-100">{f(texte.faellig, { n: k.anzahl })}</span>
                    </span>
                    <span className="ms-auto text-16">{texte.wiederholen}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {stand.serie ? (
          <Serie
            laenge={stand.serie.laenge}
            woche={stand.serie.woche}
            heute={stand.serie.heute}
            texte={serieTexte}
            ui={ui}
            ziffern={einstellungen.ziffern}
            wiedereinstieg={stand.serie.wiedereinstieg}
            pausetage={stand.serie.pausetage}
          />
        ) : null}
        <div className="heute-ziel">
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <span className="flex items-center gap-2 font-bold">
              <CalendarCheck aria-hidden className="size-5 shrink-0 text-gold" />
              {texte.tagesziel}
            </span>
            <a
              href={adressen.einstellungen}
              className="inline-flex min-h-12 items-center text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
            >
              {texte.zielAendern}
            </a>
          </div>
          <p
            className={
              ziel.art === 'kein'
                ? 'text-20'
                : `font-display text-display-2 font-bold tabular-nums ${stand.serie ? '' : 'lg:text-display-1'}`
            }
          >
            {zielText}
          </p>
          {ziel.art !== 'kein' && anteil >= 1 ? <p className="font-bold text-gold">{texte.zielErreicht}</p> : null}
        </div>
      </div>
      <Webstuhl anteil={gewebt} />
    </section>
  );
}

/** Das Stück von heute: gespannte Kettfäden, mit jeder Lektion wächst das Gewebe */
function Webstuhl({ anteil }: { anteil: number }) {
  return (
    <div aria-hidden className="webstuhl" style={{ '--anteil': anteil } as CSSProperties}>
      <span className="webstuhl-kelim" />
      <span className="webstuhl-kette">
        <span className="webstuhl-gewebe" />
      </span>
    </div>
  );
}
