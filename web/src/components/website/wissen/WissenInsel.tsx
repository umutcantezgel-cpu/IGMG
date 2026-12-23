import '@/app/gestaltung/themen.css';
import type { ReactNode } from 'react';
import { Themenregal } from './Themennische';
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
  /** Bild neben den Inhalten (nur ab lg) */
  ruhebild?: ReactNode;
};

/**
 * Übersicht Islamisches Wissen (ADR 0055, Welle 13 und 20): die Themen als Wand voller Nischen, in jeder ein Gegenstand. Eine Nische ist die
 * Tür zu ihrem Thema, dessen Seite ist der Filter; darunter Suche und Inhalte aller Themen. Unter 64rem stehen zwei Bretter übereinander,
 * an denen man seitlich entlangwischt. Die Wand kommt fertig vom Server, im Browser läuft nur `WissenInhalte` (K-12).
 */
export function WissenInsel({ sprache, texte, themen, artikel, videos, experten, ruhebild }: WissenInselProps) {
  return (
    <div className="isolate overflow-clip">
      <section aria-labelledby="wissen-themen" className="themenwand">
        <h2 id="wissen-themen" className="themenwand-titel">
          {texte.themenTitel}
        </h2>
        <Themenregal themen={themen} titelId="wissen-themen" flug />
        <span aria-hidden className="wisch-schnur" />
      </section>

      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-6 pb-10 md:px-8 md:py-16">
        <WissenInhalte
          sprache={sprache}
          texte={texte}
          themen={themen}
          artikel={artikel}
          videos={videos}
          experten={experten}
          mitSuche
          kopf={ruhebild}
        />
      </div>
    </div>
  );
}
