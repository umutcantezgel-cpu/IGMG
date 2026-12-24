import '@/app/gestaltung/tafel.css';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Speisenvorrat } from '@/components/ehrenamt/Speisen';
import { Tischkarte } from '@/components/ehrenamt/Tafelteile';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { freieTeller } from '@/lib/ehrenamt/oeffentlich';
import { uhrzeit } from '@/lib/i18n/format';
import { localeFuer } from '@/lib/lernen/ansicht';
import { cn } from '@/lib/utils';
import type { Tafel } from '@/server/queries/mein-bereich/ehrenamt';
import { type Tafelworte, Tisch } from './Tisch';
import { tagesworte } from './tagesworte';

const EIN_TAG = 86_400_000;

/**
 * Die gemeinsamen Tafeln in „Mein Bereich“ (Welle 30), über der Dienstwand: je Termin ein Tuch mit den Tellern aller Speisen. Die
 * nächste liegt ausgebreitet da, weitere sind zusammengelegt und gehen beim Antippen auf. Fällt eine aus, bleibt ihr Tuch gefaltet.
 */
export async function Tafeln({ tafeln, jetzt, sprache }: { tafeln: readonly Tafel[]; jetzt: Date; sprache: Locale }) {
  if (!tafeln.length) return null;
  const t = await getTranslations('tafel');
  const { tag } = tagesworte(jetzt, sprache);
  const worte: Tafelworte = {
    bringe: t('bringe'),
    dochNicht: t('dochNicht'),
    dabei: t('sieBringen'),
    sie: t('sie'),
    voll: t('voll'),
    gedeckt: t('gedeckt'),
    zurueck: t('zurueck'),
    faelltAus: t('faelltAus'),
    geradeVoll: t('geradeVoll'),
    vorbei: t('vorbei'),
    grenze: t('grenze'),
    kurzVorher: t('kurzVorher'),
    fehler: t('fehler'),
  };
  const liste = new Intl.ListFormat(localeFuer(sprache));
  const kontakt = pfadFuer('/kontakt', sprache);
  const liegt = tafeln.find((x) => !x.faelltAus);

  return (
    <div className="flex flex-col gap-10">
      <Speisenvorrat speisen={tafeln.flatMap((x) => (x.faelltAus ? [] : x.gedecke.map((g) => g.speise)))} />
      {tafeln.map((x) => {
        const titel = textMitSprache(x.termin.titel, sprache);
        const ort = textMitSprache(x.termin.ort, sprache, { platzhalter: true });
        const hinweis = textMitSprache(x.hinweis, sprache);
        const id = `tafel-${x.schluessel}`;
        const zeit = x.termin.ganztaegig ? null : uhrzeit(x.beginn, sprache);
        const frei = freieTeller(x.gedecke.map((g) => ({ teller: g.teller, vergeben: g.andere + Number(g.dabei) })));
        const eigene = x.gedecke.filter((g) => g.dabei).map((g) => t(`speise.${g.speise}`));
        const offen = x === liegt || x.faelltAus;
        const kopf = (
          <>
            <h2
              id={`${id}-titel`}
              lang={titel.lang}
              className={cn(
                'leading-tight font-bold text-balance hyphens-auto',
                offen ? 'text-30 md:text-36 gross:text-24' : 'text-24 gross:text-20',
              )}
            >
              {titel.text}
            </h2>
            <p className="text-20 leading-snug">
              {tag(x.datum)}
              {zeit ? <>, {x.faelltAus ? <s>{zeit}</s> : <strong className="whitespace-nowrap tabular-nums">{zeit}</strong>}</> : null}
              {ort.text ? (
                <span lang={ort.lang} className="block">
                  {ort.text}
                </span>
              ) : null}
            </p>
          </>
        );
        if (x.faelltAus)
          return (
            <section key={id} id={id} aria-labelledby={`${id}-titel`} className="scroll-mt-6">
              {kopf}
              <div className="tafel-tuch tafel-falte">
                <Tischkarte className="max-w-fit text-24 leading-tight font-bold">{t('faelltAus')}</Tischkarte>
              </div>
            </section>
          );
        const tisch = (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-8">
              <p className="text-20 leading-snug font-bold text-balance">{frei ? t('einleitung') : t('gedeckt')}</p>
              <Link
                href={{ pathname: '/veranstaltungen/[slug]', params: { slug: x.termin.slug } }}
                prefetch={false}
                className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 print:hidden"
              >
                {t('zumTermin')}
                <span className="sr-only">: {titel.text}</span>
                <ArrowRight aria-hidden className="size-5 shrink-0" />
              </Link>
            </div>
            {hinweis.text ? (
              <Tischkarte lang={hinweis.lang} className="tafel-satz mt-3 mb-1 text-20 leading-snug text-pretty lg:mb-6">
                {hinweis.text}
              </Tischkarte>
            ) : null}
            <div className="tafel-tisch">
              <Tisch
                plaetze={x.gedecke.map((g) => ({ ...g, name: t(`speise.${g.speise}`), frei: t('frei', { n: g.teller - g.andere }) }))}
                lage={x.beginn <= jetzt ? 'laeuft' : 'offen'}
                bald={x.beginn.getTime() - jetzt.getTime() < EIN_TAG}
                gedeckt={frei === 0}
                kontakt={kontakt}
                worte={worte}
              />
              <span aria-hidden className="tafel-glanz" data-gedeckt={frei === 0 || undefined} />
            </div>
          </>
        );
        if (offen)
          return (
            <section key={id} id={id} aria-labelledby={`${id}-titel`} className="scroll-mt-6">
              {kopf}
              {tisch}
            </section>
          );
        return (
          <details key={id} id={id} className="tafel-spaeter scroll-mt-6">
            <summary className="tafel-tuch tafel-falte cursor-pointer">
              <Tischkarte className="flex items-center gap-4 gross:flex-col gross:items-start gross:gap-1">
                <div className="min-w-0 flex-1">
                  {kopf}
                  <p className={cn('text-18 leading-snug', eigene.length && 'font-bold')}>
                    {eigene.length ? t('stehtAn', { speise: liste.format(eigene) }) : frei ? t('nochFrei', { n: frei }) : t('gedeckt')}
                  </p>
                </div>
                <ChevronDown aria-hidden className="tafel-pfeil size-6 shrink-0 print:hidden" />
              </Tischkarte>
            </summary>
            {tisch}
          </details>
        );
      })}
    </div>
  );
}
