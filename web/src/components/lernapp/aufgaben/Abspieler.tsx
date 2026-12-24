'use client';

import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Inhalt } from '@/lib/lernapp/aufgaben/grundlagen';
import { hoerenUnmoeglich, spiele, stoppe } from '@/lib/lernapp/oberflaeche/audio';
import { InhaltText } from '../InhaltText';
import type { AufgabenProps } from '../typen';

type Hoertexte = AufgabenProps<'hoeren_waehlen'>['texte']['hoeren'];
type Lage = 'bereit' | 'spielt' | 'kein_netz' | 'ohne_audio' | 'unmoeglich';

const KNOPF = 'druck inline-flex items-center justify-center rounded-pill font-bold outline-weiss';

/**
 * Wiedergabe der Hörübungen (PLAN §4, ADR 0039 Fortschreibung Nr. 3–4, KERN 4.0 §4/§8): „Anhören“ und „Langsam anhören“
 * (0,75 mit gleicher Tonhöhe) über das eine `<audio>` der Lern-App; nichts spielt ohne Tippen. „Ich kann gerade nicht
 * hören“ überspringt alle Aufgaben der Lektion, die Hören brauchen (auch Schrift-Aufgaben nur mit Hörbeispiel). Ohne Clip („Audio folgt“) oder wenn das Gerät nicht abspielen kann, gibt es
 * nur „Weiter ohne Hören“ – keine Sackgasse. Nach der Antwort steht die Abschrift.
 */
export function Abspieler({
  hoeren,
  texte,
  gesperrt,
  ausgewertet,
  ueberspringe,
  nurUeberspringen,
  melde,
}: {
  hoeren: Inhalt;
  texte: Hoertexte;
  gesperrt: boolean;
  /** nach dem Prüfen: Abschrift zeigen */
  ausgewertet: boolean;
  ueberspringe: AufgabenProps<'hoeren_waehlen'>['ueberspringe'];
  nurUeberspringen: (ja: boolean) => void;
  melde: (text: string) => void;
}) {
  const clip = hoeren.audio;
  // Gerät schon als „kann nicht abspielen“ bekannt: gemerkt im Browser (der Spieler rendert nur dort)
  const [lage, setLage] = useState<Lage>(() => (!clip ? 'ohne_audio' : hoerenUnmoeglich() ? 'unmoeglich' : 'bereit'));

  useEffect(() => {
    nurUeberspringen(lage === 'ohne_audio' || lage === 'unmoeglich');
  }, [lage, nurUeberspringen]);

  useEffect(() => () => stoppe(), []);

  async function abspielen(langsam: boolean) {
    if (!clip) return;
    setLage('spielt');
    const r = await spiele(clip, { langsam });
    if (r === 'nicht_moeglich') {
      setLage('unmoeglich');
      melde(texte.nichtMoeglich);
    } else if (r === 'kein_netz') {
      setLage('kein_netz');
      melde(texte.keinNetz);
    } else setLage((l) => (l === 'spielt' ? 'bereit' : l));
  }

  if (lage === 'ohne_audio' || lage === 'unmoeglich')
    return (
      <div className="lerntafel tafel-text">
        {lage === 'ohne_audio' ? <p className="text-24 font-bold md:text-30">{texte.audioFolgt}</p> : null}
        <p className="text-18">{lage === 'ohne_audio' ? texte.audioFolgtText : texte.nichtMoeglich}</p>
        <button
          type="button"
          onClick={() => ueberspringe(lage === 'unmoeglich' ? { hoeren: true, meldung: texte.uebersprungen } : {})}
          className="min-h-14 druck rounded-pill bg-gold px-10 text-20 font-bold text-tinte outline-weiss hover:bg-weiss"
        >
          {texte.ueberspringen}
        </button>
      </div>
    );

  const spielt = lage === 'spielt';
  return (
    <div className="lerntafel hoertafel">
      {/* Saiten über dem Resonanzboden, in der Mitte die goldene Rosette; Texte und Knöpfe liegen darunter, nie auf den Saiten */}
      <div className="saitenboden">
        <button
          type="button"
          disabled={spielt}
          onClick={() => void abspielen(false)}
          className={`${KNOPF} klangrose bg-gold text-tinte hover:bg-weiss`}
        >
          <Volume2 aria-hidden className="size-9 md:size-12 rtl:-scale-x-100" strokeWidth={2} />
          {texte.anhoeren}
        </button>
        {spielt ? <span className="klangstand">{texte.spielt}</span> : null}
      </div>
      {ausgewertet ? (
        <p className="abschrift text-24 font-bold md:text-30">
          {texte.abschrift} <InhaltText inhalt={hoeren} />
        </p>
      ) : null}
      {lage === 'kein_netz' ? <p className="text-16 font-bold">{texte.keinNetz}</p> : null}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
        <button
          type="button"
          disabled={spielt}
          onClick={() => void abspielen(true)}
          className={`${KNOPF} min-h-12 border-2 border-weiss px-5 hover:bg-weiss hover:text-tinte`}
        >
          {texte.langsam}
        </button>
        {!ausgewertet && !gesperrt ? (
          <>
            <button
              type="button"
              onClick={() => ueberspringe({ hoeren: true, meldung: texte.uebersprungen })}
              className="min-h-12 text-start font-bold underline decoration-gold decoration-2 underline-offset-6 outline-weiss"
            >
              {texte.nichtHoeren}
            </button>
            {lage === 'kein_netz' ? (
              <button
                type="button"
                onClick={() => ueberspringe()}
                className="min-h-12 text-start font-bold underline decoration-gold decoration-2 underline-offset-6 outline-weiss"
              >
                {texte.ueberspringen}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
