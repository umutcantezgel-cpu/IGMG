import { MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import { ErstesSichtbarwerden } from '@/components/website/ErstesSichtbarwerden';
import { Achtstern } from '@/components/website/Icons';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { cn } from '@/lib/utils';
import type { UeberUnsInhalt } from '@/lib/validierung/seiteninhalte/ueber-uns';
import { Bild } from '../Bild';
import { Bildflaeche, ohneFotoVermerk } from './Bildflaeche';
import { SYMBOL } from './symbole';

type Eintrag = UeberUnsInhalt['zeitleiste'][number];

/**
 * Titel einer Station für die öffentliche Seite. Die Titel beginnen mit ihrer Jahresmarke („2019 - Umzug …“); ist diese
 * Marke noch ein Platzhalter der Gemeinde („[Jahr – von der Gemeinde] – Eröffnung …“), entfällt nur sie, der Titel bleibt
 * wörtlich. Jeder andere Platzhalter lässt den Satz entfallen (`ohnePlatzhalter`); leer heißt: Die Station erscheint nicht.
 */
export function stationsTitel(e: Eintrag, sprache: Sprache): { text: string; lang: string | undefined } {
  const w = textMitSprache(e.titel, sprache);
  return { text: ohnePlatzhalter(w.text.replace(/^\s*\[[^\]]*\]\s*[-–—]\s*/, '')), lang: w.lang };
}

/** Beginnt der Titel mit der Marke, die schon groß daneben steht, ist sie dort nur noch für Hilfstechnik da. */
function teileTitel(titel: string, marke: string): { vorne: string; titel: string } {
  const trenner = marke && titel.startsWith(marke) ? /^\s*[-–—]\s*/.exec(titel.slice(marke.length)) : null;
  if (!trenner) return { vorne: '', titel };
  const vorne = marke + trenner[0];
  return { vorne, titel: titel.slice(vorne.length) };
}

/** Kurze Wörter mit Bindestrich („Fatih-Moschee“) bleiben im großen Titel zusammen; der Text ändert sich nicht. */
function zusammen(titel: string) {
  return titel.split(/(\S+-\S+)/).map((teil, i) =>
    i % 2 && teil.length <= 14 ? (
      <span key={i} className="whitespace-nowrap">
        {teil}
      </span>
    ) : (
      teil
    ),
  );
}

/** Abstand vom Inhaltsrand bis an die Fensterkante: Die Fliesen stehen am Rand der Seite. */
const RAND = '[--rand:max(2rem,(100vw-80rem)/2)]';

/**
 * „Weg der Gemeinde“ (Muster 17, ADR 0055): ohne Kästen. Links die Jahreszahl so groß wie ein Bild, sie bleibt stehen,
 * solange man die Station liest; daneben Titel und Ort. Die Fliesen wachsen von der rechten Fensterkante herein, von
 * Station zu Station breiter (`--b`): Aus dem Keller wird ein Haus. Die letzte Station hat hier kein Bild – ihre Linie
 * läuft weiter in die Wand darunter (`Zielwand`).
 * Die Linie zieht sich beim ersten Sichtbarwerden durch die Stationen (B-07, `ErstesSichtbarwerden`), jede Marke tritt
 * hervor, wenn die Linie sie erreicht (`--i` + 0,5). Telefon: Jahr über dem Titel, die Linie links, die Fliese darunter am
 * rechten Rand. Platzhalter der Gemeinde „[…]“ erscheinen nicht: Eine Marke oder ein Ort, die noch Platzhalter sind,
 * entfallen; Stationen ohne Titel gibt die Seite nicht herein (`stationsTitel`).
 */
export function Zeitleiste({ eintraege, sprache }: { eintraege: Eintrag[]; sprache: Sprache }) {
  return (
    <ErstesSichtbarwerden als="ol" className={cn('flex flex-col', RAND)}>
      {eintraege.map((e, i) => {
        const Icon = SYMBOL[e.symbol];
        const bild = textMitSprache(e.bildbeschreibung, sprache);
        const marke = textMitSprache(e.kennzeichnung, sprache, { platzhalter: true });
        const station = stationsTitel(e, sprache);
        const titel = teileTitel(station.text, marke.text);
        const ort = textMitSprache(e.ort, sprache, { platzhalter: true });
        const ziel = i === eintraege.length - 1;
        const jahr = /^\d{4}$/.test(marke.text);
        return (
          <li
            key={i}
            className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 pb-12 md:gap-x-8 md:pb-16 lg:grid-cols-[18rem_3.5rem_minmax(0,1fr)_auto] lg:pb-20 xl:grid-cols-[24rem_3.5rem_minmax(0,1fr)_auto]"
            style={{ '--i': i, '--n': eintraege.length, '--b': 0.42 + (0.58 * i) / Math.max(1, eintraege.length - 2) } as CSSProperties}
          >
            {/* Jahr: haftet neben seiner Station; der Titel nennt es für Hilfstechnik noch einmal */}
            {marke.text ? (
              <p
                aria-hidden={titel.vorne ? true : undefined}
                lang={marke.lang}
                className={cn(
                  'zeit max-lg:col-start-2 lg:sticky lg:top-10 lg:col-start-1 lg:self-start',
                  jahr ? 'text-buehne leading-none! font-bold' : 'text-30 leading-tight text-balance text-tinte-3 lg:pt-5 xl:text-36',
                )}
              >
                {marke.text}
              </p>
            ) : null}
            {/* Linie und Marke */}
            <div aria-hidden className="col-start-1 row-span-3 row-start-1 flex flex-col items-center lg:col-start-2 lg:row-span-1">
              <span
                className={cn(
                  'weg-punkt relative flex shrink-0 items-center justify-center',
                  'size-9 lg:size-14',
                  ziel ? 'text-koralle lg:mt-6' : cn('text-gruen-700', jahr ? 'mt-2 md:mt-4 lg:mt-8 xl:mt-10' : 'lg:mt-3'),
                )}
                style={{ '--i': i + 0.5 } as CSSProperties}
              >
                <Achtstern viewBox="3.5 3.5 17 17" className="absolute inset-0 size-full" />
                <Icon aria-hidden className="relative size-4 stroke-weiss lg:size-6" />
              </span>
              <span
                className={cn(
                  'weg-linie w-1 flex-1',
                  ziel ? '-mb-12 bg-koralle md:-mb-16 lg:-mb-20' : '-mb-16 bg-gruen-700 md:-mb-22 lg:-mb-28',
                )}
              />
            </div>
            <div
              className={cn(
                'flex min-w-0 flex-col gap-2 max-lg:col-start-2 lg:col-start-3 lg:row-start-1 lg:pt-5',
                ziel && 'lg:-col-end-1 lg:pb-10',
              )}
            >
              <h3
                lang={station.lang}
                className={cn('font-bold text-balance', ziel ? 'text-display-1' : 'text-30 leading-tight lg:text-36 xl:text-48')}
              >
                {titel.vorne ? (
                  <span className="inline-block h-0 w-0 overflow-hidden align-bottom whitespace-pre">{titel.vorne}</span>
                ) : null}
                {ziel ? zusammen(titel.titel) : titel.titel}
              </h3>
              {ort.text ? (
                <p className="inline-flex items-center gap-2 text-18 text-tinte-2 md:text-20">
                  <MapPin aria-hidden className="size-5 shrink-0" />
                  <Text feld={e.ort} sprache={sprache} platzhalter />
                </p>
              ) : null}
            </div>
            {ziel ? null : (
              <div className="relative mt-6 -mr-4 aspect-3/2 w-[calc(var(--b)*100%+1rem)] overflow-hidden rounded-l-lg max-lg:col-start-2 max-lg:justify-self-end md:-mr-8 md:w-[calc(var(--b)*100%+2rem)] lg:col-start-4 lg:row-start-1 lg:mt-5 lg:mr-[calc(-1*var(--rand))] lg:w-[calc(var(--b)*13rem+var(--rand))] xl:w-[calc(var(--b)*22rem+var(--rand))]">
                {e.bild ? (
                  <Bild
                    src={e.bild}
                    alt={ohneFotoVermerk(bild.text)}
                    fill
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <Bildflaeche beschriftung={e.bildbeschreibung.de} ton="gruen" className="absolute inset-0 size-full" />
                )}
              </div>
            )}
          </li>
        );
      })}
    </ErstesSichtbarwerden>
  );
}
