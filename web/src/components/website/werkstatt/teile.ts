import type { Raster } from '@/lib/ornament/werkstatt';

/** Gemeinsames der Fliesenwerkstatt: Wand und Hintergrundbild, Ausmalbuch */
export type Wand = { raster: Raster; innen: number; farben: readonly number[] };

export const KNOPF =
  'inline-flex min-h-14 druck cursor-pointer items-center justify-center gap-2.5 rounded-pill border-2 border-tinte px-6 text-18 font-bold text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-tinte';

/** Glasuren als feste Farbwerte: Ein Bild außerhalb der Seite kennt unsere Variablen nicht. Am Wurzelelement gilt der Tag. */
export function aufgeloest(): (g: string) => string {
  const stil = getComputedStyle(document.documentElement);
  return (g) => stil.getPropertyValue(`--color-${g}`).trim();
}

/** Zeichnet ein SVG in ein Bild und gibt es als Datei zurück; alles im Gerät. */
export function alsPng(svg: string, b: number, h: number, name: string): Promise<File> {
  return new Promise((gut, schlecht) => {
    const bild = new Image();
    bild.onerror = () => schlecht(new Error('Bild'));
    bild.onload = () => {
      const leinwand = document.createElement('canvas');
      leinwand.width = b;
      leinwand.height = h;
      leinwand.getContext('2d')?.drawImage(bild, 0, 0, b, h);
      leinwand.toBlob((blob) => (blob ? gut(new File([blob], name, { type: 'image/png' })) : schlecht(new Error('Bild'))), 'image/png');
    };
    bild.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/**
 * Bild behalten: Auf Telefon und Tablet öffnet sich das Teilen-Feld des Geräts (dort steht „Bild sichern“), sonst lädt der
 * Browser die Datei herunter. `false`, wenn das Teilen-Feld ohne Wahl wieder zuging: Dann ist nichts gesichert.
 */
export async function behalte(datei: File): Promise<boolean> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei] });
      return true;
    } catch (fehler) {
      if (fehler instanceof DOMException && fehler.name === 'AbortError') return false;
    }
  }
  const adresse = URL.createObjectURL(datei);
  const a = document.createElement('a');
  a.href = adresse;
  a.download = datei.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(adresse), 10_000);
  return true;
}
