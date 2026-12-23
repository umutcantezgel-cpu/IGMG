import '@/app/gestaltung/thema.css';
import type { JSONContent } from '@tiptap/core';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { RichText } from '@/components/website/RichText';
import { kapitelAus, type Kapitel } from './kapitel';

/** Quellen: das letzte Kapitel, wenn es eine Liste enthält, in der jeder Punkt ein Link ist. */
function istKolophon(k: Kapitel | undefined): boolean {
  const punkte = (k?.doc.content ?? []).filter((n) => n.type === 'bulletList' || n.type === 'orderedList').flatMap((l) => l.content ?? []);
  const verlinkt = (n: JSONContent): boolean => (n.marks ?? []).some((m) => m.type === 'link') || (n.content ?? []).some(verlinkt);
  return punkte.length > 0 && punkte.every(verlinkt);
}

/** Glasuren des Rands der Reihe nach, alle mit weißer Schrift ≥ 4,5:1; davor liegt das Türkis des Vorspanns. */
const RAND = ['zypresse', 'koralle', 'gruen-700', 'salbei'] as const;

/** Rand eines Kapitels: Seine Farbe läuft oben aus der des vorigen heraus. `schluss`: Tiefgrün unter den Quellen. */
function randFarben(i: number, schluss = false): CSSProperties {
  return { '--eigen': `var(--color-${schluss ? 'gruen-950' : RAND[i % RAND.length]})` } as CSSProperties;
}

/** Auslauf des Kolophons: Reihen kleiner Sterne, jede kürzer als die vorige, bis zur Spitze. */
const AUSLAUF = [9, 7, 5, 3, 1];

/**
 * Erklärtext eines Themas (ADR 0055, Welle 6) als Handschriftenseite: der Vorspann als große Antwort auf Türkis, dann die
 * Kapitel an einem goldenen Heftfaden, jedes mit seiner Nummer im Achtstern und einem großen ersten Absatz. Der Text liegt
 * auf einem durchgehenden Blatt; um das Blatt färbt jedes Kapitel den Rand (Welle 10, Vorbild Akkâse: osmanische Blätter,
 * deren Mitte und Rand verschieden gefärbt sind). Auf dem Rand läuft ab lg die Kapitelleiste mit, das Kapitel im Blick
 * wird zum Reiter des Blatts (nur CSS, `:target-current`). Die Quellen stehen als Kolophon am Schluss: mittig gesetzt, nach
 * unten spitz auslaufend. Server-Komponente ohne Client-Code (K-12).
 */
export function ThemaText({ doc, lang, titel }: { doc: JSONContent; lang?: string; titel: string }) {
  const alle = kapitelAus(doc);
  const vorspann = alle[0] && !alle[0].titel ? alle[0] : null;
  const kapitel = vorspann ? alle.slice(1) : alle;
  const kolophon = istKolophon(kapitel.at(-1)) ? kapitel.at(-1) : undefined;
  const text = kolophon ? kapitel.slice(0, -1) : kapitel;
  return (
    <section aria-labelledby="thema-einfuehrung">
      {vorspann ? (
        <div className="relative isolate overflow-clip bg-salbei text-weiss">
          <Gitter
            art="acht"
            groesse={150}
            winkel={67.5}
            strich={2}
            className="absolute inset-0 -z-10 size-full platte-auslauf opacity-20"
          />
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-3 px-4 py-abschnitt-klein md:gap-7 md:px-8 md:py-abschnitt">
            <h2 id="thema-einfuehrung" className="text-20 font-bold md:text-30">
              {titel}
            </h2>
            <RichText
              doc={vorspann.doc}
              lang={lang}
              className="font-feder text-24 leading-snug text-pretty md:text-36 md:leading-snug lg:text-48 lg:leading-tight [&_a]:text-weiss [&_p+p]:font-text [&_p+p]:text-20 [&_p+p]:leading-einleitung md:[&_p+p]:text-24"
            />
          </div>
        </div>
      ) : null}
      {kapitel.length ? (
        <div className="akkase">
          <div className="akkase-raster">
            <div className={vorspann ? 'akkase-rand max-lg:hidden' : 'akkase-rand'}>
              {vorspann ? null : (
                <h2 id="thema-einfuehrung" className="text-display-2 font-bold text-balance">
                  {titel}
                </h2>
              )}
              {kapitel.length > 1 ? (
                <nav aria-labelledby="thema-einfuehrung" className="max-lg:hidden">
                  <ol lang={lang} className="kapitel-leiste">
                    {kapitel.map((k, i) => (
                      <li key={k.id}>
                        <a href={`#${k.id}`}>
                          <span aria-hidden className="w-8 shrink-0 text-center zeit">
                            {k === kolophon ? <span className="inline-block size-3 bg-current sternform" /> : i + 1}
                          </span>
                          {k.titel}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              ) : null}
            </div>
            <div className="akkase-blatt">
              {text.length ? (
                <div className="kapitel-seite">
                  <span aria-hidden className="kapitel-faden">
                    <i />
                  </span>
                  {text.map((k, i) => (
                    <div key={k.id} id={k.id} className="kapitel akkase-feld" style={randFarben(i)}>
                      <span aria-hidden className="kapitel-stern sternform">
                        {i + 1}
                      </span>
                      <RichText doc={k.doc} lang={lang} className="kapitel-text" />
                    </div>
                  ))}
                </div>
              ) : null}
              {kolophon ? (
                <div className="akkase-schluss akkase-feld" style={randFarben(text.length, true)}>
                  <div id={kolophon.id} className="kolophon">
                    <RichText doc={kolophon.doc} lang={lang} className="kolophon-text" />
                    <span aria-hidden className="kolophon-spitze">
                      {AUSLAUF.map((n) => (
                        <span key={n}>
                          {Array.from({ length: n }, (_, i) => (
                            <i key={i} className="sternform" />
                          ))}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
