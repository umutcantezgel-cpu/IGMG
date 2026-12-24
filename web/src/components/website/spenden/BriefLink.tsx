'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { legeBrief, type Brief } from '@/lib/formulare/mitgebracht';

/**
 * Verweis zum Kontaktformular, der den Brief gleich mitgibt (`lib/formulare/mitgebracht`): Betreff und Bitte um die Bankverbindung stehen
 * dort schon, es fehlen Name und E-Mail. Ohne Skript, ohne Speicher oder in einem neuen Tab bleibt der gewöhnliche Verweis.
 */
export function BriefLink({ brief, ...rest }: ComponentProps<typeof Link> & { brief: Brief }) {
  return <Link {...rest} onClick={(e) => void (e.metaKey || e.ctrlKey || e.shiftKey || legeBrief(brief))} />;
}
