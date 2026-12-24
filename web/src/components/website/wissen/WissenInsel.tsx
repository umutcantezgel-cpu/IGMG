import '@/app/gestaltung/themen.css';
import { Themenregal, Vorbereitung } from './Themennische';
import type { ArtikelAnzeige, ExpertenAnzeige, ThemaAnzeige, VideoAnzeige, WissenTexte } from './typen';
import { WissenInhalte } from './WissenInhalte';

export type WissenInselProps = {
  /** BCP-47-Kennung der Sprache, für Groß- und Kleinschreibung beim Suchen (Türkisch: İ und ı). */
  sprache: string;
  texte: WissenTexte;
  themen: ThemaAnzeige[];
  artikel: ArtikelAnzeige[];
  videos: VideoAnzeige[];
  experten: ExpertenAnzeige[];
};

/**
 * Übersicht Islamisches Wissen (ADR 0055, Welle 13, 20 und 21): die Themen mit Text als Wand voller Nischen, in jeder ein Gegenstand, darunter
 * eine Zeile mit den Themen in Vorbereitung; danach Suche und Inhalte. Eine Nische ist die Tür zu ihrem Thema. Unter 64rem wischt man seitlich
 * am Brett entlang. Die Wand kommt fertig vom Server, im Browser läuft nur `WissenInhalte` (K-12).
 */
export function WissenInsel({ sprache, texte, themen, artikel, videos, experten }: WissenInselProps) {
  // Solange noch kein Thema einen Text hat, stehen alle an der Wand
  const mitText = themen.filter((th) => th.fertig);
  const anDerWand = mitText.length ? mitText : themen;
  return (
    <div className="isolate overflow-clip">
      <section aria-labelledby="wissen-themen" className="themenwand">
        <h2 id="wissen-themen" className="themenwand-titel">
          {texte.themenTitel}
        </h2>
        <Themenregal themen={anDerWand} titelId="wissen-themen" flug />
        <span aria-hidden className="wisch-schnur" />
        <Vorbereitung titel={texte.vorbereitung} themen={themen.filter((th) => !anDerWand.includes(th))} />
      </section>

      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-6 pb-10 md:px-8 md:py-16">
        <WissenInhalte sprache={sprache} texte={texte} themen={themen} artikel={artikel} videos={videos} experten={experten} mitSuche />
      </div>
    </div>
  );
}
