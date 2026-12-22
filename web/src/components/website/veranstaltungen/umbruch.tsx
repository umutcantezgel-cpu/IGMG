import { Fragment, type ReactNode } from 'react';

/** Kurze Wörter mit Bindestrich („Fatih-Moschee“); längere dürfen am Strich trennen */
const BINDEWORT = /^\S*\p{L}-\p{L}\S*$/u;
const HOECHSTENS = 16;

/**
 * Titel mit guten Umbrüchen: Ein Gedankenstrich („Frauenkreis - Islamische Erziehung“) bleibt am Wort davor, ein kurzes Wort
 * mit Bindestrich („Fatih-Moschee“) bleibt ganz; passt es nicht in die Zeile, trennt es weiter am Strich. Nur für die
 * Anzeige; Linknamen und Metadaten nehmen den Titel, wie er ist.
 */
export function mitStrich(titel: string): ReactNode {
  const woerter = titel.replace(/ ([-–—]) /g, '\u00a0$1 ').split(' ');
  return woerter.map((wort, i) => (
    <Fragment key={i}>
      {i ? ' ' : null}
      {wort.length <= HOECHSTENS && BINDEWORT.test(wort) ? <span className="inline-block">{wort}</span> : wort}
    </Fragment>
  ));
}
