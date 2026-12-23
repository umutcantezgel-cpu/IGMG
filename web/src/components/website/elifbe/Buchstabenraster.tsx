import '@/app/gestaltung/elifbe.css';
import { ArrowDown } from 'lucide-react';
import { Link } from '@/i18n/link';
import { BUCHSTABEN, type Buchstabe, type Sprache, zeichen } from '@/lib/elifbe/alphabet';
import { cn } from '@/lib/utils';
import { mitteStil, SCHRIFTLINIE } from './lage';

/**
 * Buchstaben als Links (Morph-Paar „Buchstabenkarte → Glyphe“, B-05/O-13): Der Link trägt `data-morph-karte="b-<slug>"`,
 * das Zeichen `data-morph="glyphe"`; die Buchstabenseite trägt den Namen `b-<slug>-glyphe` fest am Schreibweg.
 * Name aus dem Inhalt statt aria-label: „Be, Buchstabe 2“ steht nur für Screenreader davor, Nummer, Zeichen und Name sind
 * verborgen (WCAG 2.5.3, axe `label-content-name-mismatch`). Der Elifbâ-Name ist türkisch (`lang="tr"`), wenn die Seite in
 * einer anderen Sprache steht.
 */
type Gemeinsam = {
  sprache: Sprache;
  /** Zugänglicher Name je Buchstabe, z. B. „Be, Buchstabe 2“. */
  label: (b: Buchstabe) => string;
};

const ziel = (b: Buchstabe) => ({ pathname: '/elifbe/buchstaben/[buchstabe]' as const, params: { buchstabe: b.slug } });
const nameLang = (sprache: Sprache) => (sprache === 'tr' ? undefined : 'tr');

/**
 * Buchstabenheft: alle 29 Buchstaben auf ihrer Schriftlinie, von rechts nach links wie im Elifbe-Heft – fünf je Zeile am
 * Telefon, zehn ab lg. Keine Kästen: Die Linie hält die Zeile zusammen, der Buchstabe ist das Bild. Beim
 * Hereinrollen zieht sie sich in Schreibrichtung durch die Zeile (`heft-linie`); die Buchstaben stehen von Anfang an.
 */
export function Buchstabenheft({ sprache, label, className }: Gemeinsam & { className?: string }) {
  return (
    // dir="rtl" ordnet wie im Elifbe-Heft; font-text/leading-normal heben die arabische Schrift der [dir=rtl]-Grundregel für
    // die lateinischen Namen wieder auf (das Zeichen selbst trägt lang="ar")
    <ol
      dir="rtl"
      className={cn('buchstabenheft grid grid-cols-5 gap-y-0 font-text leading-normal md:gap-y-4 lg:grid-cols-10 lg:gap-y-6', className)}
    >
      {BUCHSTABEN.map((b) => (
        <li key={b.slug} dir="ltr">
          <Link
            href={ziel(b)}
            data-morph-karte={`b-${b.slug}`}
            className="group flex druck flex-col items-center pb-2 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-salbei hover:text-weiss focus-visible:relative focus-visible:z-10"
          >
            <span className="sr-only">{label(b)}</span>
            <span
              aria-hidden
              className="relative isolate block w-full text-center text-[3.25rem] leading-[1.9] md:text-ziffer md:leading-loose"
            >
              <span
                className="heft-linie absolute inset-x-0 top-1/2 -z-10 block h-0.5 bg-minze group-hover:bg-weiss/50"
                style={{ translate: `0 ${SCHRIFTLINIE}` }}
              />
              <span lang="ar" dir="rtl" data-morph="glyphe" className="block leading-[inherit]">
                {zeichen(b)}
              </span>
            </span>
            <span aria-hidden className="flex flex-col items-center leading-tight md:flex-row md:gap-2">
              <span className="hidden font-display text-16 text-tinte-3 tabular-nums group-hover:text-weiss md:inline">{b.nr}</span>
              <span lang={nameLang(sprache)} className="text-16 font-bold md:text-18">
                {b.elifbe}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Nachbarn mit ähnlicher Form (Be, Te, Se) tragen dieselbe Glasur; sie wechselt mit jeder Buchstabenfamilie. */
const GLASUR: ReadonlyMap<string, string> = (() => {
  const karte = new Map<string, string>();
  let i = -1;
  let vorige: string | undefined;
  for (const b of BUCHSTABEN) {
    if (b.familie !== vorige) i++;
    vorige = b.familie;
    karte.set(b.slug, i % 2 === 0 ? 'bg-papier' : 'bg-minze');
  }
  return karte;
})();

/** Buchstabe und Name im Stern; braucht einen Container (`@container`), der Buchstabe wächst mit dem Stern. */
export function SternInhalt({ b, sprache }: { b: Buchstabe; sprache: Sprache }) {
  return (
    <span aria-hidden className="flex flex-col items-center">
      <span className="grid h-[58cqw] w-[64cqw] place-items-center">
        {/* 43cqw: auch Ğayın, der höchste Buchstabe, berührt seinen Namen nicht */}
        <span lang="ar" dir="rtl" data-morph="glyphe" className="block text-[length:43cqw] leading-none" style={mitteStil(b.slug)}>
          {zeichen(b)}
        </span>
      </span>
      <span lang={nameLang(sprache)} className="text-16 leading-none font-bold md:text-18 md:leading-none">
        {b.elifbe}
      </span>
    </span>
  );
}

/** Feld der Wand: ein Achtstern mit Buchstabe und Name; Zeiger und Fokus kehren die Farben um (die Form schneidet Ringe ab). */
export function BuchstabenStern({
  b,
  sprache,
  label,
  glasur = GLASUR.get(b.slug),
}: {
  b: Buchstabe;
  sprache: Sprache;
  label: string;
  /** Eigene Glasur statt der Farbe der Buchstabenfamilie */
  glasur?: string;
}) {
  return (
    <Link
      href={ziel(b)}
      data-morph-karte={`b-${b.slug}`}
      className={cn(
        '@container grid aspect-square place-items-center text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) outline-none sternform hover:bg-gruen-950 hover:text-weiss focus-visible:bg-gruen-950 focus-visible:text-weiss',
        glasur,
      )}
    >
      <span className="sr-only">{label}</span>
      <SternInhalt b={b} sprache={sprache} />
    </Link>
  );
}

/**
 * Buchstabenwand: 29 Achtsterne Spitze an Spitze (Musterkatalog 10), drei je Reihe am Telefon, fünf ab sm, acht ab lg. Das
 * letzte Feld führt zu den Formen – so bleibt in keiner Breite eine Lücke in der Wand.
 */
export function Buchstabenwand({ sprache, label, formen }: Gemeinsam & { formen: { ziel: string; text: string } }) {
  return (
    <ol dir="rtl" className="grid grid-cols-3 font-text leading-normal sm:grid-cols-5 lg:grid-cols-8">
      {BUCHSTABEN.map((b) => (
        <li key={b.slug} dir="ltr">
          <BuchstabenStern b={b} sprache={sprache} label={label(b)} />
        </li>
      ))}
      <li dir="ltr" className="grid lg:col-span-3 lg:p-4">
        <a
          href={formen.ziel}
          className="group flex flex-col items-center justify-center gap-2 p-2 text-center font-display text-16 leading-tight font-bold text-weiss no-underline outline-weiss hover:text-weiss lg:flex-row lg:justify-start lg:gap-5 lg:text-left lg:text-30"
        >
          <span className="grid size-14 shrink-0 place-items-center bg-gold text-tinte transition-transform duration-(--dauer-geste) sternform motion-safe:group-hover:translate-y-1 lg:size-20">
            <ArrowDown aria-hidden className="size-6 lg:size-8" />
          </span>
          {formen.text}
        </a>
      </li>
    </ol>
  );
}
