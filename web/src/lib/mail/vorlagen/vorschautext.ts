/** Vorschautext: der erste Satz des Inhalts, höchstens 140 Zeichen in ganzen Wörtern. Es wird nichts hinzugefügt. */
export function vorschau(text: string): string {
  const zeile = text.trim();
  const satz = /^.*?[.!?](?=\s|$)/.exec(zeile)?.[0] ?? zeile;
  if (satz.length <= 140) return satz;
  return satz.slice(0, 140).replace(/\s\S*$/, '');
}
