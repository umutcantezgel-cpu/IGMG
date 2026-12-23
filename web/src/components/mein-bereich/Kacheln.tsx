import type { LucideIcon } from 'lucide-react';
import { Platte } from './Platte';

export type Kachel = { schluessel: string; Icon: LucideIcon; titel: string; text: string; href: string | null };

/**
 * Bereiche der Startseite von „Mein Bereich“ als Wand glasierter Platten (ADR 0055), wie „Was Sie hier finden“ auf der
 * Startseite: Die erste gehört zur Kontoart und ist breit, wenn die Zahl ungerade ist. Noch nicht gebaute Bereiche stehen
 * ruhig mit „bald verfügbar“ ohne Link.
 */
export function Kacheln({ titel, kacheln, bald }: { titel: string; kacheln: Kachel[]; bald: string }) {
  return (
    <section aria-labelledby="kacheln-titel" className="flex flex-col gap-6">
      <h2 id="kacheln-titel" className="text-display-2 font-bold">
        {titel}
      </h2>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {kacheln.map(({ schluessel, Icon, titel: name, text, href }, i) => (
          <Platte
            key={schluessel}
            nr={i}
            Icon={Icon}
            titel={name}
            text={text}
            href={href}
            breit={i === 0 && kacheln.length % 2 === 1}
            zusatz={href ? undefined : bald}
          />
        ))}
      </ul>
    </section>
  );
}
