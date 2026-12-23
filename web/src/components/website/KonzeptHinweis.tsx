import { Gitter } from './ornament/Gitter';
import { KonzeptHinweisOeffner } from './KonzeptHinweisOeffner';
import { KONZEPTHINWEIS_GESEHEN } from './konzepthinweis-merker';

type Texte = Record<
  'titelDe' | 'titelTr' | 'textDe' | 'textTr' | 'blockDe' | 'blockTr' | 'weiterDe' | 'weiterTr' | 'weiterEn' | 'einmalDe' | 'einmalTr',
  string
> & { punkteDe: string[]; punkteTr: string[] };

/**
 * Öffnet den Hinweis schon beim ersten Zeichnen (vor der Hydrierung): Ein erst nach der Hydrierung eingeblendeter
 * Dialog wäre das späteste große Element (LCP, K-12). Steht der Hinweis in einem Suspense-Inhalt, den React ausgelagert
 * streamt (`<div hidden id="S:…">`, später an seinen Platz verschoben), öffnet das Skript ihn erst nach dem Verschieben:
 * Ein vorher geöffneter Dialog verlöre beim Verschieben die oberste Ebene (Modalität) und erschiene erst nach der
 * Hydrierung erneut (Z-08, Hadith und Elifbe). Schließen ohne JavaScript über `<form method="dialog">`; der Merker wird
 * bei jedem Schließen gesetzt (Knopf und Escape lösen `close` aus). Ein Verweis im Hinweis (andere Sprache) bestätigt ihn
 * ebenfalls und schließt ihn deshalb. Öffentliche CSP erlaubt Inline-Skripte (ADR 0012).
 */
export const SOFORT = `(function(){var d=document.getElementById('konzepthinweis');if(!d||!d.showModal)return;try{if(localStorage.getItem('${KONZEPTHINWEIS_GESEHEN}')==='1')return}catch(e){}d.addEventListener('close',function(){try{localStorage.setItem('${KONZEPTHINWEIS_GESEHEN}','1')}catch(e){}});d.addEventListener('click',function(e){if(e.target.closest('a'))d.close()});function z(){if(d.open)return;d.showModal();var h=document.getElementById('hinweis-titel');if(h)h.focus()}function p(){return d.isConnected&&!d.closest('[hidden]')}if(p())return z();var m=new MutationObserver(function(){if(d.open)m.disconnect();else if(p()){m.disconnect();z()}});m.observe(document.documentElement,{childList:true,subtree:true})})()`;

/**
 * Konzept-Hinweis (design/DisclaimerDialog.dc.html), zweisprachig DE/TR wie im Design. Erscheint einmal je Browser
 * (localStorage, kein Cookie), nur solange in der Verwaltung eingeschaltet (Einstellung „konzepthinweis“).
 * Texte wörtlich aus dem Bestand – fachliche Prüfung MENSCHEN M-034. Darunter zwei gleich große Türflügel: „Auf Deutsch weiter“
 * und „Türkçe devam et“. Beide bestätigen den Hinweis; der Flügel der laufenden Sprache schließt ihn nur, der andere öffnet
 * dieselbe Seite in seiner Sprache. Auf /en schließt ein eigener Knopf, beide Flügel führen weiter. Das Markup kommt vom Server (kein Client-JavaScript
 * für Texte und Symbole, Z-08); nur `KonzeptHinweisOeffner` läuft im Browser (Client-Navigation, Rückfall).
 */
export function KonzeptHinweis({
  sprache,
  adressen,
  texte,
}: {
  sprache: 'de' | 'tr' | 'en';
  adressen: Record<'de' | 'tr', string>;
  texte: Texte;
}) {
  const fluegel = (lang: 'de' | 'tr', text: string) => {
    const wort = <span className="hinweiswort">{text}</span>;
    return lang === sprache ? (
      <button type="submit" lang={lang} className="hinweisfluegel">
        {wort}
      </button>
    ) : (
      <a href={adressen[lang]} lang={lang} hrefLang={lang} className="hinweisfluegel">
        {wort}
      </a>
    );
  };
  const block = (lang: 'de' | 'tr', titel: string, punkte: string[]) => (
    <div lang={lang} className="flex-1 border-t-2 border-weiss pt-3">
      <h3 className="text-20 font-bold">{titel}</h3>
      <ul className="mt-2 flex flex-col gap-2 text-18 leading-snug">
        {punkte.map((p) => (
          <li key={p} className="flex gap-2.5">
            <span aria-hidden className="mt-1.5 size-3 shrink-0 bg-gold sternform" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <>
      {/* Das Skript SOFORT öffnet den Dialog vor der Hydrierung (Attribut `open`) – der Unterschied ist gewollt. Ohne Auftritt (B-03), weil er beim Laden erscheint (LCP) */}
      <dialog
        id="konzepthinweis"
        suppressHydrationWarning
        role="alertdialog"
        aria-labelledby="hinweis-titel"
        aria-describedby="hinweis-text"
        // Grundsprache Deutsch auch auf /tr und /en; die türkischen Teile tragen ihr eigenes lang
        lang="de"
        className="ohne-auftritt m-auto breite-dialog max-w-dialog overflow-x-clip rounded-lg bg-gruen-950 p-0 text-weiss shadow-s3 backdrop:bg-tinte/70"
      >
        <div className="relative isolate flex flex-col gap-6 p-6 md:p-8">
          {/* Eigene Kachelgröße: gleiche Größen teilen sich eine Kennung, und im geschlossenen Dialog fände der Browser das Muster nicht */}
          <Gitter art="acht" groesse={178} className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40" />
          <div className="flex flex-col gap-3">
            <h2 id="hinweis-titel" tabIndex={-1} className="text-30 leading-tight font-bold outline-none md:text-36">
              {texte.titelDe}
              <span className="sr-only"> / </span>
              <span lang="tr" className="block">
                {texte.titelTr}
              </span>
            </h2>
            <p id="hinweis-text" className="text-20 leading-snug">
              {texte.textDe}
              <br />
              <span lang="tr">{texte.textTr}</span>
            </p>
          </div>
          <div className="flex flex-col gap-6 md:flex-row md:gap-8">
            {block('de', texte.blockDe, texte.punkteDe)}
            {block('tr', texte.blockTr, texte.punkteTr)}
          </div>
          <p className="text-16 text-gruen-100">
            {texte.einmalDe} / <span lang="tr">{texte.einmalTr}</span>
          </p>
          {/* Telefon: Die Flügel haften unten, der Weg weiter ist ohne Scrollen zu sehen */}
          <form
            method="dialog"
            className="flex flex-col gap-3 max-md:sticky max-md:bottom-0 max-md:-mx-6 max-md:-mb-6 max-md:bg-gruen-950 max-md:px-6 max-md:pt-3 max-md:pb-5"
          >
            <div data-taglicht className="hinweistuer">
              {fluegel('de', texte.weiterDe)}
              {fluegel('tr', texte.weiterTr)}
              <span aria-hidden className="hinweisbeschlag sternform" />
            </div>
            {sprache === 'en' ? (
              <button
                type="submit"
                lang="en"
                className="inline-flex min-h-14 druck cursor-pointer items-center justify-center rounded-md border-2 border-gold px-6 text-20 font-bold text-weiss outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
              >
                {texte.weiterEn}
              </button>
            ) : null}
          </form>
        </div>
      </dialog>
      {/* festes Skript ohne Nutzereingaben (SOFORT) */}
      <script dangerouslySetInnerHTML={{ __html: SOFORT }} />
      <KonzeptHinweisOeffner />
    </>
  );
}
