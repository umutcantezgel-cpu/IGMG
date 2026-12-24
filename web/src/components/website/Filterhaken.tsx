import { Check } from 'lucide-react';
import { klassen } from '@/lib/klassen';

/** Häkchen des gewählten Filters. Sein Platz ist immer frei: So wird kein Knopf breiter, und die Nachbarn bleiben stehen. */
export function Filterhaken({ an }: { an: boolean }) {
  return (
    <Check
      aria-hidden
      className={klassen(
        'absolute start-2 size-4 transition-[opacity,scale] duration-(--dauer-rueckmeldung) motion-reduce:transition-none',
        an ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
      )}
    />
  );
}
