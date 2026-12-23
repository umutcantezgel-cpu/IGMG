'use client';

import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Inhalt } from '@/lib/lernapp/aufgaben/grundlagen';
import { hoerenUnmoeglich, spiele, stoppe } from '@/lib/lernapp/oberflaeche/audio';
import { InhaltText } from '../InhaltText';
import type { AufgabenProps } from '../typen';

type Hoertexte = AufgabenProps<'hoeren_waehlen'>['texte']['hoeren'];
type Lage = 'bereit' | 'spielt' | 'kein_netz' | 'ohne_audio' | 'unmoeglich';

const KNOPF = 'druck inline-flex items-center gap-3 rounded-pill font-bold outline-weiss disabled:opacity-70';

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
      <div className="flex flex-col items-start gap-3 border-y-2 border-tinte bg-sand px-5 py-8 md:px-8">
        {lage === 'ohne_audio' ? <p className="text-20 font-bold">{texte.audioFolgt}</p> : null}
        <p className="text-18">{lage === 'ohne_audio' ? texte.audioFolgtText : texte.nichtMoeglich}</p>
        <button
          type="button"
          onClick={() => ueberspringe(lage === 'unmoeglich' ? { hoeren: true, meldung: texte.uebersprungen } : {})}
          className="min-h-14 druck rounded-pill bg-gruen-700 px-10 text-18 font-bold text-weiss hover:bg-gruen-800"
        >
          {texte.ueberspringen}
        </button>
      </div>
    );

  const spielt = lage === 'spielt';
  return (
    <div className="webplatte flex flex-col items-center justify-center gap-4 px-5 py-14 text-center lg:min-h-80">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          disabled={spielt}
          onClick={() => void abspielen(false)}
          className={`${KNOPF} min-h-20 bg-gold px-10 text-24 text-tinte hover:bg-weiss`}
        >
          <Volume2 aria-hidden className="size-10" strokeWidth={2} />
          {texte.anhoeren}
        </button>
        <button
          type="button"
          disabled={spielt}
          onClick={() => void abspielen(true)}
          className={`${KNOPF} min-h-14 border-2 border-gruen-100 px-7 text-18 hover:border-weiss hover:bg-gruen-800`}
        >
          {texte.langsam}
        </button>
        {spielt ? <span className="text-18 text-gruen-100">{texte.spielt}</span> : null}
      </div>
      {lage === 'kein_netz' ? <p className="text-18 font-bold text-gold">{texte.keinNetz}</p> : null}
      {ausgewertet ? (
        <p className="text-24">
          {texte.abschrift} <InhaltText inhalt={hoeren} />
        </p>
      ) : !gesperrt ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => ueberspringe({ hoeren: true, meldung: texte.uebersprungen })}
            className="min-h-12 font-bold text-gruen-100 underline underline-offset-4 outline-weiss hover:text-weiss"
          >
            {texte.nichtHoeren}
          </button>
          {lage === 'kein_netz' ? (
            <button
              type="button"
              onClick={() => ueberspringe()}
              className="min-h-12 font-bold text-gruen-100 underline underline-offset-4 outline-weiss hover:text-weiss"
            >
              {texte.ueberspringen}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
