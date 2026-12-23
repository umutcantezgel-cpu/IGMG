/*
 * Merker „auf diesem Gerät schon gelernt“ (Welle 14): Der Lernstand liegt in der lokalen Datenbank und ist erst nach dem Laden
 * da. Ohne Merker stünde bei Wiederkehrenden kurz die Bühne für Neue. Der Merker trägt nur „ja“ und die letzte Höhe von
 * „Heute“ mit der Fensterbreite, damit nichts springt – keinen Lernstand, keine Kennung; er verlässt das Gerät nie.
 */

export const LERNSTAND_SCHLUESSEL = 'igmg-lernapp-begonnen';

/** Vor dem ersten Zeichnen (als `<script>` in der Seite): `data-lernstand` am Wurzelelement und die Höhe von „Heute“ */
export const LERNSTAND_SOFORT = `try{var w=localStorage.getItem('${LERNSTAND_SCHLUESSEL}');if(w){var d=document.documentElement,t=w.split('x');d.setAttribute('data-lernstand','');if(+t[0]===innerWidth&&+t[1])d.style.setProperty('--heute-hoehe',+t[1]+'px')}}catch(e){}`;

/** „Wiederholen“ vor dem ersten Zeichnen: Eine Runde kann nur kommen, wo schon gelernt wurde; ein neues Gerät behält den Rahmen */
export const RUHE_WIEDERHOLEN = `try{if(localStorage.getItem('${LERNSTAND_SCHLUESSEL}'))document.documentElement.setAttribute('data-lektion','')}catch(e){}`;

/** Merker setzen oder löschen (ohne Gerätespeicher bleibt es bei der Bühne für Neue). */
export function merkeLernstand(begonnen: boolean, hoehe?: number): void {
  try {
    document.documentElement.toggleAttribute('data-lernstand', begonnen);
    if (!begonnen) localStorage.removeItem(LERNSTAND_SCHLUESSEL);
    else if (hoehe || !localStorage.getItem(LERNSTAND_SCHLUESSEL))
      localStorage.setItem(LERNSTAND_SCHLUESSEL, `${window.innerWidth}x${Math.round(hoehe ?? 0)}`);
  } catch {
    /* gesperrter Gerätespeicher */
  }
}
