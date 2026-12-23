import type { JSONContent } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import { RichText } from '@/components/website/RichText';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { THEMEN } from '@/lib/validierung/formulare/newsletter';
import { Briefmarke } from './Briefmarke';

/** Entwertung über den Marken: Rundstempel mit dem Versandtag und die Wellen der Stempelmaschine. Dekorativ, das Datum steht darüber. */
function Poststempel({ datum }: { datum: string }) {
  return (
    <svg viewBox="0 0 300 120" aria-hidden className="absolute -top-2 -left-24 w-72 -rotate-6 text-tinte">
      <g fill="none" stroke="currentColor" strokeWidth="3">
        <circle cx="60" cy="60" r="55" />
        <path d="M24.3 47a38 38 0 0 1 71.4 0M24.3 73a38 38 0 0 0 71.4 0" strokeWidth="1.500" />
        {[24, 42, 60, 78, 96].map((y) => (
          <path key={y} d={`M122 ${y}q15-12 30 0t30 0 30 0 30 0 30 0`} />
        ))}
      </g>
      <path d="M12 47h96M12 73h96" stroke="currentColor" strokeWidth="2" />
      <text x="60" y="66" textAnchor="middle" fontSize="17" fontWeight="700" fill="currentColor" className="font-display">
        {datum}
      </text>
    </svg>
  );
}

/**
 * Newsletter-Ausgabe zum Lesen (ADR 0055): das Blatt, wie es im Postfach ankam, oben rechts die Marken der Themen. Eine
 * versendete Ausgabe ist abgestempelt.
 */
export function AusgabeBlatt({
  themen,
  doc,
  versendetAm,
  hinweis,
}: {
  themen: readonly string[];
  doc: JSONContent | null;
  versendetAm: Date | null;
  hinweis?: string;
}) {
  const t = useTranslations('verwaltung.newsletter');
  const marken = THEMEN.filter((thema) => themen.includes(thema));
  const kurz = versendetAm
    ? new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' }).format(versendetAm)
    : null;
  return (
    <section aria-labelledby="newsletter-vorschau" className="schreibblatt flex flex-col gap-8 overflow-x-clip">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 border-b-2 border-tinte pb-10">
        <h2 id="newsletter-vorschau" className="text-18 font-bold text-tinte-2">
          {versendetAm ? datumOhneWochentag(versendetAm, 'de') : t('vorschau')}
        </h2>
        <div className="relative ms-auto">
          <ul className="flex flex-wrap justify-end gap-3">
            {marken.map((thema) => (
              <li key={thema} className="w-32 drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]">
                <Briefmarke thema={thema}>
                  <span className="text-16 leading-tight font-bold">{t(`themen.${thema}`)}</span>
                </Briefmarke>
              </li>
            ))}
          </ul>
          {kurz ? <Poststempel datum={kurz} /> : null}
        </div>
      </div>
      <RichText doc={doc} />
      {hinweis ? <p className="text-16 text-tinte-2">{hinweis}</p> : null}
    </section>
  );
}
