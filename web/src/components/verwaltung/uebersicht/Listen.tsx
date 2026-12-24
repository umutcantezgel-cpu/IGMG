import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { LeerBild } from '@/components/verwaltung/leer/LeerBild';
import { KUERZEL_TON } from '@/components/verwaltung/organisationTon';
import { KENNUNG } from '@/components/verwaltung/seiteninhalte-organisationen/bereiche';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumLang, isoZeit, zeitspanne } from '@/lib/i18n/format';
import { type OrganisationKuerzel } from '@/lib/rechte/matrix';
import { lokaleTeile } from '@/lib/termine';
import { cn } from '@/lib/utils';
import type { KommendeVeranstaltung, LetzteNeuigkeit } from '@/server/queries/verwaltung/uebersicht';

export type ListenTexte = {
  neuigkeiten: string;
  neuigkeitenLeer: string;
  veranstaltungen: string;
  veranstaltungenLeer: string;
  ganztaegig: string;
  status: Record<LetzteNeuigkeit['status'], string>;
};

/**
 * Leerzustand einer Kurzliste (REFERENZ §2): Nische mit dem Gegenstand des Bereichs und ein Satz. Dekorativ; der Satz
 * trägt die Bedeutung.
 * Ohne Rahmen, die Liste steht frei.
 */
function Leerzustand({ text, bereich }: { text: string; bereich: string }) {
  return (
    <div className="flex items-center gap-6 border-t-2 border-tinte pt-6">
      <LeerBild klein bereich={bereich} />
      <p className="text-20 text-tinte-2">{text}</p>
    </div>
  );
}

/** Kürzel-Plakette einer Organisation: sichtbar das Kürzel, Klartext als Tooltip und für Screenreader (VU-1). */
function Kuerzel({ org, name }: { org: OrganisationKuerzel; name: string }) {
  return (
    <span title={name} className={cn('shrink-0 rounded-pill px-3 py-0.5 text-16 font-bold', KUERZEL_TON[org])}>
      <span aria-hidden>{KENNUNG[org]}</span>
      <span className="sr-only">{name}</span>
    </span>
  );
}

const TAG = new Intl.DateTimeFormat('de-DE', { weekday: 'long', timeZone: 'Europe/Berlin' });
const MONAT = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'Europe/Berlin' });
const tageBis = (von: string, bis: string) => Math.max(0, Math.round((Date.parse(bis) - Date.parse(von)) / 86_400_000));

/**
 * Kurzlisten der Übersicht (Blatt V01, ADR 0055). „Kommende Veranstaltungen“ hängen als Kalenderblätter an einer Leiste,
 * das nächste zuerst; bis zur Laptopbreite wischt man sie, das folgende Blatt ragt herein. „Aktuelle Neuigkeiten“ sind eine dichte
 * Liste. Eine Liste erscheint nur mit dem Leserecht ihres Bereichs (`null` = kein Recht); jeder Eintrag
 * führt in sein Formular. Nur Titel, Datum und Status, keine Personendaten.
 */
export async function Listen({
  neuigkeiten,
  kommend,
  jetzt,
  texte,
}: {
  neuigkeiten: LetzteNeuigkeit[] | null;
  kommend: KommendeVeranstaltung[] | null;
  jetzt: Date;
  texte: ListenTexte;
}) {
  if (neuigkeiten === null && kommend === null) return null;
  const to = await getTranslations('verwaltung.uebersicht');
  const orgName = (org: OrganisationKuerzel) => to(`organisation.${org}`);
  const heute = berlinerDatum(jetzt);
  return (
    <>
      {kommend !== null ? (
        <section aria-labelledby="uebersicht-veranstaltungen" className="@container flex flex-col gap-4">
          <h2 id="uebersicht-veranstaltungen" className="text-30 font-bold">
            {texte.veranstaltungen}
          </h2>
          {kommend.length === 0 ? (
            <Leerzustand text={texte.veranstaltungenLeer} bereich="veranstaltungen" />
          ) : (
            <ul
              tabIndex={0}
              aria-labelledby="uebersicht-veranstaltungen"
              className="relative flex gap-1.5 @max-5xl:-mx-4 @max-5xl:snap-x @max-5xl:snap-mandatory @max-5xl:scroll-px-4 @max-5xl:overflow-x-auto @max-5xl:px-4 @max-5xl:pb-4"
            >
              {kommend.map((z) => {
                const { tag } = lokaleTeile(z.beginn);
                return (
                  <li
                    key={z.id}
                    className="group kalenderblatt relative flex max-w-80 min-w-0 flex-1 flex-col bg-weiss px-4 pt-7 pb-4 shadow-s2 @max-5xl:w-60 @max-5xl:flex-none @max-5xl:snap-start"
                  >
                    <p className="flex items-start justify-between gap-2 text-16 leading-tight">
                      <span className="flex flex-col">
                        <span className="font-bold">{TAG.format(z.beginn)}</span>
                        <span className="text-tinte-2">
                          <span className="sr-only">{tag}. </span>
                          {MONAT.format(z.beginn)}
                        </span>
                      </span>
                      {z.organisation ? <Kuerzel org={z.organisation} name={orgName(z.organisation)} /> : null}
                    </p>
                    <p aria-hidden className="mt-2 zeit text-anzeige-96 leading-[0.9] text-gruen-800">
                      {tag}
                    </p>
                    <p className="mt-3 font-display text-20 leading-tight font-bold break-words hyphens-auto">
                      <NextLink
                        href={`/verwaltung/veranstaltungen/${z.id}`}
                        className="text-tinte no-underline group-hover:underline after:absolute after:inset-0"
                      >
                        {z.titel}
                      </NextLink>
                    </p>
                    <p className="mt-auto flex flex-col pt-3 text-16 leading-snug text-tinte-2 tabular-nums">
                      <time dateTime={isoZeit(z.beginn)}>{z.ganztaegig ? texte.ganztaegig : zeitspanne(z.beginn, z.ende, 'de')}</time>
                      <span className="font-bold text-tinte">{to('termin.wann', { tage: tageBis(heute, berlinerDatum(z.beginn)) })}</span>
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}
      {neuigkeiten !== null ? (
        <section aria-labelledby="uebersicht-neuigkeiten" className="flex flex-col gap-4">
          <h2 id="uebersicht-neuigkeiten" className="text-30 font-bold">
            {texte.neuigkeiten}
          </h2>
          {neuigkeiten.length === 0 ? (
            <Leerzustand text={texte.neuigkeitenLeer} bereich="neuigkeiten" />
          ) : (
            <ul className="flex flex-col border-b-2 border-tinte">
              {neuigkeiten.map((z) => (
                <li
                  key={z.id}
                  className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t-2 border-tinte py-3 transition-colors duration-(--dauer-rueckmeldung) md:grid-cols-[minmax(0,1fr)_auto_auto] md:py-4 gross:grid-cols-[minmax(0,1fr)]"
                >
                  <span className="text-20 leading-snug font-bold break-words">
                    <NextLink
                      href={`/verwaltung/neuigkeiten/${z.id}`}
                      className="text-tinte no-underline group-hover:underline after:absolute after:inset-0"
                    >
                      {z.titel}
                    </NextLink>
                  </span>
                  <time dateTime={isoZeit(z.datum)} className="text-16 text-tinte-2 max-md:row-start-2">
                    {datumLang(z.datum, 'de')}
                  </time>
                  <span
                    className={cn(
                      'shrink-0 rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap max-md:col-start-2 max-md:row-span-2 max-md:row-start-1 gross:col-start-1 gross:row-start-3 gross:mt-1 gross:justify-self-start',
                      z.status === 'veroeffentlicht' ? 'bg-gruen-100 text-gruen-800' : 'bg-gold text-tinte',
                    )}
                  >
                    {texte.status[z.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </>
  );
}
