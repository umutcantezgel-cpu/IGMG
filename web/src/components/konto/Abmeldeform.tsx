'use client';

import type { ReactNode } from 'react';
import { loescheEntwuerfe } from '@/components/chat/entwurf';
import { kontoAbmelden } from '@/server/actions/konto';

/** Formular zum Abmelden: Was für den Elternkanal vorgeschrieben war, verschwindet dabei vom Gerät. Ohne JavaScript läuft es nach zwei Tagen ab. */
export function Abmeldeform({ children }: { children: ReactNode }) {
  return (
    <form action={kontoAbmelden} onSubmit={loescheEntwuerfe}>
      {children}
    </form>
  );
}
