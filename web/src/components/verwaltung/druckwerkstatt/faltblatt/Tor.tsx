import { memo } from 'react';
import { stern } from '@/lib/ornament/stern';
import { f, Holz, Kacheln, kiel, kielHalb, Reihe } from './zeichnen';

/** Maße wie `start/Portal.tsx`: das Tor 480 × 760, die Stufen ragen links und rechts 44 hinaus */
export const TOR = { b: 480, h: 760, stufe: 44 } as const;
const NISCHE = { x: 84, y: 116, b: 312, h: 604 } as const;
const TUER = { x: 142, y: 444, b: 196, h: 276 } as const;
const REIHEN = [
  { n: 8, y: 372, glasur: 'tuerkis' },
  { n: 7, y: 334, glasur: 'papier' },
  { n: 6, y: 296, glasur: 'kobalt' },
  { n: 5, y: 256, glasur: 'tuerkis-hell' },
  { n: 4, y: 214, glasur: 'gold' },
  { n: 3, y: 168, glasur: 'kobalt' },
] as const;
const FLUEGEL = TUER.b / 2;

/** Ein Türflügel, Angel links: drei Felder wie an osmanischen Türen, in der Mitte Kündekâri, am Schloss der Klopfer */
function Fluegel({ id }: { id: string }) {
  const felder = [
    { y: 5, h: 98, grund: 'gruen-800' },
    { y: 220, h: 51, grund: 'koralle' },
  ] as const;
  return (
    <g>
      <path d={`M0 0H${FLUEGEL}V${TUER.h}H0Z`} fill={f('gruen-950')} />
      {felder.map(({ y, h, grund }, i) => (
        <g key={y}>
          <Kacheln
            id={`${id}-g${i}`}
            art="acht"
            breite={29}
            feld={[6, y, FLUEGEL - 12, h]}
            mitte={[FLUEGEL / 2, y + h / 2]}
            grund={grund}
            farben={[grund]}
            linien={[['gold', 1.3]]}
          />
          <path d={`M6 ${y}h${FLUEGEL - 12}v${h}h${12 - FLUEGEL}Z`} fill="none" stroke={f('gold')} strokeWidth="2" />
        </g>
      ))}
      <Holz id={`${id}-h`} groesse={74} feld={[6, 109, FLUEGEL - 12, 105]} mitte={[FLUEGEL / 2, 161.5]} />
      <path d={`M6 109h${FLUEGEL - 12}v105h${12 - FLUEGEL}Z`} fill="none" stroke={f('gold')} strokeWidth="2" />
    </g>
  );
}
function Klopfer({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 156)`}>
      <path d={stern(8, 11, 8.2)} fill={f('gold')} stroke={f('gruen-950')} strokeWidth="1.4" />
      <ellipse cy="9" rx="7" ry="8.5" fill="none" stroke={f('gruen-950')} strokeWidth="5" />
      <ellipse cy="9" rx="7" ry="8.5" fill="none" stroke={f('lampe')} strokeWidth="2.8" />
    </g>
  );
}

/** Hinter der offenen Tür: Bogen hinter Bogen, immer heller */
function Flucht() {
  const boegen = [
    ['gold', 0],
    ['koralle', 17],
    ['gold', 24],
    ['lampe', 42],
    ['gold', 58],
    ['weiss', 61],
  ] as const;
  return (
    <>
      {boegen.map(([farbe, ein], i) => (
        <path key={i} d={kiel(TUER.x + ein, TUER.y + ein * 1.35, TUER.b - 2 * ein, TUER.h - ein * 1.35 - ein * 0.12)} fill={f(farbe)} />
      ))}
      <path d={stern(8, 20, 15)} transform={`translate(240 ${TUER.y + 162})`} fill={f('gold')} />
    </>
  );
}

/**
 * Taçkapı als Druckbild: dieselbe Zeichnung wie auf der Startbühne, aber mit den Flügeln als SVG und ohne Füllmuster, damit
 * jede Linie auf Papier scharf bleibt. Die Türflügel sind zu oder stehen weit offen.
 */
export const Tor = memo(function Tor({ id, offen = false }: { id: string; offen?: boolean }) {
  const stein = f('papier');
  const fuge = f('gold');
  return (
    <g>
      {/* Stein mit Gesims */}
      <path d={`M0 24H480V720H0Z`} fill={stein} />
      <path d="M-12 0H492V14H-12ZM-4 14H484V24H-4Z" fill={stein} />
      <path d="M-12 14H492M-4 24H484" stroke={fuge} strokeWidth="2.5" />
      {/* Fliesenband an drei Seiten zwischen zwei Goldleisten */}
      <path d="M17 41H463V720H17Z" fill={fuge} />
      <Kacheln
        id={`${id}-borte`}
        art="acht"
        breite={40}
        feld={[20, 44, 440, 676]}
        loch={[62, 86, 356, 640]}
        mitte={[40, 64]}
        grund="kobalt"
        farben={['tuerkis-hell', 'koralle']}
        linien={[['weiss', 1.8]]}
      />
      <path d="M60 84H420V720H60Z" fill={fuge} />
      <path d="M63 87H417V720H63Z" fill={f('gruen-950')} />
      {/* Zwickel mit zwei Buckelsternen */}
      <path d={kiel(NISCHE.x - 9, NISCHE.y - 13, NISCHE.b + 18, NISCHE.h + 13)} fill={fuge} />
      {[106, 374].map((x) => (
        <g key={x} transform={`translate(${x} 130)`}>
          <path d={stern(8, 27, 19)} fill={fuge} />
          <path d={stern(8, 14, 9.6)} fill={f('kobalt')} />
        </g>
      ))}

      <clipPath id={`${id}-bogen`}>
        <path d={kiel(NISCHE.x, NISCHE.y, NISCHE.b, NISCHE.h)} />
      </clipPath>
      <g clipPath={`url(#${id}-bogen)`}>
        <path d={`M${NISCHE.x} ${NISCHE.y}h${NISCHE.b}v${NISCHE.h}h${-NISCHE.b}Z`} fill={f('gruen-950')} />
        {/* Muqarnas: jede Zelle halb im Licht, halb im Schatten */}
        {[...REIHEN].reverse().map(({ n, y, glasur }) => {
          const b = NISCHE.b / n;
          return (
            <Reihe key={y} n={n}>
              {(i) => (
                <g key={i}>
                  <path d={kiel(NISCHE.x + i * b + 1.5, y - 8, b - 3, 62)} fill={f(glasur)} />
                  <path d={kielHalb(NISCHE.x + i * b + 1.5, y - 8, b - 3, 62)} fill={f('gruen-950')} fillOpacity=".3" />
                  <path d={kiel(NISCHE.x + i * b + 1.5, y - 8, b - 3, 62)} fill="none" stroke={fuge} strokeWidth="2.5" />
                </g>
              )}
            </Reihe>
          );
        })}
        <Kacheln
          id={`${id}-wand`}
          art="acht"
          breite={52}
          feld={[NISCHE.x, 424, NISCHE.b, 300]}
          loch={[150, 470, 180, 260]}
          mitte={[240, 450]}
          grund="tuerkis"
          farben={['tuerkis-hell', 'gold']}
          linien={[['weiss', 2]]}
        />
        <path d={`M${NISCHE.x} 420h${NISCHE.b}v6h${-NISCHE.b}Z`} fill={fuge} />
        <path d="M84 116H108V720H84ZM372 116H396V720H372Z" fill={f('gruen-950')} fillOpacity=".4" />
      </g>
      {/* Türbogen aus wechselnden Steinen */}
      <path d={kiel(124, 420, 232, 300)} fill={stein} />
      <path d={kiel(133, 432, 214, 288).slice(0, -1)} fill="none" stroke={f('koralle')} strokeWidth="16" strokeDasharray="22 22" />

      <clipPath id={`${id}-oeffnung`}>
        <path d={kiel(TUER.x, TUER.y, TUER.b, TUER.h)} />
      </clipPath>
      <g clipPath={`url(#${id}-oeffnung)`}>
        <path d={`M${TUER.x} ${TUER.y}h${TUER.b}v${TUER.h}h${-TUER.b}Z`} fill={fuge} />
        {offen ? <Flucht /> : null}
        {[1, -1].map((s) => (
          <g key={s} transform={`translate(${s > 0 ? TUER.x : TUER.x + TUER.b} ${TUER.y}) scale(${s * (offen ? 0.2 : 1)} 1)`}>
            <Fluegel id={`${id}-${s > 0 ? 'l' : 'r'}`} />
            {offen ? <path d={`M0 0H${FLUEGEL}V${TUER.h}H0Z`} fill={f('gruen-950')} fillOpacity=".35" /> : null}
          </g>
        ))}
        {offen ? null : (
          <g transform={`translate(0 ${TUER.y})`}>
            <path d={`M240 0V${TUER.h}`} stroke={f('gruen-950')} strokeWidth="2.5" />
            <Klopfer x={222} />
            <Klopfer x={258} />
          </g>
        )}
      </g>
      <path d={kiel(TUER.x, TUER.y, TUER.b, TUER.h)} fill="none" stroke={fuge} strokeWidth="3" />
      {/* Säulchen am Rand der Nische */}
      {[72, 408].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-7 300H7V704H-7Z" fill={f('tuerkis')} />
          <path d="M-11 284H11L7 304H-7ZM-7 700H7L11 720H-11Z" fill={fuge} />
        </g>
      ))}
    </g>
  );
});
