import { BookOpen, Languages, Link2 } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { klassen } from '@/lib/klassen';
import { buchTeilZiel, gepruefteUebersetzung, hadithAnker, stelle } from '@/lib/hadith/anzeige';
import type { HadithEintrag } from '@/server/queries/hadith';
import { hadithAbschnitte } from './abschnitte';
import { LinkKopieren } from './LinkKopieren';
import { blattRand } from './Murakka';

/**
 * Lange Bücher (bis über 500 Hadithe) rendern nur, was in Sichtnähe ist: Der Browser überspringt Layout und Malen der
 * übrigen Karten (`content-visibility: auto`) und merkt sich ihre Höhe nach dem ersten Zeichnen (`auto` in
 * `contain-intrinsic-size`). Inline, weil globals.css nicht zu diesem Paket gehört; Schätzwert 26 rem ≈ mittlere Kartenhöhe (Telefon höher, Computer niedriger).
 */
const KARTE_STIL = { contentVisibility: 'auto', containIntrinsicSize: 'auto 26rem' } as CSSProperties;

const LISTE = 'flex flex-col border-t-2 border-tinte';

/**
 * Hadithe als ruhige Leseliste (AUFTRAG 3.3, ADR 0055): Bezug „Sahih al-Bukhari n · Buch b, Hadith h“ als Überschrift,
 * arabischer Text unverändert (`lang="ar" dir="rtl"`), geprüfte Übersetzung in der Sprache der Seite (Buchschrift), Bewertung nur mit
 * Angabe der Quelle, Anker `#h-<nummer>` und „Link kopieren“ (eine Insel für die ganze Liste; ohne JavaScript springt
 * der Link zum Anker, die Adresse steht dann in der Adresszeile).
 * „Übersetzung in Arbeit“ (Sichtabnahme Runde 2, H-7): Hat kein Hadith der Liste eine geprüfte Übersetzung, steht der
 * Hinweis einmal über der Liste (`role="note"`); nur in gemischten Listen steht er im Fuß der Karten ohne Übersetzung.
 * Am Telefon haftet der Bezug beim Lesen oben, viele Hadithe sind länger als ein Bildschirm.
 * `gegliedert` (Buchseite, H-6): Abschnitte zu je 10 (`hadithAbschnitte`) mit einer Zwischenmarke „Hadith 8–17“ als
 * Sprungziel `#ab-<nummer>`; die Karten-Überschriften stehen dann eine Ebene tiefer (h3 unter der Marke als h2).
 * `album` (Auswahl, Welle 10): je Hadith ein Blatt der Murakka mit glasiertem Rand, abwechselnd zwei Papiertöne.
 * `imBuch`: In der Auswahl führt jede Karte zusätzlich zur Stelle im Buch (nur mit freigeschalteter Gesamtsammlung).
 */
export async function HadithListe({
  hadithe,
  sammlungName,
  beschriftung,
  imBuch = false,
  gegliedert = false,
  album = false,
}: {
  hadithe: HadithEintrag[];
  sammlungName: string;
  beschriftung: string;
  imBuch?: boolean;
  /** In Abschnitte zu je 10 gliedern (Buchseite mit Sprungleiste) */
  gegliedert?: boolean;
  /** Als Blätter eines Albums (Auswahl) statt als durchgehende Leseliste */
  album?: boolean;
}) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('hadith.buch');
  const ta = await getTranslations('hadith.auswahl');
  const uebersetzungen = hadithe.map((h) => gepruefteUebersetzung(h.uebersetzungen, sprache));
  const keineUebersetzung = uebersetzungen.every((ue) => ue === null);
  const abschnitte = gegliedert ? hadithAbschnitte(hadithe.map((h) => h.nummer)) : [];
  const Titel = abschnitte.length ? 'h3' : 'h2';
  const karten = (start: number, ende: number) =>
    hadithe.slice(start, ende).map((h, j) => {
      const anker = hadithAnker(h.nummer);
      const s = stelle(h.buchNr, h.imBuchNr);
      const bezug = `${sammlungName} ${h.nummer}`;
      const ue = uebersetzungen[start + j];
      const inhalt = (
        <>
          <Titel
            id={`${anker}-t`}
            className={klassen(
              'flex flex-wrap items-baseline gap-x-3 text-24 leading-tight font-bold',
              !album &&
                'max-md:sticky max-md:top-0 max-md:z-1 max-md:-mx-4 max-md:justify-between max-md:bg-papier max-md:px-4 max-md:py-2.5 max-md:text-20',
            )}
          >
            {bezug}{' '}
            <span className="font-text text-18 font-normal tracking-normal text-tinte-2">
              <span className="max-md:sr-only">· </span>
              {s.hadith === null ? t('stelleBuch', { buch: s.buch }) : t('stelle', { buch: s.buch, hadith: s.hadith })}
            </span>
          </Titel>
          <p
            lang="ar"
            dir="rtl"
            className="border-s-6 border-double border-gold ps-3.5 text-24 leading-loose text-pretty md:ps-8 md:text-36 md:leading-loose"
          >
            {h.textAr}
          </p>
          {ue ? (
            <div className="flex max-w-text flex-col gap-2 border-s-4 border-gold ps-5">
              <p lang={sprache} className="font-feder text-20 leading-einleitung text-pretty md:text-24 md:leading-relaxed">
                {ue.text}
              </p>
              <p className="text-16 text-tinte-2">{t('uebersetzungVon', { uebersetzer: ue.uebersetzer })}</p>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="flex flex-wrap gap-x-3 text-16 text-tinte-2">
              {ue || keineUebersetzung ? null : <span>{t('uebersetzungInArbeit')}</span>}
              {h.bewertung ? (
                <span>{t('bewertung', { bewertung: h.bewertetVon ? `${h.bewertung} (${h.bewertetVon})` : h.bewertung })}</span>
              ) : null}
            </p>
            <span className="flex flex-wrap gap-x-4">
              {imBuch ? (
                <Link
                  href={buchTeilZiel(h.buchNr, h.teil, anker)}
                  aria-label={`${ta('imBuch')}: ${bezug}`}
                  className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-700 hover:text-gruen-700"
                >
                  <BookOpen aria-hidden className="size-4" />
                  {ta('imBuch')}
                </Link>
              ) : null}
              <a
                href={`#${anker}`}
                data-hadith-link={bezug}
                aria-label={`${t('linkKopieren')}: ${bezug}`}
                className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-700 hover:text-gruen-700"
              >
                <Link2 aria-hidden className="size-4" />
                {t('linkKopieren')}
              </a>
            </span>
          </div>
        </>
      );
      return album ? (
        <li key={h.nummer}>
          <article id={anker} aria-labelledby={`${anker}-t`} style={blattRand(start + j)} className="murakka-blatt">
            <div className={klassen('murakka-papier', j % 2 === 1 && 'murakka-dunkler')}>{inhalt}</div>
          </article>
        </li>
      ) : (
        <li key={h.nummer} style={KARTE_STIL} className="border-t border-linie first:border-t-0">
          <article
            id={anker}
            data-im-buch={s.hadith ?? 0}
            aria-labelledby={`${anker}-t`}
            className="flex scroll-mt-4 flex-col gap-4 py-6 target:bg-sand md:gap-5 md:py-12"
          >
            {inhalt}
          </article>
        </li>
      );
    });
  return (
    <>
      {keineUebersetzung && hadithe.length ? (
        <div role="note" className="flex gap-4 rounded-md bg-sand px-5 py-4 text-18">
          <Languages aria-hidden className="mt-0.5 size-6 shrink-0 text-gruen-700" />
          <p className="flex flex-col">
            <span className="font-bold">{t('uebersetzungInArbeit')}</span>
            <span className="text-tinte-2">{t('uebersetzungHinweis')}</span>
          </p>
        </div>
      ) : null}
      {abschnitte.length ? (
        <div className="flex flex-col gap-14">
          {abschnitte.map((a) => (
            <div key={a.anker} id={a.anker} className="flex scroll-mt-4 flex-col gap-3">
              {/* Zwischenmarke: der Nummernbereich als große Überschrift */}
              <h2 id={`${a.anker}-t`} className="zeit text-30 leading-tight text-gruen-700 md:text-36">
                {t('abschnitt', { von: a.von, bis: a.bis })}
              </h2>
              <ol aria-labelledby={`${a.anker}-t`} className={LISTE}>
                {karten(a.start, a.ende)}
              </ol>
            </div>
          ))}
        </div>
      ) : (
        <ol aria-label={beschriftung} className={album ? 'murakka-liste' : LISTE}>
          {karten(0, hadithe.length)}
        </ol>
      )}
      <LinkKopieren texte={{ kopiert: t('kopiert'), fehler: t('kopierenFehler') }} />
    </>
  );
}
