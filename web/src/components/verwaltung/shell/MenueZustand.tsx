'use client';

import { Menu, X } from 'lucide-react';
import {
  createContext,
  type Dispatch,
  type ReactNode,
  type RefObject,
  type SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

type MenueWert = {
  offen: boolean;
  setOffen: Dispatch<SetStateAction<boolean>>;
  /** Dialog der Sprungwand: Die Kopfzeile und die Suche im Telefonmenü öffnen denselben */
  sprungwand: RefObject<HTMLDialogElement | null>;
};

const MenueKontext = createContext<MenueWert | null>(null);

/**
 * Hält den Zustand des Verwaltungsmenüs für Kopfzeile und Seitenleiste (H-B05): Der Knopf in der Kopfzeile öffnet die
 * Navigation am Telefon. Ab 768 px steht die `Familienleiste`, ab 1240 px die Seitenleiste.
 */
export function MenueZustand({ children }: { children: ReactNode }) {
  const [offen, setOffen] = useState(false);
  const sprungwand = useRef<HTMLDialogElement>(null);
  const wert = useMemo(() => ({ offen, setOffen, sprungwand }), [offen]);
  return <MenueKontext value={wert}>{children}</MenueKontext>;
}

export function useMenue(): MenueWert {
  const wert = useContext(MenueKontext);
  if (!wert) throw new Error('useMenue muss innerhalb von MenueZustand verwendet werden.');
  return wert;
}

/** Menüknopf der Kopfzeile (nur am Telefon): nur Symbol, Beschriftung für Hilfstechnik. Escape schließt das geöffnete
 * Menü und gibt den Fokus an den Knopf zurück (Muster „Disclosure“). */
export function MenueKnopf({ texte }: { texte: { oeffnen: string; schliessen: string } }) {
  const { offen, setOffen } = useMenue();
  const knopf = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOffen(false);
      knopf.current?.focus();
    };
    document.addEventListener('keydown', taste);
    return () => document.removeEventListener('keydown', taste);
  }, [offen, setOffen]);
  return (
    <button
      ref={knopf}
      type="button"
      aria-expanded={offen}
      aria-controls="verwaltung-navigation"
      onClick={() => setOffen((o) => !o)}
      className="inline-flex size-12 shrink-0 druck cursor-pointer items-center justify-center rounded-pill border border-licht-text/40 bg-licht-1 font-bold text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1 aria-expanded:bg-licht-text aria-expanded:text-licht-1 md:hidden"
    >
      {offen ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
      <span className="sr-only">{offen ? texte.schliessen : texte.oeffnen}</span>
    </button>
  );
}
