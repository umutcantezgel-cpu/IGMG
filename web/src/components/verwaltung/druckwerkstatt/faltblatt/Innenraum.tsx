import { type Farbwelt, INNEN } from '@/lib/druckwerkstatt/faltblatt';
import { GLASUREN } from '@/lib/druckwerkstatt/angaben';
import { stern } from '@/lib/ornament/stern';
import { f, Holz, Kacheln, kiel, kielHalb, Reihe, stufennische } from './zeichnen';

/** Zeichnung der ganzen Innenseite in Zehntelmillimetern; 30 Einheiten Beschnitt ringsum */
const B = 2970;
const LINKS = -30;
const GANZ = B + 60;
/** Hier beginnt der Teppich; darüber steht der Raum, darunter der Text */
export const TEPPICH = 980;
export const NISCHE = { b: 850, y: 1012, stufen: 3, sb: 66, sh: 36, unten: 2015 } as const;
const MITTE = INNEN.map((x) => Math.round((x.x + x.b / 2) * 10));

function Wand({ id }: { id: string }) {
  return (
    <g>
      <path d={`M${LINKS} -30h${GANZ}V${TEPPICH}H${LINKS}Z`} fill={f('lampe')} />
      {/* Oben ein Band kleiner Nischen */}
      <path d={`M${LINKS} -30h${GANZ}V42H${LINKS}Z`} fill={f('koralle')} />
      <path d={`M${LINKS} 42h${GANZ}v9H${LINKS}Z`} fill={f('gold')} />
      <path d={`M${LINKS} 51${'c0 24 21 30 30 52c9-22 30-28 30-52'.repeat(51)}Z`} fill={f('koralle')} />
      {/* Sockel aus Fliesen */}
      <Kacheln
        id={`${id}-sockel`}
        art="acht"
        breite={99}
        feld={[LINKS, 684, GANZ, TEPPICH - 684]}
        mitte={[0, 733.5]}
        grund="tuerkis"
        farben={['tuerkis-hell', 'gold']}
        linien={[['weiss', 4]]}
      />
      <path d={`M${LINKS} 660h${GANZ}v24H${LINKS}Z`} fill={f('papier')} />
      <path d={`M${LINKS} 652h${GANZ}v9H${LINKS}ZM${LINKS} 682h${GANZ}v5H${LINKS}Z`} fill={f('gold')} />
    </g>
  );
}

/** Buntglas in Gips (Revzen) */
function Fenster({ id, x, y, b, h }: { id: string; x: number; y: number; b: number; h: number }) {
  return (
    <g>
      <path d={kiel(x - 26, y - 30, b + 52, h + 56)} fill={f('weiss')} />
      <path d={kiel(x - 12, y - 14, b + 24, h + 26)} fill={f('gold')} />
      <Kacheln
        id={id}
        art="acht"
        breite={b / 3}
        feld={[x, y, b, h]}
        form={kiel(x, y, b, h)}
        mitte={[x + b / 2, y + b / 2]}
        grund="gold"
        farben={['kobalt', 'koralle']}
        linien={[['gruen-950', 7]]}
      />
      <path d={kiel(x, y, b, h)} fill="none" stroke={f('gruen-950')} strokeWidth="9" />
    </g>
  );
}

/** Gebetsnische mit Fliesenrahmen, Zahlen aus `moschee/Raumbild.tsx` */
function Mihrab({ id }: { id: string }) {
  return (
    <g>
      <path d="M1300 200H1660V770H1300Z" fill={f('gruen-950')} />
      <path d="M1310 210H1650V770H1310Z" fill={f('gold')} />
      <Kacheln
        id={`${id}-borte`}
        art="acht"
        breite={41}
        feld={[1316, 216, 328, 554]}
        loch={[1362, 262, 236, 520]}
        mitte={[1336.5, 236.5]}
        grund="kobalt"
        farben={['tuerkis-hell', 'koralle']}
        linien={[['weiss', 2]]}
      />
      <path d="M1358 258H1602V770H1358Z" fill={f('gold')} />
      <path d="M1364 264H1596V770H1364Z" fill={f('kobalt')} />
      {[1396, 1564].map((x) => (
        <path key={x} d={stern(8, 24, 17)} transform={`translate(${x} 300)`} fill={f('gold')} />
      ))}
      <path d={kiel(1386, 286, 188, 484)} fill={f('gold')} />
      <path d={kiel(1394, 298, 172, 472)} fill={f('gruen-950')} />
      <clipPath id={`${id}-nische`}>
        <path d={kiel(1394, 298, 172, 472)} />
      </clipPath>
      <g clipPath={`url(#${id}-nische)`}>
        <Kacheln
          id={`${id}-nischenwand`}
          art="acht"
          breite={57.4}
          feld={[1394, 480, 172, 290]}
          mitte={[1480, 508]}
          grund="kobalt"
          farben={['tuerkis', 'gold']}
          linien={[['weiss', 2]]}
        />
        <path d="M1394 480H1422V770H1394ZM1538 480H1566V770H1538Z" fill={f('gruen-950')} fillOpacity=".35" />
        {/* Gewölbe aus Zellen: von Reihe zu Reihe eine weniger */}
        {(['tuerkis-hell', 'tuerkis', 'gold', 'koralle', 'tuerkis-hell'] as const).map((farbe, r) => {
          const anzahl = 7 - r;
          const b = 172 / anzahl;
          const y = 444 - r * 34;
          return (
            <Reihe key={r} n={anzahl}>
              {(i) => (
                <g key={i}>
                  <path d={kiel(1395.5 + i * b, y, b - 3, 38)} fill={f(farbe)} />
                  <path d={kielHalb(1395.5 + i * b, y, b - 3, 38)} fill={f('gruen-950')} fillOpacity=".25" />
                  <path d={kiel(1395.5 + i * b, y, b - 3, 38)} fill="none" stroke={f('gold')} strokeWidth="2.4" />
                </g>
              )}
            </Reihe>
          );
        })}
      </g>
      {/* Lampe in der Nische */}
      <path d="M1480 360V514" stroke={f('gold')} strokeWidth="2.5" />
      <path
        d="M1462 514H1498L1492 532C1512 540 1514 566 1496 578L1500 590H1460L1464 578C1446 566 1448 540 1468 532Z"
        fill={f('lampe')}
        stroke={f('gold')}
        strokeWidth="3"
      />
      {/* Große Leuchter links und rechts */}
      {[1266, 1694].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 770L${x - 15} 700H${x - 8}V604H${x + 8}V700H${x + 15}L${x + 24} 770Z`} fill={f('gold')} />
          <path d={`M${x - 16} 604H${x + 16}V592H${x - 16}Z`} fill={f('gold-tief')} />
          <path d={`M${x - 9} 592V486H${x + 9}V592Z`} fill={f('weiss')} stroke={f('gold')} strokeWidth="1.5" />
          <path d={`M${x} 484C${x - 11} 468 ${x - 5} 456 ${x} 442C${x + 5} 456 ${x + 11} 468 ${x} 484Z`} fill={f('koralle')} />
        </g>
      ))}
    </g>
  );
}

function Kanzel({ id }: { id: string }) {
  const gitter = { art: 'acht', breite: 34, grund: 'gruen-950', farben: ['gruen-700'], linien: [['gold', 2.6]] } as const;
  return (
    <g>
      <path d="M1760 770V716L1908 456H2020V770Z" fill={f('gruen-950')} />
      <Holz id={`${id}-holz`} groesse={92} feld={[1806, 566, 122, 192]} form="M1806 758 1916 566H1928V758Z" mitte={[1890, 700]} />
      <path d="M1806 758 1916 566H1928V758Z" fill="none" stroke={f('gold')} strokeWidth="5" />
      <path d={kiel(1944, 580, 62, 190)} fill={f('gold')} />
      <path d={kiel(1950, 590, 50, 180)} fill={f('koralle')} />
      <Reihe n={9}>{(i) => <path key={i} d={`M${1764 + i * 16.4} ${716 - i * 28.9}h20v-9h-20Z`} fill={f('gold')} />}</Reihe>
      <Kacheln id={`${id}-gelaender`} {...gitter} feld={[1752, 346, 156, 348]} form="M1752 694V620L1908 346V420Z" mitte={[1830, 520]} />
      <path d="M1752 694V620L1908 346V420Z" fill="none" stroke={f('gold')} strokeWidth="5" strokeLinejoin="round" />
      {/* Tor vorn */}
      <path d="M1716 770V486H1764V770Z" fill={f('gold')} />
      <path d="M1722 770V492H1758V770Z" fill={f('gruen-700')} />
      <path d="M1708 486H1772L1764 462H1716Z" fill={f('gold')} />
      <path d={kiel(1720, 402, 40, 60)} fill={f('koralle')} stroke={f('gold')} strokeWidth="4" />
      {/* Platz oben mit spitzem Dach */}
      <path d="M1908 456V286H1920V456ZM2008 456V286H2020V456Z" fill={f('gold')} />
      <Kacheln id={`${id}-platz`} {...gitter} feld={[1920, 400, 88, 56]} mitte={[1964, 428]} />
      <path d="M1920 400H2008V456H1920Z" fill="none" stroke={f('gold')} strokeWidth="4" />
      <path d="M1896 286H2032V268H1896Z" fill={f('gold')} />
      <path d="M1908 268H2020L1964 110Z" fill={f('gruen-700')} />
      <path d="M1964 110V268H2020Z" fill={f('gruen-800')} />
      <path d={stern(8, 15, 10)} transform="translate(1964 100)" fill={f('gold')} />
    </g>
  );
}

/** Predigtstuhl und Bücherschrank */
function Stuhl({ id }: { id: string }) {
  return (
    <g>
      <path d="M1118 520H1262V770H1118Z" fill={f('koralle')} />
      <Holz id={`${id}-holz`} groesse={92} feld={[1130, 566, 120, 190]} mitte={[1190, 661]} />
      <path d="M1130 566H1250V756H1130Z" fill="none" stroke={f('gold')} strokeWidth="5" />
      <path d="M1104 508H1276V528H1104Z" fill={f('gold')} />
      <path
        d="M1118 508V424C1118 404 1150 410 1190 384C1230 410 1262 404 1262 424V508H1244V440C1230 432 1210 428 1190 416C1170 428 1150 432 1136 440V508Z"
        fill={f('koralle')}
        stroke={f('gold')}
        strokeWidth="4"
      />
      <path d="M1140 492C1140 478 1240 478 1240 492V508H1140Z" fill={f('kobalt')} />
      <path d="M1062 712H1118V770H1062ZM1082 654H1118V712H1082ZM1098 596H1118V654H1098Z" fill={f('gruen-950')} />
      <path d="M1056 706H1118V716H1056ZM1076 648H1118V658H1076ZM1092 590H1118V600H1092Z" fill={f('gold')} />
    </g>
  );
}
function Buecher() {
  const farben = ['koralle', 'kobalt', 'gold', 'gruen-700', 'tuerkis', 'lampe', 'tuerkis-hell'];
  return (
    <g>
      <path d={kiel(846, 404, 228, 352)} fill={f('gold')} />
      <path d={kiel(856, 418, 208, 338)} fill={f('gruen-950')} />
      {[0, 1, 2].map((r) => {
        const boden = 578 + r * 80;
        let x = 868;
        return (
          <g key={r}>
            {Array.from({ length: 11 }, (_, i) => {
              const s = (i * 7 + r * 5) % 11;
              const b = 11 + (s % 4) * 3;
              const h = 44 + ((s * 5) % 20);
              const links = x;
              x += b + 1.5;
              if (x > 1052) return null;
              return (
                <g key={i}>
                  <path d={`M${links} ${boden}V${boden - h}h${b}V${boden}Z`} fill={f(farben[(s + r) % farben.length]!)} />
                  <path d={`M${links} ${boden - h + 9}h${b}M${links} ${boden - 10}h${b}`} stroke={f('gold')} strokeWidth="2.5" />
                </g>
              );
            })}
            <path d={`M856 ${boden}H1064V${boden + 9}H856Z`} fill={f('gold')} />
          </g>
        );
      })}
    </g>
  );
}
export function Buchstaender() {
  return (
    <g>
      <path d="M1062 934L1080 916 1196 836 1214 852 1098 934Z" fill={f('gold-tief')} />
      <path d="M1198 934L1180 916 1064 836 1046 852 1162 934Z" fill={f('gold')} />
      <path
        d="M1130 846C1108 826 1072 822 1050 830L1046 846C1070 838 1106 844 1130 862C1154 844 1190 838 1214 846L1210 830C1188 822 1152 826 1130 846Z"
        fill={f('gruen-700')}
        stroke={f('gold')}
        strokeWidth="3"
      />
      <path
        d="M1130 840C1110 820 1078 816 1056 824L1054 838C1078 832 1108 836 1130 854C1152 836 1182 832 1206 838L1204 824C1182 816 1150 820 1130 840Z"
        fill={f('weiss')}
      />
      <path d="M1130 840V854" stroke={f('gold')} strokeWidth="3" />
    </g>
  );
}

/** Ein Leuchterring über alle drei Seiten: Erst aufgeklappt schließt er sich */
function Ring() {
  const [cx, cy, rx, ry] = [1492, 164, 1346, 54];
  const n = 27;
  const lampe = (w: number) => [cx - Math.cos(w) * rx, cy + Math.sin(w) * ry] as const;
  return (
    <g>
      <path
        d={Array.from({ length: 9 }, (_, i) => {
          const [x, y] = lampe((Math.PI * (i + 0.5)) / 9);
          return `M${x.toFixed(0)} 51V${y.toFixed(0)}`;
        }).join('')}
        stroke={f('gold')}
        strokeWidth="4"
      />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={f('gold')} strokeWidth="17" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={f('gruen-950')} strokeWidth="5" />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = lampe((Math.PI * i) / (n - 1));
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${(y + 8).toFixed(1)}) scale(1.7)`}>
            <path d="M-9 0H9L12 12C12 24 6 30 0 34C-6 30-12 24-12 12Z" fill={f('weiss')} stroke={f('gold')} strokeWidth="2.4" />
            <path d="M0 27C-5 20-3 15 0 9C3 15 5 20 0 27Z" fill={f('koralle')} />
            <path d="M-10 0H10" stroke={f('gold')} strokeWidth="5" />
          </g>
        );
      })}
    </g>
  );
}

function Teppich({ welt }: { welt: Farbwelt }) {
  const g = GLASUREN[welt.teppich];
  const linie = f(welt.teppich === 'gold' ? 'koralle' : 'gold');
  return (
    <g>
      <path d={`M${LINKS} ${TEPPICH}h${GANZ}V2130H${LINKS}Z`} fill={f(g.grund)} />
      <path d={`M${LINKS} ${TEPPICH}h${GANZ}v9H${LINKS}Z`} fill={linie} />
      {MITTE.map((m, i) => {
        const { b, y, unten, stufen, sb, sh } = NISCHE;
        const x = m - b / 2;
        return (
          <g key={m}>
            <path d={stufennische(x, y, b, unten - y, stufen, sb, sh)} fill={f(GLASUREN[welt.nischen[i as 0 | 1 | 2]].grund)} />
            <path
              d={stufennische(x + 15, y + 15, b - 30, unten - y - 30, stufen, sb, sh)}
              fill="none"
              stroke={f('gold')}
              strokeWidth="5"
              strokeLinejoin="miter"
            />
            <path d={stern(8, 30, 21)} transform={`translate(${m} ${y + 74})`} fill={f('gold')} />
          </g>
        );
      })}
    </g>
  );
}

const lege = (cx: number, unten: number, k: number, vx: number, vy: number) =>
  `translate(${cx} ${unten}) scale(${k}) translate(${-vx} ${-vy})`;

/**
 * Das Bild der Innenseite (ADR 0055, Welle 12): Wer das Faltblatt aufklappt, geht durch das Tor vom Titel und steht im Raum.
 * Die Gebetsnische steht mitten auf der mittleren Seite, kein Ding liegt auf einem Falz; nur der Leuchterring, der Sockel und der
 * Teppich laufen über alle drei. Der Teppich trägt den Text: drei Plätze nebeneinander. Gedachter Raum wie auf
 * `/moschee-entdecken`, keine Figuren.
 */
export function Innenraum({ id, welt }: { id: string; welt: Farbwelt }) {
  return (
    <g>
      <Wand id={id} />
      <Fenster id={`${id}-glas-1`} x={96} y={318} b={216} h={290} />
      <Fenster id={`${id}-glas-2`} x={2684} y={318} b={216} h={290} />
      <g transform={lege(500, TEPPICH, 1.12, 960, 756)}>
        <Buecher />
      </g>
      <g transform={lege(812, TEPPICH, 1.2, 1180, 770)}>
        <Stuhl id={`${id}-stuhl`} />
      </g>
      <g transform={lege(1492.5, TEPPICH, 1.36, 1480, 770)}>
        <Mihrab id={`${id}-mihrab`} />
      </g>
      <g transform={lege(2300, TEPPICH, 1.27, 1870, 770)}>
        <Kanzel id={`${id}-kanzel`} />
      </g>
      <Ring />
      <Teppich welt={welt} />
      <g transform={lege(204, TEPPICH + 14, 1.35, 1130, 934)}>
        <Buchstaender />
      </g>
    </g>
  );
}
