import type { CSSProperties, ReactNode } from 'react';
import { zufall, type OrnamentArt } from '@/lib/ornament/geometrie';
import { Gitter } from './ornament/Gitter';
import { Himmel } from './ornament/Himmel';
import { mitStrich } from './umbruch';

const GITTER: readonly { art: OrnamentArt; groesse: number; winkel: number }[] = [
  { art: 'acht', groesse: 170, winkel: 67.5 },
  { art: 'acht', groesse: 128, winkel: 67.5 },
  { art: 'feld54', groesse: 220, winkel: 60 },
  { art: 'quadrat10', groesse: 280, winkel: 54 },
  { art: 'acht', groesse: 220, winkel: 67.5 },
];

/** Bis zu dieser Länge steht der Bogen am Telefon neben dem Titel, sonst erst darunter */
const KURZ = 10;
/** Breite der Zeichen in der Titelschrift in em, gemessen: schmale, mittlere, breite, sonst Groß- und Kleinbuchstaben */
const BREITEN: readonly [RegExp, number][] = [
  [/[\s.,:’']/, 0.26],
  [/[iıîİIlj]/, 0.31],
  [/[cçfrsştJ()–-]/, 0.48],
  [/[mwMW]/, 0.95],
  [/\p{Lu}/u, 0.74],
];
/** So breit steht der Titel in einer Zeile, in em */
const titelbreite = (titel: string) => [...titel].reduce((summe, z) => summe + (BREITEN.find(([art]) => art.test(z))?.[1] ?? 0.63), 0);
/** Bis zu dieser Breite füllt der Titel am Rechner in einer Zeile den Platz neben dem Bogen (`h1[data-gross]` in `gestaltung/gabe.css`) */
const GROSS = 9.4;

/**
 * Textteil des Seitenkopfs (design/PageHeader.dc.html): Kennung mit Stern, Titel (h1), Untertitel. Ohne `next/image`
 * und ohne `cn` – so können ihn auch Client-Komponenten auf Routenebene (error.tsx, global-error.tsx) nutzen, ohne
 * dass jede Seite Bildkomponente und tailwind-merge mitlädt (K-12, FEHLERSTATISTIK A18). `PageHeader` baut darauf auf.
 * `oben` steht vor der Kennung in der Textspalte (Rückweg zur Liste); die übrigen Zusatzangaben gelten für den Titel
 * (Morph-Name, Sprache) und den Untertitel. `titelHinweis` steht als kleine Zeile direkt über dem Titel, `titelZeichen`
 * in derselben Zeile vor dem Titel (Hadith-Buch, Sichtabnahme H-3/H-4). Ohne Angabe entsteht das Markup wie bisher.
 */
export function Seitenkopf({
  titel,
  untertitel,
  kennung,
  kennungFarbe,
  flaeche,
  vorn,
  hinten,
  zierde,
  kinder,
  oben,
  bild,
  bildAbLg = false,
  kennungZeichen,
  titelId,
  titelLang,
  titelStil,
  untertitelLang,
  titelHinweis,
  titelZeichen,
  kante = 'var(--color-papier)',
  himmel,
  bogen,
  bogenKante,
}: {
  titel: string;
  untertitel?: string;
  kennung?: string;
  kennungFarbe?: string;
  /** Eigene Fläche (z. B. Tönung einer Organisation); ohne Angabe die kleine Bühne im Licht der Tageszeit */
  flaeche?: string;
  /** z. B. Organisationslogo */
  vorn?: ReactNode;
  /** z. B. Akzentband */
  hinten?: ReactNode;
  /** Grafik rechts neben dem Text (dekorativ), z. B. „Familie der vier“ */
  zierde?: ReactNode;
  kinder?: ReactNode;
  /** Zeile vor der Kennung, z. B. Rückweg zur Liste */
  oben?: ReactNode;
  /** Kopfbild (H-C02): mit Bild steht es in einer eigenen Spalte rechts, auf dem Telefon nach dem Textblock */
  bild?: ReactNode;
  /** Kopfbild nur ab lg (Platzhalter ohne gepflegtes Bild): darunter keine leere Rasterzeile */
  bildAbLg?: boolean;
  /** Zeichen vor der Kennung; Vorgabe der Achtstern */
  kennungZeichen?: ReactNode;
  /** Kennung des h1 (Verweise, Tests) */
  titelId?: string;
  /** Sprache des Titels, wenn sie von der Seite abweicht (K-02) */
  titelLang?: string;
  /** Übergangsname des Titels (Morph aus der Liste) */
  titelStil?: CSSProperties;
  /** Sprache des Untertitels */
  untertitelLang?: string;
  /** Kleine Zeile direkt über dem Titel, z. B. woher der Titel stammt */
  titelHinweis?: string;
  /** Zeichen in derselben Zeile vor dem Titel (dekorativ), z. B. die Buchnummer im Achtstern */
  titelZeichen?: ReactNode;
  /** Farbe der folgenden Fläche: Sie wächst in die Fugen der letzten Fliesenreihe (nur im Licht der Tageszeit) */
  kante?: string;
  /** Eigene Wand des Bereichs (`Bereichswand`) statt Stern und Kreuz; nur im Licht der Tageszeit */
  himmel?: ReactNode;
  /** Bogen mit dem Gegenstand der Seite (`weiter/Kopfbogen`), rechts neben dem Text, davor noch einmal die Kante */
  bogen?: ReactNode;
  bogenKante?: ReactNode;
}) {
  const breite = bogen && !titelZeichen ? titelbreite(titel) : Number.POSITIVE_INFINITY;
  const gross = breite <= GROSS;
  const h1 = (
    <h1
      id={titelId}
      lang={titelLang}
      style={gross ? ({ ...titelStil, '--breite': breite.toFixed(2) } as CSSProperties) : titelStil}
      data-gross={gross || undefined}
      className="text-display-1 font-bold text-balance"
    >
      {mitStrich(titel)}
    </h1>
  );
  const mitBild = Boolean(bild);
  const licht = !flaeche;
  // Flächen in eigener Farbe (Organisationen) bekommen ein eigenes Gitter, fest aus dem Titel gewählt
  const z = zufall(titel);
  const art = GITTER[Math.floor(z() * GITTER.length)] ?? GITTER[0];
  const leise = licht ? 'text-licht-text-2' : 'text-tinte-2';
  const einleitung = untertitel ? (
    <p
      lang={untertitelLang}
      className={`max-w-text text-18 leading-einleitung text-pretty md:text-24 md:leading-snug md:max-lg:max-w-136 ${leise}`}
    >
      {untertitel}
    </p>
  ) : null;
  return (
    <section className={`relative isolate overflow-clip ${flaeche ?? 'bg-licht-1 text-licht-text'}`}>
      {licht ? (
        <>
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-licht-1 to-licht-2" />
          {himmel ?? (
            <Himmel
              id="seitenkopf"
              reihen={[1, 3, 5, 7]}
              sonne={bild || zierde || bogen ? false : 'breit'}
              kante={kante}
              auslauf="himmel-auslauf-links"
              className={`-z-10 seitenkopf-sonne ${bogen ? 'opacity-55' : ''}`}
            />
          )}
        </>
      ) : (
        <Gitter
          art={art.art}
          groesse={art.groesse}
          winkel={art.winkel}
          strich={1.5}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-current opacity-20"
        />
      )}
      <div
        className={`${
          mitBild
            ? 'mx-auto grid max-w-(--container-inhalt) gap-x-8 gap-y-4 px-4 pt-4 pb-14 md:gap-y-8 md:px-8 md:pt-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-16'
            : 'mx-auto flex max-w-(--container-inhalt) flex-wrap items-end gap-x-6 gap-y-3 px-4 pt-4 pb-14 md:gap-y-6 md:px-8 md:pt-9'
        } ${himmel && kante ? 'md:pb-30' : 'md:pb-20'} ${bogen ? 'kopf-mit-bogen' : ''}`}
        data-kante={bogen ? (himmel ? 'wand' : 'stern') : undefined}
      >
        {vorn}
        <div
          data-lang={bogen ? (titel.length > KURZ || titelZeichen ? 'ja' : 'nein') : undefined}
          className={
            mitBild
              ? 'flex min-w-0 flex-1 flex-col gap-2 md:gap-4'
              : `flex min-w-0 flex-1 basis-120 flex-col gap-2 max-md:order-2 md:gap-4 ${bogen ? 'kopf-spalte' : 'max-w-[60rem] lg:max-w-[74%]'} ${zierde ? 'md:basis-96' : ''}`
          }
        >
          {oben}
          {kennung ? (
            <span className={`inline-flex items-center gap-2 text-18 font-bold ${kennungFarbe ?? leise}`}>
              {kennungZeichen}
              <span>{kennung}</span>
            </span>
          ) : null}
          {titelHinweis ? <span className={`text-16 md:-mb-2 ${leise}`}>{titelHinweis}</span> : null}
          {titelZeichen ? (
            <div className="flex min-w-0 items-center gap-4">
              {titelZeichen}
              {h1}
            </div>
          ) : (
            h1
          )}
          {bogen ? (
            <div className="kopf-rest">
              {einleitung}
              {kinder}
              {bogen}
            </div>
          ) : (
            <>
              {einleitung}
              {kinder}
            </>
          )}
        </div>
        {mitBild ? <div className={bildAbLg ? 'min-w-0 max-lg:hidden' : 'min-w-0'}>{bild}</div> : null}
        {/* Telefon: mit Logo Grafik rechts daneben, ohne Logo bündig zur Textkante; Text darunter. Breit: rechts neben dem Text */}
        {zierde ? <div className={`${vorn ? 'ml-auto' : 'md:ml-auto'} flex shrink-0 self-center max-md:order-1`}>{zierde}</div> : null}
      </div>
      {bogenKante}
      {hinten}
    </section>
  );
}
