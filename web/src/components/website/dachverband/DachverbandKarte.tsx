import { ExternalLink } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Dingnische, type DingName } from '@/components/website/ornament/Dinge';
import type { Locale } from '@/i18n/routing';
import { datumAnzeige, linkFuer } from '@/lib/dachverband/auswahl';
import { waehle } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { DachverbandArt, DachverbandEintrag } from '@/lib/validierung/seiteninhalte/dachverband';

/** Externer Textlink zur IGMG (Klickziel 48 px, Unterstreichung wie die Verweisliste). */
export const EXTERN_LINK =
  'inline-flex min-h-12 flex-wrap items-center gap-x-2 self-start font-bold text-gruen-700 underline underline-offset-4 transition duration-(--dauer-rueckmeldung) hover:decoration-2';

/**
 * Sichtbarer Sprachhinweis zur Zielsprache („(auf Deutsch)“, „(auf Türkisch)“, „(auf Englisch)“) oder nichts, wenn sie zur
 * Seite passt. Englische Ziele gibt es nur bei eigenen Adressen der Redaktion (Hadsch & Umra); wer sie anbietet, gibt
 * `aufEnglisch` mit.
 */
export function sprachHinweis(
  texte: { aufDeutsch: string; aufTuerkisch: string; aufEnglisch?: string },
  ziel: Locale,
  sprache: Locale,
): string | undefined {
  if (ziel === sprache) return undefined;
  return ziel === 'de' ? texte.aufDeutsch : ziel === 'tr' ? texte.aufTuerkisch : texte.aufEnglisch;
}

/** Gegenstand je Art für das Blatt am Telefon */
const DING: Record<DachverbandArt, DingName> = {
  hutba: 'kanzel',
  kampagne: 'sadakastein',
  bildung: 'tafel',
  jugend: 'kompass',
  frauen: 'laterne',
  frauenjugend: 'handschrift',
};

/**
 * Ein Eintrag „Aus dem Dachverband“ (Plan Marktstart P3): Art, Datum, Titel, Kurztext und ein externer Link zur Seite bei
 * der IGMG – keine Bilder, keine Anfrage beim Aufruf (K-14), kein Client-JavaScript (K-12). Fehlt die Sprache, erscheinen
 * Titel bzw. Kurztext auf Deutsch mit `lang="de"` und sichtbarem Hinweis (K-02); der Link nennt die Sprache des Ziels.
 * Freitagspredigten haben nie einen Kurztext (G-06). `rahmen`: als Karte, sonst als Zeile einer umrahmten Liste.
 * `blatt`: Am Telefon liegen die Einträge als gleich hohe Blätter nebeneinander; ohne Kurztext füllt eine Nische mit dem Gegenstand
 * der Art, was frei bliebe.
 */
export async function DachverbandKarte({
  eintrag,
  sprache,
  stufe = 'h3',
  rahmen = true,
  ton = 'hell',
  vorn = ton === 'dunkel',
  blatt = false,
  className,
}: {
  eintrag: DachverbandEintrag;
  sprache: Locale;
  stufe?: 'h3' | 'h4';
  rahmen?: boolean;
  /** `dunkel`: auf tiefer Glasur (Startseite); am Telefon liegt der Eintrag dort als helles Blatt in der Wischreihe */
  ton?: 'hell' | 'dunkel';
  /** Ab lg steht der Monat groß vor der Zeile */
  vorn?: boolean;
  blatt?: boolean;
  className?: string;
}) {
  const t = await getTranslations('dachverband');
  const titel = waehle(eintrag.titel, sprache);
  const kurz = eintrag.art !== 'hutba' && eintrag.kurztext ? waehle(eintrag.kurztext, sprache) : null;
  const link = linkFuer(eintrag, sprache);
  const texte = { aufDeutsch: t('aufDeutsch'), aufTuerkisch: t('aufTuerkisch') };
  const zielHinweis = sprachHinweis(texte, link.zielSprache, sprache);
  const lesen = t('karte.lesen');
  const sichtbar = zielHinweis ? `${lesen} ${zielHinweis}` : lesen;
  const Ueberschrift = stufe;
  const dunkel = ton === 'dunkel';
  // Groß vor der Zeile (ab lg): auf der Startseite der Monat (der Tag ist der Tag der Meldung und nicht der Aktion), in der
  // Liste der Nachrichten der Tag wie auf dem Abreißkalender. Manche Einträge nennen nur den Monat („2026-04“).
  const nurMonat = eintrag.datum.length < 10;
  const tag = new Date(`${nurMonat ? `${eintrag.datum.slice(0, 7)}-15` : eintrag.datum.slice(0, 10)}T00:00:00Z`);
  const form = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(sprache, { ...o, timeZone: 'UTC' }).format(tag);
  const [gross, klein] =
    dunkel || nurMonat
      ? [form({ month: 'short' }).replace('.', '').slice(0, 3), datumAnzeige(eintrag.datum, sprache)]
      : [String(tag.getUTCDate()), form({ month: 'long', year: 'numeric' })];
  return (
    <article
      className={cn(
        'flex h-full flex-col gap-3',
        rahmen ? 'rounded-lg bg-sand p-5 md:p-6' : 'px-5 py-4 md:px-6',
        vorn && 'lg:relative lg:pl-40',
        className,
      )}
    >
      {blatt && !kurz?.text ? (
        <span aria-hidden className="dachblatt-bild">
          <Dingnische name={DING[eintrag.art]} />
        </span>
      ) : null}
      {vorn ? (
        <p aria-hidden className="absolute top-6 left-0 w-32 max-lg:hidden">
          <span className={cn('block font-display text-display-2 leading-none! font-bold', dunkel ? 'text-gold' : 'text-gruen-700')}>
            {gross}
          </span>
          <span className={cn('mt-2 block text-16 leading-snug', dunkel ? 'text-gruen-100' : 'text-tinte-2')}>{klein}</span>
        </p>
      ) : null}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-16">
        <span className={cn('inline-flex font-bold', dunkel ? 'text-gruen-800 md:text-gold' : 'text-gruen-800')}>
          {t(`arten.${eintrag.art}`)}
        </span>
        <time dateTime={eintrag.datum} className={cn('text-tinte-2', dunkel && 'md:text-gruen-100', vorn && 'lg:sr-only')}>
          {datumAnzeige(eintrag.datum, sprache)}
        </time>
      </p>
      <div className="flex flex-col gap-1">
        <Ueberschrift
          lang={titel.rueckfall ? 'de' : undefined}
          className={cn('font-bold text-balance', 'text-24 leading-tight', vorn && 'md:text-30 md:leading-tight')}
        >
          {titel.text}
        </Ueberschrift>
        {titel.rueckfall ? <span className={cn('text-16 text-tinte-2', dunkel && 'md:text-gruen-100')}>{texte.aufDeutsch}</span> : null}
      </div>
      {kurz?.text ? (
        <p className={cn('max-w-text text-18 leading-relaxed text-pretty text-tinte-2', dunkel && 'max-md:leading-snug md:text-gruen-100')}>
          <span lang={kurz.rueckfall ? 'de' : undefined}>{kurz.text}</span>
          {/* Hinweis in der Seitensprache, außerhalb von lang="de" (WCAG 3.1.2) */}
          {kurz.rueckfall && !titel.rueckfall ? <span className="text-16"> {texte.aufDeutsch}</span> : null}
        </p>
      ) : null}
      <a
        href={link.href}
        hrefLang={link.zielSprache}
        rel="noopener noreferrer"
        aria-label={`${sichtbar}: ${titel.text}`}
        className={cn(
          EXTERN_LINK,
          rahmen && 'mt-auto',
          dunkel && 'max-md:mt-auto md:text-weiss md:decoration-gold md:outline-weiss md:hover:text-gold',
        )}
      >
        <span>{lesen}</span>
        {zielHinweis ? <span className={cn('font-normal text-tinte-2', dunkel && 'md:text-gruen-100')}>{zielHinweis}</span> : null}
        <ExternalLink aria-hidden className="size-4 shrink-0" />
      </a>
    </article>
  );
}
