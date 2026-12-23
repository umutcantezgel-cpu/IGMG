import '@/app/gestaltung/haustuer.css';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Holzfeld } from '@/components/website/ornament/Holzfeld';

/** Kachel des 72°-Musters bei Breite 200: 615,5 hoch, ihr zweiter Hauptstern liegt in der Mitte */
const STERNMITTE = 307.77;

/** Türklopfer: Beschlag als Stern, darin der Ring. Er klopft, solange die Anmeldung geprüft wird (`bereich.css`). */
function Klopfer() {
  return (
    <span className="haustuer-klopfer">
      <span className="block size-full bg-gold sternform" />
      <span className="haustuer-ring" />
    </span>
  );
}

/**
 * Ein Flügel der Haustür: Rahmen aus dunklem Holz mit drei Feldern wie an osmanischen Türen – oben und unten ein ruhiges
 * Gitter, in der Mitte das 72°-Muster in Kündekâri. `weit`: Querformat (bildschirmfüllend), drei Hauptsterne statt einem.
 */
export function Hausfluegel({ seite, id, weit = false }: { seite: 'links' | 'rechts'; id: string; weit?: boolean }) {
  return (
    <span data-seite={seite} className="haustuer-fluegel">
      <span className="haustuer-feld bg-gruen-800">
        <Gitter art="acht" groesse={52} winkel={67.5} strich={2} className="size-full text-gold" />
      </span>
      <span className="haustuer-feld">
        {/* Ausschnitt mit einem ganzen Zehnstern in der Mitte, auf jede Flügelgröße gestreckt */}
        <svg viewBox={`0 ${STERNMITTE - 125} ${weit ? 600 : 200} 250`} preserveAspectRatio="xMidYMid slice" className="size-full">
          <svg x={-200} width={1000} height={STERNMITTE * 2}>
            <Holzfeld id={`${id}-${seite}`} groesse={200} />
          </svg>
        </svg>
      </span>
      <span className="haustuer-feld bg-koralle">
        <Gitter art="acht" groesse={52} winkel={67.5} strich={2} className="size-full text-gold" />
      </span>
      <Klopfer />
    </span>
  );
}

/**
 * Haustür neben den Konto-Formularen (ADR 0055): zweiflügelige Holztür in einem Kielbogen, hinter ihr eine Flucht von Bögen
 * im Licht. Sie antwortet auf das Formular (nur CSS über `:has`, `bereich.css`): je ausgefülltem Feld ein Stück weiter
 * offen, beim Prüfen klopft der Ring, bei einem Fehler fällt sie zu. Die Wand trägt den Fliesenhimmel der Tageszeit.
 * Reines Bild – was gerade gilt, sagen Knopf und Meldung.
 */
export function Tuerszene() {
  return (
    <div aria-hidden className="tuerwand print:hidden">
      <div className="tuerwand-haft">
        <Himmel id="tuerwand" />
        <div className="haustuer">
          <div className="haustuer-rahmen bogenform" />
          <div className="haustuer-oeffnung bogenform">
            <div className="haustuer-flucht">
              <span className="bogenform" />
              <span className="bogenform" />
              <span className="bogenform" />
              <span className="sternform" />
            </div>
            <Hausfluegel seite="links" id="haustuer" />
            <Hausfluegel seite="rechts" id="haustuer" />
          </div>
          <div className="haustuer-schwelle" />
          <div className="haustuer-schein" />
        </div>
      </div>
    </div>
  );
}
