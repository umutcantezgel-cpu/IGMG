'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

/**
 * Rückfrage vor folgenreichen Aktionen (Sperren, Löschen) mit sichtbarem Text am Auslöser. „Abbrechen“ hat den Fokus
 * zuerst; das Formular liegt im Dialogfuß außerhalb eines Menüs (Muster 4). `danach`: Kennung der Überschrift, die den Fokus
 * bekommt, wenn der Auslöser mit der Aktion verschwindet (jemand ist ausgetragen); sonst stünde er am Seitenanfang.
 */
export function Rueckfrage({
  aktion,
  felder,
  texte,
  icon,
  gefaehrlich = false,
  danach,
}: {
  aktion: (fd: FormData) => Promise<void>;
  felder: Record<string, string>;
  texte: { ausloeser: string; titel: string; text: string; bestaetigen: string; abbrechen: string };
  icon?: ReactNode;
  gefaehrlich?: boolean;
  danach?: string;
}) {
  const abbrechenRef = useRef<HTMLButtonElement>(null);
  const gesendet = useRef(false);
  useEffect(
    () => () => {
      if (danach && gesendet.current) document.getElementById(danach)?.focus();
    },
    [danach],
  );
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={gefaehrlich ? 'self-start border-fehler text-fehler hover:bg-fehler-toenung hover:text-fehler' : 'self-start'}
        >
          {icon}
          {texte.ausloeser}
        </Button>
      </DialogTrigger>
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          abbrechenRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{texte.titel}</DialogTitle>
          <DialogDescription>{texte.text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button ref={abbrechenRef} variant="outline">
              {texte.abbrechen}
            </Button>
          </DialogClose>
          <form action={aktion} onSubmit={() => void (gesendet.current = true)}>
            {Object.entries(felder).map(([name, wert]) => (
              <input key={name} type="hidden" name={name} value={wert} />
            ))}
            <Button type="submit" variant={gefaehrlich ? 'destructive' : 'default'}>
              {icon}
              {texte.bestaetigen}
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
