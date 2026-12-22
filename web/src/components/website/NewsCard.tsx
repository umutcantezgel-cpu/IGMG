import { ArrowRight, BookOpen, Calendar } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { datumLang } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { ohnePlatzhalterImDokument } from '@/lib/inhalt/tiptap';
import type { BildDaten } from '@/lib/medien/bild';
import { cn } from '@/lib/utils';
import type { NachrichtDaten } from '@/server/queries/nachrichten';
import { Bildplatzhalter } from './Bildplatzhalter';
import { Stern8 } from './Icons';
import { KategorieMarke } from './nachrichten/KategorieMarke';
import { MedienBild, SIZES_AUFMACHER, SIZES_RASTER } from './MedienBild';
import { Text, textMitSprache } from './Text';

/**
 * Kategorie-Abzeichen neutral (H-C01): sandfarben mit Rand wie „Kostenlos“. Nur „Wichtig“ bleibt rot.
 * Keine Kategorie trägt eine Org-Farbe. Vor dem Namen steht die Kategorie-Marke (Form statt Farbe, AUFTRAG 4).
 */
const TOENUNG = 'border border-linie bg-sand text-tinte-2';
const TOENUNG_WICHTIG = 'bg-tag-wichtig-bg text-tag-wichtig';

/**
 * NewsCard (design/NewsCard.dc.html): „gross“ (Startseite, Aufmacher), „kompakt“ (Startseite, Seitenspalte),
 * „standard“ (Nachrichtenliste, ähnliche Artikel). Ganze Karte klickbar über ::after.
 * `rahmen={false}` (nur „kompakt“, H-C03): Zeile ohne eigenen Rahmen für eine gemeinsame Liste; Hover als Hintergrund.
 * Im Kurztext entfallen Sätze mit Platzhalter der Gemeinde „[…]“; bleibt nichts, steht die Karte ohne Kurztext.
 */
export async function NewsCard({
  n,
  sprache,
  variante = 'standard',
  bild,
  rahmen = true,
  auszug = false,
  titelStufe,
}: {
  n: NachrichtDaten;
  sprache: Sprache;
  variante?: 'gross' | 'kompakt' | 'standard';
  /** Titelbild aus der Mediathek; null oder fehlend = Bildplatzhalter wie bisher */
  bild?: BildDaten | null;
  /** Nur „kompakt“: Vorgabe mit eigenem Rahmen (Ähnliche Artikel); false = Zeile in einer gemeinsamen Liste (Startseite, Nachrichten) */
  rahmen?: boolean;
  /** Nur „kompakt“: Kurztext direkt nach dem Titel, ab dem Menü (1240 px) auf zwei Zeilen gekürzt. Vorgabe false; „Ähnliche Artikel“ ohne. */
  auszug?: boolean;
  /**
   * Nur „gross“: Titel in der Abschnittsstufe (display-2) statt 30 px. Auf /nachrichten fehlt die Abschnitts-h2:
   * Aufmacher eine Stufe unter h1 (Sichtabnahme C3). Vorgabe undefined.
   */
  titelStufe?: 'abschnitt';
}) {
  const t = await getTranslations('karten');
  const titel = textMitSprache(n.titel, sprache);
  const ziel = { pathname: '/nachrichten/[slug]' as const, params: { slug: n.slug } };
  const datum = datumLang(new Date(n.veroeffentlichtAm), sprache);
  // Lesezeit nur mit Rumpf – wie auf der Detailseite: Bleibt ohne die Sätze mit Platzhalter nichts, gibt es nichts zu lesen
  const rumpf = n.inhalt ? ohnePlatzhalterImDokument((sprache !== 'de' && n.inhalt[sprache]) || n.inhalt.de) : null;
  const lesezeit = n.lesezeit && rumpf?.content?.length ? t('lesezeit', { minuten: n.lesezeit }) : null;
  const kategorie = (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-3 py-0.5 text-16 leading-normal font-bold',
        n.wichtig ? TOENUNG_WICHTIG : TOENUNG,
      )}
    >
      <KategorieMarke kategorie={n.wichtig ? 'wichtig' : n.kategorie} />
      {t(n.wichtig ? 'nkat_wichtig' : `nkat_${n.kategorie}`)}
    </span>
  );

  if (variante === 'kompakt') {
    return (
      <article
        data-morph-karte={`n-${n.slug}`}
        className={cn(
          'relative flex h-full items-center gap-4 bg-weiss p-4 text-18 leading-relaxed transition duration-(--dauer-rueckmeldung)',
          rahmen ? 'rounded-lg border border-linie shadow-s1 hover:border-gruen-700 hover:shadow-s2' : 'hover:bg-gruen-50',
        )}
      >
        {bild ? (
          <MedienBild
            bild={bild}
            sprache={sprache}
            morph="bild"
            sizes="5.5rem"
            className="size-22 shrink-0 rounded-md border border-linie"
          />
        ) : (
          <Bildplatzhalter
            morph="bild"
            beschriftung={t('fotoBeitrag')}
            kennung={n.slug}
            kurz={t('foto')}
            className="size-22 shrink-0 rounded-md border border-linie px-1"
          />
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 self-start rounded-pill px-2.5 text-16 leading-relaxed font-bold',
              n.wichtig ? TOENUNG_WICHTIG : TOENUNG,
            )}
          >
            <KategorieMarke kategorie={n.wichtig ? 'wichtig' : n.kategorie} />
            {t(n.wichtig ? 'nkat_wichtig' : `nkat_${n.kategorie}`)}
          </span>
          {/* Zeit zuerst (H-E08): das Datum steht direkt über dem Titel */}
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-16 text-tinte-2">
            <time dateTime={n.veroeffentlichtAm}>{datum}</time>
            {lesezeit ? (
              <span className="inline-flex items-center gap-1">
                <BookOpen aria-hidden className="size-4" />
                {lesezeit}
              </span>
            ) : null}
          </div>
          {/* wrap-anywhere: ein langes Wort darf in der schmalen Zeile umbrechen (320 px, Ähnliche Artikel bei 1024 px) */}
          <h3 lang={titel.lang} data-morph="titel" className="text-20 leading-snug wrap-anywhere">
            <Link
              href={ziel}
              aria-label={`${t('artikelLesen')}: ${titel.text}`}
              className="text-tinte no-underline after:absolute after:inset-0 after:rounded-lg after:content-[''] hover:text-gruen-800 hover:underline"
            >
              {titel.text}
            </Link>
          </h3>
          {/* Kurztext nach dem Titel nur in der Seitenspalte; unter 1240 px ausgeblendet, ab dort zwei Zeilen mit „…“ */}
          {auszug ? (
            <Text
              feld={n.kurztext}
              sprache={sprache}
              als="p"
              platzhalter
              className="hidden text-16 leading-normal text-tinte-2 menu:line-clamp-2"
            />
          ) : null}
        </div>
      </article>
    );
  }

  if (variante === 'gross') {
    return (
      <article
        data-morph-karte={`n-${n.slug}`}
        className="relative flex h-full flex-col overflow-hidden rounded-lg border border-linie bg-weiss text-18 leading-relaxed shadow-s1 transition duration-(--dauer-rueckmeldung) hover:border-gruen-700 hover:shadow-s2"
      >
        {bild ? (
          <MedienBild bild={bild} sprache={sprache} morph="bild" sizes={SIZES_AUFMACHER} className="h-75 border-b border-linie" />
        ) : (
          <Bildplatzhalter morph="bild" beschriftung={t('fotoBeitrag')} kennung={n.slug} className="h-75 border-b border-linie" />
        )}
        <div className="flex flex-1 flex-col gap-4 px-7 pt-6 pb-7">
          <div className="flex flex-wrap gap-2">
            {kategorie}
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-gruen-700 bg-weiss px-3 py-px text-16 leading-normal font-bold text-gruen-800">
              <Stern8 aria-hidden className="size-4" />
              {t('aktuell')}
            </span>
          </div>
          {/* Zeit zuerst (H-E08): das Datum steht direkt über dem Titel */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-16 text-tinte-2">
            <span className="inline-flex items-center gap-1.5">
              <Calendar aria-hidden className="size-4" />
              <time dateTime={n.veroeffentlichtAm}>{datum}</time>
            </span>
            {lesezeit ? (
              <span className="inline-flex items-center gap-1.5">
                <BookOpen aria-hidden className="size-4" />
                {lesezeit}
              </span>
            ) : null}
          </div>
          <h3
            lang={titel.lang}
            data-morph="titel"
            className={titelStufe ? 'text-display-2 text-balance' : 'text-30 leading-tight text-balance'}
          >
            {titel.text}
          </h3>
          <Text feld={n.kurztext} sprache={sprache} als="p" platzhalter className="max-w-text text-pretty text-tinte-2" />
          {/* Textlink wie in der Standardkarte: kein gefüllter Knopf; der Überzug trägt die ganze Karte (Klick auf Bild, Titel, Kurztext) */}
          <Link
            href={ziel}
            className="mt-auto inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-700 underline underline-offset-4 after:absolute after:inset-0 after:rounded-lg after:content-['']"
          >
            {/* Name mit Titel wie in der Standardkarte (K-11, Lighthouse link-text: „Weiterlesen“ allein ist nichtssagend) */}
            <span aria-hidden>{t('weiterlesen')}</span>
            <span className="sr-only wrap-anywhere whitespace-normal">
              {t('weiterlesen')}: <span lang={titel.lang}>{titel.text}</span>
            </span>
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article
      data-morph-karte={`n-${n.slug}`}
      className="relative flex h-full flex-col overflow-hidden rounded-lg border border-linie bg-weiss text-18 leading-relaxed shadow-s1 transition duration-(--dauer-rueckmeldung) hover:border-gruen-700 hover:shadow-s2"
    >
      {bild ? (
        <MedienBild bild={bild} sprache={sprache} morph="bild" sizes={SIZES_RASTER} className="h-45 border-b border-linie" />
      ) : (
        <Bildplatzhalter morph="bild" beschriftung={t('fotoBeitrag')} kennung={n.slug} className="h-45 border-b border-linie" />
      )}
      <div className="flex flex-1 flex-col gap-3 px-6 pt-5 pb-6">
        <div className="flex flex-wrap gap-2">
          {kategorie}
          {n.empfohlen ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-gruen-700 bg-weiss px-3 py-px text-16 leading-normal font-bold text-gruen-800">
              <Stern8 aria-hidden className="size-4" />
              {t('empfohlen')}
            </span>
          ) : null}
        </div>
        {/* Zeit zuerst (H-B01): das Datum steht direkt über dem Titel */}
        <p className="flex flex-wrap items-center gap-x-3 text-16 text-tinte-2">
          <span className="inline-flex items-center gap-1.5">
            <Calendar aria-hidden className="size-4" />
            <time dateTime={n.veroeffentlichtAm}>{datum}</time>
          </span>
          {lesezeit ? (
            <span className="inline-flex items-center gap-1.5">
              <BookOpen aria-hidden className="size-4" />
              {lesezeit}
            </span>
          ) : null}
        </p>
        <h3 lang={titel.lang} data-morph="titel" className="text-24 leading-tight text-balance">
          {titel.text}
        </h3>
        <Text feld={n.kurztext} sprache={sprache} als="p" platzhalter className="text-pretty text-tinte-2" />
        {/* Linktext mit unsichtbarem Titel statt aria-label: „Weiterlesen“ allein ist nichtssagend (Lighthouse link-text) */}
        <Link
          href={ziel}
          className="mt-auto inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-700 underline underline-offset-4 after:absolute after:inset-0 after:rounded-lg after:content-['']"
        >
          {/* Name als ein Text („Weiterlesen: Titel“, K-11): ein getrennter sr-only-Teil ergäbe in Chromium „Weiterlesen : …“.
              Der Text bricht in seiner 1-px-Box um (sonst ragt sein unsichtbarer Layoutkasten über den Rand). */}
          <span aria-hidden>{t('weiterlesen')}</span>
          <span className="sr-only wrap-anywhere whitespace-normal">
            {t('weiterlesen')}: <span lang={titel.lang}>{titel.text}</span>
          </span>
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
    </article>
  );
}
