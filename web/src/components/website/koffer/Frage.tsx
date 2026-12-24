import '@/app/gestaltung/koffer.css';
import { Lock, X } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { FeldBereich, FeldText } from '@/components/formular/Felder';
import { cn } from '@/lib/utils';
import { Ding } from '../ornament/Dinge';
import { FELDLAENGE, type FRAGEN } from './fragen';

/** Sprache der kleineren Zeile: auf der türkischen Seite Deutsch, damit beide Generationen mitlesen */
const KLEIN = { de: 'de', tr: 'de', en: 'en' } as const;

/**
 * Eine Frage über den ganzen Schirm: links (am Telefon oben) das Ding auf seiner Bühne, daneben die Frage groß auf Türkisch, klein
 * in der zweiten Sprache, darunter drei ruhige Felder. Ein natives `<dialog>`, das der Browser auch ohne Skript öffnet und schließt
 * (`commandfor`, `method="dialog"`); gemerkt wird beim Tippen (`Kofferstand`).
 */
export async function Frage({ frage, sprache }: { frage: (typeof FRAGEN)[number]; sprache: 'de' | 'tr' | 'en' }) {
  const t = await getTranslations('koffer');
  const { id, ding, grund } = frage;
  return (
    <dialog id={`frage-${id}`} data-frage={id} aria-labelledby={`frage-${id}-titel`} className="kofferfrage text-tinte">
      <form method="dialog" autoComplete="off" spellCheck={false} className="kofferfrage-blatt">
        <div className={cn('kofferfrage-buehne', grund)}>
          <Ding name={ding} className="kofferfrage-ding" />
        </div>
        <button type="submit" className="kofferfrage-zu bg-gruen-950 text-weiss hover:bg-gruen-800">
          <X aria-hidden className="size-6" />
          <span className="sr-only">{t('schliessen')}</span>
        </button>
        <div className="kofferfrage-text">
          <div className="flex flex-col gap-2 md:gap-4">
            <h2 id={`frage-${id}-titel`} lang="tr" className="text-30 leading-tight font-bold text-balance md:text-48 xl:text-display-1">
              {t(`fragen.${id}.gross`)}
            </h2>
            <p lang={KLEIN[sprache]} className="text-20 leading-snug text-balance text-tinte-2 md:text-24">
              {t(`fragen.${id}.klein`)}
            </p>
          </div>
          <div className="kofferfrage-felder">
            <FeldText name={`${id}-jahr`} label={t('jahr')} maxLaenge={FELDLAENGE.jahr} />
            <FeldText name={`${id}-ort`} label={t('ort')} maxLaenge={FELDLAENGE.ort} />
            <FeldBereich
              name={`${id}-text`}
              label={t('stichworte')}
              zeilen={3}
              maxLaenge={FELDLAENGE.text}
              vertraulich
              className="col-span-2"
            />
            <p className="col-span-2 flex items-center gap-2 text-16 text-tinte-2">
              <Lock aria-hidden className="size-4 shrink-0" />
              {t('geraet')}
            </p>
            <button
              type="submit"
              className="col-span-2 inline-flex min-h-14 druck cursor-pointer items-center justify-center rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 md:justify-self-start"
            >
              {t('einpacken')}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
