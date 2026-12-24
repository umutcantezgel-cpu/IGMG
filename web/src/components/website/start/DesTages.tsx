import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Serlevha, SerlevhaBlatt } from '@/components/website/Serlevha';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { arabischeZahl, VERSENDE } from '@/lib/quran/satz';
import { surenName } from '@/lib/quran/surennamen';
import type { DesTages as DesTagesDaten } from '@/server/queries/des-tages';

const LINK =
  'inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:decoration-gruen-700';

/**
 * Vers und Hadith des Tages auf der Startseite (AUFTRAG 3.10, Kür K-A): nur, wenn die Liste „des Tages“ der
 * Verwaltung mindestens einen Eintrag hat. Arabisch aus dem Import (`lang="ar" dir="rtl"`), Übersetzung nur aus
 * freigegebenen Fassungen – sonst ein ehrlicher Hinweis. Versende und Ziffern aus Unicode-Codepunkten. Statisch.
 * Als Serlevha gesetzt, die gerahmte Doppelseite am Anfang einer Handschrift (ADR 0055).
 */
export async function DesTages({ daten, sprache }: { daten: DesTagesDaten; sprache: Locale }) {
  const { vers, hadith } = daten;
  if (!vers && !hadith) return null;
  const t = await getTranslations('desTages');
  const uebersetzung = (u: { text: string; quelle: string } | undefined) =>
    u ? (
      <div className="flex flex-col gap-2 text-center">
        <p className="font-feder text-20 leading-einleitung text-balance md:text-24">{u.text}</p>
        <p className="text-16 text-tinte-2">{t('uebersetzung', { quelle: u.quelle })}</p>
      </div>
    ) : (
      <p className="text-center text-18 text-balance text-tinte-2">{t('keineUebersetzung')}</p>
    );
  const titel = vers && hadith ? t('titel') : vers ? t('versTitel') : t('hadithTitel');
  return (
    <section aria-labelledby="des-tages-titel" className="overflow-x-clip bg-sand">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-14 md:px-8">
        <Abschnittskopf id="des-tages-titel" titel={titel} text={t('text')} />
        <Serlevha doppelt={Boolean(vers && hadith)}>
          {vers ? (
            <SerlevhaBlatt
              id="vers-des-tages"
              koran
              titel={t('versTitel')}
              arabisch={vers.verse.map((v) => (
                <span key={v.nr}>
                  {v.textAr} {VERSENDE}
                  {arabischeZahl(v.nr)}
                </span>
              ))}
              laenge={vers.verse.reduce((n, v) => n + v.textAr.length, 0)}
              uebersetzung={uebersetzung(vers.uebersetzung[sprache])}
              quelle={t('versQuelle', { sure: surenName(vers.sure, vers.sureName, sprache), vers: String(vers.verse[0]?.nr ?? '') })}
              link={
                <Link href={{ pathname: '/quran/[sure]', params: { sure: String(vers.sure) } }} className={LINK}>
                  <span>{t('zumVers')}</span>
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              }
            />
          ) : null}
          {hadith ? (
            <SerlevhaBlatt
              id="hadith-des-tages"
              titel={t('hadithTitel')}
              arabisch={hadith.textAr}
              laenge={hadith.textAr.length}
              uebersetzung={uebersetzung(hadith.uebersetzung[sprache])}
              quelle={t('hadithQuelle', { nummer: hadith.nummer })}
              link={
                <Link href="/hadith" className={LINK}>
                  <span>{t('zumHadith')}</span>
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              }
            />
          ) : null}
        </Serlevha>
      </div>
    </section>
  );
}
