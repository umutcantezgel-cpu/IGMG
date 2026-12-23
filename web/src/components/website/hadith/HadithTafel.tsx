import { getLocale, getTranslations } from 'next-intl/server';
import { Tafel } from '@/components/website/Tafel';
import type { Locale } from '@/i18n/routing';
import { gepruefteUebersetzung, stelle } from '@/lib/hadith/anzeige';
import { klassen } from '@/lib/klassen';
import type { HadithEintrag } from '@/server/queries/hadith';

/** Ab dieser Länge steht der arabische Text eine Stufe kleiner, damit die Tafel eine Tafel bleibt. */
const LANG = 700;

/**
 * Ein Hadith als Levha (ADR 0055): der arabische Wortlaut der Quelle im gerundeten Feld, darunter die geprüfte Übersetzung
 * in der Buchschrift – ohne Prüfung steht dort nur, dass sie in Arbeit ist –, im Gürtel der Bezug.
 */
export async function HadithTafel({ hadith: h, sammlungName }: { hadith: HadithEintrag; sammlungName: string }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('hadith.buch');
  const s = stelle(h.buchNr, h.imBuchNr);
  const ue = gepruefteUebersetzung(h.uebersetzungen, sprache);
  return (
    <div className="@container">
      <Tafel
        glasur="kobalt"
        guertel={
          <>
            <span className="zeit text-20 md:text-24">
              {sammlungName} {h.nummer}
            </span>
            <span>{s.hadith === null ? t('stelleBuch', { buch: s.buch }) : t('stelle', { buch: s.buch, hadith: s.hadith })}</span>
            {ue ? null : <span className="text-gold">{t('uebersetzungInArbeit')}</span>}
          </>
        }
      >
        <blockquote className="flex flex-col gap-8">
          <p
            lang="ar"
            dir="rtl"
            className={klassen(
              'leading-loose text-pretty',
              h.textAr.length > LANG
                ? 'text-24 md:text-30 md:leading-loose'
                : 'text-24 md:text-36 md:leading-loose lg:text-48 lg:leading-loose',
            )}
          >
            {h.textAr}
          </p>
          {ue ? (
            <div className="flex flex-col gap-3 border-t-2 border-gold pt-6">
              <p lang={sprache} className="max-w-[30em] font-feder text-20 leading-relaxed text-pretty md:text-30 md:leading-snug">
                {ue.text}
              </p>
              <p className="text-18 text-tinte-2">{t('uebersetzungVon', { uebersetzer: ue.uebersetzer })}</p>
            </div>
          ) : null}
        </blockquote>
      </Tafel>
    </div>
  );
}
