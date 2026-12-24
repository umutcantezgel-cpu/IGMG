import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { MedienBild } from '@/components/website/MedienBild';
import { Dingbild } from '@/components/website/ornament/Dinge';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { dingFuerTermin } from './bildwahl';

/**
 * Bildfläche eines Termins: das Foto, sonst die Zeichnung zu Stichwort oder Rubrik vor der Wand seiner Organisation, sonst seine
 * Fliese. In der Zeile und beim nächsten Termin dieselbe. Dekorativ, Server-Komponente. `fliegt`: Beim Antippen wandert das Bild auf die
 * Karte; in den Zeilen fliegt das Feld mit der Uhrzeit, dort bleibt es liegen (eine Sache bewegt sich, nicht zwei).
 */
export function TerminBild({
  v,
  sprache,
  sizes,
  className,
  fliegt = false,
}: {
  v: VeranstaltungsDaten;
  sprache: Sprache;
  sizes: string;
  className?: string;
  fliegt?: boolean;
}) {
  const morph = fliegt ? 'bild' : undefined;
  if (v.bild) return <MedienBild bild={v.bild} sprache={sprache} sizes={sizes} className={className} morph={morph} />;
  const ding = dingFuerTermin({ titel: v.titel.de, kategorie: v.kategorie });
  if (ding) return <Dingbild name={ding} org={v.organisation} morph={morph} className={className} />;
  return (
    <Bildplatzhalter
      beschriftung={v.titel.de}
      kennung={v.slug}
      ton={v.organisation === 'at' ? 'gruen' : (v.organisation ?? 'bunt')}
      morph={morph}
      className={className}
    />
  );
}
