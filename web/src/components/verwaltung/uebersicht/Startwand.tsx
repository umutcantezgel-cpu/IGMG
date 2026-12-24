import {
  ArrowRight,
  BadgeCheck,
  BookText,
  CalendarHeart,
  CalendarPlus,
  CalendarRange,
  ChartColumn,
  Library,
  Mail,
  Megaphone,
  MonitorPlay,
  PenLine,
  Table2,
} from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { OrnamentArt } from '@/lib/ornament/geometrie';
import { darf, type Aktion, type Rolle, type RollenZuweisung } from '@/lib/rechte/matrix';
import { cn } from '@/lib/utils';

/**
 * Handgriffe in der Reihenfolge ihrer Häufigkeit; jede Rolle sieht die ersten vier, die sie darf. `recht` ist das Recht der
 * Zielseite; „Prüfen“ zeigt sich darüber hinaus nur, wer religiöse Texte auch freigeben darf. Dem Vorstand (Rolle `leitung`) liegt
 * sein Bericht zuerst; die Administration, die ihn auch lesen darf, behält ihre vier Handgriffe und findet ihn in der Seitenleiste.
 */
const GRIFFE = [
  { schluessel: 'gemeindeImBlick', pfad: '/verwaltung/gemeinde-im-blick', recht: 'leitung.lesen', rolle: 'leitung', Icon: ChartColumn },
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
  { schluessel: 'pruefen', pfad: '/verwaltung/freigaben', recht: 'freigabe.lesen', dazu: 'religioes.freigeben', Icon: BadgeCheck },
  { schluessel: 'besondereTage', pfad: '/verwaltung/besondere-tage', recht: 'kalender.bearbeiten', Icon: CalendarHeart },
  { schluessel: 'wissen', pfad: '/verwaltung/wissen', recht: 'wissen.bearbeiten', Icon: Library },
  { schluessel: 'koran', pfad: '/verwaltung/koran', recht: 'quran.bearbeiten', Icon: BookText },
  { schluessel: 'nachricht', pfad: '/verwaltung/postfach/neu', recht: 'postfach.nutzen', Icon: Mail },
] as const satisfies readonly {
  schluessel: string;
  pfad: string;
  recht: Aktion;
  dazu?: Aktion;
  rolle?: Rolle;
  Icon: typeof Mail;
  funktion?: 'lernplattform';
}[];

const PLATTEN: { glasur: string; art: OrnamentArt; groesse: number; winkel: number; gitter: string }[] = [
  { glasur: 'platte-rotkante bg-gruen-950 text-weiss', art: 'acht', groesse: 131, winkel: 67.5, gitter: 'text-gold opacity-40' },
  { glasur: 'bg-zypresse text-weiss', art: 'acht', groesse: 151, winkel: 67.5, gitter: 'text-minze opacity-35' },
  { glasur: 'bg-gold text-tinte', art: 'feld36', groesse: 200, winkel: 63, gitter: 'text-gold-tief opacity-40' },
  { glasur: 'bg-salbei text-weiss', art: 'quadrat10', groesse: 210, winkel: 54, gitter: 'text-weiss opacity-30' },
];

/** Handgriffe, die diese Rollen dürfen (höchstens vier); rein, damit prüfbar. */
export function sichtbareGriffe(rollen: readonly RollenZuweisung[], lernplattform: boolean) {
  return GRIFFE.filter(
    (g) =>
      darf(rollen, g.recht) &&
      (!('dazu' in g) || darf(rollen, g.dazu)) &&
      (!('rolle' in g) || rollen.some((r) => r.rolle === g.rolle)) &&
      (!('funktion' in g) || lernplattform),
  ).slice(0, 4);
}

/**
 * Startwand der Verwaltung (ADR 0055): bis zu vier Handgriffe als glasierte Platten, direkt unter dem, was wartet. Welche,
 * richtet sich nach den Rechten der Person. Am Telefon zwei mal zwei, jede Platte groß genug für den Daumen.
 */
export async function Startwand({ rollen, lernplattform }: { rollen: readonly RollenZuweisung[]; lernplattform: boolean }) {
  const t = await getTranslations('verwaltung.uebersicht');
  const griffe = sichtbareGriffe(rollen, lernplattform);
  if (!griffe.length) return null;
  return (
    <nav aria-label={t('startwand.griffe')} className="max-md:-mx-4">
      <ul className="grid grid-cols-2 gap-1.5 menu:auto-cols-fr menu:grid-flow-col menu:grid-cols-none gross:grid-cols-1">
        {griffe.map(({ schluessel, pfad, Icon }, i) => {
          const p = PLATTEN[i];
          return (
            <li
              key={schluessel}
              className={cn(
                'group relative isolate flex min-h-34 flex-col justify-between gap-4 overflow-clip p-4 md:min-h-40 md:p-5',
                p.glasur,
                griffe.length % 2 === 1 && i === 0 && 'max-menu:col-span-2 gross:col-span-1',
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
                <ArrowRight className="size-6 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1" />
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
  );
}
