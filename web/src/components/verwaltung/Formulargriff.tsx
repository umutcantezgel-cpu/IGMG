'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useFormstand, useUngespeichert } from './formularstand/useFormstand';
import { Speichergriff } from './Speichergriff';

/**
 * Speicherknopf der kleinen Formulare ohne Leiste: Er sucht sich sein Formular selbst und antwortet wie der Knopf der großen
 * Editoren (`Speichergriff`): Umriss, solange nichts zu speichern ist, gefüllt bei Änderungen, danach das Häkchen. `zustand` ist die
 * Antwort der Server Action (jede Antwort ist ein neues Objekt), `neu`: Den Eintrag gibt es noch nicht, der Knopf bleibt gefüllt.
 */
export function Formulargriff({
  zustand,
  laeuft,
  neu = false,
  className,
  children,
}: {
  zustand: { gespeichert?: unknown };
  laeuft: boolean;
  neu?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations('verwaltung.editor.stand');
  const formular = useRef<HTMLFormElement>(null);
  const formstand = useFormstand(formular);
  const [merke, setMerke] = useState({ zustand, nr: 0 });
  if (merke.zustand !== zustand) setMerke({ zustand, nr: zustand.gespeichert ? merke.nr + 1 : merke.nr });
  useEffect(() => {
    if (merke.nr) formstand.uebernimm();
  }, [merke.nr, formstand]);
  const offen = useUngespeichert(formstand);
  return (
    <Speichergriff
      ref={(knopf) => {
        formular.current = knopf?.form ?? null;
      }}
      offen={offen || (neu && !merke.nr)}
      laeuft={laeuft}
      gespeichert={merke.nr || undefined}
      fertig={t('fertig')}
      className={className}
    >
      {children}
    </Speichergriff>
  );
}
