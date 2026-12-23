import type { ReactNode } from 'react';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { cn } from '@/lib/utils';

/**
 * Zeile mit eigener Fliese (ADR 0055): Jede Gruppe und jedes Kind behält seine Fliese auf allen Seiten – daran erkennt man
 * sie wieder. Der Link darin füllt mit `after:absolute after:inset-0` die ganze Zeile.
 */
export function FliesenZeile({
  kennung,
  ton,
  children,
  className,
}: {
  kennung: string;
  ton?: FliesenTon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'group relative grid w-full grid-cols-[6rem_minmax(0,1fr)] border-t-2 border-tinte sm:grid-cols-[13rem_minmax(0,1fr)]',
        className,
      )}
    >
      <div className="overflow-clip">
        <Fliese
          kennung={kennung}
          ton={ton}
          ausschnitt={200}
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-4 bg-weiss p-5 md:p-7">{children}</div>
    </div>
  );
}
