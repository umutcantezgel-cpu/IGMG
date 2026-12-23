import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SternNummer } from '@/components/website/quran/Sternwand';
import { Text, textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { HatimOeffentlich } from '@/lib/hatim/dienst';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { HatimLegende, HatimWand } from './HatimWand';

const KNOPF =
  'inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill px-7 text-20 font-bold no-underline outline-weiss transition duration-(--dauer-rueckmeldung)';
export const KNOPF_GOLD = `${KNOPF} bg-gold text-tinte hover:bg-weiss hover:text-tinte`;
export const KNOPF_LINIE = `${KNOPF} border-2 border-weiss text-weiss hover:bg-weiss hover:text-tinte`;

/** Kalendertag „JJJJ-MM-TT“ als Datum ohne Wochentag in der Sprache der Seite. */
export function tagText(datum: string, sprache: Locale): string {
  return datumOhneWochentag(new Date(`${datum}T12:00:00Z`), sprache);
}

/** „12/30 Cüz gelesen“ als große Zahl. */
export async function HatimStand({ gelesen }: { gelesen: number }) {
  const t = await getTranslations('hatim');
  return (
    <p className="flex flex-col gap-1">
      <span className="zeit text-ziffer">{gelesen}/30</span>
      <span className="text-20 md:text-24">{t('ringMitte')}</span>
    </p>
  );
}

/**
 * Laufende Hatim in der Übersicht (B-19, ADR 0055): eine Fläche in Tiefgrün über die ganze Breite – Titel, Anlass und
 * Termine, die große Zahl, die Sternwand mit dem echten Stand, Zahlen und zwei Handlungen. Morph-Paar zur Detailseite.
 */
export async function HatimKarte({ h, sprache }: { h: HatimOeffentlich; sprache: Locale }) {
  const t = await getTranslations('hatim');
  const titel = textMitSprache(h.titel, sprache);
  return (
    <article data-morph-karte={`h-${h.id}`} className="bg-gruen-950 text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
        <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex min-w-0 flex-col gap-4">
            <p className="text-18 font-bold text-gold">{t(`status.${h.status}`)}</p>
            <h3 lang={titel.lang} className="text-display-1 font-bold text-balance" data-morph="titel">
              {titel.text}
            </h3>
            {h.anlass?.de ? (
              <p className="max-w-text text-20 md:text-24">
                <span className="font-bold">{t('anlass')}: </span>
                <Text feld={h.anlass} sprache={sprache} />
              </p>
            ) : null}
            <p className="text-18">
              {t('beginn', { datum: tagText(h.beginn, sprache) })}
              {h.ziel ? ` · ${t('ziel', { datum: tagText(h.ziel, sprache) })}` : null}
            </p>
          </div>
          <HatimStand gelesen={h.gelesen} />
        </div>
        <HatimWand
          teile={h.teile}
          label={t('ringLabel', { titel: titel.text, gelesen: h.gelesen, vergeben: h.vergeben - h.gelesen, frei: 30 - h.vergeben })}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-8">
          <HatimLegende gelesen={h.gelesen} vergeben={h.vergeben} />
          <div className="flex flex-wrap gap-4 max-md:w-full max-md:flex-col">
            <Link href="/mein-bereich/hatim" aria-label={t('uebernehmenLabel', { titel: titel.text })} className={KNOPF_GOLD}>
              {t('uebernehmen')}
            </Link>
            <Link
              href={{ pathname: '/hatim/[id]', params: { id: h.id } }}
              aria-label={t('standAnsehenLabel', { titel: titel.text })}
              className={KNOPF_LINIE}
            >
              {t('standAnsehen')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Vollendete Hatim als ruhige Zeile: goldener Stern, Titel, Zeitraum; die ganze Zeile führt zum Stand. */
export async function HatimZeile({ h, sprache }: { h: HatimOeffentlich; sprache: Locale }) {
  const t = await getTranslations('hatim');
  const titel = textMitSprache(h.titel, sprache);
  return (
    <article
      data-morph-karte={`h-${h.id}`}
      className="group relative flex items-center gap-5 border-b border-linie py-5 hover:bg-sand md:gap-8"
    >
      <SternNummer nr={h.gelesen} className="size-18! bg-gold text-24! text-tinte" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 lang={titel.lang} className="text-24 leading-tight font-bold md:text-36" data-morph="titel">
          <Link
            href={{ pathname: '/hatim/[id]', params: { id: h.id } }}
            aria-label={t('standAnsehenLabel', { titel: titel.text })}
            className="text-tinte no-underline after:absolute after:inset-0 hover:text-tinte"
          >
            {titel.text}
          </Link>
        </h3>
        <p className="text-18 text-tinte-2">
          {h.anlass?.de ? (
            <>
              <Text feld={h.anlass} sprache={sprache} /> ·{' '}
            </>
          ) : null}
          {t('beginn', { datum: tagText(h.beginn, sprache) })}
        </p>
      </div>
      <ArrowRight aria-hidden className="size-7 shrink-0 text-kobalt" />
    </article>
  );
}
