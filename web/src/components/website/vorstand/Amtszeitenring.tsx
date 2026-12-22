import { type AmtszeitQuelle, amtszeitenLinie } from './amtszeiten';

const AUSSEN = 246;
const INNEN = 150;
/** Halbe Fuge zwischen zwei Amtszeiten */
const FUGE = 2.5;
/** Der Ring bleibt oben offen: Die Geschichte geht weiter. */
const LUECKE = 0.05;

const rund = (n: number) => Math.round(n * 100) / 100;

/** Punkt auf dem Ring; Anteil 0…1 läuft im Uhrzeigersinn ab der Lücke oben. */
function punkt(anteil: number, radius: number, versatz = 0): string {
  const winkel = (LUECKE / 2 + anteil * (1 - LUECKE)) * 2 * Math.PI - Math.PI / 2 + versatz / radius;
  return `${rund(250 + Math.cos(winkel) * radius)} ${rund(250 + Math.sin(winkel) * radius)}`;
}

function feld(von: number, bis: number): string {
  const gross = (bis - von) * (1 - LUECKE) > 0.5 ? 1 : 0;
  return [
    `M${punkt(von, INNEN, FUGE)}`,
    `L${punkt(von, AUSSEN, FUGE)}`,
    `A${AUSSEN} ${AUSSEN} 0 ${gross} 1 ${punkt(bis, AUSSEN, -FUGE)}`,
    `L${punkt(bis, INNEN, -FUGE)}`,
    `A${INNEN} ${INNEN} 0 ${gross} 0 ${punkt(von, INNEN, FUGE)}Z`,
  ].join('');
}

/**
 * Ring der Amtszeiten (Muster 7, ADR 0055): das Kopfbild des Vorstands, gerechnet aus den Zeiträumen der Vorsitzenden.
 * Ein Feld je Amtszeit, so breit wie ihre Jahre, am Anfang mit ihrem ersten Jahr; die laufende ist golden. In der Mitte
 * Anfang und „Heute“. Rein dekorativ (`aria-hidden`): Jede Amtszeit steht unten als Zeile. Die Jahreszahlen erscheinen
 * erst ab sm, wo sie mindestens 16 px groß sind.
 */
export function Amtszeitenring({ liste, heuteJahr, heute }: { liste: readonly AmtszeitQuelle[]; heuteJahr: number; heute: string }) {
  const linie = amtszeitenLinie(liste, heuteJahr);
  if (!linie) return null;
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[34rem]">
      <svg viewBox="0 0 500 500" className="block w-full">
        <circle cx={250} cy={250} r={INNEN - 6} className="fill-licht-1" />
        {linie.abschnitte.map((a) => {
          const mitte = (LUECKE / 2 + (a.anfang + 0.45 / (linie.ende - linie.start)) * (1 - LUECKE)) * 360 - 90;
          const links = mitte > 90;
          return (
            <g key={`${a.von}-${a.bis}`} className={a.aktuell ? 'text-gold' : 'text-licht-text'}>
              <path d={feld(a.anfang, a.anfang + a.laenge)} fill="currentColor" />
              <text
                x={links ? -AUSSEN + 12 : AUSSEN - 12}
                transform={`translate(250 250) rotate(${rund(links ? mitte - 180 : mitte)})`}
                textAnchor={links ? 'start' : 'end'}
                dominantBaseline="central"
                className={`zeit text-[1.125rem] font-bold max-sm:hidden ${a.aktuell ? 'fill-gruen-950' : 'fill-licht-1'}`}
              >
                {a.von}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="absolute inset-0 flex flex-col items-center justify-center text-licht-text">
        <span className="zeit text-display-1 leading-none! font-bold">{linie.start}</span>
        <span className="my-3 h-1 w-10 bg-gold" />
        <span className="text-display-2 leading-none! font-bold">{heute}</span>
      </p>
    </div>
  );
}
