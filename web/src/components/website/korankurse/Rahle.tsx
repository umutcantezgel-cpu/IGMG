import '@/app/gestaltung/kursraum.css';
import { stern } from '@/lib/ornament/stern';

/** Einband und Einlagen je Kurs, der Reihe nach */
const FARBEN = [
  { band: 'fill-koralle', einlage: 'fill-(--tag-papier)' },
  { band: 'fill-zypresse', einlage: 'fill-minze' },
  { band: 'fill-gruen-700', einlage: 'fill-(--tag-papier)' },
  { band: 'fill-salbei', einlage: 'fill-gold' },
] as const;
const HOLZ = 'color-mix(in oklab, var(--color-gold) 38%, var(--color-tinte))';
const HOLZ_HELL = 'color-mix(in oklab, var(--color-gold) 62%, var(--color-koralle))';

/** Ein Brett der Rahle: unten Fuß, oben gerundet, mit eingelegten Rauten (sedef kakma) */
function Brett({ gespiegelt, einlage }: { gespiegelt?: boolean; einlage: string }) {
  return (
    <g transform={gespiegelt ? 'matrix(-1 0 0 1 320 0)' : undefined}>
      <path
        d="M20 118C14 104 34 90 48 102L262 292C268 298 262 306 254 306H222C216 306 212 303 208 299Z"
        style={{ fill: gespiegelt ? HOLZ : HOLZ_HELL }}
      />
      {[0.1, 0.24, 0.38, 0.62, 0.76, 0.9].map((s) => (
        <path
          key={s}
          d="M0-9L9 0L0 9L-9 0Z"
          transform={`translate(${Math.round(42 + 190 * s)} ${Math.round(118 + 172 * s)})rotate(-4)`}
          className={einlage}
        />
      ))}
    </g>
  );
}

/**
 * Rahle mit aufgeschlagenem Buch (ADR 0055), aus der Sicht der Lernenden: zwei gekreuzte Bretter tragen den Koran, damit er nie auf
 * dem Boden liegt. Bei einem geschlossenen Kurs ist auch das Buch geschlossen. Die Seiten bleiben leer – hier steht kein Vers.
 */
export function Rahle({ nr, geschlossen = false, className }: { nr: number; geschlossen?: boolean; className?: string }) {
  const { band, einlage } = FARBEN[(nr - 1) % FARBEN.length]!;
  const zeile = (y: number) => `M54 ${y}C92 ${y - 12} 122 ${y - 4} 146 ${y + 14}`;
  return (
    <svg data-taglicht aria-hidden="true" viewBox="0 0 320 320" className={className}>
      <ellipse cx="160" cy="306" rx="150" ry="11" className="mektep-schatten fill-tinte/45" />
      <Brett gespiegelt einlage={einlage} />
      <Brett einlage={einlage} />
      {/* Stern auf der Kreuzung */}
      <path d={stern(8, 27, 20)} transform="translate(160 214)" className="fill-gold" />
      <path d={stern(8, 15, 11)} transform="translate(160 214)" style={{ fill: HOLZ }} />
      {geschlossen ? (
        <g>
          <path d="M94 24H222C230 24 234 28 234 36V176C234 182 230 186 224 186H94Z" className="fill-(--tag-papier)" />
          <path d="M94 24H222M96 178H232" className="stroke-linie" strokeWidth="3" />
          <path
            d="M86 16H214C222 16 226 20 226 28V170H94C88 170 86 174 86 178C86 182 90 184 94 184H226V190H94C84 190 78 184 78 176V24C78 19 81 16 86 16Z"
            className={band}
          />
          <rect x="98" y="32" width="112" height="122" rx="6" fill="none" strokeWidth="4" className="stroke-gold" />
          <path d={stern(8, 34, 25)} transform="translate(154 93)" className="fill-gold" />
          <path d={stern(8, 18, 13)} transform="translate(154 93)" className={band} />
        </g>
      ) : (
        <g>
          {/* Einband, Seitenstapel, zwei Seiten, goldener Rahmen */}
          <path
            d="M14 116L34 20C82 4 130 10 160 42C190 10 238 4 286 20L306 116C252 104 196 122 160 176C124 122 68 104 14 116Z"
            className={band}
          />
          <path d="M26 104L42 26C86 12 130 18 160 48V164C124 114 74 96 26 104Z" className="fill-weiss" />
          <path d="M294 104L278 26C234 12 190 18 160 48V164C196 114 246 96 294 104Z" className="fill-(--tag-papier)" />
          <path d="M160 48V164C152 152 143 142 133 134L138 32C146 36 154 41 160 48Z" className="fill-tinte/12" />
          <g fill="none" strokeWidth="3.5" strokeLinejoin="round" className="stroke-gold">
            <path d="M40 92L52 36C88 26 122 30 148 54V136C116 104 76 88 40 92Z" />
            <path d="M280 92L268 36C232 26 198 30 172 54V136C204 104 244 88 280 92Z" />
          </g>
          <g fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-tinte/20">
            <path d={zeile(52)} />
            <path d={zeile(66)} />
            <path d={zeile(80)} />
            <g transform="matrix(-1 0 0 1 320 0)">
              <path d={zeile(52)} />
              <path d={zeile(66)} />
              <path d={zeile(80)} />
            </g>
          </g>
          {/* Lesezeichen */}
          <path d="M156 44H164V196L160 188L156 196Z" className={nr % 2 ? 'fill-gruen-950' : 'fill-koralle'} />
        </g>
      )}
    </svg>
  );
}
