import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide } from '@/lib/funktionen';
import { cn } from '@/lib/utils';

const WEGE = {
  gebetszeiten: '/gebetszeiten',
  veranstaltungen: '/veranstaltungen',
  quran: '/quran',
  kind: '/bildung/voranmeldung',
  /** Lern-App, eigenes Wurzel-Layout: Adresse aus der Sprache, nur mit Schalter `lernapp` (wie im Kopf) */
  sprache: null,
  besuch: { pathname: '/kontakt', hash: 'kontakt-besuch' },
  /** Ohne Anfahrt aus den Seiteninhalten fehlt der Abschnitt; dann beginnt die Kontaktseite oben mit der Adresse */
  weg: { pathname: '/kontakt', hash: 'karte' },
  nachricht: { pathname: '/kontakt', hash: 'nachricht' },
  spenden: '/spenden',
} as const satisfies Record<string, Ziel | null>;
type Weg = keyof typeof WEGE;

/** Eine Seite im Register */
export type Registerseite = { titel: string; href: string };

const REITER = ['bg-zypresse text-weiss', 'bg-gold text-tinte', 'bg-gruen-700 text-weiss', 'bg-koralle text-weiss', 'bg-salbei text-weiss'];

/** Seiten nach dem Anfangsbuchstaben in der Ordnung der Sprache (tr: Ç nach C, İ nach I); Ziele nur einmal */
function register(seiten: Registerseite[], sprache: string): [string, Registerseite[]][] {
  const gruppen = new Map<string, Registerseite[]>();
  const einmal = [...new Map(seiten.map((s) => [s.href, s])).values()].sort((a, b) => a.titel.localeCompare(b.titel, sprache));
  for (const seite of einmal) {
    const roh = seite.titel.charAt(0).toLocaleUpperCase(sprache);
    // Im Deutschen ordnet Ü unter U; im Türkischen ist es ein eigener Buchstabe
    const buchstabe = sprache === 'tr' ? roh : roh.normalize('NFD').charAt(0);
    gruppen.set(buchstabe, [...(gruppen.get(buchstabe) ?? []), seite]);
  }
  return [...gruppen];
}

/**
 * Die häufigsten Anliegen als Zeilen; die Sätze stehen wie auf der Kontaktseite (`kontakt.moechte`), „… üben“ wie auf der
 * Lernseite (`lernen.moechte`), zwei eigene in `suche.moechte`. `dunkel`: auf der grünen Fläche des Suchfensters.
 */
export async function SuchWege({ dunkel = false }: { dunkel?: boolean }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tl] = await Promise.all([
    getTranslations('suche.moechte'),
    getTranslations('kontakt.moechte'),
    getTranslations('lernen.moechte'),
  ]);
  const satz = (w: Weg) => (w === 'quran' || w === 'veranstaltungen' ? t(w) : w === 'sprache' ? tl(w) : tk(w));
  const lernApp = entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : null;
  const wege = (Object.keys(WEGE) as Weg[]).flatMap((w) => {
    const ziel = WEGE[w];
    const href = ziel ? pfadFuer(ziel, sprache) : lernApp;
    return href ? [{ w, href }] : [];
  });
  return (
    <ul className={cn('md:grid md:grid-cols-2 md:gap-x-10', dunkel ? 'xl:grid-cols-3' : 'border-b-2 border-tinte')}>
      {wege.map(({ w, href }) => (
        <li key={w}>
          <NextLink
            href={href}
            prefetch={dunkel ? false : undefined}
            className={cn(
              'group flex min-h-14 druck items-center justify-between gap-6 border-t-2 px-1 py-2 text-20 leading-tight font-bold no-underline transition-colors duration-(--dauer-rueckmeldung) md:min-h-18 md:px-3 md:text-24',
              dunkel
                ? 'border-weiss/30 text-weiss outline-weiss hover:bg-weiss hover:text-zypresse'
                : 'border-tinte text-tinte hover:bg-zypresse hover:text-weiss',
            )}
          >
            {satz(w)}
            <ArrowRight
              aria-hidden="true"
              className="size-6 shrink-0 motion-safe:transition motion-safe:group-hover:translate-x-1 md:size-7"
            />
          </NextLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * Suche ohne Begriff oder ohne Treffer (ADR 0055, Muster 6): ein Satz, darunter die häufigsten Anliegen
 * „Ich möchte …“ und das Griffregister (Welle 9): alle Seiten von A bis Z wie am Rand eines Nachschlagewerks.
 * `hinweis` ist die Hilfe zum Feld. `status` macht den Satz zur Ansage (aria-live an der Überschrift, nicht am Block – sonst würden die Wege mit angesagt).
 * Der Satz ist die einzige Überschrift Ebene 2 (tests/e2e/suche.spec.ts).
 */
export async function SucheLeer({
  text,
  hinweis,
  status = false,
  seiten,
}: {
  text: string;
  hinweis?: ReactNode;
  status?: boolean;
  seiten: Registerseite[];
}) {
  const [tk, ts, sprache] = await Promise.all([getTranslations('kontakt.moechte'), getTranslations('suche'), getLocale()]);
  return (
    <div className="flex flex-col gap-8 md:gap-20">
      <div className="flex flex-col gap-2 md:gap-4">
        <h2
          aria-live={status ? 'polite' : undefined}
          className="max-w-(--container-lesen) text-24 leading-tight font-bold text-balance md:text-36"
        >
          {text}
        </h2>
        {hinweis}
      </div>
      <nav aria-labelledby="suche-moechte" className="flex flex-col gap-3 md:gap-6">
        <h3 id="suche-moechte" className="text-36 font-bold text-balance md:text-display-2">
          {tk('titel')}
        </h3>
        <SuchWege />
      </nav>
      <nav aria-labelledby="suche-register" className="flex flex-col gap-4 md:gap-8">
        <h3 id="suche-register" className="text-36 font-bold text-balance md:text-display-2">
          {ts('register')}
        </h3>
        <div className="columns-1 gap-x-10 sm:columns-2 lg:columns-3">
          {register(seiten, sprache).map(([buchstabe, eintraege], i) => (
            <div key={buchstabe} className="flex break-inside-avoid gap-4 border-t-2 border-tinte pb-4">
              <span
                aria-hidden
                className={`flex size-14 shrink-0 items-center justify-center font-display text-36 leading-none font-bold md:size-18 md:text-48 ${REITER[i % REITER.length]}`}
              >
                {buchstabe}
              </span>
              <ul className="flex min-w-0 flex-col pt-1">
                {eintraege.map((s) => (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      className="inline-flex min-h-11 items-center text-20 leading-tight font-bold text-tinte no-underline hover:text-gruen-700 hover:underline"
                    >
                      {s.titel}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
    </div>
  );
}
