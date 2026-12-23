import type { JSONContent } from '@tiptap/core';
import { Gitter } from '@/components/website/ornament/Gitter';
import { RichText } from '@/components/website/RichText';
import { kapitelAus, type Kapitel } from './kapitel';

/** Quellen: das letzte Kapitel, wenn es eine Liste enthält, in der jeder Punkt ein Link ist. */
function istKolophon(k: Kapitel | undefined): boolean {
  const punkte = (k?.doc.content ?? []).filter((n) => n.type === 'bulletList' || n.type === 'orderedList').flatMap((l) => l.content ?? []);
  const verlinkt = (n: JSONContent): boolean => (n.marks ?? []).some((m) => m.type === 'link') || (n.content ?? []).some(verlinkt);
  return punkte.length > 0 && punkte.every(verlinkt);
}

/** Auslauf des Kolophons: Reihen kleiner Sterne, jede kürzer als die vorige, bis zur Spitze. */
const AUSLAUF = [9, 7, 5, 3, 1];

/**
 * Erklärtext eines Themas (ADR 0055, Welle 6) als Handschriftenseite: der Vorspann als große Antwort auf Türkis, dann die
 * Kapitel an einem goldenen Heftfaden, jedes mit seiner Nummer im Achtstern und einem großen ersten Absatz. Ab lg läuft
 * links die Kapitelleiste mit; das Kapitel im Blick ist dort kobalt (nur CSS, `:target-current`). Die Quellen stehen als
 * Kolophon am Schluss: mittig gesetzt, nach unten spitz auslaufend. Server-Komponente ohne Client-Code (K-12).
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
        <div className="relative isolate overflow-clip bg-tuerkis text-weiss">
          <Gitter
            art="zwoelf"
            groesse={300}
            winkel={60}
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
      {text.length ? (
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-12 gap-y-10 px-4 pt-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)] lg:items-start">
          <div className={vorspann ? 'max-lg:hidden lg:sticky lg:top-8' : 'flex flex-col gap-6 lg:sticky lg:top-8'}>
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
          <div className="kapitel-seite">
            <span aria-hidden className="kapitel-faden">
              <i />
            </span>
            {text.map((k, i) => (
              <div key={k.id} id={k.id} className="kapitel">
                <span aria-hidden className="kapitel-stern sternform">
                  {i + 1}
                </span>
                <RichText doc={k.doc} lang={lang} className="kapitel-text" />
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {kolophon ? (
        <div className="px-4 pt-abschnitt md:px-8">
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
    </section>
  );
}
