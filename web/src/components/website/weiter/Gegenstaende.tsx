import { stern } from '@/lib/ornament/stern';
import { Glanz, kiel, Linie, reihe, Schatten, Stern, type Zeichnung } from '../ornament/dinge/form';

/*
 * Dinge hinter den Türen von „Weiter mit“, die es im Bilderschatz (`ornament/Dinge`) nicht gibt. Gleiche Machart: Zeichenfläche
 * 200 × 200, alles steht auf der Unterkante, Licht von links oben, keine Menschen, keine Schrift.
 */

/** Diwan mit Kissen, davor das Tablett mit zwei Gläsern */
export const diwan: Zeichnung = (
  <>
    <path d="M8 62H192V150H8Z" className="fill-koralle" />
    <path d="M8 56H192V66H8Z" className="fill-gold" />
    <Linie d={reihe(7, (i) => `M${31 + i * 23} 70V146`)} f="stroke-gold" b={1.6} />
    <path d="M22 82H68V132H22ZM132 82H178V132H132Z" className="fill-minze" />
    <path d="M77 78H123V132H77Z" className="fill-gold" />
    <Stern x={45} y={107} r={15} f="fill-zypresse" />
    <Stern x={155} y={107} r={15} f="fill-zypresse" />
    <Stern x={100} y={105} r={15} f="fill-koralle" />
    <path d="M0 130H200V162H0Z" className="fill-gruen-800" />
    <path d="M0 130H200V137H0Z" className="fill-salbei" />
    <path d="M8 162H24V200H8ZM176 162H192V200H176Z" className="fill-gold-tief" />
    <Schatten d="M184 56H192V162H184ZM0 156H200V162H0Z" />
    <path d="M66 176 58 200H70L78 176ZM134 176 142 200H130L122 176Z" className="fill-gold-tief" />
    <ellipse cx="100" cy="174" rx="54" ry="9" className="fill-gold" />
    <ellipse cx="100" cy="172" rx="46" ry="6" className="fill-lampe" />
    {[82, 118].map((x) => (
      <g key={x}>
        <path
          d={`M${x - 9} 144H${x + 9}C${x + 8} 152 ${x + 5} 152 ${x + 5} 158S${x + 9} 166 ${x + 8} 171H${x - 8}C${x - 9} 166 ${x - 5} 164 ${x - 5} 158S${x - 8} 152 ${x - 9} 144Z`}
          className="fill-weiss"
        />
        <path
          d={`M${x - 7} 149H${x + 7}C${x + 6} 153 ${x + 3.5} 154 ${x + 3.5} 158S${x + 7} 165 ${x + 6} 169H${x - 6}C${x - 7} 165 ${x - 3.5} 162 ${x - 3.5} 158S${x - 6} 153 ${x - 7} 149Z`}
          className="fill-koralle"
        />
      </g>
    ))}
  </>
);

/** Rad des Jahres: zwölf Felder, eines leuchtet */
export const jahresrad: Zeichnung = (
  <>
    <path d="M84 176H116L132 200H68Z" className="fill-gold-tief" />
    <circle cx="100" cy="94" r="94" className="fill-gold" />
    <circle cx="100" cy="94" r="87" className="fill-gruen-950" />
    {Array.from({ length: 12 }, (_, i) => (
      <g key={i} transform={`rotate(${i * 30} 100 94)`}>
        <path
          d="M100 40C84 34 82 22 88 12.500A82 82 0 0 1 112 12.500C118 22 116 34 100 40Z"
          className={i === 1 ? 'fill-lampe' : ['fill-salbei', 'fill-minze', 'fill-koralle'][i % 3]}
        />
        <circle cx="100" cy="24" r="4.500" className={i === 1 ? 'fill-koralle' : 'fill-gold'} />
      </g>
    ))}
    <circle cx="100" cy="94" r="47" className="fill-weiss" />
    <path d={stern(12, 44, 33)} transform="translate(100 94)" className="fill-zypresse" />
    <Stern x={100} y={94} r={22} f="fill-gold" />
    <path d="M100 94 124 48 130 52Z" className="fill-koralle" />
    <circle cx="100" cy="94" r="6" className="fill-koralle" />
    <Schatten d="M147 13A94 94 0 0 1 147 175A110 110 0 0 0 147 13Z" />
  </>
);

/** Aushang vor der Tür: Blätter mit Nadeln unter einem kleinen Dach */
export const aushang: Zeichnung = (
  <>
    <path d="M22 60H36V200H22ZM164 60H178V200H164Z" className="fill-gold-tief" />
    <path d="M8 34H192V158H8Z" className="fill-gold" />
    <path d="M17 42H183V150H17Z" className="fill-zypresse" />
    <path d="M100 0 200 34H0Z" className="fill-gruen-950" />
    <path d="M0 32H200V41H0Z" className="fill-koralle" />
    <path d="m28 60 52-4 4 58-52 4Z" className="fill-weiss" />
    <path d="m96 54 34 2-3 42-34-2Z" className="fill-lampe" />
    <path d="m140 60 32-3 4 44-32 3Z" className="fill-minze" />
    <path d="M98 108H168V142H98Z" className="fill-weiss" />
    <path d="m36 124 44-3 1 18-44 3Z" className="fill-gold" />
    <Linie d="m38 76 34-3M39 86l34-3M40 96l22-2M108 118H158M108 127H158M108 135H134" f="stroke-salbei" b={3} />
    <Linie d="m103 72 18 1M102 82l18 1M149 78l16-1M150 87l16-1" f="stroke-gold-tief" b={2.4} />
    <Stern x={55} y={62} r={6} f="fill-koralle" />
    <Stern x={113} y={60} r={5} f="fill-koralle" />
    <Stern x={156} y={64} r={5} f="fill-koralle" />
    <Stern x={133} y={109} r={5} f="fill-gruen-950" />
    <Schatten d="M17 42H183V50H17ZM184 41H192V158H184Z" />
  </>
);

/** Briefkasten mit einem Brief im Schlitz */
export const briefkasten: Zeichnung = (
  <>
    <path d="M90 150H110V200H90Z" className="fill-gruen-950" />
    <path d="M64 192H136V200H64Z" className="fill-gruen-950" />
    <path d="M28 158V72C28 34 58 22 100 22S172 34 172 72V158Z" className="fill-gold" />
    <Schatten d="M156 40C168 48 172 58 172 72V158H156Z" />
    <path d="M28 146H172V158H28Z" className="fill-gold-tief" />
    <path d="m62 10 76-10 9 66-76 10Z" className="fill-weiss" />
    <Linie d="m64 16 44 30 32-41" f="stroke-minze" b={4} />
    <Stern x={106} y={42} r={11} f="fill-koralle" />
    <path d="M46 62H154V80H46Z" className="fill-gruen-950" />
    <path d="M28 74V72C28 66 29 61 31 56H46V80H28ZM172 74V72C172 66 171 61 169 56H154V80H172Z" className="fill-gold" />
    <Stern x={100} y={113} r={24} f="fill-gruen-950" />
    <Stern x={100} y={113} r={12} f="fill-lampe" />
    <Glanz d="M40 66C42 50 50 42 60 38L64 43C54 48 48 56 47 68Z" />
  </>
);

/** Bemalter Teller auf dem Ständer: Blütenkranz um den Achtstern */
export const teller: Zeichnung = (
  <>
    <path d="M48 160 28 200H42L66 168ZM152 160 172 200H158L134 168Z" className="fill-gold-tief" />
    <path d="M36 184H164V192H36Z" className="fill-gold-tief" />
    <circle cx="100" cy="92" r="92" className="fill-weiss" />
    <circle cx="100" cy="92" r="82" className="fill-zypresse" />
    {Array.from({ length: 16 }, (_, i) => (
      <path
        key={i}
        d="M100 50C90 40 91 26 100 14C109 26 110 40 100 50Z"
        transform={`rotate(${i * 22.5} 100 92)`}
        className={i % 2 ? 'fill-minze' : 'fill-koralle'}
      />
    ))}
    <circle cx="100" cy="92" r="42" className="fill-weiss" />
    <Stern x={100} y={92} r={38} f="fill-gruen-700" />
    <Stern x={100} y={92} r={22} f="fill-gold" />
    <Stern x={100} y={92} r={10} f="fill-weiss" />
    <circle cx="100" cy="92" r="87" fill="none" strokeWidth="2" className="stroke-gold" />
    <Schatten d="M150 14A92 92 0 0 1 150 170A106 106 0 0 0 150 14Z" />
  </>
);

/** Dreißig gleiche Bände in drei Fächern, einer ist gerade heraus */
export const baende: Zeichnung = (
  <>
    <path d={kiel(8, -34, 184, 234)} className="fill-gold" />
    <path d={kiel(18, -20, 164, 220)} className="fill-gruen-950" />
    {[82, 134, 186].map((boden, r) => (
      <g key={boden}>
        <path
          d={reihe(10, (i) => (r === 1 && i === 6 ? '' : `M${24 + i * 15.4} ${boden}V${boden - 38}h13.4V${boden}Z`))}
          className={r % 2 ? 'fill-gruen-700' : 'fill-koralle'}
        />
        <Linie
          d={reihe(10, (i) => (r === 1 && i === 6 ? '' : `M${26 + i * 15.4} ${boden - 30}h9.4M${26 + i * 15.4} ${boden - 8}h9.4`))}
          f="stroke-gold"
          b={2.4}
        />
        <path d={`M18 ${boden}H182V${boden + 8}H18Z`} className="fill-gold" />
      </g>
    ))}
    <path d="M116 92H130V140H116Z" className="fill-lampe" />
    <Linie d="M118.500 101h9M118.500 131h9" f="stroke-koralle" b={2.4} />
    <Stern x={123} y={116} r={5} f="fill-koralle" />
    <path d="M8 192H192V200H8Z" className="fill-gold-tief" />
    <Schatten d="M170 40 182 52V186H170Z" />
  </>
);

/** Sternfliese mit angesetztem Zirkel */
export const sternfliese: Zeichnung = (
  <>
    <path d="M14 34H180V200H14Z" className="fill-gold" />
    <path d="M20 40H174V194H20Z" className="fill-weiss" />
    <path
      d="M25 45H77L97 65V45H97V65L77 85H57V105L37 117H25ZM169 45H117L97 65L117 85H137V105L157 117H169ZM25 189V117H37L57 129V149H77L97 169L77 189ZM169 189V117H157L137 129V149H117L97 169L117 189Z"
      className="fill-salbei"
    />
    <Stern x={97} y={117} r={56} f="fill-zypresse" />
    <Stern x={97} y={117} r={40} f="fill-weiss" />
    <Stern x={97} y={117} r={34} f="fill-koralle" />
    <Stern x={97} y={117} r={16} f="fill-gold" />
    <circle cx="97" cy="117" r="70" fill="none" strokeWidth="2" strokeDasharray="4 5" className="stroke-gold-tief" />
    <Schatten d="M166 34H180V200H166Z" />
    <path d="M142 8 92 112 91 121 98 115 152 16Z" className="fill-gold" />
    <path d="M144 14 166 118 171 127 173 117 156 10Z" className="fill-lampe stroke-gold-tief" strokeWidth="1.5" />
    <circle cx="149" cy="12" r="11" className="fill-gold stroke-gold-tief" strokeWidth="3" />
  </>
);

/** Astrolabium am Ring: Rand mit Teilung, Netz mit Sternzeigern, Lineal */
export const astrolab: Zeichnung = (
  <>
    <path d="M56 184H144L156 200H44ZM92 170H108V186H92Z" className="fill-gold-tief" />
    <circle cx="100" cy="12" r="10" fill="none" strokeWidth="5" className="stroke-gold" />
    <path d="M78 34C82 22 90 20 100 18C110 20 118 22 122 34Z" className="fill-gold" />
    <circle cx="100" cy="102" r="78" className="fill-gold" />
    <circle cx="100" cy="102" r="64" className="fill-gruen-950" />
    <path
      d={reihe(36, (i) => {
        const w = (i * Math.PI) / 18;
        const p = (r: number) => `${(100 + r * Math.sin(w)).toFixed(1)} ${(102 - r * Math.cos(w)).toFixed(1)}`;
        return `M${p(i % 3 ? 69 : 66)}L${p(75)}`;
      })}
      strokeWidth="2.4"
      className="stroke-gold-tief"
    />
    <g fill="none" strokeWidth="2" className="stroke-salbei">
      <circle cx="100" cy="102" r="26" />
      <circle cx="100" cy="102" r="44" />
      <path d="M38 118C62 84 138 84 162 118M50 142C74 116 126 116 150 142M100 38V166M36 102H164" />
    </g>
    <circle cx="100" cy="84" r="36" fill="none" strokeWidth="6" className="stroke-gold" />
    <path d="M62 80C44 92 44 122 66 136C84 146 120 146 136 134C154 120 156 94 138 80" fill="none" strokeWidth="5" className="stroke-gold" />
    {[
      [58, 78],
      [56, 122],
      [100, 144],
      [146, 118],
      [142, 76],
    ].map(([x, y]) => (
      <Stern key={x + y} x={x} y={y} r={8} f="fill-lampe" />
    ))}
    <path d="M46 146 150 52 156 58 52 152Z" className="fill-koralle" />
    <Stern x={101} y={102} r={12} f="fill-gold" />
    <circle cx="101" cy="102" r="4" className="fill-gruen-950" />
    <Schatten d="M142 36A78 78 0 0 1 142 168A92 92 0 0 0 142 36Z" />
  </>
);

/** Bauklötze mit einem, zwei und drei Rautenpunkten – daran unterscheiden sich viele Buchstaben */
export const kloetze: Zeichnung = (
  <>
    <path d="M8 104H100V200H8Z" className="fill-koralle" />
    <path d="M104 104H196V200H104Z" className="fill-gruen-800" />
    <path d="M54 8H146V100H54Z" className="fill-gold" />
    <path d="M18 114H90V190H18ZM114 114H186V190H114ZM64 18H136V90H64Z" className="fill-weiss" />
    <path d="M100 36 118 54 100 72 82 54Z" className="fill-koralle" />
    <path d="M38 134 54 152 38 170 22 152ZM70 134 86 152 70 170 54 152Z" className="fill-gruen-800" />
    <path
      d="M150 120 164 135 150 150 136 135ZM134 152 148 167 134 182 120 167ZM166 152 180 167 166 182 152 167Z"
      className="fill-gold-tief"
    />
    <Schatten d="M136 8H146V100H54V90H136ZM90 104H100V200H8V190H90ZM186 104H196V200H104V190H186Z" />
  </>
);

/** Zwei niedrige Lesepulte hintereinander, davor ein Sitzkissen */
export const lesepulte: Zeichnung = (
  <>
    {(
      [
        [98, 74, 0.62],
        [2, 86, 0.86],
      ] as const
    ).map(([x, y, k]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
        <path d="M10 52H156V126H138V96C138 76 118 74 83 74S28 76 28 96V126H10Z" className="fill-gold" />
        <Schatten d="M142 52H156V126H142ZM10 58H156V66H10Z" />
        <path d="M2 42H164V56H2Z" className="fill-gold-tief" />
        <path d="M83 42C66 22 40 14 16 14V34C44 34 66 40 83 52C100 40 122 34 150 34V14C126 14 100 22 83 42Z" className="fill-weiss" />
        <Linie d="M83 40V52" f="stroke-gold" b={3} />
        <Linie d="M28 23C44 24 58 28 70 36M138 23C122 24 108 28 96 36" f="stroke-minze" b={3} />
        <Stern x={83} y={63} r={7} f="fill-koralle" />
      </g>
    ))}
    <path
      d="M92 168C92 160 98 158 104 158H184C192 158 196 162 196 170V190C196 198 192 200 184 200H104C96 200 92 198 92 190Z"
      className="fill-koralle"
    />
    <path d="M92 176H196V183H92Z" className="fill-gold" />
    <Schatten d="M184 158C192 158 196 162 196 170V190C196 198 192 200 184 200H176V158Z" />
    <Stern x={144} y={179} r={14} f="fill-gold" />
    <Stern x={144} y={179} r={8} f="fill-koralle" />
  </>
);

/** Anmeldebogen auf dem Klemmbrett, daneben der Stift */
export const klemmbrett: Zeichnung = (
  <>
    <path d="M22 18H150V200H22Z" className="fill-gold-tief" />
    <path d="M32 32H140V190H32Z" className="fill-weiss" />
    <path d="M60 8H112V28C112 34 108 38 102 38H70C64 38 60 34 60 28Z" className="fill-gold" />
    <circle cx="86" cy="20" r="6" className="fill-gold-tief" />
    {[62, 92, 122, 152].map((y, i) => (
      <g key={y}>
        <path d={`M42 ${y - 9}h18v18H42Z`} className="fill-minze" />
        {i < 3 ? <Linie d={`m46 ${y} 5 6 10-14`} f="stroke-koralle" b={4.5} /> : null}
        <Linie d={`M70 ${y - 3}H${i % 2 ? 118 : 128}M70 ${y + 6}H${i % 2 ? 128 : 108}`} f="stroke-salbei" b={3} />
      </g>
    ))}
    <Schatten d="M130 32H140V190H130ZM32 38H140V43H32Z" />
    <path d="m176 40 16 5-34 118-16-5Z" className="fill-koralle" />
    <path d="m142 158 16 5-14 24Z" className="fill-lampe" />
    <path d="m148.500 178.500 4.500-1-9 9.500Z" className="fill-gruen-950" />
    <path d="m172 54 16 5-3 9-16-5Z" className="fill-gold" />
  </>
);

/** Mosaik in Arbeit: Ein Stück fehlt noch und schwebt über seinem Platz */
export const mosaik: Zeichnung = (
  <>
    <path d="M6 46H160V200H6Z" className="fill-gold" />
    <path d="M14 54H152V192H14Z" className="fill-lampe" />
    {Array.from({ length: 8 }, (_, i) => (
      <path
        key={i}
        d="M83 97 97 83 83 58 69 83Z"
        transform={`rotate(${i * 45} 83 123)`}
        className={i === 1 ? 'dinge-schatten' : i % 2 ? 'fill-koralle' : 'fill-zypresse'}
      />
    ))}
    <Stern x={83} y={123} r={24} f="fill-gruen-700" />
    <Stern x={83} y={123} r={11} f="fill-gold" />
    <path d="M18 58H50L18 90ZM148 58H116L148 90ZM18 188H50L18 156ZM148 188H116L148 156Z" className="fill-salbei" />
    <Schatten d="M152 46H160V200H6V192H152Z" />
    <path d="M150 10 171 20 180 50 157 38Z" className="fill-koralle stroke-weiss" strokeWidth="3" strokeLinejoin="round" />
    <path d="M154 150H198L192 200H160Z" className="fill-koralle" />
    <path d="M152 146H200V156H152Z" className="fill-gold" />
    <path d="M184 146 194 84 200 85 192 146Z" className="fill-gold-tief" />
    <path d="M191 86 190 66C194 58 200 58 202 66L202 88Z" className="fill-weiss" />
  </>
);

/** Vase mit drei Granatäpfeln am Zweig */
export const granatzweig: Zeichnung = (
  <>
    <Linie d="M100 128V62M96 128C92 104 78 92 58 86M104 128C108 104 122 92 142 86" f="stroke-gold-tief" b={5} />
    <path
      d="M100 122C82 116 74 104 72 88C88 92 98 104 100 122ZM102 118C108 100 120 90 134 86C130 104 118 114 102 118ZM98 74C84 72 76 64 72 52C86 54 94 62 98 74ZM102 72C106 58 116 50 128 48C124 62 114 70 102 72Z"
      className="fill-salbei"
    />
    {(
      [
        [100, 36, 26, 0],
        [48, 82, 23, -24],
        [152, 82, 23, 24],
      ] as const
    ).map(([x, y, r, w], i) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${w}) scale(${r / 26})`}>
        <path d="M-10-22-13-38-4-31 0-40 4-31 13-38 10-22Z" className="fill-gold" />
        <circle r="26" className="fill-koralle" />
        {i === 0 ? (
          <>
            <path d="M0-20C14-12 18 6 8 20C2 22-4 22-8 20C-18 6-14-12 0-20Z" className="fill-lampe" />
            <path
              d="M0-13 4-8 0-3-4-8ZM-6-3-2 2-6 7-10 2ZM6-3 10 2 6 7 2 2ZM0 7 4 12 0 17-4 12Z"
              className="fill-koralle stroke-koralle"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <path d="M-15-8C-12-15-6-18 0-19" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-lampe/60" />
        )}
      </g>
    ))}
    <path d="M84 116H116V134C142 142 150 168 134 194V200H66V194C50 168 58 142 84 134Z" className="fill-weiss" />
    <Schatten d="M106 116H116V134C142 142 150 168 134 194V200H114C130 172 126 148 106 138Z" />
    <path d="M80 110H120V120H80ZM66 193H134V200H66Z" className="fill-gold" />
    <path d="M60 158H140V174H60Z" className="fill-zypresse" />
    <Stern x={100} y={166} r={15} f="fill-org-kt" />
    <Stern x={100} y={166} r={7} f="fill-gold" />
  </>
);

/** Rucksack und Ball */
export const rucksack: Zeichnung = (
  <>
    <path d="M82 64C82 24 100 6 134 6S186 24 186 64V200H82Z" className="fill-org-gt-text" />
    <path d="M118 12C118-6 150-6 150 12" fill="none" strokeWidth="7" className="stroke-gold" />
    <Schatten d="M172 26C182 36 186 48 186 64V200H172Z" />
    <path d="M96 116H172V190H96Z" className="fill-koralle" />
    <path d="M96 116H172V130H96Z" className="fill-gold" />
    <path d="M128 124H140V146H128Z" className="fill-gold-tief" />
    <Linie d="M96 78H172" f="stroke-gold" b={4} />
    <Stern x={134} y={50} r={17} f="fill-lampe" />
    <Stern x={134} y={50} r={8} f="fill-koralle" />
    <circle cx="56" cy="146" r="54" className="fill-weiss" />
    <Stern x={56} y={146} r={27} f="fill-gruen-950" />
    <Linie
      d="M56 119V93M56 173V199M29 146H3M83 146H109M37 127 18 108M75 127 94 108M37 165 18 184M75 165 94 184"
      f="stroke-gruen-950"
      b={6}
    />
    <Schatten d="M82 99A54 54 0 0 1 82 193A66 66 0 0 0 82 99Z" />
  </>
);

/** Marmorpapier (Ebru) auf der Staffelei, davor Pinsel und Farben */
export const ebru: Zeichnung = (
  <>
    <path d="M40 140 20 200H32L54 140ZM136 140 156 200H144L122 140Z" className="fill-gold-tief" />
    <path d="M10 6H166V150H10Z" className="fill-gold" />
    <clipPath id="weiter-ebru">
      <path d="M18 14H158V142H18Z" />
    </clipPath>
    <g clipPath="url(#weiter-ebru)">
      <path d="M18 14H158V142H18Z" className="fill-org-kgt" />
      <path d="M0 40C30 10 50 60 84 34S140 10 180 40V70C140 44 116 74 84 64S30 48 0 76Z" className="fill-gold" />
      <path d="M0 92C34 66 54 108 90 88S146 72 180 96V116C142 96 120 122 88 112S34 96 0 122Z" className="fill-lampe" />
      <path d="M0 62C32 40 52 82 86 66S142 46 180 74V82C142 58 118 88 86 78S32 58 0 82Z" className="fill-minze" />
      <path d="M0 134C40 110 60 142 96 128S150 116 180 134V160H0Z" className="fill-zypresse" />
      {(
        [
          [62, 62, 22],
          [116, 92, 17],
          [132, 38, 12],
          [46, 112, 11],
        ] as const
      ).map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={r} className="fill-koralle" />
          <circle r={r * 0.68} className="fill-lampe" />
          <circle r={r * 0.36} className="fill-zypresse" />
        </g>
      ))}
    </g>
    <Schatten d="M158 6H166V150H10V142H158Z" />
    <path d="M146 144 138 82 145 80 156 144ZM166 144 170 72 178 72 176 144Z" className="fill-gold-tief" />
    <path d="M137 84C130 70 134 62 138 54C146 62 148 72 146 82ZM169 74C164 60 170 50 175 42C182 52 182 64 179 74Z" className="fill-weiss" />
    <path d="M136 138H196L190 200H142Z" className="fill-gruen-950" />
    <path d="M132 134H200V146H132Z" className="fill-gold" />
    <Stern x={166} y={173} r={13} f="fill-org-kgt" />
  </>
);

/** Vier kleine Tore, eines je Organisation */
export const vierTore: Zeichnung = (
  <>
    {(['fill-gruen-700', 'fill-org-kt', 'fill-org-gt', 'fill-org-kgt'] as const).map((farbe, i) => {
      const x = 3 + i * 49.5;
      const y = i % 2 ? 34 : 74;
      return (
        <g key={farbe}>
          <path d={kiel(x, y, 46, 194 - y)} className="fill-gold" />
          <path d={kiel(x + 4, y + 6, 38, 188 - y)} className={farbe} />
          <path d={kiel(x + 10, y + 36, 26, 158 - y)} className="fill-lampe" />
          <Stern x={x + 23} y={y + 26} r={7} f="fill-gold" />
          <Schatten d={`M${x + 36} ${y + 26}H${x + 42}V194H${x + 36}Z`} />
        </g>
      );
    })}
    <path d="M0 192H200V200H0Z" className="fill-gold-tief" />
  </>
);
