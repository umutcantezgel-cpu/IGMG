import { STATIONEN, type Station } from './stationen';

/**
 * Ein Ding aus dem gezeichneten Raum, allein und in Farbe. Zeigt die Zeichnung selbst (`Raumbild`, `id="raum-…"`), keine zweite: Was
 * dort geändert wird, ändert sich hier mit. Nur auf Seiten, auf denen der Raum steht.
 */
export function Dingbild({ id, className }: { id: Station; className?: string }) {
  return (
    <svg aria-hidden viewBox={STATIONEN.find((s) => s.id === id)?.bild.join(' ')} className={className}>
      <use href={`#raum-${id}`} />
    </svg>
  );
}
