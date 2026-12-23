import { Glanz, kiel, Linie, reihe, Schatten, Schein, Stern } from './form';

/** Teeglas (ince belli) mit Untertasse, linke obere Ecke bei x|y */
const Glas = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M3 0H43C42 16 33 21 33 34C33 48 42 52 41 68H5C4 52 13 48 13 34C13 21 4 16 3 0Z" className="fill-weiss" />
    <path d="M6 13H40C37 22 31 24 31 34C31 47 38 52 38 64H8C8 52 15 47 15 34C15 24 9 22 6 13Z" className="fill-koralle" />
    <Schatten d="M33 13H40C37 22 31 24 31 34C31 47 38 52 38 64H28C30 50 25 46 25 34C25 25 30 22 33 13Z" />
    <Glanz d="M10 16H15C16 22 19 25 19 32C19 36 18 39 16 42C17 34 12 24 10 16Z" />
    <path d="M-6 67H52L46 76H0Z" className="fill-gold" />
  </g>
);
/** Teekanne auf dem Kessel, davor zwei Gläser auf dem Tablett */
export const tee = (
  <>
    <Linie d="M84 14C76 6 92 2 84 -8M100 12C92 4 108 0 100 -10" f="stroke-weiss" b={3.5} />
    <path d="M140 64C166 58 166 96 138 98" fill="none" strokeWidth="7" className="stroke-gruen-950" />
    <path d="M144 118C178 112 178 158 142 164" fill="none" strokeWidth="8" className="stroke-gruen-950" />
    <path d="M58 82 34 58 28 62 48 98ZM48 152 18 112 10 116 38 172Z" className="fill-salbei" />
    <path d="M72 50H128C146 62 148 86 138 100H62C52 86 54 62 72 50Z" className="fill-weiss" />
    <path d="M74 36H126V50H74Z" className="fill-salbei" />
    <circle cx="100" cy="29" r="8" className="fill-gold" />
    <path d="M52 100H148V110H52Z" className="fill-gold" />
    <path d="M58 110H142C164 128 164 168 148 186H52C36 168 36 128 58 110Z" className="fill-salbei" />
    <Schatten d="M112 50H128C146 62 148 86 138 100H116C126 82 124 64 112 50ZM118 110H142C164 128 164 168 148 186H120C138 164 136 130 118 110Z" />
    <Glanz d="M70 60C62 70 62 82 66 92L72 92C68 80 70 70 78 58ZM60 120C50 134 48 150 52 164L60 164C56 148 60 132 70 118Z" />
    <Stern x={98} y={76} r={13} f="fill-koralle" />
    <Glas x={16} y={114} />
    <Glas x={134} y={114} />
    <path d="M0 190H200L190 200H10Z" className="fill-gruen-950" />
    <path d="M0 186H200V192H0Z" className="fill-gold" />
  </>
);

/** Datteln als dicke Striche mit runden Enden, Reihe für Reihe von hinten nach vorn; zwischen ihnen bleibt die dunkle Kontur stehen */
const DATTELN = [
  ['stroke-gold-tief', 'M58 70L70 60M88 58L102 66'],
  ['stroke-koralle', 'M38 92L52 84M76 80L92 82M114 84L124 94'],
  ['stroke-gold-tief', 'M26 110L36 104M58 102L74 106M96 106L112 100M130 108L134 110'],
] as const;
/** Schale mit Datteln und ein Glas Wasser */
export const datteln = (
  <>
    <path d="M144 78H196L190 200H150Z" className="fill-weiss" />
    <path d="M147 106H193L188 194H152Z" className="fill-tuerkis-hell" />
    <path d="M147 106H193L192.5 114H147.500Z" className="fill-minze" />
    <Schatten d="M180 78H196L190 200H176Z" />
    <Glanz d="M151 86H157L161 188H155Z" />
    <g fill="none" strokeLinecap="round">
      {DATTELN.map(([f, d]) => (
        <g key={d}>
          <path d={d} strokeWidth="26" className="stroke-gruen-950" />
          <path d={d} strokeWidth="23" className={f} />
          <path d={d} strokeWidth="4" transform="translate(-2 -5)" className="stroke-gold" />
        </g>
      ))}
    </g>
    <path d="M4 108H152C152 142 126 166 104 172V188H122V200H34V188H52V172C30 166 4 142 4 108Z" className="fill-weiss" />
    <path d="M10 124H146C140 144 124 156 108 162H48C32 156 16 144 10 124Z" className="fill-zypresse" />
    <Linie d={`M22 130${reihe(7, () => 'l8 14 8-14')}`} f="stroke-weiss" b={3} />
    <path d={reihe(6, (i) => `M${34 + i * 16} 130h8l-4 7Z`)} className="fill-koralle" />
    <Schatten d="M118 108H152C152 142 126 166 104 172V188H122V200H92V172C112 158 122 136 118 108ZM4 108H152V113H4Z" />
  </>
);

/** Kupferkessel mit Kelle über der Glut, daneben Schalen */
export const kessel = (
  <>
    <Linie d="M66 44C54 32 78 24 66 10M88 40C76 28 100 20 88 6M110 44C98 32 122 24 110 10" f="stroke-weiss" b={4} />
    <path d="M146 6 156 2 132 76H118Z" className="fill-gold" />
    <path d="M20 66H152V78H20Z" className="fill-gold" />
    <path d="M26 78H146C166 108 162 148 138 170H34C10 148 6 108 26 78Z" className="fill-koralle" />
    <Glanz d="M34 88C22 106 20 130 32 150H42C32 128 34 108 46 88Z" />
    <Schatten d="M112 78H146C166 108 162 148 138 170H104C130 146 132 106 112 78ZM26 78H146V84H26Z" />
    <Linie d="M14 122C50 130 120 130 158 122" f="stroke-gold" b={3.5} />
    <circle cx="12" cy="98" r="11" fill="none" strokeWidth="6" className="stroke-gold" />
    <path d="M28 170H144L156 200H146L136 180H36L26 200H16Z" className="fill-gruen-950" />
    <path d="M44 200C44 188 56 190 58 180C66 188 70 186 74 178C84 188 92 188 96 180C104 190 124 188 126 200Z" className="fill-gold" />
    <path d="M150 170H200C200 184 192 192 184 194V200H166V194C158 192 150 184 150 170Z" className="fill-weiss" />
    <path d="M152 156H198C198 164 194 170 190 172H160C156 170 152 164 152 156Z" className="fill-minze" />
    <path d="M151 176H199L197 183H153Z" className="fill-zypresse" />
    <Schatten d="M184 156H198C198 164 194 170 190 172H180ZM184 172H200C200 184 192 192 184 194V200H176V192C182 188 184 180 184 172Z" />
  </>
);

/** Sadaka-Stein: Säule mit einer Mulde, in die eine Münze fällt */
export const sadakastein = (
  <>
    <circle cx="106" cy="16" r="12" className="fill-gold stroke-gold-tief" strokeWidth="2.5" />
    <Stern x={106} y={16} r={6} f="fill-gold-tief" />
    <Linie d="M92 34V42M106 38V48M120 34V42" f="stroke-gold" b={3} />
    <path d="M42 62H158L146 86H54Z" className="fill-weiss" />
    <ellipse cx="100" cy="62" rx="58" ry="13" className="fill-lampe" />
    <ellipse cx="100" cy="62" rx="42" ry="8" className="fill-gruen-950" />
    <path d="M70 66C70 58 92 58 92 66ZM86 68C86 58 112 58 112 68ZM106 66C106 58 130 58 130 66Z" className="fill-gold" />
    <path d="M54 86H146V96H54Z" className="fill-gold" />
    <path d="M62 96H138V176H62Z" className="fill-weiss" />
    <path d={kiel(76, 106, 48, 62)} className="fill-minze" />
    <Stern x={100} y={142} r={15} f="fill-zypresse" />
    <Stern x={100} y={142} r={7} f="fill-gold" />
    <path d="M52 176H148V186H52Z" className="fill-gold" />
    <path d="M42 186H158V200H42Z" className="fill-weiss" />
    <Schatten d="M130 68 158 62 146 86H146V96H138V176H148V186H158V200H130V176H118V96H126V86ZM62 96H138V101H62Z" />
    <path d="M8 190H34V200H8ZM11 180H37V190H11ZM164 190H190V200H164Z" className="fill-gold stroke-gold-tief" strokeWidth="2" />
  </>
);

/** Reisekoffer, darauf gefaltete weiße Tücher */
export const koffer = (
  <>
    <path d="M40 34H148A8 8 0 0 1 148 52H40ZM34 52H156A9 9 0 0 1 156 72H34Z" className="fill-weiss" />
    <path d="M40 34A9 9 0 0 0 40 52M34 52A10 10 0 0 0 34 72" className="fill-minze" />
    <Schatten d="M40 48H152L148 52H40ZM34 67H162L156 72H34Z" />
    <Linie d="M44 43H146M38 62H152" f="stroke-minze" b={2.5} />
    <path d="M78 84V76H122V84" fill="none" strokeWidth="8" className="stroke-gold-tief" />
    <rect x="10" y="80" width="180" height="116" rx="12" className="fill-koralle" />
    <Schatten d="M10 136H190V184A12 12 0 0 1 178 196H22A12 12 0 0 1 10 184ZM172 80H178A12 12 0 0 1 190 92V184A12 12 0 0 1 178 196H172Z" />
    <path d="M40 80H58V196H40ZM142 80H160V196H142Z" className="fill-gold-tief" />
    <path d="M36 118H62V142H36ZM138 118H164V142H138Z" className="fill-gold" />
    <path d="M43 125H55V135H43ZM145 125H157V135H145Z" className="fill-koralle" />
    <path
      d="M10 92A12 12 0 0 1 22 80H30L10 100ZM170 80H178A12 12 0 0 1 190 92V100ZM10 176 30 196H22A12 12 0 0 1 10 184ZM190 176V184A12 12 0 0 1 178 196H170Z"
      className="fill-gold"
    />
    <Stern x={100} y={126} r={24} f="fill-minze" />
    <Stern x={100} y={126} r={13} f="fill-zypresse" />
    <path d="M22 194H48V200H22ZM152 194H178V200H152Z" className="fill-gruen-950" />
  </>
);

/** Stufen führen den Hang hinauf zu einem erleuchteten Bogen */
export const weg = (
  <>
    <Schein x={100} y={52} r={62} />
    <path d="M0 200C10 140 40 96 84 78H116C160 96 190 140 200 200Z" className="fill-salbei" />
    <path d="M116 78C160 96 190 140 200 200H128Z" className="fill-zypresse" />
    <path
      d="M36 150C18 112 26 70 36 48C46 70 54 112 36 150ZM54 122C42 96 48 74 54 60C60 74 66 96 54 122ZM166 156C148 118 156 76 166 54C176 76 184 118 166 156Z"
      className="fill-gruen-950"
    />
    <path d="M36 150C24 112 28 78 36 48ZM166 156C154 118 158 84 166 54Z" className="fill-gruen-700" />
    <path d={kiel(74, 6, 52, 74)} className="fill-weiss" />
    <path d={kiel(81, 17, 38, 63)} className="fill-lampe" />
    <path
      d="M36 200 42 180H158L164 200ZM50 162 55 146H145L150 162ZM62 132 66 120H134L138 132ZM71 109 74 99H126L129 109ZM78 90 80 82H120L122 90Z"
      className="fill-lampe"
    />
    <path
      d="M42 180 50 162H150L158 180ZM55 146 62 132H138L145 146ZM66 120 71 109H129L134 120ZM74 99 78 90H122L126 99Z"
      className="fill-gold"
    />
    <Schatten d="M128 200 118 82H120L164 200Z" />
    <path d="M8 200V168H26V200Z" className="fill-gold" />
    <path d="M5 168 17 152 29 168Z" className="fill-gruen-950" />
    <path d="M12 174H22V194H12Z" className="fill-lampe" />
  </>
);

/** Zelt mit Laterne und Wimpeln */
export const zelt = (
  <>
    <Linie d="M6 34C50 58 150 58 194 34" f="stroke-gold" b={2.5} />
    <path d="M22 41 38 46 26 62ZM86 52H104L95 70ZM150 48 166 43 164 62Z" className="fill-koralle" />
    <path d="M54 48 72 51 60 67ZM118 52 136 50 130 68Z" className="fill-lampe" />
    <path d="M100 58 196 192H4Z" className="fill-weiss" />
    <path d="M100 58 48 192H26ZM100 58 152 192H174Z" className="fill-minze" />
    <Schatten d="M100 58 196 192H128Z" />
    <path d="M100 74 136 192H64Z" className="fill-gruen-950" />
    <path d="M100 74 64 192H48C72 160 90 120 100 74ZM100 74 136 192H152C128 160 110 120 100 74Z" className="fill-gold" />
    <Schein x={100} y={156} r={28} />
    <path d="M91 144H109V172H91Z" className="fill-lampe stroke-gold" strokeWidth="3" />
    <path d="M100 130 113 144H87ZM87 172H113V179H87Z" className="fill-gold" />
    <Linie d="M100 58V42M4 192 0 198M196 192 200 198" f="stroke-gold-tief" b={5} />
    <path d="M0 192H200V200H0Z" className="fill-salbei" />
  </>
);
