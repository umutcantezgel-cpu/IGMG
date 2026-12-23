'use client';

import { Trash2 } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { menueZeile } from '@/components/verwaltung/register/menuezeile';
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
import { cn } from '@/lib/utils';

/**
 * Rückfrage vor dem endgültigen Löschen (nicht umkehrbar, K-05). Abbrechen hat den Fokus zuerst. Mit `menue` (Kennung des
 * Drei-Punkte-Menüs und sichtbares Wort) steht der Auslöser als Zeile im Menü: Es schließt sich, danach liegt der Fokus wieder
 * auf den drei Punkten.
 */
export function LoeschenBestaetigen({
  id,
  aktion,
  texte,
  menue,
}: {
  id: string;
  menue?: { ziel: string; wort: ReactNode };
  aktion: (fd: FormData) => Promise<void>;
  texte: { ausloeser: string; titel: string; text: string; bestaetigen: string; abbrechen: string };
}) {
  const abbrechenRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog>
      <DialogTrigger asChild>
        {menue ? (
          <button
            type="button"
            popoverTarget={menue.ziel}
            popoverTargetAction="hide"
            aria-label={texte.ausloeser}
            className={cn(menueZeile, 'text-fehler hover:bg-fehler-toenung hover:text-fehler')}
          >
            <Trash2 aria-hidden />
            {menue.wort}
          </button>
        ) : (
          <Button variant="outline" size="icon" className="border-fehler text-fehler hover:bg-fehler-toenung hover:text-fehler">
            <Trash2 aria-hidden />
            <span className="sr-only">{texte.ausloeser}</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          abbrechenRef.current?.focus();
        }}
        onCloseAutoFocus={
          menue
            ? (e) => {
                e.preventDefault();
                document.querySelector<HTMLElement>(`[aria-haspopup='dialog'][popovertarget='${menue.ziel}']`)?.focus();
              }
            : undefined
        }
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
          <form action={aktion}>
            <input type="hidden" name="id" value={id} />
            <Button type="submit" variant="destructive">
              <Trash2 aria-hidden />
              {texte.bestaetigen}
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
