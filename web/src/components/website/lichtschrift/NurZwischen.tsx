'use client';

import { type ReactNode, useEffect, useState } from 'react';

/**
 * Zeigt den Inhalt nur von `von` bis `bis` (Tage in Wetzlar). Die Seite ist statisch und kann von gestern sein: Der Server
 * entscheidet zuerst, der Browser berichtigt mit seinem Datum.
 */
export function NurZwischen({ von, bis, heute, children }: { von: string; bis: string; heute: string; children: ReactNode }) {
  const [tag, setTag] = useState(heute);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Das wirkliche Datum kennt erst der Browser
    setTag(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()));
  }, []);
  return <div hidden={tag < von || tag > bis}>{children}</div>;
}
