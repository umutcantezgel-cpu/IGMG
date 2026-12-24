'use client';

import '@/app/gestaltung/karalama.css';
import { Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BLATT, type Uebungsblatt } from '@/lib/elifbe/karalama';
import { klassen } from '@/lib/klassen';
import { alsPng, behalte } from '../werkstatt/teile';
import { Blatt, type Blattglyphen } from './Blatt';
import { fuelle, type UebenTexte } from './uebenTypen';

const HAUPT =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss hover:bg-gruen-800';
const NEBEN =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-3 rounded-pill border-2 border-gruen-950 px-7 text-20 font-bold text-gruen-950 hover:bg-gruen-950 hover:text-weiss';
const LEISE =
  'min-h-12 min-w-12 cursor-pointer text-18 font-bold text-gruen-950 underline decoration-weiss decoration-2 underline-offset-6 hover:decoration-gruen-950';

/**
 * Das ganze Übungsblatt auf dem Schreibtisch (lädt erst nach einer Runde): Solange Platz ist, geht es weiter; ein volles Blatt bekommt
 * seinen Rand und lässt sich als Bild sichern oder drucken. Alles bleibt im Gerät.
 */
export default function Blattansicht({
  blatt,
  glyphen,
  voll,
  texte,
  nochmal,
  zurueck,
  neu,
}: {
  blatt: Uebungsblatt;
  glyphen: Blattglyphen;
  voll: boolean;
  texte: UebenTexte;
  nochmal: () => void;
  zurueck: () => void;
  neu: () => void;
}) {
  const [behalten, setBehalten] = useState(false);
  const [fragt, setFragt] = useState<boolean | null>(null);
  const [fehler, setFehler] = useState(false);
  const bild = useRef<SVGSVGElement>(null);
  const titel = useRef<HTMLHeadingElement>(null);
  const nein = useRef<HTMLButtonElement>(null);
  const neues = useRef<HTMLButtonElement>(null);
  const t = texte.blatt;
  const anzahl = blatt.zeichen.length;

  useEffect(() => {
    titel.current?.focus({ preventScroll: true });
    titel.current?.closest('section')?.scrollIntoView({ block: 'start' });
  }, []);
  useEffect(() => {
    if (fragt !== null) (fragt ? nein : neues).current?.focus();
  }, [fragt]);

  async function sichere() {
    const svg = bild.current;
    if (!svg) return;
    setFehler(false);
    try {
      // Ein Bild außerhalb der Seite kennt unsere Variablen nicht: feste Farbwerte
      const stil = getComputedStyle(svg);
      const kopie = svg.cloneNode(true) as SVGSVGElement;
      kopie.setAttribute('width', String(BLATT.b));
      kopie.setAttribute('height', String(BLATT.h));
      const quelle = new XMLSerializer()
        .serializeToString(kopie)
        .replace(/var\((--[\w-]+)\)/g, (_, name: string) => stil.getPropertyValue(name).trim());
      if (await behalte(await alsPng(quelle, BLATT.b, BLATT.h, `${t.dateiname}.png`))) setBehalten(true);
    } catch {
      setFehler(true);
    }
  }

  function drucke() {
    window.print();
    setBehalten(true);
  }

  return (
    <section aria-labelledby="ueben-fertig" className="karalama-ansicht scroll-mt-4 bg-minze text-tinte">
      <div className={klassen('karalama-bogen', voll && 'druckblatt')}>
        <Blatt ref={bild} blatt={blatt} glyphen={glyphen} voll={voll} bild={fuelle(t.bild, { anzahl })} />
      </div>
      <div className="flex flex-col items-start gap-5">
        <div className="flex flex-col gap-3">
          <h2 id="ueben-fertig" ref={titel} tabIndex={-1} className="text-display-2 text-balance outline-none">
            {voll ? t.voll : texte.fertigTitel}
          </h2>
          <p className="max-w-text text-20 leading-snug">{voll ? t.erklaerung : (t.runde[anzahl] ?? '')}</p>
        </div>
        {voll ? (
          <>
            <button type="button" onClick={sichere} className={HAUPT}>
              <Download aria-hidden className="size-6" />
              {t.sichern}
            </button>
            <p role="status" className="text-18 font-bold empty:hidden">
              {fehler ? t.fehler : ''}
            </p>
            {fragt ? (
              <div className="flex flex-col gap-3">
                <p className="text-20 leading-snug font-bold">{t.neuFrage}</p>
                <div className="flex flex-wrap gap-3">
                  <button ref={nein} type="button" onClick={() => setFragt(false)} className={HAUPT}>
                    {t.neuNein}
                  </button>
                  <button type="button" onClick={neu} className={NEBEN}>
                    {t.neuJa}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-x-7">
                <button type="button" onClick={drucke} className={LEISE}>
                  {t.drucken}
                </button>
                <button ref={neues} type="button" onClick={() => (behalten ? neu() : setFragt(true))} className={LEISE}>
                  {t.neu}
                </button>
                <button type="button" onClick={zurueck} className={LEISE}>
                  {texte.andereUebung}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={nochmal} className={HAUPT}>
              {texte.nochEineRunde}
            </button>
            <button type="button" onClick={zurueck} className={NEBEN}>
              {texte.andereUebung}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
