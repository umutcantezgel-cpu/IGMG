import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { textMitSprache } from '@/components/website/Text';
import { mitStrich } from '@/components/website/umbruch';
import { uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { TerminBild } from '@/components/website/veranstaltungen/TerminBild';
import { Link } from '@/i18n/link';
import { datumLang } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { NurDeutsch } from './NurDeutsch';
import { Tafelzeile } from './Tafelzeile';
import { Uhrzeit } from './Uhrzeit';

const LOCALE: Record<Sprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };

const ORG = {
  at: 'text-org-at-text',
  kt: 'text-org-kt-text',
  gt: 'text-org-gt-text',
  kgt: 'text-org-kgt-text',
} as const;
const TOENUNG = {
  at: 'hover:bg-org-at-toenung',
  kt: 'hover:bg-org-kt-toenung',
  gt: 'hover:bg-org-gt-toenung',
  kgt: 'hover:bg-org-kgt-toenung',
} as const;
/** Telefon: Der Wochentag steht auf der Glasur der Gruppe */
const BLATT = {
  at: 'max-md:bg-org-at-text',
  kt: 'max-md:bg-org-kt',
  gt: 'max-md:bg-org-gt-text',
  kgt: 'max-md:bg-org-kgt',
} as const;

/** Name eines Wochentags (0 = Sonntag); der 7. Januar 2024 war ein Sonntag */
const tagName = (tag: number, sprache: Sprache, weekday: 'long' | 'short') =>
  new Intl.DateTimeFormat(LOCALE[sprache], { weekday, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 7 + tag, 12))).replace('.', '');

/**
 * Ein Angebot, das jede Woche stattfindet (Welle 21, B2): vorn der Wochentag statt einer Tageszahl, denn das Datum ist jede Woche ein
 * anderes. Am Telefon steht er kurz auf der Glasur der Gruppe. Findet es in den nächsten sieben Tagen nicht statt (`spaeter`),
 * nennt die Zeile den nächsten Termin.
 */
export async function Wochenzeile({
  v,
  tage,
  wiederholt,
  spaeter,
  teller,
  sprache,
}: {
  v: VeranstaltungsDaten;
  tage: number[];
  /** Derselbe Wochentag wie in der Zeile davor: Am Rechner steht er nur einmal groß */
  wiederholt: boolean;
  spaeter: boolean;
  /** Leere Teller auf der gemeinsamen Tafel am nächsten Termin */
  teller?: number;
  sprache: Sprache;
}) {
  const [t, tv] = await Promise.all([getTranslations('karten'), getTranslations('veranstaltung')]);
  const titel = textMitSprache(v.titel, sprache);
  const kurz = textMitSprache(v.kurztext, sprache, { platzhalter: true });
  const ort = textMitSprache(v.ort, sprache, { platzhalter: true });
  const zeit = uhrzeitText(v, sprache, t.has('ganztaegig') ? t('ganztaegig') : null);
  const ziel = { pathname: '/veranstaltungen/[slug]' as const, params: { slug: v.slug } };
  const mehrere = tage.length > 1;
  const kuerzel = tage.map((tag) => tagName(tag, sprache, 'short'));
  return (
    <article
      data-morph-karte={`v-${v.slug}`}
      className={cn(
        'group relative grid grid-cols-[4.5rem_minmax(0,1fr)] items-stretch gap-x-4 border-t-2 border-tinte transition-colors duration-(--dauer-rueckmeldung) md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)_auto] md:items-center md:gap-x-10 md:py-6 gross:grid-cols-[minmax(0,1fr)]',
        wiederholt && 'md:border-t md:border-linie',
        v.organisation ? TOENUNG[v.organisation] : 'hover:bg-sand',
      )}
    >
      <p
        data-morph="feld"
        className={cn(
          'flex flex-col max-md:items-center max-md:justify-center max-md:text-weiss md:-mx-4 md:self-start md:px-4 gross:items-start gross:px-3 gross:py-1',
          v.organisation ? BLATT[v.organisation] : 'max-md:bg-gruen-950',
        )}
      >
        <span className={cn('font-display text-30 leading-tight font-bold max-md:sr-only lg:text-36', wiederholt && 'md:sr-only')}>
          {tage.map((tag) => tagName(tag, sprache, mehrere ? 'short' : 'long')).join(', ')}
        </span>
        <span
          aria-hidden
          className={cn(
            'font-display leading-tight font-bold md:hidden',
            mehrere ? 'text-20' : kuerzel[0].length > 2 ? 'text-24' : 'text-30',
          )}
        >
          {kuerzel.map((tag) => (
            <span key={tag} className="block">
              {tag}
            </span>
          ))}
        </span>
        {zeit ? (
          <span className="zeit text-20 leading-snug whitespace-nowrap max-md:sr-only lg:text-24">
            <Uhrzeit v={v} zeit={zeit} sprache={sprache} erstAbTablet />
          </span>
        ) : null}
      </p>
      <div className="flex min-w-0 flex-col gap-1.5 max-md:py-4">
        {zeit ? (
          <p aria-hidden className="zeit text-18 leading-tight text-pretty md:hidden">
            {zeit}
          </p>
        ) : null}
        <h4
          lang={titel.lang}
          className="text-24 leading-tight font-bold text-balance max-md:wrap-break-word max-md:hyphens-auto md:text-30"
        >
          <Link
            href={ziel}
            aria-label={`${t('details')}: ${titel.text}`}
            className="text-tinte no-underline group-hover:text-gruen-800 after:absolute after:inset-0 hover:text-gruen-800"
          >
            {mitStrich(titel.text)}
          </Link>
        </h4>
        {kurz.text ? (
          <p lang={kurz.lang} className="max-w-text text-18 leading-snug text-pretty text-tinte-2 max-md:hidden">
            {kurz.text}
          </p>
        ) : null}
        <p className="flex flex-wrap gap-x-4 text-16">
          {v.organisation ? <span className={cn('font-bold', ORG[v.organisation])}>{t(`org_${v.organisation}`)}</span> : null}
          <span className="max-md:hidden">{t(`kat_${v.kategorie}`)}</span>
          {ort.text ? <span lang={ort.lang}>{ort.text}</span> : null}
          <NurDeutsch lang={titel.lang} sprache={sprache} />
        </p>
        {spaeter ? <p className="text-18 font-bold">{tv('naechster', { datum: datumLang(new Date(v.beginn), sprache) })}</p> : null}
        <Tafelzeile frei={teller} />
        {v.anmeldungAktiv ? (
          <Link
            href={{ ...ziel, hash: 'anmeldung' }}
            aria-label={`${t('anmelden')}: ${titel.text}`}
            className="relative z-10 mt-1 inline-flex min-h-12 druck items-center self-start rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
          >
            {t('anmelden')}
          </Link>
        ) : null}
      </div>
      <div className="flex items-center gap-6 max-md:hidden">
        <div className="relative h-24 w-32 overflow-hidden rounded-lg">
          <div className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-(--dauer-auftritt) motion-safe:ease-eintritt motion-safe:group-hover:scale-115">
            <TerminBild v={v} sprache={sprache} sizes="128px" className="size-full" />
          </div>
        </div>
        <ArrowRight
          aria-hidden
          className="size-6 motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-1.5"
        />
      </div>
    </article>
  );
}
