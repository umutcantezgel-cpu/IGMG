import '@/app/gestaltung/formular.css';
import type { CSSProperties, ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';

/**
 * Die Schultasche der Voranmeldung (Welle 17, ADR 0055): Sie packt sich, während das Formular wächst. Mit jedem fertigen Schritt
 * fällt ein Ding hinein, „Zurück“ hebt es wieder heraus, nach dem Absenden gleitet das Angabenblatt hinein und der Deckel klappt zu. Ohne eigenes JavaScript:
 * `FormWizard` trägt `data-schritt`, `gestaltung/formular.css` macht daraus `--schritt`, jedes Ding kennt sein `--ab`.
 * Reiner Schmuck; den Stand sagt der Schritt-Anzeiger. Zeichenfläche 280 × 246, ein Ding ragt oben heraus.
 */
type Schulding = 'lineal' | 'heft' | 'stift' | 'dose';

/** Zeichnungen an ihrem Platz in der Tasche; was unter der Vorderwand liegt, verdeckt sie. */
const DINGE: Record<Schulding, ReactNode> = {
  lineal: (
    <g transform="rotate(-8 84 80)">
      <rect x="68" y="6" width="30" height="124" rx="2" className="fill-gold" />
      <path d="M68 20H82M68 33H77M68 46H82M68 59H77M68 72H82M68 85H77" strokeWidth="3" className="stroke-tinte" />
    </g>
  ),
  heft: (
    <g transform="rotate(4 140 80)">
      <rect x="106" y="20" width="70" height="110" rx="5" className="fill-salbei" />
      <path d="M106 25A5 5 0 0 1 111 20H117V130H106Z" className="fill-zypresse" />
      <rect x="126" y="34" width="40" height="24" rx="3" className="fill-(--tag-papier)" />
      <path d="M132 42H160M132 50H150" strokeWidth="3" strokeLinecap="round" className="stroke-salbei" />
    </g>
  ),
  stift: (
    <g transform="rotate(13 210 80)">
      <path d="M201 34L210 12L219 34Z" className="fill-lampe" />
      <path d="M206.5 21L210 12L213.5 21Z" className="fill-tinte" />
      <path d="M201 34H219V130H201Z" className="fill-koralle" />
      <path d="M207 34H213V130H207Z" className="fill-(--tag-papier)/30" />
    </g>
  ),
  dose: (
    <g transform="rotate(-3 186 90)">
      <rect x="152" y="66" width="62" height="64" rx="9" className="fill-minze" />
      <path d="M152 75A9 9 0 0 1 161 66H205A9 9 0 0 1 214 75V84H152Z" className="fill-(--tag-papier)" />
      <rect x="175" y="78" width="16" height="16" rx="3" className="fill-gold" />
    </g>
  ),
};

/** Nach welchem Schritt welches Ding darin liegt; ohne Beitrag (vier Schritte) kommen Heft und Lineal zusammen. */
const AB: Record<4 | 6, Partial<Record<Schulding, number>>> = {
  6: { heft: 2, stift: 3, lineal: 4, dose: 5 },
  4: { heft: 2, lineal: 2, stift: 3 },
};
const REIHE: Schulding[] = ['lineal', 'heft', 'stift', 'dose'];
const ab = (n: number) => ({ '--ab': n }) as CSSProperties;

export function Schultasche({
  schritte,
  name,
  zweite = false,
  zu = false,
}: {
  schritte: 4 | 6;
  /** Vorname aus Schritt 1, steht auf dem Schild */
  name?: string;
  /** Tasche des Geschwisterkinds: andere Farbe, damit man sieht, dass eine neue gepackt wird */
  zweite?: boolean;
  zu?: boolean;
}) {
  const schild = (name ?? '').trim();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 246"
      data-taglicht=""
      data-tasche={zu ? 'zu' : 'offen'}
      className="block h-auto w-full overflow-visible"
    >
      <path d="M50 96H230V228C230 236 224 242 216 242H64C56 242 50 236 50 228Z" className="packliste-schatten fill-tinte/30" />
      {/* Deckel, aufgeklappt: innen dunkles Futter mit goldener Naht */}
      <g className="tasche-deckel-auf">
        <path d="M44 72C44 84 54 94 66 94H214C226 94 236 84 236 72V32C200 8 80 8 44 32Z" className="fill-gruen-700" />
        <path d="M53 72C53 80 59 86 66 86H214C221 86 227 80 227 72V37C194 18 86 18 53 37Z" className="fill-gruen-950" />
        <path d="M61 44C98 28 182 28 219 44" fill="none" strokeWidth="3" strokeDasharray="7 6" className="stroke-gold" />
      </g>
      <path d="M48 88H232V124H48Z" className="fill-gruen-950" />
      {REIHE.map((ding) =>
        AB[schritte][ding] ? (
          <g key={ding} className="tasche-ding" style={ab(AB[schritte][ding])}>
            {DINGE[ding]}
          </g>
        ) : null,
      )}
      {/* Das ausgefüllte Blatt: gleitet nach dem Absenden zu den Sachen, danach verdecken es Vorderwand und Deckel */}
      {zu ? (
        <g className="tasche-blatt">
          <rect x="84" y="96" width="106" height="136" rx="2" className="fill-weiss" />
          <path d="M98 112H142" strokeWidth="6" className="stroke-tinte" />
          <path d="M98 132H176M98 148H176M98 164H160M98 180H176M98 196H150" strokeWidth="3" className="stroke-salbei" />
        </g>
      ) : null}
      {/* Vorderwand mit Saum, Verschluss und Rahmen für das Schild */}
      <path
        d="M44 102C76 112 204 112 236 102V214C236 226 226 236 214 236H66C54 236 44 226 44 214Z"
        className={zweite ? 'fill-salbei' : 'fill-koralle'}
      />
      <path d="M44 102C76 112 204 112 236 102V112C204 122 76 122 44 112Z" className="fill-gruen-700" />
      <circle cx="140" cy="160" r="10" strokeWidth="5" className="fill-gruen-950 stroke-gold" />
      <rect x="78" y="190" width="124" height="36" rx="8" className="fill-tinte/25" />
      <g className="tasche-ding tasche-schild" style={ab(1)}>
        <rect x="82" y="193" width="116" height="30" rx="4" className="fill-(--tag-papier)" />
        {schild ? (
          <text
            x="140"
            y="208.5"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={Math.min(20, 170 / Math.min(schild.length, 18))}
            fontWeight="700"
            className="fill-tinte font-display"
          >
            {schild.length > 18 ? `${schild.slice(0, 17)}…` : schild}
          </text>
        ) : (
          <path d="M94 204H168M94 213H142" strokeWidth="4" strokeLinecap="round" className="stroke-salbei" />
        )}
      </g>
      <rect x="78" y="190" width="124" height="36" rx="8" fill="none" strokeWidth="4" className="stroke-gold" />
      {/* Deckel, geschlossen */}
      <g className="tasche-deckel-zu">
        <path d="M44 106C44 94 54 84 66 84H214C226 84 236 94 236 106V146C200 168 80 168 44 146Z" className="fill-gruen-700" />
        <path d="M54 140C96 158 184 158 226 140" fill="none" strokeWidth="3" strokeDasharray="7 6" className="stroke-gold" />
        <path d={stern(8, 26, 19)} transform="translate(140 158)" strokeWidth="5" className="fill-gold stroke-papier" />
        <path d={stern(8, 11, 8)} transform="translate(140 158)" className="fill-gruen-950" />
      </g>
    </svg>
  );
}

/** Kopf der Seite: dieselben Dinge liegen noch bereit. Was in der Tasche ist, fehlt hier (`--ab`). */
export function Schulsachen({ schritte }: { schritte: 4 | 6 }) {
  const lage: [Schulding, string][] = [
    ['lineal', 'translate(-52 110) rotate(-4 84 80)'],
    ['heft', 'translate(-14 110) rotate(4 140 130)'],
    ['stift', 'translate(24 110) rotate(4 210 130)'],
    ['dose', 'translate(-92 110)'],
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 280 240" data-taglicht="" className="block h-auto w-full overflow-visible">
      {lage.map(([ding, transform]) =>
        AB[schritte][ding] ? (
          <g key={ding} className="tasche-bereit" style={ab(AB[schritte][ding])}>
            <g transform={transform}>{DINGE[ding]}</g>
          </g>
        ) : null,
      )}
    </svg>
  );
}
