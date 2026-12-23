/**
 * Pausenzeichen (Waqf) hängen in der Quelle an einem Leerzeichen hinter dem Wort. Im Blocksatz wüchse dieses Leerzeichen, und
 * das Zeichen stünde zwischen zwei Wörtern oder allein am Zeilenanfang. `<i>` hält Leerzeichen und Zeichen zusammen
 * (quran.css); der Text bleibt Zeichen für Zeichen gleich.
 */
export const mitPausen = (html: string): string => html.replace(/<\/span>( [^<]+?)(?= <span|<\/p>|$)/g, '</span><i>$1</i>');
