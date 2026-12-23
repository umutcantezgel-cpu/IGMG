import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';
import { ThemaBild } from './ThemaFliese';
import type { ThemaAnzeige } from './typen';

/**
 * Schluss eines langen Erklärtextes: das nächste Thema als Reddâde (ADR 0055, Welle 6) – in Handschriften steht das erste Wort der
 * nächsten Seite schräg am unteren Rand –, daneben sein Bild. Das vorige Thema steht oben an der Wand (`Nischenwand`).
 * Server-Komponente.
 */
export function ThemaWeiter({ naechster, text }: { naechster: ThemaAnzeige; text: string }) {
  return (
    <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
      <Link
        href={{ pathname: '/islamisches-wissen/[thema]', params: { thema: naechster.schluessel } }}
        rel="next"
        className="flex flex-col text-gruen-700 no-underline hover:text-koralle md:flex-row-reverse md:items-stretch md:justify-between"
      >
        <ThemaBild slug={naechster.schluessel} beschriftung={naechster.label.text} className="h-56 shrink-0 md:h-80 md:w-2/5 lg:h-96" />
        <span className="reddade-feld">
          <span className="reddade">
            <span className="text-18 font-bold">{text}</span>
            <span className="flex items-center gap-4 md:gap-6">
              <span lang={naechster.label.lang} className={klassen('reddade-wort', naechster.label.text.length > 18 && 'reddade-lang')}>
                {naechster.label.text}
              </span>
              <ArrowRight aria-hidden className="size-9 shrink-0 md:size-14" />
            </span>
          </span>
        </span>
      </Link>
    </div>
  );
}
