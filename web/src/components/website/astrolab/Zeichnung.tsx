import '@/app/gestaltung/astrolab.css';
import {
  AEQUATOR,
  EKLIPTIK,
  hoehenkreis,
  kreisPfad,
  KREBS,
  nachmittagsLinie,
  netzPunkt,
  PLATTE,
  type Punkt,
  richtungskreis,
  richtungsLinie,
  rund,
} from '@/lib/astrolab/scheibe';
import { sonne } from '@/lib/astrolab/himmel';
import { STERNE } from '@/lib/astrolab/sterne';

/** Ausschnitt aller Zeichnungen: Mitte = Himmelspol, oben der Thron mit dem Ring zum Aufhängen */
export const BILD = '-500 -664 1000 1168';
const RING = { innen: 406, aussen: 488 };
const hoch = (r: number, grad: number): Punkt => ({ x: r * Math.sin((grad * Math.PI) / 180), y: -r * Math.cos((grad * Math.PI) / 180) });
const pf = (p: Punkt) => `${rund(p.x)} ${rund(p.y)}`;
const ringPfad = (aussen: number, innen: number) => kreisPfad({ x: 0, y: 0, r: aussen }) + kreisPfad({ x: 0, y: 0, r: innen });

/** Umm (Mater): Körper mit Stundenrand und Thron; die Stunden drehen sich mit dem Tag (`--as-stunden`) */
export function Umm({ stunden = true }: { stunden?: boolean }) {
  return (
    <g>
      <path
        fillRule="evenodd"
        className="fill-gold"
        d="M-196 -440C-176 -500-142 -492-122 -520C-104 -546-72 -524-60 -556C-50 -584-18 -574 0 -612C18 -574 50 -584 60 -556C72 -524 104 -546 122 -520C142 -492 176 -500 196 -440ZM0 -582C-14 -562-14 -548 0 -528C14 -548 14 -562 0 -582ZM-50 -530C-74 -520-84 -510-80 -494C-62 -496-50 -508-50 -530ZM50 -530C74 -520 84 -510 80 -494C62 -496 50 -508 50 -530Z"
      />
      <circle cy="-632" r="23" fill="none" strokeWidth="11" className="stroke-gold" />
      <circle r={RING.aussen} className="fill-gold" />
      <circle r={RING.aussen - 7} fill="none" strokeWidth="2.5" className="stroke-gold-tief" />
      <circle r={RING.innen + 4} strokeWidth="2.5" className="fill-licht-1 stroke-gold-tief" />
      {stunden ? (
        <g className="as-stunden fill-tinte stroke-tinte">
          {Array.from({ length: 144 }, (_, i) => {
            const voll = i % 6 === 0;
            const a = hoch(RING.innen + 6, i * 2.5);
            return (
              <path key={i} d={`M${pf(a)}L${pf(hoch(RING.innen + (voll ? 24 : i % 3 ? 13 : 18), i * 2.5))}`} strokeWidth={voll ? 4 : 2} />
            );
          })}
          {Array.from({ length: 24 }, (_, h) => {
            const gross = h % 3 === 0;
            return (
              <text
                key={h}
                transform={`rotate(${h * 15}) translate(0 ${-(RING.innen + 34)})`}
                textAnchor="middle"
                stroke="none"
                className={`font-display font-bold ${gross ? 'text-[38px]' : 'text-[26px] max-md:hidden'}`}
              >
                {h}
              </text>
            );
          })}
        </g>
      ) : null}
    </g>
  );
}

/** Safiha (Platte) für eine geografische Breite: Tag, Dämmerung und Nacht als Flächen, darüber Höhen und Richtungen */
export function Platte({
  id,
  breite,
  qibla,
  beschriftung,
}: {
  id: string;
  breite: number;
  qibla: number;
  beschriftung: { ort: string; qibla: string; nachmittag: string };
}) {
  const tag = hoehenkreis(0, breite);
  const linie = (k: { x: number; y: number; r: number }) => ({ cx: rund(k.x), cy: rund(k.y), r: rund(k.r) });
  return (
    <g>
      <clipPath id={`${id}-rand`}>
        <circle r={PLATTE} />
      </clipPath>
      <clipPath id={`${id}-tag`}>
        <circle {...linie(tag)} />
      </clipPath>
      <g clipPath={`url(#${id}-rand)`} fill="none">
        <circle r={PLATTE} className="fill-licht-1" />
        <circle {...linie(hoehenkreis(-18, breite))} className="fill-kobalt" fillOpacity="0.55" />
        <circle {...linie(hoehenkreis(-12, breite))} className="fill-kobalt" />
        <circle {...linie(hoehenkreis(-6, breite))} className="fill-koralle" />
        <circle {...linie(tag)} className="fill-salbei" />
        <g clipPath={`url(#${id}-tag)`} className="stroke-minze">
          {Array.from({ length: 11 }, (_, i) => (
            <circle key={i} {...linie(richtungskreis(90 + (i - 5) * 15, breite))} strokeWidth="1.4" strokeOpacity="0.55" />
          ))}
          {Array.from({ length: 17 }, (_, i) => (
            <circle key={i} {...linie(hoehenkreis((i + 1) * 5, breite))} strokeWidth={i % 2 ? 2 : 1} strokeOpacity={i % 2 ? 0.85 : 0.45} />
          ))}
        </g>
        <circle {...linie(tag)} strokeWidth="5" className="stroke-weiss" />
        <g strokeWidth="1.6" strokeOpacity="0.75" className="stroke-gold">
          <circle r={rund(AEQUATOR)} />
          <circle r={rund(KREBS)} />
          <path d={`M0 ${-PLATTE}V${PLATTE}M${-PLATTE} 0H${PLATTE}`} />
        </g>
        <path
          id={`${id}-asr`}
          d={nachmittagsLinie(breite)}
          strokeWidth="4"
          strokeDasharray="2 11"
          strokeLinecap="round"
          className="stroke-lampe"
        />
        <path id={`${id}-qibla`} d={richtungsLinie(qibla, breite)} strokeWidth="5" className="stroke-lampe" />
        <g className="fill-lampe font-text text-[25px] font-bold max-md:text-[36px]">
          <text dy="-9">
            <textPath href={`#${id}-qibla`} startOffset="24%">
              {beschriftung.qibla}
            </textPath>
          </text>
          <text dy="-9">
            <textPath href={`#${id}-asr`} startOffset="10%">
              {beschriftung.nachmittag}
            </textPath>
          </text>
          <path id={`${id}-ort`} d="M-330 0A330 330 0 0 0 330 0" fill="none" />
          <text textAnchor="middle" className="fill-gold font-display">
            <textPath href={`#${id}-ort`} startOffset="50%">
              {beschriftung.ort}
            </textPath>
          </text>
        </g>
      </g>
    </g>
  );
}

/** Zeigerblatt eines Sterns: geschwungene Flamme vom Netz (`von`) zur Spitze (`nach`) */
function flamme(von: Punkt, nach: Punkt, breite: number): string {
  const d = { x: nach.x - von.x, y: nach.y - von.y };
  const l = Math.hypot(d.x, d.y) || 1;
  const n = { x: -d.y / l, y: d.x / l };
  const p = (weg: number, quer: number): Punkt => ({ x: von.x + d.x * weg + n.x * quer, y: von.y + d.y * weg + n.y * quer });
  const bauch = Math.min(26, l * 0.3);
  return `M${pf(p(-0.02, breite))}C${pf(p(0.3, breite + bauch))} ${pf(p(0.62, bauch * 0.9))} ${pf(nach)}C${pf(p(0.6, bauch * 0.1))} ${pf(p(0.34, -breite * 0.2))} ${pf(p(-0.02, -breite))}Z`;
}

const NETZ = { rand: 384, ekliptik: 24, bogen: 13 };
/** Bogen des Äquators, der das Netz auf der Seite gegenüber der Sonnenbahn hält (Winkel ab Westen gegen die Uhr) */
const BOGEN = { von: 118, bis: 242 };

/** nächster Punkt des Netzes zu einem Stern: Rand, Sonnenbahn, Bogen oder Balken */
function halt(p: Punkt): Punkt {
  const l = Math.hypot(p.x, p.y);
  const e = { x: p.x - EKLIPTIK.x, y: p.y };
  const le = Math.hypot(e.x, e.y);
  const re = le > EKLIPTIK.r ? EKLIPTIK.r - 3 : EKLIPTIK.r - NETZ.ekliptik + 3;
  const w = ((Math.atan2(-p.y, p.x) * 180) / Math.PI + 360) % 360;
  const auf = [
    { x: (p.x / l) * (NETZ.rand + 3), y: (p.y / l) * (NETZ.rand + 3) },
    { x: EKLIPTIK.x + (e.x / le) * re, y: (e.y / le) * re },
    { x: p.x, y: p.y > 0 ? 5 : -5 },
  ];
  if (w > BOGEN.von && w < BOGEN.bis) auf.push({ x: (p.x / l) * AEQUATOR, y: (p.y / l) * AEQUATOR });
  return auf
    .map((q) => ({ q, d: Math.hypot(q.x - p.x, q.y - p.y) }))
    .filter((a) => a.d > 26)
    .sort((a, b) => a.d - b.d)[0].q;
}

const bogenPunkt = (r: number, grad: number): Punkt => ({
  x: r * Math.cos((grad * Math.PI) / 180),
  y: -r * Math.sin((grad * Math.PI) / 180),
});
const bogenBand = (r: number, b: number) =>
  `M${pf(bogenPunkt(r + b / 2, BOGEN.von))}A${rund(r + b / 2)} ${rund(r + b / 2)} 0 0 0 ${pf(bogenPunkt(r + b / 2, BOGEN.bis))}L${pf(bogenPunkt(r - b / 2, BOGEN.bis))}A${rund(r - b / 2)} ${rund(r - b / 2)} 0 0 1 ${pf(bogenPunkt(r - b / 2, BOGEN.von))}Z`;

/** ʿAnkabut (Netz): durchbrochene Scheibe mit Sonnenbahn, Monaten und den Spitzen der Sterne */
export function Netz({ monate, namen = true }: { monate: readonly string[]; namen?: boolean }) {
  return (
    <g>
      <g className="fill-gold">
        <path fillRule="evenodd" d={ringPfad(PLATTE, NETZ.rand)} />
        <path d={`M-388 -6.5H388V6.5H-388Z`} />
        <path d={bogenBand(AEQUATOR, NETZ.bogen)} />
        {STERNE.map((s) => {
          const p = netzPunkt(s.ra, s.dekl);
          return <path key={s.id} d={flamme(halt(p), p, 11)} />;
        })}
        <path fillRule="evenodd" d={kreisPfad(EKLIPTIK) + kreisPfad({ ...EKLIPTIK, r: EKLIPTIK.r - NETZ.ekliptik })} />
        <circle r="26" />
      </g>
      {/* Monatsanfänge auf der Sonnenbahn: dort steht die Sonne am Ersten des Monats */}
      <g className="fill-tinte stroke-tinte">
        {monate.map((m, i) => {
          const s = sonne(Date.UTC(2026, i, 1, 12));
          const mitte = sonne(Date.UTC(2026, i, 16, 12));
          const w = (g: { rektaszension: number; deklination: number }) => {
            const p = netzPunkt(g.rektaszension, g.deklination);
            return (Math.atan2(p.y, p.x - EKLIPTIK.x) * 180) / Math.PI + 90;
          };
          return (
            <g key={m} transform={`translate(${rund(EKLIPTIK.x)} 0)`}>
              <path d={`M0 ${rund(-EKLIPTIK.r)}v${NETZ.ekliptik}`} transform={`rotate(${rund(w(s))})`} strokeWidth="2.5" />
              {namen ? (
                <text
                  transform={`rotate(${rund(w(mitte))}) translate(0 ${rund(-EKLIPTIK.r + 18)})`}
                  textAnchor="middle"
                  stroke="none"
                  className="font-text text-[17px] font-bold max-md:hidden"
                >
                  {m}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
      {STERNE.map((s) => {
        const p = netzPunkt(s.ra, s.dekl);
        return (
          <circle
            key={s.id}
            data-stern={s.id}
            cx={rund(p.x)}
            cy={rund(p.y)}
            r="6.5"
            strokeWidth="2.5"
            className="fill-weiss stroke-tinte"
          />
        );
      })}
    </g>
  );
}

/** ʿIdada (Lineal) mit Achse; zeigt durch die Sonne auf die Uhrzeit */
export function Lineal() {
  return (
    <g>
      <path d="M-7 40L-5 -372L0 -404L5 -372L7 40L0 62Z" strokeWidth="1.5" className="fill-weiss stroke-tinte" />
      <path
        d="M0 -26L7.6 -18.4H18.4V-7.6L26 0L18.4 7.6V18.4H7.6L0 26L-7.6 18.4H-18.4V7.6L-26 0L-18.4 -7.6V-18.4H-7.6Z"
        className="fill-koralle"
      />
      <circle r="7" className="fill-gold" />
    </g>
  );
}

/** Sonne auf ihrer Bahn, als Achtstern mit hellem Kern */
export function Sonnenmarke() {
  return (
    <g>
      <path
        d="M0 -30L8.8 -21.2H21.2V-8.8L30 0L21.2 8.8V21.2H8.8L0 30L-8.8 21.2H-21.2V8.8L-30 0L-21.2 -8.8V-21.2H-8.8Z"
        strokeWidth="3"
        className="fill-lampe stroke-tinte"
      />
      <circle r="10" className="fill-koralle" />
    </g>
  );
}
