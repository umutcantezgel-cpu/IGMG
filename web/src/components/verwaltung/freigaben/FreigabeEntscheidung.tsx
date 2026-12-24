'use client';

import { CircleCheck, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { Meldung } from '@/components/verwaltung/Meldung';
import { cn } from '@/lib/utils';
import type { FreigabeZustand } from '@/server/actions/freigaben';
import { Siegel } from './Siegel';

type Aktion = (vorher: FreigabeZustand, fd: FormData) => Promise<FreigabeZustand>;

/**
 * Entscheidung zu einem Inhalt in der Freigabe-Warteschlange (ADR 0030): Kommentar, „Zurückweisen“ und das Siegel zum
 * Freigeben (ADR 0055). Beim Zurückweisen ist der Kommentar Pflicht (prüft die Action). `stand` bindet die Freigabe an den
 * gezeigten Inhalt. Nach der Entscheidung steht die Rückmeldung an derselben Stelle und bekommt den Fokus.
 */
export function FreigabeEntscheidung({
  aktion,
  inhaltTyp,
  inhaltId,
  stand,
  titel,
  weiter,
}: {
  aktion: Aktion;
  inhaltTyp: string;
  inhaltId: string;
  /** Prüfstand des gezeigten Inhalts (`religioes/pruefstand.ts`) */
  stand: string;
  titel: string;
  /** Blatt, das nach der Entscheidung oben liegt (`typ:id`) */
  weiter?: string;
}) {
  const t = useTranslations('verwaltung.freigaben');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const id = useId();
  const meldung = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (zustand.fehler || zustand.erledigt) meldung.current?.focus();
  }, [zustand]);

  if (zustand.erledigt && zustand.entscheidung)
    return (
      <div ref={meldung} tabIndex={-1} className="flex flex-wrap items-center gap-6 outline-none">
        {zustand.entscheidung === 'freigeben' ? (
          <Siegel className="plan-rastet size-32 -rotate-12">
            <CircleCheck aria-hidden className="size-12" />
          </Siegel>
        ) : null}
        <div className="min-w-0 flex-1 basis-64">
          <Meldung art="erfolg">{t(`erledigt.${zustand.entscheidung}`)}</Meldung>
        </div>
      </div>
    );

  const kommentarFehler = zustand.feldFehler?.kommentar ? t(`fehler.${zustand.feldFehler.kommentar}`) : undefined;
  return (
    <form action={absenden} className="flex flex-col gap-3">
      <div ref={meldung} tabIndex={-1} className="outline-none">
        {zustand.fehler && zustand.fehler !== 'pruefen' ? <Meldung art="fehler">{t(`fehler.${zustand.fehler}`)}</Meldung> : null}
      </div>
      <input type="hidden" name="inhaltTyp" value={inhaltTyp} />
      <input type="hidden" name="inhaltId" value={inhaltId} />
      <input type="hidden" name="stand" value={stand} />
      {weiter ? <input type="hidden" name="weiter" value={weiter} /> : null}
      <div className="grid items-center gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col items-start gap-4">
          <div className="w-full">
            <Rahmen
              id={`${id}-kommentar`}
              label={t('kommentar')}
              hinweis={t('kommentarHinweis')}
              fehler={kommentarFehler}
              kinder={(aria) => <textarea {...aria} name="kommentar" rows={2} maxLength={1000} className={cn(eingabe, 'py-2.5')} />}
            />
          </div>
          <Button
            type="submit"
            name="entscheidung"
            value="zurueckweisen"
            variant="outline"
            disabled={laeuft}
            aria-label={t('zurueckweisenName', { titel })}
          >
            <Undo2 aria-hidden />
            {t('zurueckweisen')}
          </Button>
        </div>
        {/* Freigeben heißt siegeln: der größte Knopf der Seite, unverwechselbar neben „Zurückweisen“ */}
        <button
          type="submit"
          name="entscheidung"
          value="freigeben"
          disabled={laeuft}
          aria-label={t('freigebenName', { titel })}
          className="group druck cursor-pointer justify-self-center rounded-pill outline-offset-4 disabled:cursor-wait disabled:opacity-60"
        >
          <Siegel className="size-44 motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:ease-eintritt motion-safe:group-hover:-rotate-12">
            <span className="flex flex-col items-center gap-1 font-display text-20 font-bold">
              <CircleCheck aria-hidden className="size-9" />
              {t('freigeben')}
            </span>
          </Siegel>
        </button>
      </div>
    </form>
  );
}
