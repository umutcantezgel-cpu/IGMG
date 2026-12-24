import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { terminDatum, terminRhythmus, uhrzeitText } from '@/components/website/veranstaltungen/terminText';
import { TerminBild } from '@/components/website/veranstaltungen/TerminBild';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { mitStrich } from '@/components/website/umbruch';
import { NurDeutsch } from './NurDeutsch';
import { Tafelzeile } from './Tafelzeile';
import { Uhrzeit } from './Uhrzeit';

const ORG = {
  at: 'text-org-at-text',
  kt: 'text-org-kt-text',
  gt: 'text-org-gt-text',
  kgt: 'text-org-kgt-text',
} as const;
/** Die Zeile füllt sich beim Darüberfahren mit der Tönung der Organisation */
const TOENUNG = {
  at: 'hover:bg-org-at-toenung',
  kt: 'hover:bg-org-kt-toenung',
  gt: 'hover:bg-org-gt-toenung',
  kgt: 'hover:bg-org-kgt-toenung',
} as const;

/** Telefon: Die Tageszahl steht auf der Glasur der Organisation, darunter hängt ihre Fliese als Bahn */
const BLATT = {
  at: 'max-md:bg-org-at-text',
  kt: 'max-md:bg-org-kt',
  gt: 'max-md:bg-org-gt-text',
  kgt: 'max-md:bg-org-kgt',
} as const;

/** Tageszahl und Wochentag des nächsten Vorkommens („26“, „Samstag“). */
function tagTeile(iso: string, sprache: Sprache) {
  const locale = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' }[sprache];
  const teil = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Berlin', ...o }).format(new Date(iso));
  return { zahl: teil({ day: 'numeric' }), wochentag: teil({ weekday: 'long' }) };
}

/**
 * Termin als breite Zeile (Redesign, ADR 0055): Zeit links, Titel groß, Fliese der Veranstaltung rechts – eine Liste, die
 * man überfliegt wie einen Aushang, statt gleich großer Karten. Die ganze Zeile ist der Link.
 *
 * `register` (Veranstaltungsliste): vorn steht die Tageszahl groß, dazu Kategorie, Weg zur Anmeldung und der Linkname
 * „Details ansehen: …“; die Linie ist kräftig. Am Telefon ist die Zeile ein Kalenderblatt: links Tageszahl auf Glasur und
 * die Fliese als Bahn darunter, rechts der Text.
 */
export async function TerminZeile({
  v,
  sprache,
  register = false,
  teller,
}: {
  v: VeranstaltungsDaten;
  sprache: Sprache;
  register?: boolean;
  /** Leere Teller auf der gemeinsamen Tafel */
  teller?: number;
}) {
  const t = await getTranslations('karten');
  const titel = textMitSprache(v.titel, sprache);
  const kurz = textMitSprache(v.kurztext, sprache, { platzhalter: true });
  const ort = textMitSprache(v.ort, sprache, { platzhalter: true });
  const datum = await terminDatum(v, sprache);
  const rhythmus = register ? await terminRhythmus(v, sprache) : null;
  const zeit = uhrzeitText(v, sprache, t.has('ganztaegig') ? t('ganztaegig') : null);
  const tag = register ? tagTeile(v.beginn, sprache) : null;
  const ziel = { pathname: '/veranstaltungen/[slug]' as const, params: { slug: v.slug } };
  const H = register ? 'h4' : 'h3';
  return (
    <article
      data-morph-karte={`v-${v.slug}`}
      className={cn(
        'group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-6 md:gap-x-10 md:py-8',
        register
          ? 'gap-y-3 border-t-2 border-tinte transition-colors duration-(--dauer-rueckmeldung) max-md:grid-cols-[4.5rem_minmax(0,1fr)] max-md:grid-rows-[auto_1fr] max-md:items-stretch max-md:gap-x-4 max-md:gap-y-0 max-md:py-0 md:grid-cols-[minmax(0,2fr)_minmax(0,5fr)_auto] gross:grid-cols-[minmax(0,1fr)] gross:grid-rows-none'
          : 'border-t-2 border-tinte md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)_auto] gross:grid-cols-[minmax(0,1fr)]',
        register && (v.organisation ? TOENUNG[v.organisation] : 'hover:bg-sand'),
      )}
    >
      {tag ? (
        <p className="max-md:contents md:flex md:flex-col md:items-start md:gap-1.5 md:self-start">
          <span
            data-morph="feld"
            className={cn(
              'zeit text-ziffer max-md:flex max-md:items-center max-md:justify-center max-md:py-3 max-md:text-48 max-md:text-weiss gross:justify-start gross:px-3 gross:py-1',
              v.organisation ? BLATT[v.organisation] : 'max-md:bg-gruen-950',
            )}
          >
            <span data-morph="tag" className="inline-block">
              {tag.zahl}
            </span>
          </span>
          <span className="flex flex-col max-md:self-center gross:pt-3">
            <span className="text-20 leading-snug font-bold">{tag.wochentag}</span>
            {zeit ? <span className="zeit text-20 leading-snug whitespace-nowrap gross:whitespace-normal">{zeit}</span> : null}
          </span>
        </p>
      ) : (
        <p data-morph="feld" className="-mx-3 flex flex-col gap-0.5 px-3 max-md:col-start-1 max-md:justify-self-start md:self-start">
          <span className="font-display text-24 leading-tight font-semibold">{datum}</span>
          {zeit ? (
            <span className="text-18 whitespace-nowrap text-tinte-2 tabular-nums">
              <Uhrzeit v={v} zeit={zeit} sprache={sprache} />
            </span>
          ) : null}
        </p>
      )}
      <div
        className={cn(
          'flex min-w-0 flex-col gap-2',
          register ? 'max-md:col-start-2 max-md:pt-1 max-md:pb-6 gross:col-start-1' : 'max-md:col-start-1',
        )}
      >
        <H
          lang={titel.lang}
          className="text-30 leading-tight font-bold text-balance max-md:wrap-break-word max-md:hyphens-auto md:text-36 gross:text-24"
        >
          <Link
            href={ziel}
            aria-label={register ? `${t('details')}: ${titel.text}` : undefined}
            className="text-tinte no-underline group-hover:text-gruen-800 after:absolute after:inset-0 hover:text-gruen-800"
          >
            {mitStrich(titel.text)}
          </Link>
        </H>
        {rhythmus ? <p className="text-20 leading-snug font-medium text-tinte-2">{rhythmus}</p> : null}
        {kurz.text ? (
          <p lang={kurz.lang} className="max-w-text text-18 text-pretty text-tinte-2">
            {kurz.text}
          </p>
        ) : null}
        <p className="flex flex-wrap gap-x-4 text-16">
          {v.organisation ? <span className={cn('font-bold', ORG[v.organisation])}>{t(`org_${v.organisation}`)}</span> : null}
          {register ? <span>{t(`kat_${v.kategorie}`)}</span> : null}
          {ort.text ? <span lang={ort.lang}>{ort.text}</span> : null}
          <NurDeutsch lang={titel.lang} sprache={sprache} />
        </p>
        <Tafelzeile frei={teller} />
        {register && v.anmeldungAktiv && !v.vergangen ? (
          <Link
            href={{ ...ziel, hash: 'anmeldung' }}
            aria-label={`${t('anmelden')}: ${titel.text}`}
            className="relative z-10 mt-1 inline-flex min-h-12 druck items-center self-start rounded-pill bg-gruen-950 px-6 text-18 font-bold text-weiss no-underline hover:bg-gruen-800 hover:text-weiss"
          >
            {t('anmelden')}
          </Link>
        ) : null}
      </div>
      <div
        className={cn(
          'relative overflow-hidden md:row-span-1 md:h-32 md:w-48 md:rounded-lg gross:hidden',
          register ? 'max-md:col-start-1 max-md:row-start-2' : 'row-span-2 size-24 max-md:col-start-2 max-md:row-start-1 max-md:rounded-lg',
        )}
      >
        <div className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-(--dauer-auftritt) motion-safe:ease-eintritt motion-safe:group-hover:scale-115">
          <TerminBild v={v} sprache={sprache} sizes="(min-width: 768px) 192px, 96px" className="size-full" />
        </div>
        <span
          aria-hidden
          className="absolute right-2 bottom-2 flex size-10 items-center justify-center rounded-pill bg-weiss text-tinte max-md:hidden"
        >
          <ArrowRight className="size-5" />
        </span>
      </div>
    </article>
  );
}
