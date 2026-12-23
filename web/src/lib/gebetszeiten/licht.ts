import { minutenAus } from './bogen';
import { GEBETE, type Gebet, type GebetszeitTag, type Tageszeiten } from './typen';

/**
 * Licht der Tageszeit (ADR 0055): der laufende Abschnitt des Gebetstages, von seinem Beginn an gezählt – ab Yatsı bis zum
 * nächsten İmsak ist Nacht. Farben je Abschnitt stehen in globals.css (`[data-licht]`).
 */
export type Licht = Gebet;

/** Abschnitt zur Minute seit Mitternacht (Europe/Berlin). Yatsı kann im Hochsommer nach Mitternacht liegen. */
export function lichtZu(zeiten: Tageszeiten, minute: number): Licht {
  const beginn = minutenAus(zeiten.imsak);
  const t = minute < beginn ? minute + 1440 : minute;
  let licht: Licht = 'yatsi';
  for (const g of GEBETE) {
    const m = minutenAus(zeiten[g]);
    if (t >= (m < beginn ? m + 1440 : m)) licht = g;
  }
  return licht;
}

/**
 * Ort der Sonne (nachts des Sterns) auf der Bühne in Prozent: am Tag ein Bogen von İmsak bis Yatsı mit dem Horizont bei
 * 66 %, nachts ein flacher zweiter Bogen bis zum nächsten İmsak.
 */
export function sonneZu(zeiten: Tageszeiten, minute: number): { x: number; y: number } {
  const m = (g: Gebet) => {
    const t = minutenAus(zeiten[g]);
    return t < minutenAus(zeiten.imsak) ? t + 1440 : t;
  };
  const [beginn, auf, unter, ende] = [m('imsak'), m('gunes'), m('aksam'), m('yatsi')];
  const t = minute < beginn ? minute + 1440 : minute;
  const rund = (n: number) => Math.round(n * 10) / 10;
  if (t >= ende) {
    const a = (t - ende) / Math.max(1, beginn + 1440 - ende);
    return { x: rund(14 + 72 * a), y: rund(44 - 20 * Math.sin(Math.PI * a)) };
  }
  const hoehe = Math.max(-0.3, Math.cos((Math.PI * (t - (auf + unter) / 2)) / Math.max(1, unter - auf)));
  return { x: rund(6 + (88 * (t - beginn)) / (ende - beginn)), y: rund(66 - 50 * hoehe) };
}

/**
 * Richtung und Höhe des Lichts aus dem Ort auf der Bühne (ADR 0055, „Eine Sonne für alles“): `--sonne-r` von −1 (Licht von
 * links) bis 1 (von rechts), `--sonne-h` von 0 (am Horizont) bis 1 (Mittag). Daraus rechnet CSS Kanten und Schatten.
 */
export function lichtWerte({ x, y }: { x: number; y: number }): Record<string, string> {
  return {
    '--sonne-x': `${x}%`,
    '--sonne-y': `${y}%`,
    '--sonne-r': ((x - 50) / 44).toFixed(2),
    '--sonne-h': Math.max(0, Math.min(1, (66 - y) / 50)).toFixed(2),
  };
}

/**
 * Setzt `data-licht` noch vor dem ersten Zeichnen (öffentliche Seiten sind statisch, die Uhrzeit kennt nur der Browser).
 * Die Zeiten der nächsten Tage stehen als Zahlen im Skript; ist die Seite älter, gilt der letzte bekannte Tag – die Zeiten
 * wandern nur ein bis zwei Minuten am Tag. Danach hält `LeisteLive` den Wert aktuell. `?licht=aksam` zeigt eine andere
 * Tageszeit (nur Farbe und Sonnenstand).
 */
export function lichtSkript(tage: readonly GebetszeitTag[]): string {
  const daten = Object.fromEntries(tage.map((t) => [t.datum, GEBETE.map((g) => minutenAus(t[g]))]));
  return `(function(){try{var d=${JSON.stringify(daten)},n=${JSON.stringify(GEBETE)},s=new Date().toLocaleString('sv-SE',{timeZone:'Europe/Berlin'}),k=Object.keys(d).sort(),z=d[s.slice(0,10)]||d[k[k.length-1]],m=+s.slice(11,13)*60+ +s.slice(14,16),b=z[0],l=5,w=n.indexOf(new URLSearchParams(location.search).get('licht'));if(w>=0)m=z[w]+20;if(m<b)m+=1440;z.forEach(function(x,i){if(m>=(x<b?x+1440:x))l=i});document.documentElement.dataset.licht=n[l];var e=document.documentElement.style,q=function(v){return v<b?v+1440:v},a=q(z[1]),u=q(z[4]),y=q(z[5]),X,Y;if(m<b)m+=1440;if(m>=y){var r=(m-y)/Math.max(1,b+1440-y);X=14+72*r;Y=44-20*Math.sin(Math.PI*r)}else{X=6+88*(m-b)/(y-b);Y=66-50*Math.max(-.3,Math.cos(Math.PI*(m-(a+u)/2)/Math.max(1,u-a)))}e.setProperty('--sonne-x',X.toFixed(1)+'%');e.setProperty('--sonne-y',Y.toFixed(1)+'%');e.setProperty('--sonne-r',((X-50)/44).toFixed(2));e.setProperty('--sonne-h',Math.max(0,Math.min(1,(66-Y)/50)).toFixed(2))}catch(e){}})()`;
}
