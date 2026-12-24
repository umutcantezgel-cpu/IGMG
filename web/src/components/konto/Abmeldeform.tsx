'use client';

import type { ReactNode } from 'react';
import { loescheEntwuerfe } from '@/components/chat/entwurf';
import { merkeLernweg } from '@/components/mein-bereich/lernweg-merker';
import { kontoAbmelden } from '@/server/actions/konto';

function raeumeAuf() {
  loescheEntwuerfe();
  merkeLernweg(false);
}

/**
 * Formular zum Abmelden: Was für den Elternkanal vorgeschrieben war, verschwindet dabei vom Gerät (ohne JavaScript läuft es nach zwei
 * Tagen ab), ebenso der Rückweg „Mein Lernweg“ über der Übung.
 */
export function Abmeldeform({ children }: { children: ReactNode }) {
  return (
    <form action={kontoAbmelden} onSubmit={raeumeAuf}>
      {children}
    </form>
  );
}
