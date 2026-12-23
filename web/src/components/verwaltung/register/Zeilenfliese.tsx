import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { cn } from '@/lib/utils';

/**
 * Bild einer Listenzeile am Telefon: dieselbe Fliese wie auf der Website, randlos über die Höhe der Zeile – untereinander
 * ergeben die Zeilen ein Fliesenband. Entwürfe, Vergangenes und der Papierkorb treten zurück (`blass`).
 */
export function Zeilenfliese({ kennung, ton, blass = false }: { kennung: string; ton?: FliesenTon; blass?: boolean }) {
  return (
    <Fliese kennung={kennung} ton={ton} ausschnitt={240} className={cn('absolute inset-0 size-full', blass && 'opacity-45 grayscale')} />
  );
}
