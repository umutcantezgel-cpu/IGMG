import '@/app/gestaltung/ranke.css';
import '@/app/gestaltung/rechtstext.css';
import type { ReactNode } from 'react';
import { Ranke } from '@/components/website/ornament/Ranke';
import { MitPlatzhaltern } from '@/components/website/Platzhalter';
import { Titeltext } from '@/components/website/Titeltext';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { type Sprache, waehle } from '@/lib/i18n/inhalt';
import { stern } from '@/lib/ornament/stern';
import type { Baustein } from '@/lib/validierung/seiteninhalte/impressum';
import { Inhaltsverzeichnis, type InhaltsPunkt } from './Inhaltsverzeichnis';

/**
 * Bausteine der Rechtstexte (Entwurf nach G-08): Absätze, Listen und Angaben zur verantwortlichen Stelle.
 * Texte aus dem Seiteninhalt mit sichtbarem Rückfall auf Deutsch (K-02): fehlt die Sprache, steht der deutsche Text
 * mit lang="de" und dem Hinweis „Nur auf Deutsch verfügbar“. Platzhalter in eckigen Klammern (G-05) sind gestrichelt.
 */

/** Sichtbarer Hinweis, dass ein Inhalt nur auf Deutsch vorliegt (Bestandstext „allgemein.nurDeutsch“). */
function NurDeutsch({ text }: { text: string }) {
  return <p className="self-start rounded-pill border border-linie bg-sand px-3 py-0.5 text-16 font-bold text-tinte-2">{text}</p>;
}

/**
 * Abdruck eines Siegels (ADR 0055, Welle 9): Urkunden trugen den Stempel dessen, der sie freigibt. Hier steht darauf das erste Wort
 * des Hinweises („Entwurf“), solange die Freigabe fehlt. Dekorativ, der Hinweis steht daneben als Text.
 */
function Siegel({ wort }: { wort: string }) {
  return (
    <svg aria-hidden viewBox="-62 -62 124 124" className="size-28 shrink-0 -rotate-12 text-koralle md:size-36 print:hidden">
      <g fill="none" stroke="currentColor" strokeLinejoin="round">
        <path d={stern(8, 60, 46)} strokeWidth="4" />
        <path d={stern(8, 52, 40)} strokeWidth="1.5" />
        <path d={stern(8, 19, 14)} transform="translate(0 -26) scale(0.42)" strokeWidth="4" fill="currentColor" />
        <path d={stern(8, 19, 14)} transform="translate(0 26) scale(0.42)" strokeWidth="4" fill="currentColor" />
      </g>
      <path d="M-44-13H44M-44 13H44" stroke="currentColor" strokeWidth="1.5" />
      <text textAnchor="middle" y="6.5" fontSize="18" fontWeight="700" fill="currentColor" className="font-display">
        {wort}
      </text>
    </svg>
  );
}

/** Entwurfskennzeichnung oben auf jeder Rechtsseite (G-08, role="note"). */
export function Entwurfshinweis({ titel, text }: { titel: string; text: string }) {
  return (
    <div role="note" className="flex items-start gap-5 border-t-2 border-tinte pt-6 md:items-center md:gap-9">
      <Siegel wort={titel.split(' – ')[0]} />
      <div className="flex flex-col gap-1">
        <p className="text-20 leading-tight font-bold text-koralle md:text-24">{titel}</p>
        <p className="max-w-text text-pretty">{text}</p>
      </div>
    </div>
  );
}

/**
 * Gliederung einer Rechtsseite: Entwurfshinweis oben, danach Inhaltsverzeichnis und Abschnitte. Mobil untereinander
 * (Verzeichnis oben). Ab lg ein einziges Raster: Hinweis und Textspalte teilen dieselbe Spalte (gleiche Kanten), das
 * Verzeichnis steht als Seitenleiste links daneben (Textbreite ≤ max-w-seitenkopf). Am rechten Rand breiter Bildschirme
 * wächst eine Ranke mit dem Lesen mit wie am Rand einer Handschrift; sie zeigt, wie weit man ist.
 */
export function Rechtsgliederung({
  punkte,
  titel,
  entwurf,
  children,
}: {
  punkte: InhaltsPunkt[];
  titel?: string;
  entwurf: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ranke-lauf relative mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pt-10 pb-abschnitt md:px-8 md:pt-16">
      <div aria-hidden className="absolute inset-y-16 -right-20 w-28 max-2xl:hidden print:hidden">
        <Ranke saat="blatt" anzahl={16} r={60} ton="papier" senkrecht className="sticky top-8 block h-[calc(100svh-4rem)] w-full" />
      </div>
      <div className="grid gap-x-8 gap-y-12 max-md:flex max-md:flex-col max-md:gap-y-8 lg:grid-cols-4 lg:items-start">
        <div className="max-w-seitenkopf lg:col-span-3 lg:col-start-2">{entwurf}</div>
        <Inhaltsverzeichnis
          punkte={punkte}
          titel={titel}
          className="max-md:sticky max-md:top-0 max-md:z-10 lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1"
        />
        <div className="rechts-abschnitte flex max-w-seitenkopf min-w-0 flex-col gap-14 md:gap-20 lg:col-span-3 lg:col-start-2">
          {children}
        </div>
      </div>
    </div>
  );
}

/** Abschnitt unter kräftiger Linie: große Kufi-Ziffer am Rand (`rechts-abschnitt`, dieselbe wie im Verzeichnis), Überschrift, Text. */
export function Abschnitt({ id, titel, children }: { id: string; titel: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titel`}
      className="rechts-abschnitt flex scroll-mt-28 flex-col gap-6 border-t-2 border-tinte pt-6 text-20 leading-einleitung md:pt-8"
    >
      <h2 id={`${id}-titel`} className="text-display-2 font-bold text-balance">
        <Titeltext>{titel}</Titeltext>
      </h2>
      {children}
    </section>
  );
}

/** Angaben zur verantwortlichen Stelle als Begriffsliste; die Werte sind bis zur Lieferung Platzhalter (G-05). */
export function Angaben({
  eintraege,
  sprache,
  nurDeutsch,
}: {
  eintraege: { label: string; wert: string }[];
  sprache: Sprache;
  nurDeutsch: string;
}) {
  const deutsch = sprache !== 'de';
  return (
    <div className="flex flex-col gap-3">
      {deutsch ? <NurDeutsch text={nurDeutsch} /> : null}
      <dl className="flex flex-col">
        {eintraege.map((e) => (
          <div key={e.label} className="grid gap-1 border-t border-rand py-4 first:border-t-0 first:pt-0 lg:grid-cols-3 lg:gap-4">
            <dt className="font-bold text-tinte-2 lg:col-span-1">{e.label}</dt>
            <dd lang={deutsch ? 'de' : undefined} className="wrap-anywhere lg:col-span-2">
              <MitPlatzhaltern text={e.wert} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Absatz({ feld, sprache }: { feld: Mehrsprachig; sprache: Sprache }) {
  const w = waehle(feld, sprache);
  return (
    <p lang={w.rueckfall ? 'de' : undefined} className="max-w-(--container-text) text-pretty">
      <MitPlatzhaltern text={w.text} />
    </p>
  );
}

function Liste({ baustein, sprache }: { baustein: Extract<Baustein, { art: 'liste' }>; sprache: Sprache }) {
  const titel = baustein.titel ? waehle(baustein.titel, sprache) : null;
  return (
    <div className="flex flex-col gap-2">
      {titel?.text ? (
        <h3 lang={titel.rueckfall ? 'de' : undefined} className="font-text text-18 font-bold tracking-normal">
          {titel.text}
        </h3>
      ) : null}
      <ul className="flex list-disc flex-col gap-1.5 ps-6">
        {baustein.punkte.map((punkt, i) => {
          const w = waehle(punkt, sprache);
          return (
            <li key={i} lang={w.rueckfall ? 'de' : undefined} className="max-w-(--container-text) text-pretty">
              <MitPlatzhaltern text={w.text} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Ob ein Baustein nur deutsch vorliegt; dann zeigt der Abschnitt den Hinweis „Nur auf Deutsch verfügbar“. */
function istNurDeutsch(baustein: Baustein, sprache: Sprache): boolean {
  if (baustein.art === 'absatz') return waehle(baustein.text, sprache).rueckfall;
  const felder: Mehrsprachig[] = baustein.titel ? [baustein.titel, ...baustein.punkte] : baustein.punkte;
  return felder.some((feld) => waehle(feld, sprache).rueckfall);
}

/** Absätze und Listen eines Abschnitts aus dem Seiteninhalt. */
export function Bausteine({ bloecke, sprache, nurDeutsch }: { bloecke: Baustein[]; sprache: Sprache; nurDeutsch: string }) {
  return (
    <div className="flex flex-col gap-4">
      {bloecke.some((b) => istNurDeutsch(b, sprache)) ? <NurDeutsch text={nurDeutsch} /> : null}
      {bloecke.map((b, i) =>
        b.art === 'absatz' ? <Absatz key={i} feld={b.text} sprache={sprache} /> : <Liste key={i} baustein={b} sprache={sprache} />,
      )}
    </div>
  );
}
