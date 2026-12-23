import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { OrgCard } from '@/components/website/OrgCard';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Text } from '@/components/website/Text';
import { netzwerkZielSprache } from '@/lib/dachverband/netzwerk';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { IgmgInhalt } from '@/lib/validierung/seiteninhalte/igmg';
import { SPIEGEL } from './spiegel';

/**
 * Reiter „Struktur“ (design/IGMGInfo.dc.html Z. 68–95; Plan Marktstart P1): Leitung der Zentrale (Präsidium und
 * erweiterter Vorstand), Organe laut Satzung, drei Organisationsstufen, Fachvereine und Einrichtungen sowie die vier
 * Organisationskarten mit Kurzbeschreibung. Gremien und Fachvereine entfallen, solange sie leer sind.
 * Fachvereine mit belegter Adresse verlinken nach außen wie die Verweisliste (`hrefLang`, sichtbarer Sprachhinweis beim
 * Rückfall, Linkname mit Kontext, K-14: nur Links).
 */
export async function Struktur({ inhalt, sprache }: { inhalt: IgmgInhalt; sprache: Sprache }) {
  const [t, td] = await Promise.all([getTranslations('igmg'), getTranslations('dachverband')]);
  const stufen = [
    { titel: t('stufe1Titel'), text: t('stufe1Text'), klasse: 'bg-gold text-tinte lg:min-h-64' },
    { titel: t('stufe2Titel'), text: t('stufe2Text'), klasse: 'bg-salbei text-weiss lg:min-h-88' },
    { titel: t('stufe3Titel'), text: t('stufe3Text'), klasse: 'bg-zypresse text-weiss lg:min-h-112' },
  ];
  const sprachHinweis: Partial<Record<Sprache, string>> = { de: td('aufDeutsch'), tr: td('aufTuerkisch'), en: td('aufEnglisch') };
  const { gremien, fachvereine } = inhalt.struktur;
  return (
    <>
      <section aria-labelledby="igmg-zentralverband" className={cn(SPIEGEL, 'py-abschnitt')}>
        <h2 id="igmg-zentralverband" className="text-display-2 font-bold text-balance">
          {t('strukturTitel')}
        </h2>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="text-30 leading-tight font-bold">{t('praesidium')}</h3>
            <Text feld={inhalt.struktur.praesidium} sprache={sprache} als="p" className="text-18 text-pretty" />
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="text-30 leading-tight font-bold">{t('ausschuss')}</h3>
            <Text feld={inhalt.struktur.ausschuss} sprache={sprache} als="p" className="text-18 text-pretty" />
          </div>
        </div>
      </section>
      {gremien.de.trim() ? (
        <section aria-labelledby="igmg-gremien" className={cn(SPIEGEL, 'pb-abschnitt')}>
          <h2 id="igmg-gremien" className="text-display-2 font-bold text-balance">
            {t('gremienTitel')}
          </h2>
          <Text feld={gremien} sprache={sprache} als="p" className="max-w-einleitung text-20 leading-einleitung text-pretty" />
        </section>
      ) : null}
      {/* Drei Stufen als Treppe: Die Moscheegemeinde trägt, darauf bauen Region und Zentrale auf */}
      <section aria-labelledby="igmg-orgstruktur" className="bg-sand">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
          <h2 id="igmg-orgstruktur" className="text-display-2 font-bold text-balance">
            {t('organisationsstrukturTitel')}
          </h2>
          <ol className="grid items-end gap-2 md:grid-cols-3">
            {stufen.map(({ titel, text, klasse }, i) => (
              <li key={titel} className={cn('flex h-full flex-col gap-2 rounded-lg p-6 md:h-auto md:min-h-56 lg:p-8', klasse)}>
                <span aria-hidden className="mb-auto pb-6 zeit text-display-1 leading-none! font-bold">
                  {i + 1}
                </span>
                <h3 className="text-24 leading-tight font-bold break-words lg:text-30">{titel}</h3>
                <p className="text-18 leading-snug text-pretty">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {fachvereine.length ? (
        <section aria-labelledby="igmg-fachvereine" className={cn(SPIEGEL, 'py-abschnitt')}>
          <h2 id="igmg-fachvereine" className="text-display-2 font-bold text-balance lg:sticky lg:top-10 lg:self-start">
            {t('fachvereineTitel')}
          </h2>
          <ul className="flex flex-col border-b-2 border-tinte">
            {fachvereine.map((verein) => {
              const eigene = verein.url?.[sprache];
              const href = verein.url ? (eigene ?? verein.url.de) : null;
              // Sprache des Ziels aus dem Netzwerk-Verzeichnis, wenn die Adresse dort steht (Sabah Ülkesi: Türkisch, auch
              // in gespeicherten Fassungen nur unter „de“); sonst gilt ohne eigene Adresse die deutsche Seite (Hinweis, K-02)
              const zielSprache: Sprache = (href ? netzwerkZielSprache(href, sprache) : null) ?? (eigene ? sprache : 'de');
              const hinweis = zielSprache !== sprache ? sprachHinweis[zielSprache] : undefined;
              const sichtbar = hinweis ? `${verein.name} ${hinweis}` : verein.name;
              return (
                <li
                  key={verein.name}
                  id={`struktur-${verein.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}`}
                  className={cn(
                    'group relative grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-0.5 border-t-2 border-tinte py-4 md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-8',
                    href && 'transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand',
                  )}
                >
                  {/* Jede Einrichtung hat ihre eigene Fliese aus dem Namen, als Stern geschnitten */}
                  <span
                    aria-hidden
                    className="block sternform motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:group-hover:rotate-45 max-md:row-span-2"
                  >
                    <Fliese kennung={verein.name} className="aspect-square h-auto w-full" />
                  </span>
                  <h3 className="text-24 leading-tight font-bold max-md:pr-14 md:text-30">
                    {href ? (
                      <a
                        href={href}
                        hrefLang={zielSprache}
                        rel="noopener noreferrer"
                        aria-label={`${sichtbar}: ${td('externeSeite')}`}
                        className="inline-flex min-h-12 flex-wrap items-center gap-x-2 text-tinte no-underline after:absolute after:inset-0 hover:text-tinte"
                      >
                        <span>{verein.name}</span>
                        {hinweis ? <span className="font-text text-16 font-normal text-tinte-2">{hinweis}</span> : null}
                        <ArrowUpRight
                          aria-hidden
                          className="absolute top-1/2 right-1 size-7 shrink-0 -translate-y-1/2 text-koralle motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:group-hover:rotate-45"
                        />
                      </a>
                    ) : (
                      verein.name
                    )}
                  </h3>
                  <Text
                    feld={verein.bereich}
                    sprache={sprache}
                    als="p"
                    className="pr-12 text-18 leading-snug text-pretty text-tinte-2 max-md:col-start-2"
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <section
        aria-labelledby="igmg-organisationen"
        className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 pb-abschnitt md:px-8"
      >
        <h2 id="igmg-organisationen" className="text-display-2 font-bold text-balance">
          {t('organisationenTitel')}
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <OrgCard org="at" desc={t('orgBeschreibung_at')} />
          <OrgCard org="kt" desc={t('orgBeschreibung_kt')} />
          <OrgCard org="gt" desc={t('orgBeschreibung_gt')} />
          <OrgCard org="kgt" desc={t('orgBeschreibung_kgt')} />
        </div>
      </section>
    </>
  );
}
