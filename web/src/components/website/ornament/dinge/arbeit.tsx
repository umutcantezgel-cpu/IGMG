import { Glanz, Linie, reihe, Schatten } from './form';

/** Reisigbesen, schräg an die Wand gelehnt: Stiel, Bund, breite Borsten (Dienstwand, auch als bloßer Umriss zu erkennen) */
export const besen = (
  <>
    <path d="M158 2 174 11 116 121 99 112Z" className="fill-gruen-800" />
    <path d="M78 116C62 142 34 160 6 178C2 182 4 192 12 200H138C142 176 138 158 128 143Z" className="fill-gold" />
    <Linie
      d="M80 130C66 156 48 176 32 192M94 136C84 160 74 180 64 192M106 142C102 162 100 178 98 192M120 146C122 164 122 180 122 190"
      f="stroke-gold-tief"
      b={4}
    />
    <Schatten d="M112 134 128 143C138 158 142 176 138 200H108C114 176 116 156 112 134Z" />
    <Glanz d="M80 124 88 128C72 154 48 172 24 186L16 182C44 166 66 148 80 124Z" />
    <path d="M85 97 131 122 125 146 74 119Z" className="fill-koralle" />
    <Linie d="M84 109 126 132" f="stroke-weiss" b={4} />
  </>
);

/** Holzstuhl mit geflochtenem Sitz, von schräg vorn; niemand sitzt darauf */
export const stuhl = (
  <>
    <path d="M36 92H48L46 178H36ZM128 88H140L144 172H134Z" className="fill-gruen-950" />
    <path d="M22 4 34 2 50 104H38ZM116 0 128 0 142 96H130Z" className="fill-gruen-800" />
    <path d="M27 18 121 12 124 32 30 39ZM32 54 127 47 130 67 35 75Z" className="fill-salbei" />
    <path d="M36 104 138 94 178 122 72 136Z" className="fill-lampe" />
    <Linie d={reihe(4, (i) => `M${57 + i * 20} ${102 - i * 2}L${93 + i * 21} ${133.5 - i * 2.8}`)} f="stroke-gold" b={3} />
    <path d="M36 104 72 136V148L36 116ZM72 136 178 122V134L72 148Z" className="fill-gold" />
    <path d="M72 146 85 145 82 200H71ZM166 134 178 133V190H168Z" className="fill-gruen-800" />
    <path d="M42 150 74 168V178L42 160ZM82 172 168 160V169L82 181Z" className="fill-salbei" />
    <Schatten d="M72 136 178 122V134L72 148ZM78 146 85 145 82 200H77ZM173 134 178 133V190H173Z" />
    <Glanz d="M25 6 30 5 42 86 38 86Z" />
  </>
);
