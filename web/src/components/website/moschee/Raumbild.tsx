import '@/app/gestaltung/raum.css';
import type { ReactNode, SVGProps } from 'react';
import { kachel, type OrnamentArt, stern } from '@/lib/ornament/geometrie';
import { RAUM } from './stationen';

/** Osmanischer Spitzbogen wie in `Revzen`, frei in Lage und Maß; unten offen gerade */
function kiel(x: number, y: number, b: number, h: number): string {
  const p = (u: number, v: number) => `${(x + u * b).toFixed(1)} ${(y + v * b).toFixed(1)}`;
  const u = (y + h).toFixed(1);
  return `M${x} ${u}V${(y + 0.475 * b).toFixed(1)}C${p(0, 0.31)} ${p(0.13, 0.2)} ${p(0.29, 0.1425)}C${p(0.4, 0.1)} ${p(0.47, 0.065)} ${p(0.5, 0)}C${p(0.53, 0.065)} ${p(0.6, 0.1)} ${p(0.71, 0.1425)}C${p(0.87, 0.2)} ${p(1, 0.31)} ${p(1, 0.475)}V${u}Z`;
}

/** Wiederholtes Muster aus dem Ornament-Baukasten als Füllung; `roh`: dazu dieselben Linien ohne Glasur (`<id>-roh`) */
function Fuellung({
  id,
  roh,
  art,
  breite,
  grund,
  farben,
  linie,
  staerke,
  versatz = [0, 0],
}: {
  id: string;
  roh?: boolean;
  art: OrnamentArt;
  breite: number;
  grund: string;
  farben: readonly string[];
  linie: string;
  staerke: number;
  versatz?: readonly [number, number];
}) {
  const k = kachel(art, breite);
  const mass = {
    width: k.breite,
    height: k.hoehe,
    patternUnits: 'userSpaceOnUse',
    patternTransform: `translate(${versatz[0]} ${versatz[1]})`,
  };
  return (
    <>
      <pattern id={id} {...mass}>
        <rect width={k.breite} height={k.hoehe} className={grund} />
        {k.flaechen.map((d, i) => (
          <path key={i} d={d} className={farben[i % farben.length]} />
        ))}
        <g fill="none" strokeWidth={staerke} strokeLinejoin="round" className={linie}>
          <path id={`${id}-zug`} d={k.linien} />
        </g>
      </pattern>
      {roh ? (
        <pattern id={`${id}-roh`} {...mass}>
          <rect width={k.breite} height={k.hoehe} className="raum-rohgrund" />
          <g fill="none" strokeWidth={staerke * 0.62} strokeLinejoin="round" className="raum-rohlinie">
            <use href={`#${id}-zug`} />
          </g>
        </pattern>
      ) : null}
    </>
  );
}

type Roh = { roh?: boolean };

/** Fläche mit Muster. In der Vorzeichnung liegen ihre Linien darüber; mit dem ersten Besuch blenden sie weg (`gestaltung/raum.css`). */
function Gemustert({ d, muster, roh, ...rest }: Roh & { d: string; muster: string } & Omit<SVGProps<SVGPathElement>, 'fill' | 'd'>) {
  return (
    <>
      <path d={d} fill={`url(#${muster})`} {...rest} />
      {roh ? <path d={d} fill={`url(#${muster}-roh)`} className="raum-vorzeichnung" /> : null}
    </>
  );
}

const Reihe = ({ n, children }: { n: number; children: (i: number) => ReactNode }) => (
  <>{Array.from({ length: n }, (_, i) => children(i))}</>
);

/** Glasfenster in Gips */
function Fenster({ x, y, b, h, roh }: Roh & { x: number; y: number; b: number; h: number }) {
  return (
    <g>
      <path d={kiel(x - 14, y - 16, b + 28, h + 30)} className="fill-weiss" />
      <path d={kiel(x - 6, y - 7, b + 12, h + 13)} className="fill-gold" />
      <path d={kiel(x, y, b, h)} fill="url(#raum-himmel)" />
      <Gemustert roh={roh} d={kiel(x, y, b, h)} muster="raum-glas" className="raum-scheibe" />
      <path d={kiel(x, y, b, h)} fill="none" strokeWidth="5" className="stroke-tinte" />
    </g>
  );
}

/** Öllampe am Leuchter: Glas, Docht, Lichthof */
function Lampe({ x, y, nr }: { x: number; y: number; nr: number }) {
  return (
    <g transform={`translate(${x} ${y})`} style={{ '--nr': nr } as React.CSSProperties}>
      <circle r="58" cy="16" fill="url(#raum-schein)" className="raum-lichthof" />
      <path d="M-9 0H9L12 12C12 24 6 30 0 34C-6 30-12 24-12 12Z" className="raum-glas" />
      <path d="M-9 0H9" strokeWidth="4" className="stroke-gold" />
    </g>
  );
}

function Hof({ roh }: Roh) {
  return (
    <g id="raum-brunnen" data-ding="brunnen">
      <path d="M0 0H470V760H0Z" fill="url(#raum-himmel)" />
      {roh ? <path d="M0 0H470V760H0Z" className="raum-vorzeichnung raum-rohgrund" /> : null}
      {/* Zypressen hinter der Mauer */}
      {[46, 418].map((x) => (
        <path
          key={x}
          d={`M${x} 250C${x + 34} 380 ${x + 40} 520 ${x + 26} 640H${x - 26}C${x - 40} 520 ${x - 34} 380 ${x} 250Z`}
          className="fill-gruen-800"
        />
      ))}
      <path d="M0 600H470V760H0Z" className="raum-stein" />
      <path d="M0 600H470M0 640H470M0 680H470M0 720H470" strokeWidth="2" className="raum-fuge" />
      <path d="M0 590H470V606H0Z" className="fill-gold" />
      {/* Şadırvan: Dach mit breiter Traufe auf schlanken Säulen, achteckiges Becken mit Hähnen */}
      <path d="M232 330 30 446H434Z" className="fill-gruen-950" />
      <path d="M232 330 150 446H314Z" className="fill-gruen-800" />
      <path d="M20 446H444V466H20Z" className="fill-gold" />
      <path d="M44 466H420V482H44Z" className="fill-gruen-950" />
      <path d={stern(8, 17, 11)} transform="translate(232 318)" className="fill-gold" />
      {[62, 166, 298, 402].map((x) => (
        <g key={x}>
          <path d={`M${x - 7} 482H${x + 7}V752H${x - 7}Z`} className="fill-weiss" />
          <path d={`M${x - 14} 482H${x + 14}L${x + 7} 500H${x - 7}ZM${x - 13} 752H${x + 13}V742H${x - 13}Z`} className="fill-gold" />
        </g>
      ))}
      <path d="M69 482H395V592H69Z" className="fill-gruen-950/70" />
      <Gemustert roh={roh} d="M96 560H368L384 760H80Z" muster="raum-cini" />
      <path d="M86 540H378V562H86Z" className="fill-weiss" />
      <path d="M86 562H378V568H86Z" className="fill-gold" />
      <path d="M160 568 152 760M232 568V760M304 568 312 760" strokeWidth="6" className="stroke-gold" />
      {/* Wasser: aus der Schale in der Mitte und aus den Hähnen */}
      <path d="M200 540C200 514 264 514 264 540Z" className="fill-gold" />
      <g fill="none" strokeWidth="5" strokeLinecap="round" className="raum-wasser stroke-tuerkis-hell">
        <path className="raum-strahl" d="M232 520C232 488 196 488 186 538M232 520C232 488 268 488 278 538M232 520V486" />
        <path className="raum-strahl" d="M120 640V716M196 640V716M268 640V716M344 640V716" />
      </g>
      {[120, 196, 268, 344].map((x) => (
        // Schwanenhals auf einer Fußplatte: Ein T sähe in klein wie ein Kreuz aus, ein runder Griff wie ein Kopf
        <path
          key={x}
          d={`M${x - 26} 656V648H${x - 19}V622A12 12 0 0 1 ${x + 5} 622V640H${x - 5}V622A2 2 0 0 0 ${x - 9} 622V648H${x - 2}V656Z`}
          className="fill-gold stroke-tinte"
          strokeWidth="1.5"
        />
      ))}
      <path d="M72 724H392L396 748H68Z" className="fill-gruen-950 stroke-gold" strokeWidth="4" />
      <path d="M0 760H470V1000H0Z" className="raum-hofboden" />
      <path
        d="M0 820H470M0 900H470M90 760V820M250 760V820M390 760V820M30 820V900M180 820V900M330 820V900M110 900V1000M280 900V1000M420 900V1000"
        strokeWidth="2.5"
        className="raum-fuge"
      />
    </g>
  );
}

/** Laterne im Hof: Kette, Kappe, Glas */
const LATERNEN = [
  [232, 482, 26, 'brunnen'],
  [496, 352, 0, 'tuer'],
] as const;
function Laterne({ x, y, kette }: { x: number; y: number; kette: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0V${kette}`} strokeWidth="3" className="stroke-gold" />
      <path d={`M-13 ${kette + 10} 0 ${kette}L13 ${kette + 10}ZM-10 ${kette + 38}H10L6 ${kette + 45}H-6Z`} className="fill-gold" />
      <path d={`M-11 ${kette + 10}H11L9 ${kette + 38}H-9Z`} className="raum-glas" />
      <path d={`M0 ${kette + 10}V${kette + 38}`} strokeWidth="2" className="stroke-gold" />
    </g>
  );
}

function Tuer({ roh }: Roh) {
  return (
    <g id="raum-tuer" data-ding="tuer">
      <path d="M470 0H770V1000H470Z" className="raum-stein" />
      <path
        d="M470 90H770M470 180H770M470 270H770M470 360H770M470 450H770M470 540H770M470 630H770M470 720H770M560 0V90M680 0V90M510 90V180M620 90V180M720 90V180M560 180V270M680 180V270M490 270V360M750 270V360M490 450V540M752 450V540M490 630V720M752 630V720"
        strokeWidth="2.5"
        className="raum-fuge"
      />
      {/* Bogen aus wechselnd farbigen Steinen, dahinter der Raum */}
      <path d={kiel(502, 246, 236, 520)} className="fill-weiss" />
      <path d={kiel(511, 258, 218, 508)} fill="none" strokeWidth="26" strokeDasharray="34 34" className="raum-keilsteine stroke-koralle" />
      {/* in der Vorzeichnung nur die Fugen zwischen den Keilsteinen */}
      {roh ? (
        <path
          d={kiel(511, 258, 218, 508)}
          fill="none"
          strokeWidth="26"
          strokeDasharray="2.4 31.6"
          className="raum-vorzeichnung raum-rohlinie"
        />
      ) : null}
      <path d={kiel(526, 274, 188, 492)} className="raum-dahinter" />
      <clipPath id="raum-tuerloch">
        <path d={kiel(526, 274, 188, 492)} />
      </clipPath>
      <g clipPath="url(#raum-tuerloch)">
        <g className="raum-fluegel" data-seite="links">
          <path d="M526 270H620V766H526Z" className="fill-gruen-950" />
          <Gemustert roh={roh} d="M538 380H610V560H538ZM538 578H610V750H538Z" muster="raum-holz" className="stroke-gold" strokeWidth="4" />
        </g>
        <g className="raum-fluegel" data-seite="rechts">
          <path d="M620 270H714V766H620Z" className="fill-gruen-950" />
          <Gemustert roh={roh} d="M630 380H702V560H630ZM630 578H702V750H630Z" muster="raum-holz" className="stroke-gold" strokeWidth="4" />
        </g>
      </g>
      <path d="M470 760H770V778H470Z" className="fill-gold" />
      <path d="M470 778H770V1000H470Z" className="raum-hofboden" />
      <path d="M470 850H770M560 778V850M690 778V850" strokeWidth="2.5" className="raum-fuge" />
      {/* Schuhe vor der Schwelle */}
      {(
        [
          [520, 'fill-zypresse', 1],
          [596, 'fill-koralle', 0.8],
          [664, 'fill-salbei', 1],
        ] as const
      ).map(([x, f, m]) => (
        <g key={x} transform={`translate(${x} 912) scale(${m})`}>
          {[0, 27].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <path d="M0-34C0-50 22-50 22-34C22-20 20-12 19 0C18 12 4 12 3 0C2-12 0-20 0-34Z" className={f} />
              <path d="M5-14C5-24 17-24 17-14L16 0C15 7 7 7 6 0Z" className="fill-tinte/45" />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function Wand({ roh }: Roh) {
  return (
    <g data-ding="wand">
      <path d="M770 0H2400V770H770Z" className="raum-wand" />
      {/* Oben ein Band aus kleinen Nischen, unten die Fliesen */}
      <path d="M770 0H2400V26H770Z" className="fill-gruen-950" />
      <path d="M770 26H2400V32H770Z" className="fill-gold" />
      <g className="fill-gruen-950">
        <Reihe n={41}>{(i) => <path key={i} d={`M${770 + i * 40} 32h40c0 16-14 20-20 34c-6-14-20-18-20-34Z`} />}</Reihe>
      </g>
      <Gemustert roh={roh} d="M770 498H2400V770H770Z" muster="raum-cini" />
      <path d="M770 486H2400V500H770Z" className="fill-weiss" />
      <path d="M770 480H2400V487H770Z" className="fill-gold" />
      <path d="M770 746H2400V770H770Z" className="fill-gruen-950" />
    </g>
  );
}

function Buecher() {
  const farben = ['fill-koralle', 'fill-kobalt', 'fill-gold', 'fill-gruen-700', 'fill-salbei', 'fill-lampe', 'fill-minze'];
  return (
    <g id="raum-buecher" data-ding="buecher">
      <path d={kiel(846, 404, 228, 352)} className="fill-gold" />
      <path d={kiel(856, 418, 208, 338)} className="fill-gruen-950" />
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
              const raus = r === 1 && i === 5;
              return (
                <g key={i} className={raus ? 'raum-buch' : undefined}>
                  <path d={`M${links} ${boden}V${boden - h}h${b}V${boden}Z`} className={farben[(s + r) % farben.length]} />
                  <path d={`M${links} ${boden - h + 9}h${b}M${links} ${boden - 10}h${b}`} strokeWidth="2.5" className="stroke-gold" />
                </g>
              );
            })}
            <path d={`M856 ${boden}H1064V${boden + 9}H856Z`} className="fill-gold" />
          </g>
        );
      })}
    </g>
  );
}

function Kuersue({ roh }: Roh) {
  return (
    <g id="raum-kuersue" data-ding="kuersue">
      {/* Predigtstuhl: hoher Sitz mit Lehne, Stufen an der Seite */}
      <path d="M1118 520H1262V770H1118Z" className="fill-koralle" />
      <Gemustert roh={roh} d="M1130 566H1250V756H1130Z" muster="raum-holz" className="stroke-gold" strokeWidth="5" />
      <path d="M1104 508H1276V528H1104Z" className="fill-gold" />
      <path
        d="M1118 508V424C1118 404 1150 410 1190 384C1230 410 1262 404 1262 424V508H1244V440C1230 432 1210 428 1190 416C1170 428 1150 432 1136 440V508Z"
        className="fill-koralle stroke-gold"
        strokeWidth="4"
      />
      <path d="M1140 492C1140 478 1240 478 1240 492V508H1140Z" className="fill-kobalt" />
      <g className="raum-stufen fill-gold">
        <path d="M1062 712H1118V770H1062ZM1082 654H1118V712H1082ZM1098 596H1118V654H1098Z" className="fill-gruen-950" />
        <path d="M1056 706H1118V716H1056ZM1076 648H1118V658H1076ZM1092 590H1118V600H1092Z" />
      </g>
    </g>
  );
}

function Mihrab({ roh }: Roh) {
  return (
    <g id="raum-mihrab" data-ding="mihrab">
      <path d="M1300 200H1660V770H1300Z" className="fill-gruen-950" />
      <path d="M1312 212H1648V770H1312Z" className="fill-gold" />
      <Gemustert roh={roh} d="M1318 218H1642V770H1318Z" muster="raum-borte" />
      <path d="M1362 262H1598V770H1362Z" className="fill-gold" />
      <path d="M1368 268H1592V770H1368Z" className="fill-zypresse" />
      <path d={stern(8, 24, 17)} transform="translate(1398 300)" className="fill-gold" />
      <path d={stern(8, 24, 17)} transform="translate(1562 300)" className="fill-gold" />
      <path d={kiel(1386, 286, 188, 484)} className="fill-gold" />
      <path d={kiel(1394, 298, 172, 472)} className="fill-gruen-950" />
      <clipPath id="raum-nische">
        <path d={kiel(1394, 298, 172, 472)} />
      </clipPath>
      <g clipPath="url(#raum-nische)">
        {/* Gewölbe aus Zellen: von Reihe zu Reihe mehr und kleiner */}
        {[0, 1, 2, 3, 4].map((r) => {
          const n = 7 - r;
          const b = 172 / n;
          const y = 474 - r * 34;
          return (
            <g key={r} strokeWidth="2.5" className={`raum-erbt stroke-gold ${r % 2 ? 'fill-salbei' : 'fill-minze'}`}>
              <path id={`raum-zelle-${r}`} d={kiel(1395.5, y - 30, b - 3, 36)} />
              <Reihe n={n - 1}>{(i) => <use key={i} href={`#raum-zelle-${r}`} x={((i + 1) * b).toFixed(1)} />}</Reihe>
            </g>
          );
        })}
        <Gemustert roh={roh} d="M1394 480H1566V770H1394Z" muster="raum-nischenwand" />
        <path d="M1394 480H1430V770H1394ZM1530 480H1566V770H1530Z" className="fill-tinte/25" />
      </g>
      {/* Lampe in der Nische */}
      <path d="M1480 330V508" strokeWidth="2.5" className="stroke-gold" />
      <path
        d="M1462 514H1498L1492 532C1512 540 1514 566 1496 578L1500 590H1460L1464 578C1446 566 1448 540 1468 532Z"
        className="raum-nischenlampe stroke-gold"
        strokeWidth="3"
      />
      {/* Große Leuchter links und rechts */}
      {[1272, 1688].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 770L${x - 15} 700H${x - 8}V604H${x + 8}V700H${x + 15}L${x + 24} 770Z`} className="fill-gold" />
          <path d={`M${x - 16} 604H${x + 16}V594H${x - 16}Z`} className="fill-gold-tief" />
          <path d={`M${x - 9} 594V470H${x + 9}V594Z`} className="fill-lampe" />
          <path d={`M${x} 470C${x - 9} 456 ${x - 4} 446 ${x} 434C${x + 4} 446 ${x + 9} 456 ${x} 470Z`} className="fill-gold" />
        </g>
      ))}
    </g>
  );
}

function Minbar({ roh }: Roh) {
  const stufen = 9;
  return (
    <g id="raum-minbar" data-ding="minbar">
      {/* Seitenwand als Dreieck, Treppe mit Geländer, oben der überdachte Platz */}
      <path d="M1760 770V716L1908 456H2020V770Z" className="fill-gruen-950" />
      <Gemustert roh={roh} d="M1806 758 1916 566H1928V758Z" muster="raum-holz" className="stroke-gold" strokeWidth="5" />
      <path d={kiel(1944, 580, 62, 190)} className="fill-gold" />
      <path d={kiel(1950, 590, 50, 180)} className="raum-dahinter" />
      <g className="raum-treppe">
        <Reihe n={stufen}>
          {(i) => (
            <path
              key={i}
              d={`M${1764 + i * 16.4} ${716 - i * 28.9}h20v-9h-20Z`}
              className="raum-stufe fill-gold"
              style={{ '--nr': i } as React.CSSProperties}
            />
          )}
        </Reihe>
      </g>
      <Gemustert
        roh={roh}
        d="M1752 694V620L1908 346V420Z"
        muster="raum-gelaender"
        className="stroke-gold"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* Tor vorn */}
      <path d="M1716 770V486H1764V770Z" className="fill-gold" />
      <path d="M1722 770V492H1758V770Z" className="fill-gruen-700" />
      <path d="M1708 486H1772L1764 462H1716Z" className="fill-gold" />
      <path d={kiel(1720, 402, 40, 60)} className="fill-koralle stroke-gold" strokeWidth="4" />
      {/* Platz oben mit spitzem Dach */}
      <path d="M1908 456V286H1920V456ZM2008 456V286H2020V456Z" className="fill-gold" />
      <path d={`M1920 300H2008V456H1920Z`} className="raum-dahinter" />
      <Gemustert roh={roh} d="M1920 400H2008V456H1920Z" muster="raum-gelaender" className="stroke-gold" strokeWidth="4" />
      <path d="M1896 286H2032V268H1896Z" className="fill-gold" />
      <path d="M1908 268H2020L1964 92Z" className="fill-gruen-700" />
      <path d="M1964 92 1946 268H1982Z" className="fill-gruen-800" />
      <path d={stern(8, 15, 10)} transform="translate(1964 82)" className="fill-gold" />
    </g>
  );
}

function Mahfil({ roh }: Roh) {
  return (
    <g id="raum-mahfil" data-ding="mahfil">
      {[2084, 2212, 2340].map((x) => (
        <g key={x}>
          <path d={`M${x - 10} 580H${x + 10}V770H${x - 10}Z`} className="fill-weiss" />
          <path d={`M${x - 22} 566H${x + 22}L${x + 10} 592H${x - 10}ZM${x - 18} 770H${x + 18}V756H${x - 18}Z`} className="fill-gold" />
        </g>
      ))}
      <path d="M2056 536H2368V566H2056Z" className="fill-gruen-950" />
      <path d="M2056 530H2368V538H2056ZM2056 564H2368V571H2056Z" className="fill-gold" />
      <Gemustert roh={roh} d="M2064 446H2360V530H2064Z" muster="raum-gelaender" className="stroke-gold" strokeWidth="5" />
      <path d="M2054 436H2370V448H2054Z" className="fill-gold" />
      {/* Leiter */}
      <path d="M2262 770 2292 571M2302 770 2332 571" strokeWidth="6" className="stroke-gruen-950" />
      <path d="M2266 742H2306M2272 702H2312M2278 662H2318M2284 622H2324M2290 588H2330" strokeWidth="5" className="stroke-gold" />
    </g>
  );
}

/** Stundenstriche einer Uhr (Radius 29 bis 33) */
const STUNDEN = Array.from({ length: 12 }, (_, i) => {
  const [c, q] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)];
  return `M${(29 * c).toFixed(1)} ${(29 * q).toFixed(1)}L${(33 * c).toFixed(1)} ${(33 * q).toFixed(1)}`;
}).join('');

/** Tafel mit sechs Uhren ohne Uhrzeit: die Zeiten selbst stehen auf der Seite Gebetszeiten */
function Uhr() {
  return (
    <g id="raum-uhr" data-ding="uhr">
      <path d="M2072 146H2358V374H2072Z" className="fill-gold" />
      <path d="M2080 154H2350V366H2080Z" className="fill-gruen-950" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 2125 + (i % 3) * 90;
        const y = 208 + Math.floor(i / 3) * 104;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="38" className="fill-weiss stroke-gold" strokeWidth="4" />
            <path d={STUNDEN} strokeWidth="2" className="stroke-tinte" />
            <path d="M0-33V-25M33 0H25M0 33V25M-33 0H-25" strokeWidth="4" className="stroke-tinte" />
            <g className="raum-zeiger stroke-tinte" strokeLinecap="round" style={{ '--nr': i } as React.CSSProperties}>
              <path d="M0 0V-16" strokeWidth="5" transform={`rotate(${i * 57 + 40})`} />
              <path d="M0 0V-26" strokeWidth="3" transform={`rotate(${i * 131 + 15})`} />
            </g>
            <circle r="4" className="fill-koralle" />
          </g>
        );
      })}
    </g>
  );
}

function Teppich() {
  /** Gestufte Nische wie auf Reihenteppichen */
  const nische = 'M10 104V46H20V34H30V22H40V10H60V22H70V34H80V46H90V104Z';
  return (
    <g id="raum-teppich" data-ding="teppich">
      <path d="M770 770H2400V1000H770Z" className="fill-koralle" />
      <path d="M770 770H2400V778H770ZM770 884H2400V892H770Z" className="fill-gold" />
      {/* Farben erbt der Platz vom `use` (Fläche, Linie, `color` als Umriss): Regeln von außen reichen nicht in die Kopie */}
      <defs>
        <g id="raum-platz">
          <path d={nische} strokeWidth="2" stroke="currentColor" />
          <path d="M20 100V52H28V42H38V30H46V20H54V30H62V42H72V52H80V100Z" fill="none" strokeWidth="2.5" />
          <path d={stern(8, 5, 3.4)} transform="translate(50 66)" fill="none" strokeWidth="6.5" />
        </g>
      </defs>
      {[0, 1].map((r) => (
        <g key={r} transform={`translate(${770 + (r ? -50 : 0)} ${778 + r * 114})`}>
          <Reihe n={r ? 18 : 17}>
            {(i) => (
              <use
                key={i}
                href="#raum-platz"
                x={i * 100}
                className={`raum-platz raum-erbt stroke-gold text-transparent ${(i + r) % 2 ? 'fill-zypresse' : 'fill-gruen-950'}`}
                style={{ '--nr': i } as React.CSSProperties}
              />
            )}
          </Reihe>
        </g>
      ))}
    </g>
  );
}

function Rahle() {
  return (
    <g id="raum-rahle" data-ding="rahle">
      <path d="M1062 934L1080 916 1196 836 1214 852 1098 934Z" className="fill-gold-tief" />
      <path d="M1198 934L1180 916 1064 836 1046 852 1162 934Z" className="fill-gold" />
      <path d="M1092 912 1108 926M1168 912 1152 926" strokeWidth="4" className="stroke-gruen-950" />
      {/* In der Übersicht liegt der Band geschlossen, auf der Station offen. Seiten bleiben leer. */}
      <g className="raum-band">
        <path d="M1086 838 1130 856 1174 838V826L1130 844 1086 826Z" className="fill-lampe" />
        <path d="M1082 824 1130 844 1178 824 1130 806Z" className="fill-gruen-700 stroke-gold" strokeWidth="3" />
      </g>
      <g className="raum-koran">
        <path
          d="M1130 846C1108 826 1072 822 1050 830L1046 846C1070 838 1106 844 1130 862C1154 844 1190 838 1214 846L1210 830C1188 822 1152 826 1130 846Z"
          className="fill-gruen-700 stroke-gold"
          strokeWidth="3"
        />
        <path
          d="M1130 840C1110 820 1078 816 1056 824L1054 838C1078 832 1108 836 1130 854C1152 836 1182 832 1206 838L1204 824C1182 816 1150 820 1130 840Z"
          className="fill-lampe"
        />
        <path d="M1130 840V854" strokeWidth="3" className="stroke-gold" />
      </g>
      {/* Tesbih neben dem Ständer */}
      <g className="fill-minze">
        <Reihe n={22}>
          {(i) => {
            const w = (i / 22) * Math.PI * 2;
            return <circle key={i} cx={(1270 + Math.cos(w) * 34).toFixed(1)} cy={(916 + Math.sin(w) * 18).toFixed(1)} r="5" />;
          }}
        </Reihe>
        <path d="M1304 918C1316 922 1318 934 1312 948" fill="none" strokeWidth="4" className="stroke-gold" />
      </g>
    </g>
  );
}

function Leuchter() {
  const n = 15;
  const punkte = Array.from({ length: n }, (_, i) => {
    const w = (i / (n - 1)) * Math.PI;
    return [1480 - Math.cos(w) * 330, 150 + Math.sin(w) * 34] as const;
  });
  return (
    <g id="raum-leuchter" data-ding="leuchter">
      <path
        d="M1480 0V52M1480 52 1150 150M1480 52 1310 176M1480 52 1650 176M1480 52 1810 150"
        fill="none"
        strokeWidth="4"
        className="stroke-gold"
      />
      <path d={stern(8, 26, 18)} transform="translate(1480 56)" className="fill-gold" />
      <ellipse cx="1480" cy="150" rx="330" ry="34" fill="none" strokeWidth="11" className="stroke-gold" />
      <ellipse cx="1480" cy="150" rx="330" ry="34" fill="none" strokeWidth="3" className="stroke-gruen-950" />
      {punkte.map(([x, y], i) => (
        <Lampe key={i} x={Math.round(x)} y={Math.round(y) + 8} nr={i} />
      ))}
    </g>
  );
}

/**
 * Der gedachte Gebetsraum als flache Zeichnung wie in der osmanischen Miniatur: Alles steht nebeneinander und ist zugleich zu
 * sehen, vom Brunnen im Hof bis zur Empore. Jedes Ding trägt `data-ding`; was es auf seiner Station tut, steht in
 * `gestaltung/raum.css`. Himmel und Fensterlicht folgen der Gebetszeit (`--licht-*`). Reines Bild, die Texte stehen daneben.
 * Jedes Ding hat dazu eine `id` (`raum-minbar`): `Dingbild` zeigt es damit an anderer Stelle derselben Seite noch einmal.
 * `roh` legt die Linien der Vorzeichnung bereit (nur `Raum`): Dort bekommt ein Ding seine Farbe erst mit dem ersten Besuch.
 */
export function Raumbild({ className, ausschnitt = `0 0 ${RAUM.b} ${RAUM.h}`, roh }: Roh & { className?: string; ausschnitt?: string }) {
  return (
    <svg viewBox={ausschnitt} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="raum-himmel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--licht-1)' }} />
          <stop offset=".72" style={{ stopColor: 'var(--licht-2)' }} />
          <stop offset="1" style={{ stopColor: 'var(--licht-3)' }} />
        </linearGradient>
        <radialGradient id="raum-schein">
          <stop offset="0" style={{ stopColor: 'var(--color-lampe)' }} />
          <stop offset=".4" style={{ stopColor: 'var(--color-gold)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-gold)', stopOpacity: 0 }} />
        </radialGradient>
        {/* warm unter dem Leuchter, nach außen Nachtblau (wird mit dem Bild multipliziert) */}
        <radialGradient
          id="raum-dunkel"
          gradientUnits="userSpaceOnUse"
          cx="1480"
          cy="330"
          r="1250"
          gradientTransform="translate(0 66) scale(1 .8)"
        >
          <stop offset="0" className="raum-dunkel-mitte" />
          <stop offset=".34" className="raum-dunkel-halb" />
          <stop offset=".72" className="raum-dunkel-rand" />
        </radialGradient>
        <Fuellung
          id="raum-cini"
          roh={roh}
          art="acht"
          breite={54}
          grund="fill-salbei"
          farben={['fill-minze', 'fill-koralle', 'fill-weiss']}
          linie="stroke-weiss"
          staerke={2.2}
          versatz={[797, 529]}
        />
        <Fuellung
          id="raum-borte"
          roh={roh}
          art="acht"
          breite={44}
          grund="fill-zypresse"
          farben={['fill-minze', 'fill-koralle', 'fill-weiss']}
          linie="stroke-weiss"
          staerke={2}
          versatz={[1340, 240]}
        />
        <Fuellung
          id="raum-nischenwand"
          roh={roh}
          art="acht"
          breite={58}
          grund="fill-zypresse"
          farben={['fill-salbei', 'fill-weiss', 'fill-gold']}
          linie="stroke-weiss"
          staerke={2}
          versatz={[1480, 500]}
        />
        <Fuellung
          id="raum-glas"
          roh={roh}
          art="acht"
          breite={52}
          grund="raum-glasgrund"
          farben={['raum-glasrot', 'raum-glasgold', 'raum-glasblau']}
          linie="stroke-tinte"
          staerke={4}
          versatz={[1000, 200]}
        />
        <Fuellung
          id="raum-holz"
          roh={roh}
          art="tuer72"
          breite={92}
          grund="fill-gruen-800"
          farben={['fill-koralle', 'fill-salbei', 'fill-gruen-700']}
          linie="stroke-gold"
          staerke={2.6}
          versatz={[620, 470]}
        />
        <Fuellung
          id="raum-gelaender"
          roh={roh}
          art="acht"
          breite={34}
          grund="fill-gruen-950"
          farben={['fill-gruen-700', 'fill-gruen-950', 'fill-gruen-800']}
          linie="stroke-gold"
          staerke={2.6}
        />
      </defs>
      <Wand roh={roh} />
      <g id="raum-fenster" data-ding="fenster">
        <Fenster roh={roh} x={830} y={120} b={120} h={230} />
        <Fenster roh={roh} x={1040} y={120} b={120} h={230} />
      </g>
      <Teppich />
      {/* das Buntglas wirft Farbe auf den Teppich */}
      <g data-ding="fenster" className="raum-lichtfleck">
        <path d="M800 770 860 1000H1060L950 770Z" fill="url(#raum-glas)" />
        <path d="M1010 770 1090 1000H1290L1160 770Z" fill="url(#raum-glas)" />
      </g>
      <Hof roh={roh} />
      <Tuer roh={roh} />
      <Buecher />
      <Kuersue roh={roh} />
      <Mihrab roh={roh} />
      <Minbar roh={roh} />
      <Uhr />
      <Mahfil roh={roh} />
      <Rahle />
      {/* Nacht: Dunkel über allem, davor die Lichter */}
      <rect width={RAUM.b} height={RAUM.h} fill="url(#raum-dunkel)" className="raum-nacht" />
      <g clipPath="url(#raum-tuerloch)">
        <circle cx="620" cy="560" r="230" fill="url(#raum-schein)" className="raum-tuerlicht" />
      </g>
      <g data-ding="mihrab">
        <circle cx="1480" cy="552" r="190" fill="url(#raum-schein)" className="raum-nischenlicht" />
        {[1272, 1688].map((x) => (
          <circle key={x} cx={x} cy="446" r="90" fill="url(#raum-schein)" className="raum-kerzenlicht" />
        ))}
      </g>
      {LATERNEN.map(([x, y, kette, ding]) => (
        <g key={x} data-ding={ding}>
          <circle cx={x} cy={y + kette + 24} r={kette ? 230 : 170} fill="url(#raum-schein)" className="raum-kerzenlicht" />
          <Laterne x={x} y={y} kette={kette} />
        </g>
      ))}
      <Leuchter />
    </svg>
  );
}
