import '@/app/gestaltung/jahresblick.css';
import type { CSSProperties, ReactNode } from 'react';
import type { WandTag } from '@/lib/kalender/jahreswand';
import { STERN, WandStern } from './Jahreswand';

const tagZahl = (datum: string) => Number(datum.slice(8));

/** Aus der Nähe: feine Linien und die Tageszahl auf der Glasur. Beides verblasst, wenn der Stern so klein wird wie die anderen */
function Naehe({ datum }: { datum: string }) {
  return (
    <span className="jahresblick-naehe">
      <svg viewBox="0 0 100 100" className="fill-none stroke-(--linie)">
        <polygon points={STERN} transform="translate(50 50) scale(0.86)" strokeWidth="0.9" />
        <polygon points={STERN} transform="translate(50 50) scale(0.8)" strokeWidth="0.4" />
        <polygon points={STERN} transform="translate(50 50) scale(0.54) rotate(22.5)" strokeWidth="1" />
        {[0, 90, 180, 270].map((w) => (
          <g key={w} transform={`rotate(${w} 50 50)`} className="stroke-minze">
            <polygon points={STERN} transform="translate(0 0) scale(0.2)" strokeWidth="2.5" />
            <polygon points={STERN} transform="translate(0 0) scale(0.09)" className="fill-gold stroke-none" />
          </g>
        ))}
      </svg>
      <span className="jahresblick-zahl">{tagZahl(datum)}</span>
    </span>
  );
}

/**
 * Der Stern von heute, groß im Kopf von „Unser Jahr“ (Welle 19, B7): ein Verweis auf sein Feld in der Wand. Wo der Browser
 * Bewegung am Rollweg kann, steht an dieser Stelle der fliegende Stern (`SternImFlug`), sonst dieses ruhige Bild.
 */
export function Tagesstern({ tag, ziel, name }: { tag: WandTag; /** `id` des Felds in der Wand */ ziel: string; name: string }) {
  return (
    <a href={`#${ziel}`} className="jahresblick-ort" aria-label={`${tagZahl(tag.datum)} – ${name}`}>
      <span aria-hidden className="jahresblick-ruhe" data-art={tag.art}>
        <WandStern art={tag.art} className="size-full" />
        <Naehe datum={tag.datum} />
      </span>
    </a>
  );
}

/**
 * Inhalt des heutigen Felds in der Wand. Am Ziel ist der Stern genau so groß wie sein Feld; der Weg dorthin rechnet rückwärts
 * vom Feld zum Kopf der Seite (jahresblick.css). Unterwegs steht die Woche um ihn herum, im selben Maßstab, sodass sie am Ende
 * auf ihrer Spalte liegt. Ohne Bewegung und im Druck bleibt genau das Feld, das die Wand sonst auch zeigt.
 */
export function SternImFlug({
  tag,
  woche,
  wochentage,
  children,
}: {
  tag: WandTag;
  /** Die Tage dieser Woche, soweit sie in dieses Jahr fallen */
  woche: readonly WandTag[];
  /** Kurze Namen, Montag zuerst */
  wochentage: readonly string[];
  children: ReactNode;
}) {
  return (
    <>
      <div aria-hidden className="jahresblick-leer">
        <WandStern art="roh" className="size-full" />
      </div>
      <div aria-hidden className="jahresblick-flug">
        <div className="jahresblick-woche">
          {woche.map((t) => (
            <div
              key={t.datum}
              className="jahresblick-tag"
              data-art={t.vergangen ? t.art : 'roh'}
              data-heute={t === tag ? '' : undefined}
              style={{ gridRow: t.reihe + 1, '--i': t.reihe } as CSSProperties}
            >
              <WandStern art={t.vergangen ? t.art : 'roh'} className="size-full" />
              <span className="jahresblick-zahl">{tagZahl(t.datum)}</span>
              <span className="jahresblick-name">{wochentage[t.reihe]}</span>
            </div>
          ))}
        </div>
        <div className="jahresblick-stern" data-art={tag.art}>
          <WandStern art={tag.art} className="size-full" />
          <Naehe datum={tag.datum} />
        </div>
      </div>
      {children}
    </>
  );
}
