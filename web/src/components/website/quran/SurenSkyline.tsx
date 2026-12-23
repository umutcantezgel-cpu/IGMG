import type { CSSProperties } from 'react';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { SureKurz } from '@/server/queries/quran';

/** Anteil der Pfeilerhöhe: Wurzel der Verszahl, damit auch die kurzen Suren sichtbar bleiben. */
const anteil = (verse: number, laengste: number) => Math.sqrt(verse / laengste);

/**
 * Suren-Skyline (Musterkatalog Nr. 7): der Bestand als Kopfbild. Jede Sure ist ein Pfeiler, die Höhe folgt der Verszahl,
 * die Farbe dem Offenbarungsort; die Reihe läuft wie der gedruckte Koran von rechts nach links. Alles gerechnet aus den
 * vorhandenen Daten. Bild und Abkürzung für den Zeiger: Für Tastatur und Screenreader trägt das Suren-Register darunter
 * alle Wege, deshalb ist die Reihe hier verborgen (die Aussage steht als Satz im Seitenkopf). Am Telefon nur Bild.
 */
export function SurenSkyline({ suren, sprache }: { suren: SureKurz[]; sprache: Locale }) {
  const laengste = Math.max(...suren.map((s) => s.verseAnzahl));
  const muster = pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__s__' } }, sprache);
  return (
    <div className="pointer-events-none relative max-md:-mt-10 md:-mt-64">
      {/* Boden: deckt die Sternkante des Himmels ab, damit die Pfeiler in jedem Licht frei stehen */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-licht-1 from-45% to-transparent" />
      <div aria-hidden dir="rtl" className="skyline relative mx-auto max-w-(--container-inhalt) px-4 md:px-8">
        {suren.map((s, i) => (
          <a
            key={s.nr}
            href={muster.replace('__s__', String(s.nr))}
            tabIndex={-1}
            data-ort={s.ort}
            style={{ '--h': `${(anteil(s.verseAnzahl, laengste) * 100).toFixed(1)}%`, '--i': i } as CSSProperties}
          >
            <span dir="ltr">
              {s.nr} {s.umschrift}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

/** Dieselbe Zeichnung klein (Kopf der Leseseiten): wo im Koran steht dieser Abschnitt? Seine Pfeiler sind golden. */
export function SurenSkylineKlein({ suren, von, bis, className }: { suren: SureKurz[]; von: number; bis: number; className?: string }) {
  const laengste = Math.max(...suren.map((s) => s.verseAnzahl));
  const n = suren.length;
  const eigen = (s: SureKurz) => s.nr >= von && s.nr <= bis;
  const balken = (s: SureKurz) => {
    const h = Math.max(3, Math.round(anteil(s.verseAnzahl, laengste) * 40));
    return `M${(n - s.nr) * 10 + 1} 40v-${h}h8v${h}z`;
  };
  return (
    <svg viewBox={`0 0 ${n * 10} 40`} preserveAspectRatio="none" aria-hidden="true" className={className}>
      <path
        d={suren
          .filter((s) => !eigen(s))
          .map(balken)
          .join('')}
        fill="currentColor"
        fillOpacity={0.5}
      />
      {/* Eine Sure: ganzer Pfeiler, sonst wären kurze Suren nicht zu finden; mehrere: goldener Grund und ihre Pfeiler */}
      <path d={`M${(n - bis) * 10} 40v-40h${(bis - von + 1) * 10}v40z`} className="fill-gold" fillOpacity={von === bis ? 1 : 0.35} />
      {von === bis ? null : <path d={suren.filter(eigen).map(balken).join('')} className="fill-gold" />}
    </svg>
  );
}
