import { bogenlinie, Glanz, kiel, Linie, reihe, Schatten, Schein, Stern } from './form';

/** Gebetsnische mit Lampe, Zellengewölbe und Leuchtern */
export const gebetsraum = (
  <>
    <path d="M30 184V10H170V184Z" className="fill-gold" />
    <path d="M37 184V19H163V184Z" className="fill-koralle" />
    <path d="M54 28 63 37 54 46 45 37ZM146 28 155 37 146 46 137 37Z" className="fill-gold" />
    <path d={kiel(50, 28, 100, 156)} className="fill-gold" />
    <path d={kiel(55, 35, 90, 149)} className="fill-gruen-950" />
    <path d={kiel(84, 48, 32, 30)} className="fill-salbei" />
    <path d={reihe(3, (i) => kiel(67 + i * 22.4, 62, 21, 24))} className="fill-minze" />
    <path d={reihe(4, (i) => kiel(56 + i * 22.4, 80, 20.8, 18))} className="fill-salbei" />
    <path d="M55 98H145V184H55Z" className="fill-zypresse" />
    <Linie d={`M55 112${reihe(5, () => 'l9 13 9-13')}M55 151${reihe(5, () => 'l9 13 9-13')}`} f="stroke-minze" b={2.2} />
    <Schatten d="M129 60 145 78V184H129Z" />
    <Schein x={100} y={128} r={40} />
    <Linie d="M100 48V108" f="stroke-gold" b={2} />
    <path
      d="M91 107H109L106 117C116 121 118 134 109 140L111 146H89L91 140C82 134 84 121 94 117Z"
      className="fill-lampe stroke-gold"
      strokeWidth="2.5"
    />
    <path d="M4 184H196V200H4Z" className="fill-gruen-950" />
    <path d="M4 180H196V186H4Z" className="fill-gold" />
    <path d="M8 180 12 150H20L24 180ZM176 180 180 150H188L192 180Z" className="fill-gold" />
    <path d="M11 150V92H21V150ZM179 150V92H189V150Z" className="fill-weiss" />
    <Schatten d="M17 92H21V150H17ZM185 92H189V150H185ZM16 150H20L24 180H17ZM184 150H188L192 180H185Z" />
    <path d="M16 92C10 82 14 76 16 66C18 76 22 82 16 92ZM184 92C178 82 182 76 184 66C186 76 190 82 184 92Z" className="fill-lampe" />
  </>
);

/** Fünf Säulen tragen eine Bogenreihe */
export const saeulen = (
  <>
    <path d="M4 22H196V34H4Z" className="fill-gold" />
    <path
      d={`M8 34H192V86H8Z${reihe(4, (i) => `M${29.5 + i * 38} 86C${29.5 + i * 38} 66 ${36 + i * 38} 60 ${43 + i * 38} 50C${50 + i * 38} 60 ${56.5 + i * 38} 66 ${56.5 + i * 38} 86Z`)}`}
      fillRule="evenodd"
      className="fill-weiss"
    />
    <path d={reihe(12, (i) => `M${4 + i * 16} 22c0-9 5-9 8-16c3 7 8 7 8 16Z`)} className="fill-gruen-950" />
    <path
      d={reihe(4, (i) => {
        const x = 43 + i * 38;
        return `M${x - 18} 86C${x - 18} 62 ${x - 9} 56 ${x} 45M${x + 18} 86C${x + 18} 62 ${x + 9} 56 ${x} 45`;
      })}
      fill="none"
      strokeWidth="9"
      strokeDasharray="8 8.3"
      className="stroke-koralle"
    />
    <path d={reihe(5, (i) => `M${17 + i * 38} 100h14v74h-14Z`)} className="fill-weiss" />
    <Schatten d={reihe(5, (i) => `M${25 + i * 38} 100h6v74h-6Z`)} />
    <path d={reihe(5, (i) => `M${12 + i * 38} 84h24l-5 16h-14ZM${13 + i * 38} 172h22v8h-22Z`)} className="fill-gold" />
    <Schatten d={reihe(5, (i) => `M${26 + i * 38} 84h10l-5 16h-6ZM${26 + i * 38} 172h9v8h-9Z`)} />
    <path d="M4 180H196V190H4Z" className="fill-weiss" />
    <path d="M0 190H200V200H0Z" className="fill-minze" />
    <Schatten d="M4 187H196V190H4Z" />
  </>
);

/** Kanzel für die Predigt: Treppe mit Geländer, Tor, oben der Platz mit flachem Dach */
export const kanzel = (
  <>
    <path d="M44 200V172L128 84H188V200Z" className="fill-gruen-800" />
    <path d="M72 190 134 118V190Z" className="fill-koralle stroke-gold" strokeWidth="4" strokeLinejoin="round" />
    <Stern x={117} y={168} r={13} f="fill-gold" />
    <path d={kiel(148, 134, 30, 66)} className="fill-gold" />
    <path d={kiel(152, 140, 22, 60)} className="fill-gruen-950" />
    <path d={reihe(8, (i) => `M${44 + i * 11} ${166 - i * 11.5}h15v6h-15Z`)} className="fill-gold" />
    <path d="M36 158V122L128 28V64Z" className="fill-gruen-950 stroke-gold" strokeWidth="4" strokeLinejoin="round" />
    <Linie
      d="M42 140 128 52M50 122V130M66 105V114M82 89V98M98 73V82M114 56V66M50 141V136M66 124V120M82 108V103M98 92V86"
      f="stroke-gold"
      b={2.4}
    />
    <path d="M18 200V88H44V200Z" className="fill-gold" />
    <path d={kiel(23, 98, 16, 102)} className="fill-gruen-950" />
    <path d="M12 80H50V90H12Z" className="fill-gruen-950" />
    <path d={reihe(4, (i) => `M${13 + i * 9} 80l4.5-9 4.5 9Z`)} className="fill-gold" />
    <path d="M128 84V32H134V84ZM182 84V32H188V84Z" className="fill-gold" />
    <path d="M134 58H182V84H134Z" className="fill-koralle" />
    <Linie d="M134 58H182M146 62V80M158 62V80M170 62V80" f="stroke-gold" b={3} />
    <path d="M120 32V20H196V32Z" className="fill-gruen-950" />
    <path d={reihe(8, (i) => `M${120 + i * 9.5} 20l4.75-9 4.75 9Z`)} className="fill-gold" />
    <Schatten d="M176 32H196V20H176ZM174 90H188V200H174ZM34 90H44V200H34Z" />
  </>
);

/** Gebetsteppich, halb ausgerollt, mit gestufter Nische */
export const teppich = (
  <>
    <Linie d={reihe(14, (i) => `M${46 + i * 8.3} 14V4`)} f="stroke-lampe" b={3.5} />
    <path d="M40 12H160V170H40Z" className="fill-koralle" />
    <path d="M47 19H153V170H47Z" className="fill-none stroke-gold" strokeWidth="3" />
    <Linie d={`M47 28${reihe(8, () => 'l6.6 6 6.6-6')}`} f="stroke-lampe" b={2} />
    <path
      d="M58 170V84H66V72H74V60H82V50H91V41H109V50H118V60H126V72H134V84H142V170Z"
      className="fill-gruen-950 stroke-gold"
      strokeWidth="3"
    />
    <Linie d="M100 42V78" f="stroke-gold" b={2} />
    <path d="M93 77H107L104 85C112 89 113 98 107 103H93C87 98 88 89 96 85Z" className="fill-lampe" />
    <Stern x={100} y={134} r={19} f="fill-salbei" />
    <Stern x={100} y={134} r={9} f="fill-gold" />
    <Schatten d="M40 150H160V170H40ZM150 12H160V170H150Z" />
    <path d="M34 160H158A20 20 0 0 1 158 200H34A20 20 0 0 1 34 160Z" className="fill-koralle" />
    <Glanz d="M34 165H156V171H34Z" />
    <Schatten d="M20 184H158V200H34C26 200 20 193 20 184Z" />
    <Linie d="M46 160V200M56 160V200M136 160V200" f="stroke-gold" b={3} />
    <circle cx="158" cy="180" r="20" className="fill-gold" />
    <Linie d="M158 192A12 12 0 1 1 170 180C170 187 162 189 158 186C152 182 156 173 162 176" f="stroke-koralle" b={3.5} />
  </>
);

/** Gebetskette am Messinghaken: 33 Perlen, zwei Teiler, Quaste */
export const gebetskette = (
  <>
    <path d="M82 0H118V14H82Z" className="fill-gold" />
    <Linie d="M100 14V26C100 36 112 36 112 27" f="stroke-gold" b={5} />
    {/* Perlen: Punkte auf einem Weg (`pathLength` = Zahl der Perlen) */}
    <g fill="none" strokeLinecap="round">
      <path
        d="M106 34C150 44 164 84 156 112C148 138 122 148 100 148C78 148 52 138 44 112C36 84 50 44 94 34"
        pathLength="32"
        strokeWidth="2"
        className="stroke-gold-tief"
      />
      <path
        d="M106 34C150 44 164 84 156 112C148 138 122 148 100 148C78 148 52 138 44 112C36 84 50 44 94 34"
        pathLength="32"
        strokeDasharray="0 1"
        strokeWidth="13"
        className="stroke-koralle"
      />
      <path
        d="M105 33C149 43 163 83 155 111C147 137 121 147 99 147C77 147 51 137 43 111C35 83 49 43 93 33"
        pathLength="32"
        strokeDasharray="0 1"
        strokeWidth="4.5"
        className="stroke-lampe"
      />
    </g>
    <circle cx="159" cy="94" r="8" className="fill-gold" />
    <circle cx="41" cy="94" r="8" className="fill-gold" />
    <path d="M93 150C93 142 107 142 107 150L104 168H96Z" className="fill-gold" />
    <path d="M94 168H106L112 200H88Z" className="fill-gruen-950" />
    <Linie d="M95 172 92 198M100 172V198M105 172 108 198" f="stroke-gold" b={2} />
  </>
);

/** Wandbrunnen für die Waschung */
export const brunnen = (
  <>
    <path d="M26 34H174V200H26Z" className="fill-weiss" />
    <path d="M18 24H182V38H18Z" className="fill-gold" />
    <path d={reihe(9, (i) => `M${19 + i * 18} 24c0-8 6-8 9-16c3 8 9 8 9 16Z`)} className="fill-gruen-950" />
    <path d={kiel(40, 44, 120, 114)} className="fill-gold" />
    <path d={kiel(47, 53, 106, 105)} className="fill-zypresse" />
    <Linie d={`M47 122${reihe(5, () => 'l10.6 12 10.6-12')}M47 146${reihe(5, () => 'l10.6-12 10.6 12')}`} f="stroke-salbei" b={3} />
    <Schatten d="M136 73 153 100V158H136Z" />
    <Stern x={100} y={80} r={19} f="fill-weiss" />
    <Stern x={100} y={80} r={10} f="fill-koralle" />
    <path d="M106 134H121V160H106Z" className="fill-tuerkis-hell" />
    <Linie d="M112 136V160" f="stroke-weiss" b={3} />
    <path d="M76 116H92V110H84V103H106V110H98V116C116 116 124 124 124 138H103C103 133 101 131 97 131H76Z" className="fill-gold" />
    <Schatten d="M76 125H100C108 125 112 130 113 138H103C103 133 101 131 97 131H76Z" />
    <path d="M18 154H182L172 194H28Z" className="fill-minze" />
    <path d="M18 154H182L180 162H20Z" className="fill-weiss" />
    <path d="M30 157H170L168 162H32Z" className="fill-gruen-950" />
    <path d="M94 159H134V162H94Z" className="fill-tuerkis-hell" />
    <Schatten d="M20 162H180L179 166H21ZM150 166H179L172 194H146ZM162 38H174V154H162Z" />
    <path d={reihe(5, (i) => `M${46 + i * 22} 180l10-9 10 9-10 9Z`)} className="fill-zypresse" />
    <path d="M36 144H70C70 156 62 161 53 161S36 156 36 144Z" className="fill-gold" />
    <Schatten d="M58 144H70C70 156 62 161 53 161C58 156 60 150 58 144Z" />
  </>
);

/** Offenes Tor, dahinter Licht */
export const tuer = (
  <>
    <path d="M26 188V14H174V188Z" className="fill-weiss" />
    <path d="M20 8H180V20H20Z" className="fill-gold" />
    <path d={bogenlinie(40, 28, 120, 160)} fill="none" strokeWidth="14" strokeDasharray="16 16" className="stroke-koralle" />
    <path d={kiel(46, 38, 108, 150)} className="fill-lampe" />
    <Linie d="M100 40V74" f="stroke-gold" b={2} />
    <path d="M92 74H108L105 82C113 86 114 96 107 100H93C86 96 87 86 95 82Z" className="fill-weiss stroke-gold" strokeWidth="2.5" />
    <path d="M82 150H118L128 188H72Z" className="fill-gold" />
    <path d="M112 49.5C115 50.7 119 52 122.7 53.4C140 60 154 71 154 89V188H112Z" className="fill-gruen-800" />
    <path d="M122 78H146V116H122ZM122 126H146V178H122Z" className="fill-zypresse stroke-gold" strokeWidth="3" />
    <Stern x={134} y={97} r={9} f="fill-gold" />
    <Stern x={134} y={152} r={9} f="fill-gold" />
    <path d="M46 89C46 74 56 64 70 56L76 72V178L46 188Z" className="fill-gruen-950" />
    <path d="M53 92 69 84V120L53 124ZM53 134 69 130V172L53 178Z" className="fill-none stroke-gold" strokeWidth="2.5" />
    <circle cx="117" cy="122" r="4" className="fill-gold" />
    <Schatten d="M148 82 154 90V188H148ZM162 20H174V188H162Z" />
    <path d="M14 188H186V200H14Z" className="fill-minze" />
    <path d="M76 188H112L104 200H44Z" className="fill-lampe" />
  </>
);

/** Laterne mit Glas in Facetten */
export const laterne = (
  <>
    <Schein x={100} y={110} r={86} />
    <circle cx="100" cy="17" r="12" className="fill-none stroke-gold" strokeWidth="6" />
    <path d="M90 28H110V40H90Z" className="fill-gold" />
    <path d="M100 36 152 78H48Z" className="fill-gruen-800" />
    <path d="M100 36 152 78H124Z" className="fill-gruen-950" />
    <path d="M54 88H146L154 172H46Z" className="fill-gold" />
    <path d="M80 88H120L124 172H76Z" className="fill-lampe" />
    <Glanz d="M58 92H66L62 168H52Z" />
    <Schatten d="M120 88H146L154 172H124Z" />
    <Stern x={100} y={130} r={20} f="fill-koralle" />
    <Stern x={100} y={130} r={10} f="fill-lampe" />
    <path d="M66 118 72 130 65 142 58 130ZM134 118 142 130 135 142 128 130Z" className="fill-koralle" />
    <Linie d="M54 86 46 174M80 86 76 174M120 86 124 174M146 86 154 174" f="stroke-gruen-950" b={5} />
    <path d="M42 76H158V88H42ZM36 172H164V184H36Z" className="fill-gold" />
    <path d="M44 184H156L166 200H34Z" className="fill-gruen-950" />
    <Schatten d="M124 76H158V88H124ZM126 172H164V184H126Z" />
  </>
);
