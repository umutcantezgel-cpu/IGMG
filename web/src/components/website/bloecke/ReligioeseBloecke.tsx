import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Tafel } from '@/components/website/Tafel';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import { surenName } from '@/lib/quran/surennamen';
import type { BlockVon } from '@/lib/validierung/bloecke';
import { ladeHadith, ladeVerse } from '@/server/queries/bloecke';
import { BlockRahmen } from './hilfen';

/**
 * Verweis-Bausteine „Koranvers“ und „Hadith“ (ADR 0030): Der arabische Text kommt unverändert aus der importierten
 * Quelle (lang="ar", dir="rtl"), eine Übersetzung nur, wenn sie freigegeben ist – mit Angabe der Übersetzung. Fehlt
 * etwas, steht ein ehrlicher Hinweis statt eines erfundenen Texts. Gesetzt als Schrifttafel (ADR 0055): Muster nur im
 * Rahmen, nie hinter dem Text; Koran in der Koranschrift.
 */
const LEER = 'flex flex-col gap-3 border-y-2 border-tinte py-6';
const FELD = 'flex flex-col gap-6';

export async function VersAnsicht({ b, sprache }: { b: BlockVon<'vers'>; sprache: Sprache }) {
  const [t, daten] = await Promise.all([getTranslations({ locale: sprache, namespace: 'bloecke' }), ladeVerse(b.sure, b.von, b.bis)]);
  const stelle =
    b.von === b.bis ? t('versStelle', { sure: b.sure, vers: b.von }) : t('verseStelle', { sure: b.sure, von: b.von, bis: b.bis });
  if (!daten)
    return (
      <BlockRahmen>
        <div className={LEER}>
          <p className="font-display text-24 font-bold">{stelle}</p>
          <p className="text-18">{t('versFehlt')}</p>
        </div>
      </BlockRahmen>
    );
  const name = daten.name?.[sprache] || surenName(b.sure, daten.nameUmschrift ?? '', sprache);
  const uebersetzung = b.uebersetzung ? daten.uebersetzungen[sprache] : undefined;
  const id = `b-${b.id}`;
  return (
    <BlockRahmen beschriftung={id}>
      <Tafel
        glasur="tuerkis"
        guertel={
          <>
            <span id={id} className="font-display text-20 font-bold text-balance md:text-24">
              {name ? t('sureName', { name }) : null} {stelle}
            </span>
            <Link
              href={{ pathname: '/quran/[sure]', params: { sure: String(b.sure) } }}
              className="inline-flex min-h-12 items-center gap-2 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-weiss"
            >
              {t('imKoranLesen')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </>
        }
      >
        <div className={FELD}>
          <blockquote lang="ar" dir="rtl" className="font-quran text-arabisch-1 text-tinte">
            {daten.verse.map((v) => (
              <span key={v.nr}>
                {v.textAr}
                {'\u00a0'}
                <span
                  lang={sprache}
                  dir="ltr"
                  className="inline-flex size-10 items-center justify-center bg-gruen-100 align-middle font-display text-16 font-bold text-tinte tabular-nums sternform"
                >
                  {v.nr}
                </span>{' '}
              </span>
            ))}
          </blockquote>
          {uebersetzung ? (
            <div className="flex flex-col gap-3 border-t-2 border-gold pt-5">
              <p className="text-20 leading-einleitung text-pretty md:text-24">
                {uebersetzung.verse.map((v) => (
                  <span key={v.nr}>
                    <sup className="font-bold">{v.nr}</sup> {v.text}{' '}
                  </span>
                ))}
              </p>
              <p className="text-16 text-tinte-2">{t('uebersetzungVon', { name: uebersetzung.uebersetzer, titel: uebersetzung.titel })}</p>
            </div>
          ) : b.uebersetzung ? (
            <p className="border-t-2 border-gold pt-5 text-18">{t('uebersetzungFolgt')}</p>
          ) : null}
        </div>
      </Tafel>
    </BlockRahmen>
  );
}

export async function HadithAnsicht({ b, sprache }: { b: BlockVon<'hadith'>; sprache: Sprache }) {
  const [t, daten] = await Promise.all([getTranslations({ locale: sprache, namespace: 'bloecke' }), ladeHadith(b.sammlung, b.nummer)]);
  const sammlung = daten ? daten.sammlungName[sprache] || daten.sammlungName.de : t(`sammlung.${b.sammlung}`);
  const bezug = t('hadithBezug', { sammlung, nummer: b.nummer });
  const uebersetzung = daten?.uebersetzungen[sprache];
  const id = `b-${b.id}`;
  return (
    <BlockRahmen beschriftung={id}>
      <Tafel
        glasur="kobalt"
        guertel={
          <span id={id} className="font-display text-20 font-bold text-balance md:text-24">
            {bezug}
          </span>
        }
      >
        <div className={FELD}>
          {daten?.textAr ? (
            <blockquote lang="ar" dir="rtl" className="font-arabic text-arabisch-1 text-tinte">
              {daten.textAr}
            </blockquote>
          ) : null}
          {uebersetzung ? (
            <div className="flex flex-col gap-3 border-t-2 border-gold pt-5">
              <p className="text-20 leading-einleitung text-pretty md:text-24">{uebersetzung.text}</p>
              <p className="text-16 text-tinte-2">{t('hadithUebersetzungVon', { name: uebersetzung.uebersetzer })}</p>
            </div>
          ) : (
            <p className={daten?.textAr ? 'border-t-2 border-gold pt-5 text-18' : 'text-18'}>
              {daten?.textAr ? t('uebersetzungFolgt') : t('hadithFolgt')}
            </p>
          )}
        </div>
      </Tafel>
    </BlockRahmen>
  );
}
