import { ChevronRight, House } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import type { Ziel } from './navigation';

export type PfadEintrag = { label: string; ziel?: Ziel };

/**
 * Breadcrumbs (02.3, design/Breadcrumbs.dc.html): Startseite › [Elternseiten] › aktuelle Seite.
 * Nicht auf Startseite und Styleguide (Laufbuch D-16). JSON-LD BreadcrumbList ergänzt die Seite (K-16).
 * Immer eine Zeile, denn rechts daneben stehen die Gebetszeiten (`gestaltung/kopfzeile.css`); lange Titel kürzen sich mit „…“ und
 * stehen gleich darunter ganz in der Überschrift. Bis zur vollen Menübreite ist „Startseite“ nur das Haus, und von tiefen Pfaden
 * bleibt das direkte Elternglied. Bis 64rem steht neben dem Haus genau ein Glied: der Weg zurück, wenn es ihn gibt,
 * sonst der Name der Seite; der Rest bleibt für Hilfstechnik da. Am Telefon steht auf der ersten Ebene statt des Namens, der
 * gleich darunter groß folgt, „Startseite“ neben dem Haus.
 */
export async function Breadcrumbs({ pfad }: { pfad: PfadEintrag[] }) {
  const t = await getTranslations('pfad');
  const letzte = pfad.length - 1;
  const zurueck = letzte > 0 && Boolean(pfad[letzte - 1]!.ziel);
  return (
    <nav aria-label={t('label')} className="border-t border-licht-linie/30 bg-licht-1 text-licht-text">
      <ol className="mx-auto flex max-w-(--container-inhalt) items-center gap-x-0.5 px-2 text-16 leading-snug md:px-6 md:py-1">
        <li className="flex shrink-0 items-center">
          <Link
            href="/"
            aria-label={t('zurStartseite')}
            className="inline-flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-sm px-2 text-licht-text-2 underline decoration-licht-linie/60 underline-offset-3 hover:text-licht-text hover:decoration-licht-text menu:min-h-11 menu:min-w-0"
          >
            <House aria-hidden className="size-5 menu:size-4" />
            <span className={cn(zurueck ? 'hidden' : 'md:hidden', 'menu:inline')}>{t('startseite')}</span>
          </Link>
        </li>
        {letzte > 1 ? (
          <li aria-hidden className="flex shrink-0 items-center text-licht-text-2 max-lg:hidden menu:hidden">
            <ChevronRight className="size-4 shrink-0" />
            <span className="px-1">…</span>
          </li>
        ) : null}
        {pfad.map((e, i) => (
          <li
            key={`${e.label}-${i}`}
            className={cn(
              'flex min-w-0 items-center',
              i < letzte - 1 && 'hidden shrink-0 menu:flex',
              i === letzte - 1 && (zurueck ? 'lg:shrink-0' : 'shrink-0 max-lg:hidden'),
              i === letzte && (zurueck ? 'max-lg:sr-only' : 'max-md:sr-only'),
            )}
          >
            <ChevronRight aria-hidden className="size-4 shrink-0 text-licht-text-2" />
            {i === letzte ? (
              <span aria-current="page" className="inline-flex min-h-11 min-w-0 items-center px-2 font-bold text-licht-text">
                <span className="min-w-0 truncate">{e.label}</span>
              </span>
            ) : e.ziel ? (
              <Link
                href={e.ziel}
                className="inline-flex min-h-12 min-w-0 items-center rounded-sm px-2 text-licht-text-2 underline decoration-licht-linie/60 underline-offset-3 hover:text-licht-text hover:decoration-licht-text menu:min-h-11"
              >
                <span className="min-w-0 truncate">{e.label}</span>
              </Link>
            ) : (
              <span className="inline-flex min-h-11 min-w-0 items-center px-2 text-licht-text-2">
                <span className="min-w-0 truncate">{e.label}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
