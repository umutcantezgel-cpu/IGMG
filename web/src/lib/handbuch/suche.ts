import type { Eintrag } from './typen';

/** Vergleichbar machen: klein, ohne Akzente, „ı“ wie „i“ (türkische Tastatur), „ß“ wie „ss“ */
export const schlicht = (s: string) =>
  s.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i').replaceAll('ß', 'ss');

export const worteVon = (s: string): string[] => schlicht(s).match(/[\p{L}\p{N}]+/gu) ?? [];

/** Wörter, die in einer Frage stehen, aber nichts über das Kapitel sagen */
const FUELL = new Set(
  worteVon(
    'ich du sie wir man mir mich ein eine einen einem einer der die das den dem des und oder in im auf an am zu zum zur von vom für mit bei wie was wo wer wann kann möchte will muss soll geht gehe bitte es ist sind wird werden mein meine meinen nicht',
  ),
);

/** Grob auf den Stamm: „Urkunden“ findet „Urkunde“, „schreibe“ findet „schreiben“ */
const stamm = (w: string) => (w.length > 5 ? w.replace(/(?:en|er|em|es|e|n|s)$/, '') : w);

/** So gut passt ein Wort der Frage: am Wortanfang des Titels am besten, dann Knöpfe und Felder, dann der Text */
function punkte(wort: string, felder: readonly (readonly string[])[]): number {
  const [titel, fett, text] = felder;
  if (titel!.some((w) => w.startsWith(wort))) return 9;
  if (wort.length > 3 && titel!.some((w) => w.includes(wort))) return 6;
  if (fett!.some((w) => w.startsWith(wort))) return 4;
  return text!.some((w) => w.startsWith(wort)) ? 1 : 0;
}

/**
 * Kapitel zu einer Frage („urkunde drucken“, „wie lade ich jemanden ein“). Alle Wörter müssen vorkommen; findet sich so nichts, genügen
 * die meisten. Dieselbe Rechnung im Regal, in der Sprungwand und auf dem Server (ohne JavaScript).
 */
export function finde(eintraege: readonly Eintrag[], frage: string, hoechstens = 8): Eintrag[] {
  const alle = [...new Set(worteVon(frage))];
  const gesucht = (alle.some((w) => !FUELL.has(w)) ? alle.filter((w) => !FUELL.has(w)) : alle).map(stamm);
  if (!gesucht.length || gesucht.every((w) => w.length < 2)) return [];
  const bewertet = eintraege
    .map((e, nr) => {
      const felder = [worteVon(`${e.titel} ${e.kapitel ?? ''}`), e.fett.split(' '), e.worte.split(' ')];
      const p = gesucht.map((w) => punkte(w, felder));
      return { e, nr, da: p.filter(Boolean).length, summe: p.reduce((a, b) => a + b, 0) };
    })
    .filter((x) => x.da > 0);
  const noetig = Math.max(...bewertet.map((x) => x.da), 0);
  if (noetig < Math.ceil(gesucht.length / 2)) return [];
  return bewertet
    .filter((x) => x.da === noetig)
    .sort((a, b) => b.summe - a.summe || a.nr - b.nr)
    .slice(0, hoechstens)
    .map((x) => x.e);
}
