import { getTranslations } from 'next-intl/server';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Abschnitt } from './Abschnitt';
import { LICHTZEITEN } from './tokens';

/** Licht der Tageszeit (ADR 0055): alle sechs Himmel nebeneinander, jeder mit eigenem `data-licht`. */
export async function Himmelslicht() {
  const t = await getTranslations('verwaltung.styleguide');
  return (
    <Abschnitt id="himmel" titel={t('himmel.titel')} einleitung={t('himmel.einleitung')}>
      <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
        {LICHTZEITEN.map((z) => (
          <li
            key={z}
            data-licht={z}
            className="relative isolate flex min-h-72 flex-col justify-between gap-6 overflow-clip bg-(image:--licht-himmel) p-6 text-(--licht-text)"
          >
            <Himmel id={`sg-${z}`} sonne className="-z-10" />
            <div className="flex flex-col">
              <span className="font-display text-30 leading-tight font-bold">{t(`himmel.zeiten.${z}`)}</span>
              <span className="text-18 text-(--licht-text-2)">{t(`himmel.stimmung.${z}`)}</span>
            </div>
            <div className="flex items-end justify-between gap-4">
              <code className="font-mono text-16 text-(--licht-text)">{z}</code>
              <span className="inline-flex min-h-12 items-center rounded-pill bg-(--licht-knopf) px-5 font-bold text-(--licht-knopf-text)">
                {t('himmel.knopf')}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="max-w-text text-18">{t('himmel.regel')}</p>
    </Abschnitt>
  );
}
