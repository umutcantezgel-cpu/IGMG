import { lichtSkript } from '@/lib/gebetszeiten/licht';
import { nachtSkript } from '@/lib/gestaltung/nachtskript';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';

/** Tage im Skript: die Seite wird mindestens täglich erneuert, der Rest ist Reserve */
const TAGE = 10;

/**
 * Setzt das Licht der laufenden Gebetszeit (`data-licht` am <html>) vor dem ersten Zeichnen, siehe `lichtSkript`, und danach
 * die Nachtfassung (`data-nacht`), falls jemand sie gewählt hat, siehe `nachtSkript` (ADR 0056). Bereiche hinter der
 * Anmeldung haben eine Nonce-CSP: Sie übergeben `nonce` (Kopfzeile `x-nonce` aus dem Proxy).
 */
export async function LichtDerZeit({ nonce }: { nonce?: string } = {}) {
  const { tage, referenz } = await ladeGebetszeitenFenster();
  const ab = Math.max(
    0,
    tage.findIndex((t) => t.datum >= referenz),
  );
  const licht = tage.length ? `${lichtSkript(tage.slice(ab, ab + TAGE))};` : '';
  return (
    <script id="licht-der-zeit" nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `${licht}${nachtSkript()}` }} />
  );
}
