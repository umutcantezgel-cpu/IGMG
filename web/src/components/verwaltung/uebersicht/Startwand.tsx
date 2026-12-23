import { ArrowUpRight, CalendarPlus, CalendarRange, Mail, Megaphone, MonitorPlay, PenLine, Table2 } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { datumLang, isoZeit, zeitspanne } from '@/lib/i18n/format';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { darf, type Aktion, type RollenZuweisung } from '@/lib/rechte/matrix';
import { cn } from '@/lib/utils';
import type { KommendeVeranstaltung } from '@/server/queries/verwaltung/uebersicht';

/** Handgriffe in der Reihenfolge ihrer Häufigkeit; jede Rolle sieht die ersten vier, die sie darf. */
const GRIFFE = [
  { schluessel: 'veranstaltung', pfad: '/verwaltung/veranstaltungen/neu', recht: 'veranstaltung.bearbeiten', Icon: CalendarPlus },
  { schluessel: 'neuigkeit', pfad: '/verwaltung/neuigkeiten/neu', recht: 'nachricht.bearbeiten', Icon: PenLine },
  {
    schluessel: 'schuelertabelle',
    pfad: '/verwaltung/lernende/tabelle',
    recht: 'lernende.lesen',
    Icon: Table2,
    funktion: 'lernplattform',
  },
  { schluessel: 'planer', pfad: '/verwaltung/lehrplan/planer', recht: 'gruppe.lesen', Icon: CalendarRange, funktion: 'lernplattform' },
  { schluessel: 'ankuendigung', pfad: '/verwaltung/ankuendigungen/neu', recht: 'ankuendigung.bearbeiten', Icon: Megaphone },
  { schluessel: 'anzeige', pfad: '/verwaltung/anzeige', recht: 'anzeige.bearbeiten', Icon: MonitorPlay },
  { schluessel: 'nachricht', pfad: '/verwaltung/postfach/neu', recht: 'postfach.nutzen', Icon: Mail },
] as const satisfies readonly { schluessel: string; pfad: string; recht: Aktion; Icon: typeof Mail; funktion?: 'lernplattform' }[];

const PLATTEN: { glasur: string; art: OrnamentArt; groesse: number; winkel: number; gitter: string }[] = [
  { glasur: 'bg-koralle text-weiss', art: 'acht', groesse: 131, winkel: 72, gitter: 'text-gold opacity-40' },
  { glasur: 'bg-kobalt text-weiss', art: 'zwoelf', groesse: 240, winkel: 60, gitter: 'text-tuerkis-hell opacity-35' },
  { glasur: 'bg-gold text-tinte', art: 'feld36', groesse: 200, winkel: 63, gitter: 'text-gold-tief opacity-40' },
  { glasur: 'bg-tuerkis text-weiss', art: 'quadrat10', groesse: 210, winkel: 54, gitter: 'text-weiss opacity-30' },
];

/** Handgriffe, die diese Rollen dürfen (höchstens vier); rein, damit prüfbar. */
export function sichtbareGriffe(rollen: readonly RollenZuweisung[], lernplattform: boolean) {
  return GRIFFE.filter((g) => darf(rollen, g.recht) && (!('funktion' in g) || lernplattform)).slice(0, 4);
}

/**
 * Startwand der Verwaltung (ADR 0055): links das Blatt des Tages – Wochentag, große Zahl, Hidschri-Datum und der nächste
 * Termin –, rechts bis zu vier Handgriffe als glasierte Platten. Welche, richtet sich nach den Rechten der Person.
 */
export async function Startwand({
  rollen,
  lernplattform,
  naechste,
  jetzt,
}: {
  rollen: readonly RollenZuweisung[];
  lernplattform: boolean;
  naechste: KommendeVeranstaltung | null;
  jetzt: Date;
}) {
  const t = await getTranslations('verwaltung.uebersicht');
  const griffe = sichtbareGriffe(rollen, lernplattform);
  const heute = berlinerDatum(jetzt);
  const teil = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { ...o, timeZone: 'Europe/Berlin' }).format(jetzt);
  return (
    <div className={cn('grid gap-1.5', griffe.length && 'menu:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]')}>
      <section
        aria-labelledby="startwand-heute"
        className="relative isolate flex min-h-64 flex-col justify-between gap-6 overflow-clip bg-gruen-950 p-5 text-weiss md:p-7"
      >
        <Gitter
          art="acht"
          groesse={140}
          winkel={67.5}
          strich={1.6}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
        />
        <h2 id="startwand-heute" className="flex items-end gap-4">
          <time dateTime={heute} className="flex items-end gap-4">
            <span className="zeit text-ziffer leading-[0.8] text-gold">{teil({ day: 'numeric' })}</span>
            <span className="flex flex-col font-display leading-tight font-bold">
              <span className="text-24">{teil({ weekday: 'long' })}</span>
              <span className="font-text text-18 font-normal text-gruen-100">{teil({ month: 'long', year: 'numeric' })}</span>
              <span className="font-text text-18 font-normal text-gruen-100">{hijriText(heute, 'de')}</span>
            </span>
          </time>
        </h2>
        {naechste ? (
          <p className="flex flex-col gap-0.5 border-t-2 border-gold pt-3">
            <span className="text-16 text-gruen-100">{t('startwand.naechste')}</span>
            <span className="font-display text-24 leading-tight font-bold text-pretty">{naechste.titel}</span>
            <span className="text-18 text-gruen-100">
              <time dateTime={isoZeit(naechste.beginn)}>{datumLang(naechste.beginn, 'de')}</time>
              {' · '}
              {naechste.ganztaegig ? t('ganztaegig') : zeitspanne(naechste.beginn, naechste.ende, 'de')}
            </span>
          </p>
        ) : null}
      </section>
      {griffe.length ? (
        <nav aria-label={t('startwand.griffe')} className="flex">
          <ul className="grid flex-1 grid-cols-2 gap-1.5">
            {griffe.map(({ schluessel, pfad, Icon }, i) => {
              const p = PLATTEN[i];
              return (
                <li
                  key={schluessel}
                  className={cn(
                    'group relative isolate flex min-h-36 flex-col justify-between gap-4 overflow-clip p-4 md:min-h-40 md:p-5',
                    p.glasur,
                    griffe.length % 2 === 1 && i === 0 && 'col-span-2',
                  )}
                >
                  <Gitter
                    art={p.art}
                    groesse={p.groesse}
                    winkel={p.winkel}
                    strich={1.6}
                    className={cn(
                      'absolute inset-0 -z-10 size-full platte-auslauf motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110',
                      p.gitter,
                    )}
                  />
                  <span aria-hidden className="flex items-start justify-between">
                    <Icon className="size-8 shrink-0" />
                    <ArrowUpRight className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45" />
                  </span>
                  <NextLink
                    href={pfad}
                    className="font-display text-20 leading-tight font-bold text-balance text-current no-underline outline-current after:absolute after:inset-0 hover:text-current md:text-24"
                  >
                    {t(`startwand.griff.${schluessel}`)}
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
