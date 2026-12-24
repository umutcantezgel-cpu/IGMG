import '@/app/gestaltung/aushang.css';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Vorschaubild } from '@/components/verwaltung/formularstand/Vorschaubild';
import { dingFuerNachricht } from '@/components/website/nachrichten/bildwahl';
import { Dingbild } from '@/components/website/ornament/Dinge';
import { Fliese } from '@/components/website/ornament/Fliese';
import type { BildWahl } from '@/server/queries/verwaltung/medien';

/**
 * Eine neue Neuigkeit ist auf der Website zu sehen: Ihr Blatt (Bild, Rubrik und Titel wie in der Vorschau) fällt an den Nagel
 * und schwingt einmal aus, daneben „Es hängt.“, die Meldung dazu (`text`: angelegt oder veröffentlicht) und der Weg dorthin.
 */
export async function EsHaengt({
  neuigkeit,
  rubrik,
  bild,
  text,
}: {
  neuigkeit: { slug: string; titel: string; kategorie: string };
  rubrik?: string;
  bild?: BildWahl;
  text: string;
}) {
  const t = await getTranslations('verwaltung.neuigkeiten');
  const ding = dingFuerNachricht(neuigkeit);
  return (
    <div className="eshaengt bg-zypresse text-weiss">
      <div
        aria-hidden
        data-taglicht=""
        className="eshaengt-blatt motion-safe:animate-[blatt-haengt_1.1s_var(--ease-austritt)_var(--dauer-wechsel)_both]"
      >
        <span className="relative block aspect-16/10 overflow-clip">
          <Vorschaubild bild={bild}>
            {ding ? (
              <Dingbild name={ding} className="absolute inset-0 size-full" />
            ) : (
              <Fliese kennung={neuigkeit.slug} className="absolute inset-0 size-full" />
            )}
          </Vorschaubild>
        </span>
        {rubrik ? <span className="text-16 leading-tight font-bold text-gruen-800">{rubrik}</span> : null}
        <span className="line-clamp-3 font-display text-18 leading-tight font-bold wrap-break-word hyphens-auto">{neuigkeit.titel}</span>
        <span className="aushang-nadel sternform" />
      </div>
      <div role="status" className="flex flex-col gap-2">
        <p className="font-display text-36 leading-none font-bold md:text-anzeige-64">{t('haengt')}</p>
        <p className="text-18 leading-snug md:text-20">{text}</p>
      </div>
      <NextLink
        href={`/nachrichten/${neuigkeit.slug}`}
        prefetch={false}
        className="eshaengt-weg inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-gold px-8 text-20 leading-tight font-bold text-tinte no-underline outline-weiss hover:bg-weiss hover:text-tinte"
      >
        {t('oeffentlichAnsehen')}
        <ArrowRight aria-hidden className="size-5" />
      </NextLink>
    </div>
  );
}
