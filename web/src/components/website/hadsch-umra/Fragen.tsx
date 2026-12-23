import { Plus } from 'lucide-react';
import type { Locale } from '@/i18n/routing';
import { waehle } from '@/lib/i18n/inhalt';
import type { HadschUmraInhalt } from '@/lib/validierung/seiteninhalte/hadsch-umra';

/**
 * Häufige Fragen als große Zeilen zum Aufklappen (ADR 0055): natives `<details>`, ohne Skript bedienbar; Fragen und
 * Antworten stehen vollständig im HTML (FAQPage, K-16). Rückfall auf Deutsch mit lang="de" (K-02). Server-Komponente.
 */
export function Fragen({ fragen, sprache }: { fragen: HadschUmraInhalt['faq']; sprache: Locale }) {
  return (
    <div className="border-b-2 border-tinte">
      {fragen.map((f, i) => {
        const frage = waehle(f.frage, sprache);
        const antwort = waehle(f.antwort, sprache);
        return (
          <details key={i} className="group border-t-2 border-tinte">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-20 leading-tight font-bold transition-colors duration-(--dauer-rueckmeldung) hover:text-gruen-700 md:py-5 md:text-24">
              <span lang={frage.rueckfall ? 'de' : undefined}>{frage.text}</span>
              <span
                aria-hidden
                className="flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-current ease-eintritt group-open:bg-zypresse group-open:text-weiss motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:group-open:rotate-45"
              >
                <Plus className="size-6" />
              </span>
            </summary>
            <div
              lang={antwort.rueckfall ? 'de' : undefined}
              className="flex max-w-lesen flex-col gap-3 pb-7 text-20 leading-einleitung text-pretty"
            >
              {antwort.text.split(/\n{2,}/).map((absatz, j) => (
                <p key={j}>{absatz}</p>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
