import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Tafel } from '@/components/website/Tafel';
import { Abschnitt } from './Abschnitt';

/** Zeilen, Flächen und Tafel statt gerahmter Karten (V14, ADR 0055). */
export async function Karten() {
  const t = await getTranslations('verwaltung.styleguide');
  return (
    <Abschnitt id="karten" titel={t('karten.titel')} einleitung={t('karten.einleitung')}>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h3 className="text-24">{t('karten.zeileTitel')}</h3>
          <ul className="border-t-2 border-tinte">
            {(['1', '2', '3'] as const).map((n) => (
              <li key={n} className="border-b border-linie">
                <a
                  href="#karten"
                  className="group grid min-h-20 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-4 py-3 text-tinte no-underline"
                >
                  <span className="zeit text-30">{t(`karten.zeilen.${n}.zahl`)}</span>
                  <span className="flex flex-col">
                    <span className="text-20 font-bold group-hover:underline">{t(`karten.zeilen.${n}.titel`)}</span>
                    <span className="text-16 text-tinte-2">{t(`karten.zeilen.${n}.text`)}</span>
                  </span>
                  <ArrowRight aria-hidden className="size-6 transition-transform motion-safe:group-hover:translate-x-1" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="text-24">{t('karten.flaecheTitel')}</h3>
          <article className="flex flex-col gap-3 p-6 flaeche">
            <p className="text-18">{t('karten.flaecheText')}</p>
            <p className="text-16 font-bold text-tinte-2">{t('karten.flaecheAngabe')}</p>
          </article>
        </div>
      </div>
      <div className="@container flex flex-col gap-3">
        <h3 className="text-24">{t('karten.tafelTitel')}</h3>
        <Tafel glasur="tuerkis" guertel={t('karten.tafelGuertel')}>
          <p className="mx-auto max-w-text text-center font-feder text-24 text-balance">{t('karten.tafelText')}</p>
        </Tafel>
      </div>
    </Abschnitt>
  );
}
