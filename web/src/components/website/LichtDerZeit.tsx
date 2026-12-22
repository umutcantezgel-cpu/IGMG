import { lichtSkript } from '@/lib/gebetszeiten/licht';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';

/** Tage im Skript: die Seite wird mindestens täglich erneuert, der Rest ist Reserve */
const TAGE = 10;

/** Setzt das Licht der laufenden Gebetszeit (`data-licht` am <html>) vor dem ersten Zeichnen, siehe `lichtSkript`. */
export async function LichtDerZeit() {
  const { tage, referenz } = await ladeGebetszeitenFenster();
  const ab = Math.max(
    0,
    tage.findIndex((t) => t.datum >= referenz),
  );
  if (tage.length === 0) return null;
  return <script dangerouslySetInnerHTML={{ __html: lichtSkript(tage.slice(ab, ab + TAGE)) }} />;
}
