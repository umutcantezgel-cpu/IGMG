import { Glanz, Linie, reihe, Schatten, Stern, type Zeichnung } from './form';
import { tee } from './gemeinschaft';
import { brief } from './wissen';

/*
 * Dinge aus dem Koffer mit den zehn Fragen (Welle 24): was die Ersten mitgebracht oder in Deutschland benutzt haben. Gleiche Machart
 * wie der übrige Bilderschatz; die Zeichnungen müssen auch als reiner Umriss lesbar sein (`koffer.css`).
 */

const ZACKEN = (b: number, h: number) =>
  `M0 0${reihe(b / 8, () => 'q4 3 8 0')}${reihe(h / 8, () => 'q-3 4 0 8')}${reihe(b / 8, () => 'q-4-3-8 0')}${reihe(h / 8, () => 'q3-4 0-8')}Z`;

/** Zwei Fahrkarten aus Karton, die vordere gelocht, darauf ein Zug */
export const fahrkarte = (
  <>
    <g transform="rotate(16 150 200)">
      <path d="M46 56H176V146H46Z" className="fill-gold" />
      <path d="M46 72H176V84H46Z" className="fill-gold-tief" />
      <Linie d="M60 100H120M60 114H100" f="stroke-gold-tief" b={5} />
    </g>
    <path d="M4 84H92A10 10 0 0 0 112 84H186V200H4Z" className="fill-lampe" />
    <path d="M4 84H18V200H4Z" className="fill-koralle" />
    <Schatten d="M176 84H186V200H176ZM4 193H186V200H4Z" />
    <path d="M34 114H138C156 114 168 126 170 150V164H34Z" className="fill-zypresse" />
    <path d="M34 146H170V154H34Z" className="fill-gold" />
    <path d="M42 122H62V138H42ZM70 122H90V138H70ZM98 122H118V138H98ZM128 122H138C148 122 155 128 158 138H128Z" className="fill-weiss" />
    <Schatten d="M34 158H170V164H34Z" />
    <g className="fill-gruen-950">
      <circle cx="58" cy="168" r="9" />
      <circle cx="82" cy="168" r="9" />
      <circle cx="124" cy="168" r="9" />
      <circle cx="148" cy="168" r="9" />
    </g>
    <Linie d="M28 181H176" f="stroke-gold-tief" b={4} />
  </>
);

/** Bart, Schaft und Reide eines alten Schlüssels, die Reide bei 0|0 */
const Bartschluessel = ({ f, bart }: { f: string; bart: string }) => (
  <>
    <path
      d={`M0-30C20-30 32-16 32 0C32 14 22 24 8 28V112H${bart}V142C8 148-8 148-8 142V28C-22 24-32 14-32 0C-32-16-20-30 0-30ZM0-16C-10-16-17-9-17 0C-17 9-10 15 0 15C10 15 17 9 17 0C17-9 10-16 0-16Z`}
      fillRule="evenodd"
      className={f}
    />
    <Schatten d="M2 28H8V112H2ZM18-24C27-19 32-10 32 0C32 14 22 24 8 28H2V20C16 18 24 10 24 0C24-9 22-17 18-24Z" />
    <path d="M-13 32H13V41H-13Z" className="fill-gold-tief" />
  </>
);
/** Zwei Schlüssel am Ring, dazwischen ein Anhänger */
export const schluessel = (
  <>
    <circle cx="103" cy="36" r="32" fill="none" strokeWidth="7" className="stroke-gruen-950" />
    <path d="M93 62H113V84L121 96V150L103 168 85 150V96L93 84Z" className="fill-koralle" />
    <Stern x={103} y={128} r={11} f="fill-gold" />
    <g transform="translate(146 62) rotate(-19) scale(.94)">
      <Bartschluessel f="fill-salbei" bart="28V122H18V128H28V138H8" />
    </g>
    <g transform="translate(58 58) rotate(12)">
      <Bartschluessel f="fill-gold" bart="34V120H22V126H34V138H8" />
      <Glanz d="M-24-4C-24-14-16-23-6-24L-6-19C-13-18-19-12-19-4Z" />
    </g>
  </>
);

/** Telefon mit Wählscheibe; der Hörer liegt auf der Gabel */
export const telefon = (
  <>
    <path d="M74 60H88V80H74ZM112 60H126V80H112Z" className="fill-gruen-950" />
    <path
      d="M58 74H142C158 74 164 84 168 100L190 184C192 194 186 200 178 200H22C14 200 8 194 10 184L32 100C36 84 42 74 58 74Z"
      className="fill-salbei"
    />
    <Schatten d="M142 74C158 74 164 84 168 100L190 184C192 194 186 200 178 200H150C162 160 158 110 142 74ZM12 186H188C188 196 184 200 178 200H22C15 200 12 196 12 186Z" />
    <Glanz d="M42 98C44 90 50 84 58 82H70V88H60C54 90 50 96 48 104L32 170H24Z" />
    <path
      d="M12 34C32 14 60 8 100 8S168 14 188 34C198 46 198 62 192 72C188 78 180 78 174 74L154 62C148 58 148 50 146 44C132 40 116 39 100 39S68 40 54 44C52 50 52 58 46 62L26 74C20 78 12 78 8 72C2 62 2 46 12 34Z"
      className="fill-gruen-800"
    />
    <Schatten d="M188 34C198 46 198 62 192 72C188 78 180 78 174 74L166 69C180 60 180 44 170 23C178 27 184 30 188 34Z" />
    <Glanz d="M20 38C38 24 64 18 100 18V24C66 24 42 30 26 43Z" />
    <circle cx="100" cy="134" r="50" className="fill-gruen-950" />
    <circle cx="100" cy="134" r="45" className="fill-lampe" />
    <g className="fill-gruen-950">
      {Array.from({ length: 10 }, (_, i) => (
        <circle key={i} cx="100" cy="101.500" r="8.500" transform={`rotate(${62 + i * 29} 100 134)`} />
      ))}
    </g>
    <circle cx="100" cy="134" r="18" className="fill-gold" />
    <Stern x={100} y={134} r={11} f="fill-koralle" />
  </>
);

/** Farbeimer mit Pinsel, daran lehnt ein Hammer */
export const werkzeug = (
  <>
    <path d="M22 100C24 40 128 40 130 100" fill="none" strokeWidth="5" className="stroke-gruen-950" />
    <g transform="rotate(-15 76 110)">
      <path d="M68 0H86L84 66H70Z" className="fill-koralle" />
      <path d="M62 62H92V80H62Z" className="fill-gold-tief" />
      <path d="M62 78H92L96 124H58Z" className="fill-lampe" />
    </g>
    <ellipse cx="76" cy="102" rx="62" ry="13" className="fill-weiss" />
    <ellipse cx="76" cy="103" rx="52" ry="8" className="fill-koralle" />
    <path d="M14 102C14 120 138 120 138 102L132 190C132 204 20 204 20 190Z" className="fill-salbei" />
    <path d="M16 132C40 142 112 142 136 132L133 172C108 182 44 182 19 172Z" className="fill-lampe" />
    <Stern x={76} y={158} r={17} f="fill-zypresse" />
    <path d="M34 114C42 116 48 116 54 117V138C54 146 44 146 44 138V130C44 124 34 126 34 118Z" className="fill-koralle" />
    <Schatten d="M138 102 132 190C132 197 118 200 100 201C114 176 116 140 112 114C128 112 138 108 138 102Z" />
    <Glanz d="M22 118 27 119 31 188 27 186Z" />
    <g transform="rotate(-9 168 200)">
      <path d="M160 58H175L178 200H157Z" className="fill-gold" />
      <Schatten d="M169 58H175L178 200H170Z" />
      <path d="M138 34H178C190 34 198 42 201 55L182 60H138Z" className="fill-gruen-950" />
      <path d="M130 29H144V65H130Z" className="fill-gruen-800" />
    </g>
  </>
);

/** Zwei alte Abzüge mit Büttenrand; auf dem vorderen ein Wagen mit Gepäck auf dem Dach */
export const foto = (
  <>
    <g transform="translate(58 6) rotate(9)">
      <path d={ZACKEN(128, 96)} className="fill-lampe" />
      <path d="M10 10H118V86H10Z" className="fill-gold-tief" />
    </g>
    <g transform="translate(6 66) rotate(-3 90 120)">
      <path d={ZACKEN(176, 128)} className="fill-weiss" />
      <path d="M12 12H164V116H12Z" className="fill-minze" />
      <path d="M12 78C40 48 66 48 92 70C116 46 140 46 164 62V116H12Z" className="fill-salbei" />
      <circle cx="138" cy="34" r="11" className="fill-lampe" />
      <path d="M12 96H164V116H12Z" className="fill-gruen-950" />
      <path d="M52 34H92V48H52ZM62 24H84V34H62ZM96 30H118V48H96Z" className="fill-gold" />
      <Linie d="M44 50H126" f="stroke-gruen-950" b={3} />
      <path d="M30 96V66C30 58 36 52 44 52H122C130 52 134 56 138 64L142 74C150 76 152 80 152 88V96Z" className="fill-koralle" />
      <path d="M40 60H64V74H38V66C38 62 38 60 40 60ZM70 60H94V74H70ZM100 60H120C126 60 128 62 130 66L133 74H100Z" className="fill-lampe" />
      <Schatten d="M30 86H152V96H30Z" />
      <circle cx="58" cy="97" r="11" className="fill-gruen-950" />
      <circle cx="58" cy="97" r="5" className="fill-weiss" />
      <circle cx="124" cy="97" r="11" className="fill-gruen-950" />
      <circle cx="124" cy="97" r="5" className="fill-weiss" />
    </g>
  </>
);

/** Notizbuch mit Etikett und Lesezeichen, davor ein Bleistift */
export const notizbuch = (
  <>
    <path d="M40 16H172V178H40Z" className="fill-lampe" />
    <Linie d="M166 22V176M160 22V176" f="stroke-gold" b={1.8} />
    <path d="M22 6H150A8 8 0 0 1 158 14V162A8 8 0 0 1 150 170H22Z" className="fill-gruen-800" />
    <path d="M22 6H42V170H22Z" className="fill-gruen-950" />
    <path d="M22 170H166V186H32A10 10 0 0 1 22 176Z" className="fill-gruen-950" />
    <path d="M158 6V26L138 6ZM158 170V150L138 170Z" className="fill-gold" />
    <path d="M60 40H142V96H60Z" className="fill-lampe" />
    <path d="M66 46H136V90H66Z" className="fill-none stroke-gold" strokeWidth="2.500" />
    <Linie d="M76 60H126M76 74H112" f="stroke-koralle" b={4.5} />
    <Schatten d="M142 6H150A8 8 0 0 1 158 14V162A8 8 0 0 1 150 170H142ZM60 92H142V96H60Z" />
    <Glanz d="M48 14H56V162H48Z" />
    <path d="M112 170H126V200L119 192 112 200Z" className="fill-koralle" />
    <g transform="rotate(62 150 150)">
      <path d="M142 60H160V176H142Z" className="fill-gold" />
      <path d="M154 60H160V176H154Z" className="dinge-schatten" />
      <path d="M142 48H160V62H142Z" className="fill-koralle" />
      <path d="M142 176H160L151 198Z" className="fill-lampe" />
      <path d="M147.500 189.500H154.500L151 198Z" className="fill-gruen-950" />
    </g>
  </>
);

/** Ein Ding aus dem Schatz, kleiner; `w` dreht um die Mitte seiner Unterkante */
const Klein = ({ x, y, g, w = 0, children }: { x: number; y: number; g: number; w?: number; children: Zeichnung }) => (
  <g transform={`translate(${x} ${y}) rotate(${w}) scale(${g / 200}) translate(-100 -200)`}>{children}</g>
);
/** Der offene Koffer der zehn Fragen: Der Deckel steht hinten, das Eingepackte schaut heraus */
export const kofferOffen = (
  <>
    <path d="M22 0H178A12 12 0 0 1 190 12V132H10V12A12 12 0 0 1 22 0Z" className="fill-koralle" />
    <path d="M24 10H176A4 4 0 0 1 180 14V132H20V14A4 4 0 0 1 24 10Z" className="fill-gruen-950" />
    <path d={reihe(9, (i) => `M${36 + i * 16} 10V60`)} strokeWidth="1.500" className="fill-none stroke-salbei" />
    <path d="M10 24V12A12 12 0 0 1 22 0H34ZM190 24V12A12 12 0 0 0 178 0H166Z" className="fill-gold" />
    <Klein x={52} y={150} g={92} w={-7}>
      {brief}
    </Klein>
    <Klein x={148} y={152} g={96} w={6}>
      {foto}
    </Klein>
    <Klein x={101} y={152} g={104}>
      {tee}
    </Klein>
    <path d="M4 122H196V188A12 12 0 0 1 184 200H16A12 12 0 0 1 4 188Z" className="fill-koralle" />
    <Schatten d="M4 160H196V188A12 12 0 0 1 184 200H16A12 12 0 0 1 4 188Z" />
    <path d="M4 122H196V130H4Z" className="fill-gold-tief" />
    <path d="M34 130H52V200H34ZM148 130H166V200H148Z" className="fill-gold-tief" />
    <path d="M30 146H56V166H30ZM144 146H170V166H144Z" className="fill-gold" />
    <path d="M37 152H49V160H37ZM151 152H163V160H151Z" className="fill-koralle" />
    <path d="M78 150C78 142 122 142 122 150V160H112V154H88V160H78Z" className="fill-gold-tief" />
    <path d="M4 176 28 200H16A12 12 0 0 1 4 188ZM196 176 172 200H184A12 12 0 0 0 196 188Z" className="fill-gold" />
  </>
);
