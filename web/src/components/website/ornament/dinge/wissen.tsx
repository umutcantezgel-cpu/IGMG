import { Glanz, kiel, Linie, reihe, Schatten, Stern } from './form';

/** Aufgeschlagenes Buch auf dem Ständer (Rahle). Die Seiten bleiben leer. */
export const buch = (
  <>
    <path d="M186 104 172 92 24 182V200H50Z" className="fill-gold-tief" />
    <path d="M14 104 28 92 176 182V200H150Z" className="fill-gold" />
    <Schatten d="M100 149 176 193V200H150L74 154 87 141Z" />
    <Stern x={100} y={155} r={15} f="fill-gruen-950" />
    <Stern x={100} y={155} r={8} f="fill-gold" />
    <path
      d="M100 116C78 88 44 74 6 70V96C44 98 78 110 100 138C122 110 156 98 194 96V70C156 74 122 88 100 116Z"
      className="fill-gruen-700 stroke-gold"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M100 108C82 76 50 60 14 56V84C50 86 80 98 100 126C120 98 150 86 186 84V56C150 60 118 76 100 108Z" className="fill-weiss" />
    <path d="M100 104C82 72 50 56 14 52V76C50 78 80 90 100 118Z" className="fill-lampe" />
    <path d="M100 104C118 72 150 56 186 52V76C150 78 120 90 100 118Z" className="fill-lampe" />
    <Schatten d="M100 104C106 93 114 84 123 76V95C114 102 106 110 100 118Z" />
    <Linie
      d="M22 59C46 62 68 72 84 90M22 70C44 73 62 80 78 93M178 59C154 62 132 72 116 90M178 70C156 73 138 80 122 93"
      f="stroke-gold"
      b={2.4}
    />
    <Linie d="M100 106V124" f="stroke-gold" b={3} />
    <path d="M97 120H103V139L100 135 97 139Z" className="fill-koralle" />
  </>
);

/** Handschrift im Ledereinband mit Klappe und Medaillon, darunter ein liegender Band */
export const handschrift = (
  <>
    <path d="M18 168H178A4 4 0 0 1 182 172V198H18Z" className="fill-zypresse" />
    <path d="M30 174H182V192H30Z" className="fill-lampe" />
    <Linie d="M34 180H180M34 186H180" f="stroke-gold" b={1.6} />
    <path d="M18 168H30V200H18Z" className="fill-gruen-950" />
    <path d="M18 192H184V200H18Z" className="fill-zypresse" />
    <path d="M44 14H140V168H44Z" className="fill-weiss" />
    <path d="M36 8H132A6 6 0 0 1 138 14V160A6 6 0 0 1 132 166H36Z" className="fill-koralle" />
    <path d="M138 14 178 60V116L138 160Z" className="fill-koralle" />
    <Schatten d="M138 14 178 60V116L138 160ZM36 8H46V166H36Z" />
    <path d="M54 17H129V157H54Z" className="fill-none stroke-gold" strokeWidth="3" />
    <path
      d="M58 21H84C78 25 78 32 70 33C68 40 62 40 58 48ZM125 21V48C121 40 115 40 113 33C105 32 105 25 99 21ZM58 153V126C62 134 68 134 70 141C78 142 78 149 84 153ZM125 153H99C105 149 105 142 113 141C115 134 121 134 125 126Z"
      className="fill-gold"
    />
    <path d="M91.5 42C96 54 113 62 113 87S96 120 91.5 132C87 120 70 112 70 87S87 54 91.5 42Z" className="fill-gold" />
    <path d="M91.5 60C95 68 105 74 105 87S95 106 91.5 114C88 106 78 100 78 87S88 68 91.5 60Z" className="fill-gruen-950" />
    <Stern x={91.5} y={87} r={12} f="fill-gold" />
    <path d="M144 36 170 64V112L144 138Z" className="fill-none stroke-gold" strokeWidth="2.5" />
    <Stern x={156} y={88} r={8} f="fill-gold" />
    <path d="M100 160H108V188L104 183 100 188Z" className="fill-gold" />
  </>
);

const REGAL = [
  ['fill-koralle', 'M34 78V34H46V78ZM88 78V30H98V78ZM40 134V96H50V134ZM116 134V94H128V134ZM64 190V150H78V190ZM148 78V38H156V78Z'],
  ['fill-minze', 'M48 78V40H56V78ZM100 78V36H112V78ZM52 134V92H60V134ZM34 190V146H44V190ZM130 134V100H138V134Z'],
  ['fill-gold', 'M58 78V32H70V78ZM82 134V98H94V134ZM46 190V152H62V190ZM140 134V92H152V134Z'],
  ['fill-salbei', 'M72 78V42H86V78ZM114 78 126 36 136 39 124 78ZM62 134V100H72V134ZM80 190V148H88V190ZM154 134V98H164V134Z'],
  ['fill-lampe', 'M74 134V94H80V134ZM96 134V90H104V134ZM90 190V154H98V190ZM138 78V32H146V78ZM106 134V102H114V134Z'],
] as const;
/** Bücherregal in der Wand, unten eine Vase */
export const regal = (
  <>
    <path d={kiel(14, -20, 172, 220)} className="fill-gold" />
    <path d={kiel(24, -6, 152, 206)} className="fill-gruen-950" />
    {REGAL.map(([f, d]) => (
      <path key={f} d={d} className={f} />
    ))}
    <Linie
      d="M35 42H45M49 48H55M59 40H69M73 50H85M89 38H97M101 44H111M41 104H49M63 108H71M83 106H93M97 98H103M117 102H127M141 100H151M35 154H43M47 160H61M65 158H77"
      f="stroke-gruen-950"
      b={2.4}
    />
    <path d="M24 78H176V86H24ZM24 134H176V142H24ZM14 190H186V200H14Z" className="fill-gold" />
    <Schatten d="M24 86H176V91H24ZM24 142H176V147H24ZM160 60 176 66V190H160Z" />
    <path d="M124 190C108 180 112 164 126 160V150H142V160C156 164 160 180 144 190Z" className="fill-weiss" />
    <Stern x={134} y={174} r={9} f="fill-kobalt" />
    <path d="M122 146H146V152H122Z" className="fill-gold" />
  </>
);

/** Schultafel auf der Staffelei: Mit Kreide entsteht ein Stern aus zwei Quadraten */
export const tafel = (
  <>
    <path d="M60 130 40 200H50L72 130ZM140 130 160 200H150L128 130ZM96 0H104V24H96Z" className="fill-gold-tief" />
    <path d="M12 16H188V150H12Z" className="fill-gold" />
    <path d="M22 26H178V140H22Z" className="fill-gruen-950" />
    <Schatten d="M180 16H188V150H12V143H180Z" />
    <circle cx="100" cy="83" r="46" fill="none" strokeWidth="2" strokeDasharray="5 5" className="stroke-minze" />
    <Linie d="M100 37 146 83 100 129 54 83ZM67.5 50.500H132.500V115.500H67.500Z" f="stroke-weiss" b={3.5} />
    <Linie d="M100 32V134M49 83H151" f="stroke-salbei" b={1.6} />
    <circle cx="100" cy="83" r="5" className="fill-gold" />
    <path d="M6 150H194V160H6Z" className="fill-gold" />
    <Schatten d="M6 156H194V160H6Z" />
    <path d="M30 143H54V150H30ZM60 145H76V150H60Z" className="fill-weiss" />
    <path d="M80 145H94V150H80Z" className="fill-koralle" />
    <path d="M140 138H170V150H140Z" className="fill-minze" />
  </>
);

/** Bauplan mit Zirkel und Lineal */
export const plan = (
  <>
    <path d="M10 60H190V188H10Z" className="fill-weiss" />
    <path d="M18 60H182V188H18Z" className="fill-zypresse" />
    <Linie
      d="M54 176V120H86V104H146V120H166V176ZM86 120V150M86 164V176M54 146H72M146 120V146M120 176V158H146V176"
      f="stroke-weiss"
      b={3.5}
    />
    <Stern x={116} y={138} r={11} f="fill-none stroke-minze" />
    <path d="M2 54H18V196H2ZM182 54H198V196H182Z" className="fill-weiss" />
    <Schatten d="M12 54H18V196H12ZM192 54H198V196H192ZM18 60H26V188H18Z" />
    <path d="M26 182H174V198H26Z" className="fill-gold" />
    <Linie d={reihe(13, (i) => `M${34 + i * 11} 183V${i % 3 ? 188 : 192}`)} f="stroke-gold-tief" b={2} />
    <circle cx="100" cy="116" r="44" fill="none" strokeWidth="2" strokeDasharray="4 5" className="stroke-gold" />
    <path d="M96 24 66 116 63 128 72 119 104 32Z" className="fill-gold" />
    <path d="M104 24 134 142 137 154 126 146 96 32Z" className="fill-lampe" />
    <Schatten d="M104 24 134 142 137 154 131 150 100 32Z" />
    <Linie d="M80 78C92 72 108 72 118 80" f="stroke-gold-tief" b={4} />
    <path d="M95 0H105V16H95Z" className="fill-gruen-950" />
    <circle cx="100" cy="24" r="11" className="fill-gold stroke-gold-tief" strokeWidth="3" />
  </>
);

/** Brief im offenen Umschlag mit Siegel */
export const brief = (
  <>
    <path d="M14 96 100 40 186 96V200H14Z" className="fill-minze" />
    <Schatten d="M14 96 100 40 186 96Z" />
    <path d="M34 16H166V160H34Z" className="fill-weiss" />
    <Schatten d="M156 16H166V160H156Z" />
    <Stern x={100} y={38} r={12} f="fill-gold" />
    <Linie d="M54 64H146M54 78H146M54 92H128" f="stroke-salbei" b={4} />
    <path d="M14 96 100 156 14 200Z" className="fill-lampe" />
    <path d="M186 96 100 156 186 200Z" className="fill-gold" />
    <path d="M14 200 100 138 186 200Z" className="fill-lampe" />
    <Linie d="M14 200 100 138 186 200" f="stroke-gold" b={3} />
    <Stern x={100} y={150} r={22} f="fill-koralle" />
    <Stern x={100} y={150} r={11} f="fill-gold" />
    <Glanz d="M84 140 92 132 96 136 88 144Z" />
  </>
);

/** Uhr des Gebetsraums: ein großes Zifferblatt, darunter fünf kleine. Ohne Aussage über eine Uhrzeit. */
export const uhr = (
  <>
    <path d={kiel(18, -12, 164, 212)} className="fill-gold" />
    <path d={kiel(26, 0, 148, 200)} className="fill-gruen-950" />
    <Schatten d="M166 58 182 66V200H166Z" />
    <circle cx="100" cy="90" r="56" className="fill-gold" />
    <circle cx="100" cy="90" r="49" className="fill-weiss" />
    <path d="M100 41A49 49 0 0 1 128 130A56 56 0 0 0 100 41Z" className="dinge-schatten" />
    <g strokeWidth="4" className="stroke-tinte">
      <path d="M100 46V54M144 90H136M100 134V126M56 90H64" />
      <path
        d="M122 52 119 57M138 68 133 71M138 112 133 109M122 128 119 123M78 128 81 123M62 112 67 109M62 68 67 71M78 52 81 57"
        strokeWidth="2.5"
      />
    </g>
    <Linie d="M100 90 80 74" f="stroke-tinte" b={7} />
    <Linie d="M100 90 122 62" f="stroke-tinte" b={4.5} />
    <Stern x={100} y={90} r={8} f="fill-koralle" />
    <g className="fill-weiss stroke-gold" strokeWidth="3">
      {[46, 73, 100, 127, 154].map((x) => (
        <circle key={x} cx={x} cy="170" r="11" />
      ))}
    </g>
    <Linie
      d="M46 170V163M46 170 51 172M73 170 78 165M73 170 68 168M100 170 106 172M100 170 98 163M127 170 122 175M127 170V163M154 170 148 170M154 170 158 175"
      f="stroke-tinte"
      b={2.4}
    />
    <path d="M18 188H182V200H18Z" className="fill-gold" />
  </>
);

/** Abreißkalender mit einem gewählten Tag */
export const kalender = (
  <>
    <path d="M24 22H176V200H24Z" className="fill-gruen-950" />
    <path d="M34 34H172V194H34Z" className="fill-gold" />
    <path d="M34 34H168V190H34Z" className="fill-lampe" />
    <path d="M34 34H164V164L142 186H34Z" className="fill-weiss" />
    <path d="M142 186V164H164Z" className="fill-minze" />
    <path d="M34 34H164V72H34Z" className="fill-koralle" />
    <Stern x={99} y={53} r={13} f="fill-gold" />
    <path
      d={reihe(4, (r) => reihe(5, (i) => (r === 3 && i > 3 ? '' : `M${46 + i * 23} ${84 + r * 24}h15v15h-15Z`)))}
      className="fill-minze"
    />
    <Stern x={99.5} y={115.5} r={15} f="fill-koralle" />
    <Schatten d="M34 72H164V77H34Z" />
    <path d="M56 12H66V44H56ZM134 12H144V44H134Z" className="fill-weiss" />
    <Schatten d="M62 12H66V44H62ZM140 12H144V44H140Z" />
  </>
);

/** Kompass im aufgeklappten Messinggehäuse */
export const kompass = (
  <>
    <circle cx="100" cy="50" r="48" className="fill-gold" />
    <circle cx="100" cy="50" r="39" className="fill-gruen-800" />
    <Stern x={100} y={46} r={30} f="fill-none stroke-gold" />
    <Stern x={100} y={46} r={17} f="fill-gold" />
    <path d="M86 88H114V98H86Z" className="fill-gold-tief" />
    <circle cx="100" cy="134" r="66" className="fill-gold" />
    <path d="M100 68A66 66 0 0 1 100 200A60 66 0 0 0 100 68Z" className="dinge-schatten" />
    <circle cx="100" cy="132" r="54" className="fill-gruen-950" />
    <circle cx="100" cy="132" r="48" className="fill-lampe" />
    <circle cx="100" cy="132" r="42" fill="none" strokeWidth="5" strokeDasharray="1.5 6.75" className="stroke-tinte" />
    <Stern x={100} y={132} r={34} f="fill-minze" />
    <Stern x={100} y={132} r={24} f="fill-zypresse" />
    <path d="M124 94 108 137 93 127Z" className="fill-koralle" />
    <path d="M76 170 93 127 108 137Z" className="fill-weiss stroke-tinte" strokeWidth="1.5" />
    <circle cx="100" cy="132" r="5.5" className="fill-gold" />
    <path d="M58 118A46 46 0 0 1 90 88L96 92A48 48 0 0 0 64 122Z" className="dinge-glanz" />
  </>
);
