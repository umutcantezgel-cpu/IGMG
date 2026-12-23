import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { Dingbild } from '@/components/website/ornament/Dinge';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { dingFuerNachricht } from './bildwahl';

/**
 * Bildfläche eines Beitrags ohne Foto: die Zeichnung zu Stichwort oder Rubrik (`bildwahl.ts`), sonst seine Fliese. In Liste, Aufmacher
 * und Beitrag dieselbe, damit das Bild beim Öffnen mitwandert. Dekorativ, Server-Komponente.
 */
export function NachrichtBild({
  n,
  beschriftung,
  morph,
  kopf,
  className,
}: {
  n: Pick<NachrichtDaten, 'slug' | 'titel' | 'kategorie'>;
  /** Welches Foto hierher gehört (siehe `Bildplatzhalter`) */
  beschriftung: string;
  morph?: string;
  /** Aufmacher und Seitenkopf, wo ein Titelfeld den unteren Rand überdeckt */
  kopf?: boolean;
  className?: string;
}) {
  const ding = dingFuerNachricht({ titel: n.titel.de, kategorie: n.kategorie });
  if (ding) return <Dingbild name={ding} morph={morph} kopf={kopf} className={className} />;
  return <Bildplatzhalter morph={morph} beschriftung={beschriftung} kennung={n.slug} className={className} />;
}
