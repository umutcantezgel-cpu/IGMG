'use client';

import '@/app/gestaltung/handbuch.css';
import { useSyncExternalStore } from 'react';
import { ORTE_VERWALTUNG, type Orte, ortZu } from '@/lib/handbuch/orte';
import { herkunft } from './blattstand';
import { Kapiteltreffer } from './Kapiteltreffer';

/** Kapitel zu der Seite, von der man ins Regal kommt. `kapitel` nennt zu „band#anker“ die Titel. Ohne Herkunft steht hier nichts. */
export function Herkunft({
  orte = ORTE_VERWALTUNG,
  regal,
  titel,
  kapitel,
}: {
  orte?: Orte;
  regal: string;
  titel: string;
  kapitel: Readonly<Record<string, { titel: string; bandtitel: string }>>;
}) {
  const von = useSyncExternalStore(
    () => () => undefined,
    herkunft,
    () => null,
  );
  const stelle = von ? ortZu(orte, von) : undefined;
  const k = stelle && kapitel[`${stelle.band}#${stelle.anker}`];
  if (!stelle || !k) return null;
  return (
    <section aria-labelledby="hb-herkunft" className="hb-herkommen">
      <h2 id="hb-herkunft">{titel}</h2>
      <Kapiteltreffer regal={regal} treffer={[{ ...stelle, ...k }]} />
    </section>
  );
}
