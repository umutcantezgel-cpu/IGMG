/**
 * Bildschirm wach halten (Welle 24): Der Koran liegt aufgeschlagen auf dem Teppich oder die Moschee-Anzeige hängt an der Wand –
 * das Gerät soll nicht nach dreißig Sekunden dunkel werden. Der Browser gibt die Sperre her oder nicht; hier wird nichts
 * erzwungen. Verlässt man die Seite, nimmt der Browser sie von selbst zurück, beim Wiederkommen wird sie neu erbeten.
 */
type Waechter = { lasseLos: () => void };

/** Nur zeigen, was geht: ohne diese Fähigkeit steht kein Schalter da. */
export function kannWachHalten(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator && typeof navigator.wakeLock?.request === 'function';
}

/**
 * Hält den Bildschirm wach, bis `lasseLos()` gerufen wird. `beiStand` meldet, ob die Sperre gerade wirklich gilt (false etwa im
 * Stromsparmodus) – für eine ehrliche Zeile statt einer Behauptung.
 */
export function halteWach(beiStand?: (gilt: boolean) => void): Waechter {
  let vorbei = false;
  let sperre: WakeLockSentinel | null = null;

  const erbitte = async () => {
    if (vorbei || sperre || document.visibilityState !== 'visible') return;
    try {
      const neu = await navigator.wakeLock.request('screen');
      if (vorbei) {
        void neu.release();
        return;
      }
      sperre = neu;
      neu.addEventListener('release', () => {
        if (sperre === neu) sperre = null;
        if (!vorbei) beiStand?.(false);
      });
      beiStand?.(true);
    } catch {
      beiStand?.(false);
    }
  };
  const beiSicht = () => void erbitte();

  if (kannWachHalten()) {
    document.addEventListener('visibilitychange', beiSicht);
    void erbitte();
  } else beiStand?.(false);

  return {
    lasseLos() {
      if (vorbei) return;
      vorbei = true;
      document.removeEventListener('visibilitychange', beiSicht);
      void sperre?.release().catch(() => undefined);
      sperre = null;
    },
  };
}
