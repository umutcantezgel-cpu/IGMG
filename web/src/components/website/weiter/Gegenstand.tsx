import { Ding, DINGNAMEN, type DingName } from '../ornament/Dinge';
import * as Gegenstaende from './Gegenstaende';
import type { Tuerziel } from './ziele';

const ausSchatz = (name: string): name is DingName => (DINGNAMEN as string[]).includes(name);

/** Der Gegenstand einer Seite (`ziele.ts`), freigestellt: aus dem Bilderschatz oder aus den Zeichnungen hinter den Türen */
export function Gegenstand({ name, className }: { name: Tuerziel['ding']; className?: string }) {
  if (ausSchatz(name)) return <Ding name={name} className={className} />;
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className}>
      {Gegenstaende[name]}
    </svg>
  );
}
