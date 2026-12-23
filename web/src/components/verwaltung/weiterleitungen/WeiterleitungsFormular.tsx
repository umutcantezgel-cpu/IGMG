'use client';

import { ChevronDown, Save } from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useRef } from 'react';
import { useOffen } from '@/components/verwaltung/formularstand/useOffen';
import { Button } from '@/components/ui/button';
import { eingabe, Rahmen } from '@/components/verwaltung/Feld';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Schild, Trittsteine } from '@/components/verwaltung/weiterleitungen/Wegweiser';
import type { WeiterleitungZustand } from '@/server/actions/weiterleitungen';

type Aktion = (vorher: WeiterleitungZustand, fd: FormData) => Promise<WeiterleitungZustand>;

/** Formular „Weiterleitung“ als Wegweiser (ADR 0055): links das alte Schild, rechts das neue; die Art (308/301) steht für Fachleute darunter. Ungesteuerte Felder (MUSTER 6). */
export function WeiterleitungsFormular({
  aktion,
  startwerte,
  modus,
}: {
  aktion: Aktion;
  startwerte: { id: string; von: string; nach: string; code: string };
  modus: 'neu' | 'bearbeiten';
}) {
  const t = useTranslations('verwaltung.weiterleitungen');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const w = (zustand.werte as typeof startwerte | undefined) ?? startwerte;
  const basis = useId();
  const meldung = useRef<HTMLDivElement>(null);
  const f = (feld: string) => (zustand.feldFehler?.[feld] ? t(`fehler.${zustand.feldFehler[feld]}`) : undefined);
  const mehr = useOffen(Boolean(zustand.feldFehler?.code), zustand);

  useEffect(() => {
    if (zustand.fehler || zustand.gespeichert) meldung.current?.focus();
  }, [zustand]);

  return (
    <form action={absenden} className="flex flex-col gap-4" noValidate>
      <h2 className="text-30 font-bold">{modus === 'neu' ? t('neu') : t('bearbeiten')}</h2>
      <div ref={meldung} tabIndex={-1} className="outline-none">
        {zustand.fehler ? (
          <Meldung art="fehler">{t(`fehler.${zustand.fehler}`)}</Meldung>
        ) : zustand.gespeichert ? (
          <Meldung art="erfolg">{t('gespeichert')}</Meldung>
        ) : null}
      </div>
      <input type="hidden" name="id" value={w.id} />
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] lg:gap-0">
        <Schild art="alt" className="md:py-6">
          <Rahmen
            id={`${basis}-von`}
            label={t('von')}
            hinweis={t('vonHinweis')}
            fehler={f('von')}
            pflicht={tv('pflichtfeld')}
            kinder={(aria) => (
              <input
                {...aria}
                name="von"
                type="text"
                defaultValue={w.von}
                maxLength={300}
                placeholder={t('vonPlatzhalter')}
                className={eingabe}
              />
            )}
          />
        </Schild>
        <Trittsteine />
        <Schild art="hell" className="md:py-6">
          <Rahmen
            id={`${basis}-nach`}
            label={t('nach')}
            hinweis={t('nachHinweis')}
            fehler={f('nach')}
            pflicht={tv('pflichtfeld')}
            kinder={(aria) => (
              <input
                {...aria}
                name="nach"
                type="text"
                defaultValue={w.nach}
                maxLength={300}
                placeholder={t('nachPlatzhalter')}
                className={eingabe}
              />
            )}
          />
        </Schild>
      </div>
      <details className="max-w-xl" {...mehr}>
        <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-16 font-bold text-tinte-2">
          <ChevronDown aria-hidden className="size-5 in-open:rotate-180" />
          {t('codeMehr')}
        </summary>
        <Rahmen
          id={`${basis}-code`}
          label={t('code')}
          hinweis={t('codeHinweis')}
          fehler={f('code')}
          kinder={(aria) => (
            <select {...aria} name="code" defaultValue={w.code} className={eingabe}>
              <option value="308">{t('code308')}</option>
              <option value="301">{t('code301')}</option>
            </select>
          )}
        />
      </details>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" size="lg" disabled={laeuft} className="max-md:w-full">
          <Save aria-hidden />
          {laeuft ? t('speichert') : t('speichern')}
        </Button>
        {modus === 'bearbeiten' ? (
          <NextLink href="/verwaltung/weiterleitungen" className="inline-flex min-h-12 items-center font-bold underline underline-offset-4">
            {t('abbrechen')}
          </NextLink>
        ) : null}
      </div>
    </form>
  );
}
