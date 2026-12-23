import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { MedienBild } from '@/components/website/MedienBild';
import { Dingbild } from '@/components/website/ornament/Dinge';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { dingFuerTermin } from './bildwahl';

/**
 * Bildfläche eines Termins: das Foto, sonst die Zeichnung zu Stichwort oder Rubrik vor der Wand seiner Organisation, sonst seine
 * Fliese. In der Zeile und beim nächsten Termin dieselbe. Dekorativ, Server-Komponente.
 */
export function TerminBild({
  v,
  sprache,
  sizes,
  className,
}: {
  v: VeranstaltungsDaten;
  sprache: Sprache;
  sizes: string;
  className?: string;
}) {
  if (v.bild) return <MedienBild bild={v.bild} sprache={sprache} sizes={sizes} className={className} morph="bild" />;
  const ding = dingFuerTermin({ titel: v.titel.de, kategorie: v.kategorie });
  if (ding) return <Dingbild name={ding} org={v.organisation} morph="bild" className={className} />;
  return (
    <Bildplatzhalter
      beschriftung={v.titel.de}
      kennung={v.slug}
      ton={v.organisation === 'at' ? 'gruen' : (v.organisation ?? 'bunt')}
      morph="bild"
      className={className}
    />
  );
}
