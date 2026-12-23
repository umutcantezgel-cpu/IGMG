import '@/app/gestaltung/anzeige.css';
import { FolienAnsicht, type FolienTexte } from '@/components/website/anzeige/FolienAnsicht';
import type { Folie } from '@/lib/anzeige/programm';
import { cn } from '@/lib/utils';

/**
 * Eine Folie genau so, wie sie auf dem Bildschirm im Foyer steht (Querformat, deutsche Fassung): dieselbe Ansicht in derselben
 * Bühne (`anzeige.css`), nur kleiner. Alle Maße hängen am Rahmen, darum stimmt jede Größe.
 */
export function Plakat({ folie, texte, className }: { folie: Folie; texte: FolienTexte; className?: string }) {
  return (
    <div className={cn('az-vorschau', className)}>
      <div className="az-buehne">
        <div className="az-lage" data-taglicht>
          <div className="az-innen">
            <FolienAnsicht folie={folie} sprache="de" texte={texte} />
          </div>
        </div>
      </div>
    </div>
  );
}
