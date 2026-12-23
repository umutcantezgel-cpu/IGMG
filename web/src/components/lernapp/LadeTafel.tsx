/**
 * Übungsseite, während sie lädt: die leere Tafel mit ihrem Flechtband, darüber die gespannten Kettfäden der Lektion, darunter
 * drei freie Plätze für Antworten – in den Maßen der ersten Aufgabe (Klassen aus `aufgabe.css`), damit beim Laden nichts
 * springt. Der Satz erscheint erst, wenn es länger dauert; Vorleseprogramme haben ihn sofort.
 */
export function LadeTafel({ text }: { text: string }) {
  return (
    <div className="spieler ladetafel mx-auto flex min-h-[70svh] w-full flex-col gap-6">
      <div aria-hidden className="webleiste flex h-6 w-full md:h-8">
        <span className="kettfaden flex-1" />
      </div>
      <span aria-hidden className="lade-strich -mb-4 h-4 w-36 md:h-5" />
      <span aria-hidden className="flex h-14 flex-col justify-around md:h-10">
        <span className="lade-strich h-5 w-36 md:h-8 md:w-lg" />
        <span className="lade-strich h-5 w-64 md:hidden" />
      </span>
      <div className="tafelpaar">
        <div className="lerntafel">
          <p className="lade-wort text-18">{text}</p>
        </div>
        <div aria-hidden className="antwortreihe">
          {[0, 1, 2].map((i) => (
            <span key={i} className="lade-platte" />
          ))}
        </div>
      </div>
      <span aria-hidden className="uebung-knopf lade-platte min-h-14" />
    </div>
  );
}

/** Grammatik-Tipps, während sie laden: leere Zeilen, daneben die leere Tafel der Beispiele */
export function LadeZeilen({ text }: { text: string }) {
  return (
    <div className="flex flex-col">
      <p className="sr-only">{text}</p>
      {[0, 1].map((i) => (
        <div key={i} aria-hidden className="tipp tipp-schritt">
          <span className="flex flex-col gap-4">
            <span className="lade-strich h-9 w-56 max-w-full md:h-11" />
            <span className="lade-strich h-5 w-full" />
            <span className="lade-strich h-5 w-11/12" />
            <span className="lade-strich h-5 w-3/4" />
          </span>
          <span className="lerntafel tipptafel min-h-44" />
        </div>
      ))}
    </div>
  );
}
