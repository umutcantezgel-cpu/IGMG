import type { JSONContent } from '@tiptap/core';
import { Gitter } from '@/components/website/ornament/Gitter';
import { RichText } from '@/components/website/RichText';
import { klassen } from '@/lib/klassen';
import { kapitelAus } from './kapitel';

/**
 * Erklärtext eines Themas (ADR 0055): der Vorspann als große Antwort in der Buchschrift auf einer Fläche in Türkis über die
 * ganze Breite, danach ruhig die Kapitel unter kräftigen Linien. Ab lg läuft links die Kapitelleiste mit; am Telefon
 * entfällt sie, der Text beginnt sofort. Server-Komponente ohne Client-Code (K-12).
 */
export function ThemaText({ doc, lang, titel }: { doc: JSONContent; lang?: string; titel: string }) {
  const alle = kapitelAus(doc);
  const vorspann = alle[0] && !alle[0].titel ? alle[0] : null;
  const kapitel = vorspann ? alle.slice(1) : alle;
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
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-5 px-4 py-abschnitt md:gap-7 md:px-8">
            <h2 id="thema-einfuehrung" className="text-24 font-bold md:text-30">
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
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-6 px-4 pt-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
          <div className={klassen('flex flex-col gap-6 lg:sticky lg:top-8', vorspann && 'max-lg:hidden')}>
            {vorspann ? null : (
              <h2 id="thema-einfuehrung" className="text-display-2 font-bold text-balance">
                {titel}
              </h2>
            )}
            {kapitel.length > 1 ? (
              <nav aria-labelledby="thema-einfuehrung" className="max-lg:hidden">
                <ol lang={lang} className="border-b-2 border-tinte">
                  {kapitel.map((k, i) => (
                    <li key={k.id}>
                      <a
                        href={`#${k.id}`}
                        className="flex min-h-12 items-baseline gap-4 border-t-2 border-tinte py-2.5 text-20 leading-snug font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-kobalt hover:text-weiss"
                      >
                        <span aria-hidden className="w-8 shrink-0 text-end zeit">
                          {i + 1}
                        </span>
                        {k.titel}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-10 md:gap-14">
            {kapitel.map((k) => (
              <div key={k.id} id={k.id} className="scroll-mt-8 border-t-2 border-tinte pt-6">
                <RichText
                  doc={k.doc}
                  lang={lang}
                  className="max-w-lesen text-20 leading-einleitung text-pretty md:gap-5 [&_a]:font-bold [&_h2]:mt-0 [&_h2]:text-30 [&_h2]:font-bold md:[&_h2]:text-36 [&_h3]:text-30 [&_h3]:leading-tight [&_h3]:font-bold md:[&_h3]:text-36 [&_li]:py-1"
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
