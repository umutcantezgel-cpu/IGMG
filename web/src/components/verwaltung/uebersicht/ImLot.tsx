import '@/app/gestaltung/lot.css';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { datumLang } from '@/lib/i18n/format';
import type { Betriebslage, Klemme } from '@/server/queries/verwaltung/betriebslage';

/** Zickzack auf dem Schaft: 22 Einheiten breit je Welle, doppelt so weit wie der Weg der Drehung */
const WELLE = Array.from({ length: 16 }, () => 'l11 -13 l11 13').join(' ');

/** Drehbare Steinsäule; `klemmt` = sie steht schief und dreht sich nicht */
function Saeule({ klemmt, className }: { klemmt: boolean; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 240" data-klemmt={klemmt || undefined} className={`lot-saeule overflow-visible ${className}`}>
      <defs>
        <clipPath id="lot-schaft">
          <path d="M26 56H70V204H26Z" />
        </clipPath>
        <linearGradient id="lot-licht">
          <stop offset="0" stopColor="var(--color-gruen-950)" stopOpacity="0.6" />
          <stop offset="0.35" stopColor="var(--tag-weiss)" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="var(--color-gruen-950)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--color-gruen-950)" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <g className="lot-oben">
        <g clipPath="url(#lot-schaft)">
          <path d="M26 56H70V204H26Z" className="fill-minze" />
          <g className="lot-schwung">
            <g className="lot-schaft">
              {Array.from({ length: 7 }, (_, i) => (
                <path key={i} d={`M4 ${78 + i * 22} ${WELLE}`} fill="none" strokeWidth="7" className="stroke-zypresse" />
              ))}
            </g>
          </g>
          <path d="M26 56H70V204H26Z" fill="url(#lot-licht)" />
        </g>
        <path d="M10 8H86V20H10Z" className="fill-zypresse" />
        <path d="M16 20H80V30H74V38H68V46H28V38H22V30H16Z" className="fill-salbei" />
        <path d="M22 46H74V56H22Z" className="fill-gold" />
        <path d="M22 204H74V214H22Z" className="fill-gold" />
      </g>
      <path d="M16 214H80V226H16Z" className="fill-salbei" />
      <path d="M8 226H88V240H8Z" className="fill-zypresse" />
    </svg>
  );
}

/**
 * Wie es um den Betrieb steht (Welle 28, ADR 0055): Klemmt etwas, steht es mit seinem Weg gleich unter der Bühne. Sonst schließt die
 * Übersicht mit der Säule, die sich dreht. Welche Fragen gestellt werden, steht in `ladeBetriebslage`; genannt wird nur, was
 * beantwortet ist.
 */
export async function ImLot({ lage }: { lage: Betriebslage }) {
  const t = await getTranslations('verwaltung.uebersicht.lot');
  const satz = (k: Klemme) =>
    t(`klemmt.${k.art}`, {
      ...('anzahl' in k ? { anzahl: k.anzahl } : {}),
      ...('bis' in k ? { bis: datumLang(new Date(`${k.bis}T12:00:00Z`), 'de') } : {}),
      ...('am' in k ? { am: datumLang(k.am, 'de') } : {}),
    });
  if (lage.klemmt.length)
    return (
      <section
        aria-labelledby="im-lot"
        className="lot grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 bg-sand px-4 max-md:-mx-4 md:gap-x-8 md:px-8 gross:grid-cols-[minmax(0,1fr)]"
      >
        <Saeule klemmt className="mt-4 h-40 self-end md:h-48 gross:hidden" />
        <div className="flex flex-col gap-2 self-center py-5 md:py-6">
          <h2 id="im-lot" className="text-24 leading-tight font-bold md:text-30">
            {t('klemmtTitel')}
          </h2>
          <ul>
            {lage.klemmt.map((k) => (
              <li key={k.art} className="border-t border-linie first:border-0">
                <NextLink
                  href={k.pfad}
                  className="flex min-h-12 items-center justify-between gap-4 py-2 text-18 leading-snug text-tinte no-underline hover:text-tinte hover:underline md:text-20"
                >
                  {satz(k)}
                  <ArrowRight aria-hidden className="size-6 shrink-0" />
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  const liste = new Intl.ListFormat('de', { type: 'conjunction' }).format(lage.geprueft.map((p) => t(`pruefung.${p}`)));
  return (
    <section
      aria-labelledby="im-lot"
      className="lot mt-10 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 bg-sand px-4 max-md:-mx-4 md:gap-x-12 md:px-12 gross:grid-cols-[minmax(0,1fr)]"
    >
      <Saeule klemmt={false} className="-mt-10 h-72 self-end gross:order-1 gross:mt-0 gross:h-40 gross:justify-self-center" />
      <div className="flex flex-col gap-2 self-center py-6 md:gap-3 md:py-8">
        <h2 id="im-lot" className="text-30 leading-tight font-bold md:text-48">
          {t('titel')}
        </h2>
        <p className="text-18 leading-snug md:text-20">{t('geprueft', { liste })}</p>
        <p className="max-w-text text-18 leading-snug text-tinte-2">{t('geschichte')}</p>
        <NextLink
          href="/verwaltung/startklar"
          className="inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
        >
          {t('alle')}
          <ArrowRight aria-hidden className="size-5" />
        </NextLink>
      </div>
    </section>
  );
}
