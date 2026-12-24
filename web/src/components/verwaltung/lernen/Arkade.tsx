import type { CSSProperties } from 'react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { MIN_ERWACHSENE, WOCHENTAGE_REIHE } from '@/lib/lernen/verwaltung';
import { cn } from '@/lib/utils';
import type { GruppenZeile } from '@/server/queries/verwaltung/gruppen';

const GLASUR = ['bg-zypresse', 'bg-koralle', 'bg-salbei', 'bg-gruen-700'] as const;

/**
 * Die Woche als Arkade (ADR 0055): der Säulengang um den Hof (Revak), je Wochentag ein Bogen. Hinter Tagen mit Unterricht brennt
 * Licht, dort hängen die Gruppen mit Uhrzeit; die übrigen Bögen bleiben dunkel und schmal. Gruppen ohne feste Zeiten stehen nur
 * in der Tabelle darunter. Am Telefon stehen nur die Tage mit Unterricht untereinander.
 */
export async function Arkade({ gruppen, heute }: { gruppen: GruppenZeile[]; heute: number }) {
  const mitTagen = gruppen.filter((g) => g.wochentage.length);
  if (!mitTagen.length) return null;
  const [t, tl] = await Promise.all([getTranslations('verwaltung.gruppen'), getTranslations('verwaltung.lernen')]);
  const tage = WOCHENTAGE_REIHE.map((tag) => ({
    tag,
    gruppen: mitTagen.filter((g) => g.wochentage.includes(tag)).sort((a, b) => (a.uhrzeitVon ?? '').localeCompare(b.uhrzeitVon ?? '')),
  }));
  return (
    <section aria-labelledby="arkade" data-taglicht="" className="relative isolate overflow-clip rounded-lg bg-gruen-950 text-weiss">
      <Gitter art="acht" groesse={96} winkel={67.5} className="absolute inset-0 -z-10 size-full text-gruen-700 opacity-60" />
      <h2 id="arkade" className="px-5 pt-5 text-30 leading-tight font-bold md:px-8 md:pt-7 md:text-36">
        {t('arkade.titel')}
      </h2>
      <ol
        className="wochenarkade"
        style={{ '--boegen': tage.map((x) => (x.gruppen.length ? 'minmax(0, 3fr)' : 'minmax(3.25rem, 1fr)')).join(' ') } as CSSProperties}
      >
        {tage.map(({ tag, gruppen: dort }) => (
          <li key={tag} data-licht-an={dort.length ? '' : undefined} className="wochenarkade-bogen">
            <h3 className="wochenarkade-tag" data-heute={tag === heute ? '' : undefined}>
              <span aria-hidden className={cn(dort.length && 'md:hidden')}>
                {tl(`wochentagKurz.${tag}`)}
              </span>
              <span className={cn(dort.length ? 'max-md:sr-only' : 'sr-only')}>{tl(`wochentag.${tag}`)}</span>
              {tag === heute ? <span className="sr-only"> ({t('arkade.heute')})</span> : null}
            </h3>
            {dort.length ? (
              <ul className="flex flex-col gap-2">
                {dort.map((g) => (
                  <li key={g.id}>
                    <NextLink
                      href={`/verwaltung/gruppen/${g.id}`}
                      className={cn(
                        'flex druck flex-col gap-1 rounded-sm p-3 text-weiss no-underline outline-offset-2 hover:text-weiss focus-visible:outline-tinte md:max-lg:p-2',
                        GLASUR[mitTagen.indexOf(g) % GLASUR.length],
                      )}
                    >
                      {g.uhrzeitVon ? (
                        <span className="flex flex-wrap items-baseline font-display text-24 leading-none font-bold tabular-nums">
                          {g.uhrzeitVon}
                          {g.uhrzeitBis ? <span className="text-18 leading-tight">–{g.uhrzeitBis}</span> : null}
                        </span>
                      ) : null}
                      <span className="leading-tight font-bold wrap-anywhere hyphens-auto">{g.name}</span>
                      <span className="text-16 leading-snug wrap-anywhere hyphens-auto">
                        {t('arkade.mitglieder', { anzahl: g.mitglieder })}
                        {g.ort ? <span className="block">{g.ort}</span> : null}
                      </span>
                      {g.leitung < MIN_ERWACHSENE ? (
                        <span className="self-start rounded-pill bg-lampe px-2.5 text-16 font-bold text-tinte">
                          {t('leitungFehlt', { anzahl: MIN_ERWACHSENE - g.leitung })}
                        </span>
                      ) : null}
                    </NextLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
