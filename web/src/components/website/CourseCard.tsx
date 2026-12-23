import { ArrowRight, CircleCheck, CircleX, Info, MapPin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ComponentType } from 'react';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { BildDaten } from '@/lib/medien/bild';
import { cn } from '@/lib/utils';
import type { Anmeldeweg, KursDaten } from '@/server/queries/kurse';
import { Achtstern, Stern8 } from './Icons';
import { MedienBild, SIZES_RASTER } from './MedienBild';
import { Text, textMitSprache } from './Text';

/** Lucide-Symbole und der Achtstern (Stern8) haben dieselbe Form: Größe über className, dekorativ über aria-hidden. */
type StatusZeichen = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;

/**
 * Lokales Ziel je Anmeldeweg (design/CourseCard.dc.html Z38, Blatt C09): Voranmeldung bzw. Kontakt › Anfahrt.
 * Geschlossen hat kein Ziel; die Aktion ist dann eine deaktivierte Schaltfläche. Mit `slug` übergibt die Voranmeldung den
 * Kurs (`?kurs=<slug>`, F-44): Die statische Formularseite liest ihn erst im Browser, der Server prüft ihn beim Absenden.
 */
export function zielFuer(anmeldeweg: Anmeldeweg, slug?: string): Ziel | null {
  if (anmeldeweg === 'register')
    return slug ? { pathname: '/bildung/voranmeldung', query: { kurs: slug } } : { pathname: '/bildung/voranmeldung' };
  if (anmeldeweg === 'join') return { pathname: '/kontakt', hash: 'karte' };
  return null;
}

/** Uhrzeitspanne im freien Text der Kurszeiten („Samstag & Sonntag - 13:00–15:00 Uhr“); „Uhr“ steht als eigene Gruppe. */
const ZEITSPANNE = /(\d{1,2}:\d{2}\s?(?:[–-]|bis)\s?\d{1,2}:\d{2})(\s?Uhr)?/g;

/**
 * Kurszeiten groß (ADR 0055: Uhrzeiten sind Bilder): die Tage in der Titelschrift, jede Zeitspanne so breit wie ihre
 * Spalte (cqi) und nie umbrochen. Steht keine Uhrzeit im Text, erscheint er ganz in Titelgröße. Nur Darstellung, Daten unverändert.
 */
function KursZeiten({ feld, sprache }: { feld: Mehrsprachig; sprache: Sprache }) {
  const { text, lang } = textMitSprache(feld, sprache);
  if (!text) return null;
  const teile: { text: string; uhr?: string; gross: boolean }[] = [];
  let ende = 0;
  for (const m of text.matchAll(ZEITSPANNE)) {
    teile.push({ text: text.slice(ende, m.index), gross: false }, { text: m[1] ?? '', uhr: m[2]?.trim(), gross: true });
    ende = m.index + m[0].length;
  }
  teile.push({ text: text.slice(ende), gross: false });
  return (
    <span lang={lang} className="@container flex flex-col gap-1">
      {teile.map((teil, i) =>
        teil.gross ? (
          <span key={i} className="flex items-baseline gap-x-[1.5cqi] whitespace-nowrap">
            <span className="zeit text-[length:15cqi] leading-none tracking-titel">{teil.text}</span>
            {teil.uhr ? <span className="font-display text-[length:max(1rem,4.5cqi)] font-bold">{teil.uhr}</span> : null}
          </span>
        ) : // Trennstriche zwischen Tagen und Uhrzeit ersetzt der Zeilenwechsel
        teil.text.replace(/^[\s–-]+|[\s–-]+$/g, '') ? (
          <span key={i} className="font-display text-24 leading-tight font-bold md:text-30">
            {teil.text.replace(/^[\s–-]+|[\s–-]+$/g, '')}
          </span>
        ) : null,
      )}
    </span>
  );
}

/** Einbände in der Reihenfolge der Rahlen (`korankurse/Rahle.tsx`) */
const EINBAND = ['bg-koralle', 'bg-zypresse', 'bg-gruen-700', 'bg-salbei'] as const;

/**
 * Kurs als aufgeschlagenes Buch (ADR 0055): auf der linken Seite Tage und Uhrzeit riesig, darunter die eine Handlung; auf der
 * rechten Titel, Zielgruppe und Inhalte; Einband und Lesezeichen mit der Nummer wie auf der Rahle darüber. Beim Hereinrollen klappt
 * der Deckel auf (`kursbuch-deckel`), die linke Seite steht von Anfang an. Am Telefon steht die Zeit unter dem Titel und die Handlung am Ende. Oberflächentexte aus messages/bereiche/korankurse.json
 * (Namensraum kurskarte), Kursdaten aus der Tabelle kurs. Serverkomponente, ohne Interaktion im Browser (K-12).
 */
export async function CourseCard({
  kurs,
  sprache,
  bild,
  nr,
}: {
  kurs: KursDaten;
  sprache: Sprache;
  /** Bild aus der Mediathek; ohne Bild tragen die Uhrzeiten den Eintrag */
  bild?: BildDaten | null;
  /** Nummer des Kurses auf dem Lesezeichen */
  nr: number;
}) {
  const t = await getTranslations('kurskarte');
  const titel = textMitSprache(kurs.titel, sprache).text;
  const zustand = kurs.anmeldeweg;
  const ziel = zielFuer(zustand, kurs.slug);
  // Gefüllt nur bei der Voranmeldung (Handlung); Teilnahme und geschlossen sind neutral (H-E11, K-010)
  const status: { text: string; klasse: string; Icon: StatusZeichen } =
    zustand === 'closed'
      ? { text: t('statusGeschlossen'), klasse: 'border-2 border-dashed border-rand text-tinte-2', Icon: CircleX }
      : zustand === 'register'
        ? { text: t('statusVoranmeldung'), klasse: 'border-2 border-salbei bg-salbei text-weiss', Icon: Stern8 }
        : { text: t('statusKeineAnmeldung'), klasse: 'border-2 border-tinte text-tinte', Icon: CircleCheck };
  // F-44: Die Voranmeldung aus dem Eintrag übergibt den Kurs („Für diesen Kurs voranmelden“)
  const aktionText = zustand === 'register' ? t('aktionKursVoranmeldung') : zustand === 'join' ? t('aktionTeilnahme') : t('aktionGesperrt');
  const AktionIcon = zustand === 'join' ? MapPin : ArrowRight;
  const StatusIcon = status.Icon;

  return (
    <article className={cn('kursbuch', EINBAND[(nr - 1) % EINBAND.length])}>
      <span aria-hidden className="kursbuch-zeichen zeit text-36 leading-none font-bold">
        {nr}
      </span>
      <span aria-hidden className="kursbuch-deckel" />
      <div className="flex min-w-0 flex-col items-start gap-3 max-lg:pr-14 lg:col-start-2 lg:row-start-1">
        <span
          className={cn('inline-flex min-h-9 items-center gap-2 rounded-pill px-4 py-1 text-16 leading-tight font-bold', status.klasse)}
        >
          <StatusIcon aria-hidden className="size-4 shrink-0" />
          {status.text}
        </span>
        <Text feld={kurs.titel} sprache={sprache} als="h3" className="text-display-2 text-balance" />
        {kurs.zielgruppe ? (
          // Unter dem Lesezeichen ist die ganze Breite frei, damit „(6-16 …)“ nicht am Strich umbricht
          <dl className="max-lg:-mr-14">
            <dt className="sr-only">{t('zielgruppe')}</dt>
            <dd className="font-display text-24 leading-tight font-bold text-pretty text-gruen-700">
              <Text feld={kurs.zielgruppe} sprache={sprache} />
            </dd>
          </dl>
        ) : null}
      </div>

      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        {kurs.zeiten ? (
          <dl>
            <dt className="sr-only">{t('zeiten')}</dt>
            <dd>
              <KursZeiten feld={kurs.zeiten} sprache={sprache} />
            </dd>
          </dl>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col items-start gap-5 lg:col-start-2 lg:row-start-2">
        {kurs.beschreibung ? (
          <Text
            feld={kurs.beschreibung}
            sprache={sprache}
            als="p"
            className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2"
          />
        ) : null}
        {kurs.inhalte.length ? (
          <div className="flex w-full flex-col gap-2">
            <h4 className="font-text text-18 font-bold">{t('kursinhalte')}</h4>
            <ul className="grid gap-x-8 text-18 sm:grid-cols-2">
              {kurs.inhalte.map((inhalt, n) => (
                <li key={n} className="flex items-start gap-3 border-t border-linie py-2">
                  <Achtstern size={14} className="mt-1.5 shrink-0 text-tuerkis" />
                  <Text feld={inhalt} sprache={sprache} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col items-start gap-6 lg:col-start-1 lg:row-start-2">
        {bild ? (
          <MedienBild
            bild={bild}
            sprache={sprache}
            sizes={SIZES_RASTER}
            className="aspect-3/2 w-full max-w-100 overflow-hidden rounded-lg lg:order-last"
          />
        ) : null}
        {kurs.hinweis ? (
          <p className="flex max-w-text items-start gap-3 text-18 text-pretty text-tinte-2">
            <Info aria-hidden className="mt-1 size-5 shrink-0" />
            <Text feld={kurs.hinweis} sprache={sprache} />
          </p>
        ) : null}
        {ziel ? (
          <Link
            href={ziel}
            aria-label={t('linkName', { aktion: aktionText, titel })}
            className={cn(
              'inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill px-5 py-2 text-center text-18 leading-tight font-bold text-balance no-underline transition duration-(--dauer-rueckmeldung) max-sm:w-full sm:px-7 sm:text-20',
              zustand === 'register'
                ? 'bg-tinte text-weiss hover:bg-salbei hover:text-weiss'
                : 'border-2 border-tinte text-tinte hover:bg-tinte hover:text-weiss',
            )}
          >
            {aktionText}
            <AktionIcon aria-hidden className="size-6 shrink-0" />
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex min-h-14 cursor-not-allowed items-center justify-center gap-3 rounded-pill border-2 border-dashed border-rand px-7 py-2 text-center text-20 leading-tight font-bold text-balance text-tinte-2 max-sm:w-full"
          >
            <CircleX aria-hidden className="size-6 shrink-0" />
            {aktionText}
          </button>
        )}
      </div>
    </article>
  );
}
