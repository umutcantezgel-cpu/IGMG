import { KONZEPTHINWEIS_GESEHEN } from '../konzepthinweis-merker';

/** Merker im sessionStorage: Das Tor ist in diesem Besuch schon erwacht (kein Cookie, K-01). */
export const TOR_ERWACHT = 'igmg-tor-erwacht';

/** Dauer des Auftritts in `gestaltung/torerwacht.css` samt etwas Luft; danach ist die Seite wieder ganz die alte. */
const FERTIG_MS = 1700;

/**
 * Läuft vor dem ersten Zeichnen des Tors (`Portal.tsx`): Beim ersten Aufruf eines Besuchs bekommt `<html>` das Merkmal
 * `data-torwacht`, und das Tor erwacht (nur CSS). Steht der Konzept-Hinweis noch davor, wartet es (`wartet`), bis er zu und
 * ausgeblendet ist. Wählt dort jemand die andere Sprache, erwacht das Tor erst auf der neuen Seite: Beim Sprachwechsel setzt React
 * die Merkmale am `<html>` zurück, daran erkennt das Skript, dass sie da ist; dann wartet es das Ende des Übergangs ab
 * (`data-uebergang`). Kein Auftritt bei reduzierter Bewegung, an einer Sprungmarke, nach dem Zurückkommen und im Rahmen der
 * Selbstpräsentation; beim Wechsel innerhalb der Website läuft das Skript gar nicht erst.
 */
export const TOR_SKRIPT = `(function(){try{var w=document.documentElement,h=w.dataset,d=document.getElementById('konzepthinweis'),s=sessionStorage,k='${TOR_ERWACHT}',a;if(self!==top||location.hash||scrollY||s.getItem(k)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;var l=function(){h.torwacht='los';setTimeout(function(){s.setItem(k,'1');delete h.torwacht},${FERTIG_MS})};if(d&&d.showModal&&localStorage.getItem('${KONZEPTHINWEIS_GESEHEN}')!=='1'){h.torwacht='wartet';d.addEventListener('click',function(e){a=e.target.closest('a')});d.addEventListener('close',function(){if(!a)return setTimeout(l,180);var n=60,g,u=1,m=new MutationObserver(function(){if(!g&&'uebergang'in h)u=0;if(h.torwacht)return;h.torwacht='wartet';if(!g)g=setTimeout(z,200)});function z(){if('uebergang'in h)u=1;else if(u||!n--){m.disconnect();return l()}setTimeout(z,50)}m.observe(w,{attributeFilter:['data-torwacht','data-uebergang']})},{once:true})}else l()}catch(e){}})()`;
