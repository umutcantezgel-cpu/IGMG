/**
 * Die Nachtfassung (ADR 0056): Wahl des Besuchers im `localStorage` unter `igmg-nacht`.
 * `aus` (und ohne Wahl) = Tag, `an` = Nacht, `himmel` = Nacht vom Nachtgebet (Yatsı) bis zur Morgendämmerung (İmsak).
 */
export const NACHT_SPEICHER = 'igmg-nacht';
export type Nachtwahl = 'aus' | 'an' | 'himmel';

/**
 * Setzt `data-nacht` und `data-nachtwahl` am <html> noch vor dem ersten Zeichnen und bedient alle Schalter der Seite
 * (`<button data-nachtwahl="an|aus|himmel|um">`, `um` = umschalten) mit einem einzigen Klick-Empfänger. So braucht kein
 * Schalter eigenen Browser-Code von React, und öffentliche Seiten bleiben statisch. Muss nach `lichtSkript` stehen: Für
 * `himmel` zählt dessen `data-licht`, auch wenn es später wechselt.
 */
export function nachtSkript(): string {
  return `(function(){try{var r=document.documentElement,K='${NACHT_SPEICHER}',lies=function(){try{return localStorage.getItem(K)}catch(e){return null}},soll=function(w){return w==='an'||(w==='himmel'&&r.dataset.licht==='yatsi')},setze=function(w){if(w==='an'||w==='himmel')r.dataset.nachtwahl=w;else r.dataset.nachtwahl='aus';if(soll(w))r.dataset.nacht='';else delete r.dataset.nacht},wechsle=function(w){if(soll(w)===('nacht' in r.dataset)||!document.startViewTransition||document.visibilityState!=='visible'||r.dataset.uebergang!==undefined||matchMedia('(prefers-reduced-motion: reduce)').matches){setze(w);return}r.dataset.uebergang='nacht';document.startViewTransition(function(){setze(w)}).finished.finally(function(){if(r.dataset.uebergang==='nacht')delete r.dataset.uebergang})};setze(lies());document.addEventListener('click',function(e){var b=e.target instanceof Element&&e.target.closest('button[data-nachtwahl]');if(!b)return;var w=b.dataset.nachtwahl;if(w==='um')w='nacht' in r.dataset?'aus':'an';try{localStorage.setItem(K,w)}catch(x){}wechsle(w)});addEventListener('storage',function(e){if(e.key===K)setze(e.newValue)});new MutationObserver(function(){if(r.dataset.nachtwahl==='himmel')setze('himmel')}).observe(r,{attributeFilter:['data-licht']})}catch(e){}})()`;
}
