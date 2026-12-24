/**
 * Läuft im Kalender, bevor er gezeichnet wird: Ohne Netz kommt die Seite aus dem Vorrat (`public/sw.js`) und trägt dann das Datum des
 * Speicherns; auch der erste Aufruf nach Mitternacht bringt noch die Seite von gestern. Ist in Wetzlar inzwischen ein anderer Tag, bekommt der Rahmen `data-alt`. CSS (`gestaltung/grund.css`) blendet
 * dann alles aus, was nur „heute“ stimmt (`data-nur-heute`), und nennt den Stand (`data-nur-alt`). Festes Skript ohne Eingaben.
 */
export const STAND_SKRIPT = `(function(){try{var r=document.currentScript.parentElement;if(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'})!==r.dataset.tag)r.dataset.alt=''}catch(e){}})()`;
