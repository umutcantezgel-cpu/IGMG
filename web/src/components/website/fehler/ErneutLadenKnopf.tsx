import { klassen } from '@/lib/klassen';
import { knopfBuehne } from './knopf';

/**
 * „Erneut versuchen“ auf der Offline-Seite: ein einfacher Verweis auf die Adresse, die gerade offen ist (leeres `href`). Er geht
 * auch, wenn kein Programm geladen ist. Text als Prop (K-12).
 */
export function ErneutLadenKnopf({ text }: { text: string }) {
  return (
    // eslint-disable-next-line jsx-a11y/anchor-is-valid -- leer heißt hier: dieselbe Adresse noch einmal
    <a href="" className={klassen(knopfBuehne, 'shrink-0')}>
      {text}
    </a>
  );
}
