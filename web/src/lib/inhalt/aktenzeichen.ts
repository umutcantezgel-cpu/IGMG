/**
 * Vermerke in der Datenbank tragen mitunter die Nummer unserer Unterlagen, etwa „KI-Entwurf (ADR 0047)“ oder „Freigabe MN-02“. Für die
 * Leute in der Verwaltung ist das Rauschen; gespeichert bleibt es, weil Prüfungen den genauen Wortlaut vergleichen.
 */
const AKTENZEICHEN = /\s*\((?:Freigabe )?(?:ADR|MN|LM|M|F|K)[- ]\d[\d-]*\)/g;

export const ohneAktenzeichen = (text: string): string => text.replace(AKTENZEICHEN, '');
