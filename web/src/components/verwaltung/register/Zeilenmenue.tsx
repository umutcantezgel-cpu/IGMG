import { ArrowRight, CalendarPlus, EllipsisVertical, RotateCcw, Trash2, X } from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { menueZeile } from './menuezeile';

/**
 * Drei-Punkte-Menü einer Listenzeile (Telefon und Tablet): ein Blatt, das von unten kommt. Natives `popover` – ohne
 * Browser-Programm, Esc und Tippen daneben schließen es. Seltenes und Endgültiges liegt hier statt neben jedem Titel.
 */
export function Zeilenmenue({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const t = useTranslations('verwaltung.schuelertabelle.zeile');
  return (
    <>
      <Button type="button" variant="ghost" size="icon" popoverTarget={id} aria-haspopup="dialog" className="listenzeile-punkte">
        <EllipsisVertical aria-hidden className="size-6" />
        <span className="sr-only">{t('mehr', { titel: name })}</span>
      </Button>
      <div id={id} popover="auto" role="dialog" aria-label={t('mehr', { titel: name })} className="zeilenmenue">
        <div className="flex items-start justify-between gap-3 border-b-2 border-tinte pb-3">
          <p className="min-w-0 self-center text-20 leading-tight font-bold text-pretty">{name}</p>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            className="-mt-1 -mr-2 grid size-12 shrink-0 cursor-pointer place-items-center rounded-pill hover:bg-gruen-50"
          >
            <X aria-hidden className="size-6" />
            <span className="sr-only">{t('schliessen')}</span>
          </button>
        </div>
        <div className="flex flex-col pt-2">{children}</div>
      </div>
    </>
  );
}

/** Der Beitrag, wie ihn die Gemeinde sieht */
export function MenueWebsite({ href }: { href: string }) {
  const t = useTranslations('verwaltung.schuelertabelle.zeile');
  return (
    <NextLink href={href} prefetch={false} className={menueZeile}>
      <ArrowRight aria-hidden />
      {t('website')}
    </NextLink>
  );
}

/** „Noch einmal“: ein neuer Eintrag nach diesem hier */
export function MenueNochmal({ href, wort }: { href: string; wort: string }) {
  return (
    <NextLink href={href} prefetch={false} className={menueZeile}>
      <CalendarPlus aria-hidden />
      {wort}
    </NextLink>
  );
}

/** „In den Papierkorb“ und „Wiederherstellen“: dieselben Server Actions und Namen wie in der Tabelle am Rechner */
export function MenueKnopf({
  art,
  id,
  aktion,
  label,
}: {
  art: 'papierkorb' | 'wiederherstellen';
  id: string;
  aktion: (fd: FormData) => Promise<void>;
  /** voller Name mit Titel, beginnt mit dem sichtbaren Wort */
  label: string;
}) {
  const t = useTranslations('verwaltung.schuelertabelle.zeile');
  const Symbol = art === 'papierkorb' ? Trash2 : RotateCcw;
  return (
    <form action={aktion}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        aria-label={label}
        className={cn(menueZeile, art === 'papierkorb' && 'text-fehler hover:bg-fehler-toenung hover:text-fehler')}
      >
        <Symbol aria-hidden />
        {t(art)}
      </button>
    </form>
  );
}

/** Sichtbares Wort zum endgültigen Löschen; die Punkte sagen: Es folgt eine Rückfrage */
export function LoeschWort() {
  const t = useTranslations('verwaltung.schuelertabelle.zeile');
  return <>{t('loeschen')}</>;
}
