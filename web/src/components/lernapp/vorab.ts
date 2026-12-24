import { type ComponentType, lazy } from 'react';

/**
 * Baustein als eigener Chunk, den `hole` vorab lädt: Ist er da, antwortet `lazy()` im selben Zug wie bei den Übungstypen
 * (`fuerLazy` in `aufgaben/lader.ts`), sonst stünde für ein Bild nichts da. Kommt er nicht (ohne Netz), steht `ersatz`.
 */
export function vorab<P extends object>(lade: () => Promise<{ default: ComponentType<P> }>, ersatz: ComponentType<P>) {
  let da: { default: ComponentType<P> } | undefined;
  const holen = () => lade().then((m) => (da = m));
  return {
    hole: () => void holen().catch(() => undefined),
    Baustein: lazy(
      () =>
        (da ? { then: (fertig: (m: typeof da) => void) => fertig(da) } : holen().catch(() => ({ default: ersatz }))) as Promise<{
          default: ComponentType<P>;
        }>,
    ),
  };
}
