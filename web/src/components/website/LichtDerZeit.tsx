import { lichtSkript } from '@/lib/gebetszeiten/licht';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';

/** Tage im Skript: die Seite wird mindestens täglich erneuert, der Rest ist Reserve */
const TAGE = 10;

/**
 * Setzt das Licht der laufenden Gebetszeit (`data-licht` am <html>) vor dem ersten Zeichnen, siehe `lichtSkript`. Bereiche
 * hinter der Anmeldung haben eine Nonce-CSP: Sie übergeben `nonce` (Kopfzeile `x-nonce` aus dem Proxy).
 */
export async function LichtDerZeit({ nonce }: { nonce?: string } = {}) {
  const { tage, referenz } = await ladeGebetszeitenFenster();
  const ab = Math.max(
    0,
    tage.findIndex((t) => t.datum >= referenz),
  );
  if (tage.length === 0) return null;
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: lichtSkript(tage.slice(ab, ab + TAGE)) }} />;
}
