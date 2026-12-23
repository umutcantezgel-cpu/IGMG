import type { CSSProperties, ReactNode } from 'react';
import '@/app/gestaltung/mediathek.css';

type Medienart = 'bild' | 'blatt' | 'ton';

export const medienart = (typ: string): Medienart => (typ.startsWith('image/') ? 'bild' : typ.startsWith('audio/') ? 'ton' : 'blatt');

/** Kurzname der Dateiart, wie ihn Ehrenamtliche kennen: JPEG, PNG, PDF … */
export const dateiart = (typ: string) =>
  ({ 'image/jpeg': 'JPEG', 'application/pdf': 'PDF', 'audio/mpeg': 'MP3' })[typ] ?? (typ.split('/')[1] ?? typ).toUpperCase();

export const dateigroesse = (bytes: number) =>
  bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000)).toLocaleString('de-DE')} kB`
    : `${(bytes / 1_000_000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB`;

/** Seitenverhältnis in der Wand: das echte, nur sehr schmale und sehr breite Bilder bekommen einen ruhigen Rand. */
export const verhaeltnis = (breite?: number | null, hoehe?: number | null) =>
  breite && hoehe ? Number(Math.min(2.2, Math.max(0.72, breite / hoehe)).toFixed(3)) : 0.75;

const TONSPUR = [30, 55, 42, 78, 100, 64, 88, 46, 70, 34, 58, 26];

/** Fläche einer Kachel: das Bild ganz (nichts abgeschnitten), ein Blatt für Dokumente, eine Tonspur für Ton. */
export function Medienbild({
  typ,
  url,
  alt = '',
  breite,
  hoehe,
  onError,
}: {
  typ: string;
  url?: string;
  alt?: string;
  breite?: number | null;
  hoehe?: number | null;
  onError?: () => void;
}) {
  const art = url ? medienart(typ) : typ.startsWith('audio/') ? 'ton' : 'blatt';
  return (
    <span className="medienbild" data-sorte={art}>
      {art === 'bild' ? (
        // Verwaltung: einfache Vorschau ohne Bildoptimierung (Datei ist bereits verkleinert)
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} width={breite ?? undefined} height={hoehe ?? undefined} loading="lazy" onError={onError} />
      ) : art === 'ton' ? (
        <span aria-hidden className="tonbild">
          {TONSPUR.map((h, i) => (
            <span key={i} style={{ '--h': h } as CSSProperties} />
          ))}
        </span>
      ) : (
        <span aria-hidden className="blattbild">
          {dateiart(typ)}
        </span>
      )}
    </span>
  );
}

/** Wand der Mediathek; `klein` für die Auswahl im Dialog. */
export function Medienwand({ klein = false, children }: { klein?: boolean; children: ReactNode }) {
  return (
    <ul className="medienwand" data-klein={klein || undefined}>
      {children}
    </ul>
  );
}

/** Platz in der Wand: so breit, wie das Bild es braucht. */
export function Medienplatz({ breite, hoehe, children }: { breite?: number | null; hoehe?: number | null; children: ReactNode }) {
  return <li style={{ '--v': verhaeltnis(breite, hoehe) } as CSSProperties}>{children}</li>;
}
