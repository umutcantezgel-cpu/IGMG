import '@/app/gestaltung/kursraum.css';
import type { CSSProperties } from 'react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Rahle } from '@/components/website/korankurse/Rahle';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { ladeKursListe } from '@/server/queries/verwaltung/kurse';

type Kurs = Awaited<ReturnType<typeof ladeKursListe>>[number];

/**
 * Das Klassenzimmer der Korankurse in der Verwaltung (ADR 0055): dieselben Rahlen in derselben Reihenfolge wie auf der Website,
 * jede führt zum Kurs. Entwürfe stehen auf dem Teppich, sind aber noch blass – öffentlich sieht man sie nicht.
 */
export async function Klassenraum({ kurse }: { kurse: Kurs[] }) {
  const t = await getTranslations('verwaltung.kurse');
  return (
    <section
      aria-labelledby="klassenraum"
      data-taglicht=""
      className="mektep relative isolate overflow-clip rounded-lg bg-salbei text-weiss"
    >
      <div aria-hidden className="mektep-licht left-[62%]!">
        {[0, 1, 2].map((i) => (
          <span key={i}>
            <Gitter art="acht" groesse={96} strich={7} className="size-full text-zypresse" />
          </span>
        ))}
      </div>
      <h2 id="klassenraum" className="px-5 pt-5 pb-3 text-30 leading-tight font-bold md:px-8 md:pt-7 md:text-36">
        {t('klassenraum')}
      </h2>
      <ol
        className="mektep-teppich klassenteppich"
        style={{ '--n': Math.max(1, kurse.length - 1), '--spalten': Math.min(Math.max(kurse.length, 3), 4) } as CSSProperties}
      >
        {kurse.map((k, i) => (
          <li
            key={k.id}
            className="group/platz mektep-platz relative data-[blass]:[&_svg]:opacity-45"
            data-blass={k.status === 'veroeffentlicht' ? undefined : ''}
            style={{ '--i': i } as CSSProperties}
          >
            <Rahle nr={i + 1} geschlossen={k.verfuegbarkeit === 'geschlossen'} className="lernweg-station h-auto w-full" />
            <div className="flex min-w-0 flex-col items-start gap-0.5 md:items-center md:text-center">
              <NextLink
                href={`/verwaltung/kurse/${k.id}`}
                className="max-w-full font-display text-20 leading-tight font-bold text-balance wrap-anywhere hyphens-auto text-weiss decoration-gold decoration-2 underline-offset-6 outline-weiss after:absolute after:inset-0 hover:text-weiss hover:decoration-4 sm:text-24"
              >
                {k.titel}
              </NextLink>
              {k.zeiten ? <span className="text-18 leading-snug">{k.zeiten}</span> : null}
              <span className="text-18 font-bold">
                {k.status === 'veroeffentlicht' ? t(`verfuegbarkeitText.${k.verfuegbarkeit}`) : t(`status.${k.status}`)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
