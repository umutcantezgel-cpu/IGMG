import '@/app/gestaltung/anliegen.css';
import '@/app/gestaltung/post.css';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';

/**
 * Der Zettel neben der Meldung (/meldung, ab lg): vier Zeilen wie die vier Teile des Formulars. Ist ein Teil vollständig, füllt
 * sich sein Stern – nur CSS an den nativen Feldern (`.zettel-rahmen:has(…)`, post.css). Nach dem Absenden fällt der Zettel in den
 * Kasten (`Anliegenkasten`). Dekorativ: Was fehlt, sagen die Felder selbst.
 */
export function Meldezettel({ teile, className }: { teile: { k: string; titel: string }[]; className?: string }) {
  return (
    <div aria-hidden data-taglicht className={cn('relative -rotate-2 pt-5', className)}>
      <span className="anliegen-stecker absolute top-1 left-1/2 z-1 size-9 -translate-x-1/2 bg-koralle sternform" />
      <ol className="relative flex flex-col bg-(--tag-weiss) px-7 pt-10 pb-8 text-(--tag-tinte) shadow-[0_1.5rem_2.5rem_-1.25rem_rgb(from_var(--color-gruen-950)_r_g_b_/_0.5)]">
        <li className="anliegen-band absolute inset-x-0 top-0 h-6" />
        {teile.map(({ k, titel }) => (
          <li key={k} data-teil={k} className="zettel-zeile flex items-center gap-4 border-b-2 border-dotted border-(--tag-tinte)/40 py-4">
            <svg viewBox="-24 -24 48 48" className="size-11 shrink-0">
              <path d={stern(8, 21, 15.2)} fill="none" strokeWidth="2.5" className="stroke-salbei" />
              <g className="zettel-haken">
                <path d={stern(8, 21, 15.2)} className="fill-gruen-700" />
                <path
                  d="M-8 0.5L-2.5 6L8.5-6"
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stroke-(--tag-weiss)"
                />
              </g>
            </svg>
            <span className="font-display text-24 leading-tight font-bold">{titel}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
