import '@/app/gestaltung/tafel.css';
import { ArrowRight, Check } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Speisenvorrat } from '@/components/ehrenamt/Speisen';
import { Gedeck, Tafelplatz, Tafeltuch, Tischkarte } from '@/components/ehrenamt/Tafelteile';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { freieTeller, type OeffentlicheTafel } from '@/lib/ehrenamt/oeffentlich';
import { funktionAn } from '@/lib/funktionen';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/** Sprungziel der Tafel auf der Seite des Termins */
export const TAFEL_ANKER = 'tafel';

/**
 * Die gemeinsame Tafel auf der Seite eines Termins (Welle 30): das Tuch mit vollen und leeren Tellern, nur Zahlen und nie ein Name. Kein
 * Skript; ob jemand angemeldet ist, weiß die statische Seite nicht, das klärt die Anmeldung. Ist alles da, steht nur noch der Satz.
 */
export async function Tafel({ tafel }: { tafel: OeffentlicheTafel }) {
  const sprache = (await getLocale()) as Locale;
  const [t, konten] = await Promise.all([getTranslations('tafel'), funktionAn('konten')]);
  const frei = freieTeller(tafel.gedecke);
  // Dieselbe Tafel in „Mein Bereich“ (`id` in `mein-bereich/ehrenamt/Tafel.tsx`)
  const ziel = `tafel-${tafel.veranstaltungId}-${tafel.datum}`;
  return (
    <section id={TAFEL_ANKER} aria-labelledby="tafel-titel" className="scroll-mt-20 overflow-clip bg-(--minzgrund) print:hidden">
      <Speisenvorrat speisen={tafel.gedecke.map((g) => g.speise)} />
      <div className="mx-auto max-w-(--container-inhalt) px-4 py-12 md:px-8 md:py-16">
        <h2 id="tafel-titel" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-36 leading-tight font-bold md:text-48">
          {t('titel')}
          {vorfuehrung() ? <span className="bg-weiss px-3 py-0.5 text-18 leading-normal text-tinte">{t('beispiel')}</span> : null}
        </h2>
        <p className="mt-2 text-20 leading-snug font-bold text-balance md:text-24 lg:mb-8">
          {frei ? (
            <>
              {t('zusammen')} <span className="block font-normal">{t('nochFrei', { n: frei })}</span>
            </>
          ) : (
            t('gedeckt')
          )}
        </p>
        <Tafeltuch data-dicht="alle">
          {tafel.gedecke.map((g) => {
            const leer = g.teller - g.vergeben;
            return (
              <Tafelplatz key={g.speise}>
                <Gedeck speise={g.speise} teller={g.teller} vergeben={g.vergeben} />
                <Tischkarte>
                  <h3 className="text-20 leading-tight font-bold hyphens-auto md:text-24">{t(`speise.${g.speise}`)}</h3>
                  <p className="flex items-center gap-1.5 text-18 leading-snug">
                    {leer > 0 ? null : <Check aria-hidden strokeWidth={3} className="size-5 shrink-0" />}
                    {leer > 0 ? t('frei', { n: leer }) : t('voll')}
                  </p>
                </Tischkarte>
              </Tafelplatz>
            );
          })}
        </Tafeltuch>
        {frei ? (
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 lg:mt-10">
            {konten ? (
              <Link
                href={{ pathname: '/anmelden', query: { weiter: pfadFuer({ pathname: '/mein-bereich/ehrenamt', hash: ziel }, sprache) } }}
                prefetch={false}
                className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
              >
                {t('mitbringen')}
                <ArrowRight aria-hidden className="size-5 shrink-0" />
              </Link>
            ) : null}
            <Link
              href="/kontakt"
              className="inline-flex min-h-12 items-center text-18 font-bold text-gruen-950 underline decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-4"
            >
              {t('ohneKonto')}
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
