import { Layers2, RotateCw } from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { type Falzblatt, type FaltblattAngaben, INNEN } from '@/lib/druckwerkstatt/faltblatt';
import { cn } from '@/lib/utils';
import { KNOPF } from '../Felder';
import { e, kasten } from '../mass';
import { setzeEin, type Texte } from '../texte';
import { AussenBlatt, InnenBlatt } from './Faltblatt';

/** 0: zu, der Titel liegt oben · 1: Titel aufgeklappt, die Klappe liegt noch innen · 2: ganz offen */
export type Stufe = 0 | 1 | 2;
export type Faltstand = { stufe: Stufe; gewendet: boolean };
/** Seiten in der Reihenfolge, in der man sie beim Aufklappen sieht */
export const FALT_SEITEN = ['titel', 'klappe', 'links', 'mitte', 'rechts', 'ruecken'] as const;
export type FaltSeite = (typeof FALT_SEITEN)[number];
/** So liegt das Blatt, wenn eine Seite zu sehen sein soll */
export const STAND: Record<FaltSeite, Faltstand> = {
  titel: { stufe: 0, gewendet: false },
  klappe: { stufe: 1, gewendet: false },
  links: { stufe: 2, gewendet: false },
  mitte: { stufe: 2, gewendet: false },
  rechts: { stufe: 2, gewendet: false },
  ruecken: { stufe: 0, gewendet: true },
};

/** Vorder- und Rückseite jedes Blattes */
const SEITEN: Record<Falzblatt, readonly [innen: FaltSeite, aussen: FaltSeite]> = {
  titel: ['links', 'titel'],
  ruecken: ['mitte', 'ruecken'],
  klappe: ['rechts', 'klappe'],
};

/** Mitte des sichtbaren Teils (Abstand zur Mitte des offenen Blattes, mm) und Vergrößerung je Stufe */
const LAGE = [
  { x: -1.5, k: 1.3 },
  { x: 48.5, k: 1.16 },
  { x: 0, k: 1 },
] as const;

/** Drehung der beiden beweglichen Blätter; offen stehen sie leicht hoch wie echtes Papier. Zu liegt der Titel auf der Klappe. */
const DREHUNG: Record<'titel' | 'klappe', readonly [number, number, number]> = { titel: [180, 16, 13], klappe: [-180, -180, -13] };
const DICKE = { titel: 1.2, klappe: 0.6 } as const;

/**
 * Vorschau als gefaltetes Blatt: Titel und Klappe drehen sich um dieselben Falze wie auf Papier. Nur CSS-Übergänge; mit
 * reduzierter Bewegung wechselt die Ansicht sofort und bleibt flach (`druckwerkstatt.css`).
 */
export function Faltvorschau({
  a,
  website,
  stand: { stufe, gewendet },
  setStand,
  texte: t,
}: {
  a: FaltblattAngaben;
  website: string;
  stand: Faltstand;
  setStand: (s: Faltstand) => void;
  texte: Texte['faltblatt'];
}) {
  // Schrift wird bis zu einer lesbaren Größe kleiner; passt der Text dann noch nicht, sagt es die Vorschau
  const buehne = useRef<HTMLDivElement>(null);
  const [voll, setVoll] = useState('');
  useEffect(() => {
    const pruefen = () => {
      const zuViel = FALT_SEITEN.filter((s) =>
        [
          ...(buehne.current?.querySelectorAll<HTMLElement>(
            `[data-seite="${s}"] :is(.dw-falt-spalte, .dw-falt-kopf, .dw-falt-seite > .dw-falt-titel)`,
          ) ?? []),
        ].some((k) => k.scrollHeight > k.clientHeight + k.clientWidth * 0.03),
      );
      setVoll(zuViel.map((s) => t.seiten[s]).join(', '));
    };
    const bild = requestAnimationFrame(pruefen);
    return () => cancelAnimationFrame(bild);
  }, [a, t]);
  const lage = LAGE[stufe];
  const text = gewendet ? t.modell.ruecken : t.modell[(['zu', 'halb', 'auf'] as const)[stufe]];
  const blatt = (name: Falzblatt) => {
    const feld = INNEN.find((x) => x.blatt === name)!;
    // Beim Aufklappen geht erst der Titel, beim Zuklappen erst die Klappe
    const warte = name === 'titel' ? (stufe === 0 ? 260 : 0) : stufe === 2 ? 120 : 0;
    return (
      <div
        className="dw-falter-blatt"
        data-blatt={name}
        style={{
          left: e(feld.x),
          width: e(feld.b),
          transform:
            name === 'ruecken'
              ? undefined
              : `translateZ(${e(Math.abs(DREHUNG[name][stufe]) === 180 ? DICKE[name] : 0)}) rotateY(${DREHUNG[name][stufe]}deg)`,
          transitionDelay: `${warte}ms`,
        }}
      >
        <div
          className="dw-falter-seite"
          data-seite={SEITEN[name][0]}
          data-taglicht
          style={{ '--licht': name === 'titel' ? '90deg' : '270deg' } as CSSProperties}
        >
          <InnenBlatt blatt={name} a={a} website={website} id={`modell-innen-${name}`} />
        </div>
        <div
          className="dw-falter-seite"
          data-aussen
          data-seite={SEITEN[name][1]}
          data-taglicht
          style={{ '--licht': name === 'titel' ? '270deg' : '90deg' } as CSSProperties}
        >
          <div style={kasten(0, 0, feld.b, 210)}>
            <AussenBlatt blatt={name} a={a} website={website} id={`modell-${name}`} />
          </div>
        </div>
      </div>
    );
  };
  return (
    <>
      <div ref={buehne} role="img" aria-label={text} className="dw-buehne">
        <div
          className="dw-falter"
          style={{ transform: `scale3d(${lage.k / 2}, ${lage.k / 2}, ${lage.k / 2}) rotateY(${gewendet ? 180 : 0}deg)` }}
        >
          <div className="dw-falter-mitte" style={{ transform: `translateX(${e(lage.x)})` }}>
            {blatt('ruecken')}
            {blatt('klappe')}
            {blatt('titel')}
          </div>
        </div>
      </div>
      <div data-taglicht className="flex flex-wrap items-center justify-center gap-3 text-weiss">
        <button
          type="button"
          onClick={() => setStand({ stufe: ((stufe + 1) % 3) as Stufe, gewendet: false })}
          className={cn(KNOPF, 'bg-weiss text-tinte outline-weiss hover:bg-gruen-100')}
        >
          <Layers2 aria-hidden className="size-5" />
          {t.stufen[stufe]}
        </button>
        <button
          type="button"
          aria-pressed={gewendet}
          onClick={() => setStand({ stufe, gewendet: !gewendet })}
          className={cn(
            KNOPF,
            'border-2 border-weiss outline-weiss hover:bg-weiss hover:text-tinte aria-pressed:bg-weiss aria-pressed:text-tinte',
          )}
        >
          <RotateCw aria-hidden className="size-5" />
          {t.wenden}
        </button>
        <p aria-live="polite" className="basis-full text-center text-16 text-pretty">
          {text}
        </p>
        <p role="status" className="basis-full text-center text-18 font-bold text-pretty text-gold empty:hidden">
          {voll ? setzeEin(t.voll, { seiten: voll }) : null}
        </p>
      </div>
    </>
  );
}
