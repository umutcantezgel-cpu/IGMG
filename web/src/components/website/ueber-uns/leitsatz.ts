/** Längster Satz, der noch als Leitsatz trägt (zwei bis fünf Zeilen in der Federschrift). */
const HOECHSTENS = 170;

/**
 * Trennt den ersten Satz ab, damit er als Leitsatz groß stehen kann; der Rest bleibt wörtlich an seinem Platz. Ein Satz
 * endet an „.“, „!“, „?“ oder „…“ vor einem Großbuchstaben, einer Ziffer oder einem Anführungszeichen – nicht nach einer
 * Ziffer („30. Jahr“). Zu lange Sätze ergeben keinen Leitsatz (`null`), der Text bleibt dann ganz.
 */
export function ersterSatz(text: string): { satz: string; rest: string } | null {
  const treffer = /^([\s\S]+?(?<!\d)[.!?…])\s+(?=[\p{Lu}\d„“"«‚'])/u.exec(text.trim());
  const satz = treffer?.[1] ?? text.trim();
  if (!satz || satz.length > HOECHSTENS) return null;
  return { satz, rest: treffer ? text.trim().slice(treffer[0].length) : '' };
}
