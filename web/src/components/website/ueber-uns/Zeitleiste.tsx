import { MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { Holzfeld } from '@/components/website/ornament/Holzfeld';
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

/** Höhe des Bogens je Station (Anteil der größten): vom kleinen Fenster bis zum Tor */
const HOEHE = { von: 0.46, bis: 0.86 };

/**
 * „Weg der Gemeinde“ (ADR 0055): eine Arkade, an der man beim Rollen entlanggeht – jede Station ein Bogen auf derselben
 * Bodenlinie, von Station zu Station höher. Die Geschichte „begann im Keller eines Hauses“: Darum liegt die erste Öffnung
 * unter dem Boden, als kleines erleuchtetes Fenster; am Ende steht das offene Tor (Vorbild: Hofarkaden, revak). Fliesen oder
 * Foto füllen die Bögen dazwischen. Ohne Rollsteuerung oder mit reduzierter Bewegung stehen die Stationen untereinander
 * (`haus.css`). Platzhalter der Gemeinde „[…]“ erscheinen nicht: Eine Marke oder ein Ort, die noch Platzhalter sind,
 * entfallen; Stationen ohne Titel gibt die Seite nicht herein (`stationsTitel`).
 */
export function Zeitleiste({ eintraege, sprache }: { eintraege: Eintrag[]; sprache: Sprache }) {
  const letzte = eintraege.length - 1;
  return (
    <div className="arkade" style={{ '--n': eintraege.length } as CSSProperties}>
      <div className="arkade-buehne">
        <span aria-hidden className="arkade-fern bg-gruen-100" />
        <span aria-hidden className="arkade-boden bg-gruen-950" />
        <ol className="arkade-weg">
          {eintraege.map((e, i) => {
            const Icon = SYMBOL[e.symbol];
            const marke = textMitSprache(e.kennzeichnung, sprache, { platzhalter: true });
            const station = stationsTitel(e, sprache);
            const titel = teileTitel(station.text, marke.text);
            const ort = textMitSprache(e.ort, sprache, { platzhalter: true });
            const ziel = i === letzte;
            const keller = i === 0 && !ziel;
            const jahr = /^\d{4}$/.test(marke.text);
            const b = ziel ? 1 : keller ? 0.24 : HOEHE.von + ((HOEHE.bis - HOEHE.von) * (i - 1)) / Math.max(1, letzte - 2);
            return (
              <li
                key={i}
                data-art={ziel ? 'ziel' : keller ? 'keller' : undefined}
                className="arkade-joch relative"
                style={{ '--b': b.toFixed(3) } as CSSProperties}
              >
                <div className="arkade-text flex min-w-0 flex-col gap-2 md:gap-3">
                  {/* Das Jahr steht groß im Boden unter der Station; der Titel nennt es für Hilfstechnik noch einmal */}
                  {marke.text ? (
                    <p
                      aria-hidden={titel.vorne ? true : undefined}
                      lang={marke.lang}
                      className={cn('arkade-marke zeit leading-none! font-bold', jahr ? 'text-buehne' : 'text-36 md:text-48')}
                    >
                      {marke.text}
                    </p>
                  ) : null}
                  <h3
                    lang={station.lang}
                    className={cn('font-bold text-balance', ziel ? 'text-display-1' : 'text-30 leading-tight md:text-36')}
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
                <div className="arkade-platz relative shrink-0">
                  <div className="arkade-bogen relative bg-gruen-950 tor-kiel">
                    {keller ? (
                      <Kellerfenster />
                    ) : ziel ? (
                      <OffenesTor />
                    ) : e.bild ? (
                      <Bild
                        src={e.bild}
                        alt={ohneFotoVermerk(textMitSprache(e.bildbeschreibung, sprache).text)}
                        fill
                        sizes="(min-width: 1024px) 24rem, 60vw"
                        className="object-cover"
                      />
                    ) : (
                      <Bildflaeche beschriftung={e.bildbeschreibung.de} ton="gruen" className="absolute inset-0 size-full" />
                    )}
                  </div>
                  {/* Licht fällt über die Schwelle */}
                  {ziel ? <span aria-hidden className="arkade-schein bg-lampe" /> : null}
                </div>
                {/* Stern auf der Bodenlinie, am Fuß der Station */}
                <span
                  aria-hidden
                  className={cn('arkade-stern flex size-12 items-center justify-center md:size-16', ziel ? 'text-koralle' : 'text-gold')}
                >
                  <Achtstern viewBox="3.5 3.5 17 17" className="absolute inset-0 size-full" />
                  <Icon className={cn('relative size-5 md:size-7', ziel ? 'stroke-weiss' : 'stroke-tinte')} />
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Kellerfenster: warmes Licht hinter einem Gitter aus Stäben */
function Kellerfenster() {
  return (
    <span aria-hidden className="absolute inset-0 block bg-lampe">
      <svg viewBox="0 0 100 160" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path d="M25 0V160M50 0V160M75 0V160M0 52H100M0 104H100" fill="none" strokeWidth="5" className="stroke-gruen-950" />
      </svg>
    </span>
  );
}

/** Offenes Tor: zwei aufgeschlagene Holzflügel, dahinter Licht */
function OffenesTor() {
  return (
    <span aria-hidden className="absolute inset-0 block bg-lampe">
      {(['links', 'rechts'] as const).map((seite) => (
        <span key={seite} data-seite={seite} className="arkade-fluegel absolute inset-y-0 block w-1/2 bg-gruen-950">
          <Holzfeld id={`arkade-${seite}`} groesse={190} className="size-full" />
        </span>
      ))}
    </span>
  );
}
