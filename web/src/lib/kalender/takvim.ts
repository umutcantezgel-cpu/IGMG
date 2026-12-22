/**
 * Alte türkische Zählung auf dem Takvim-Blatt: „Kasım“ (Winterhälfte ab 8. November) und „Hızır“ (Sommerhälfte ab 6. Mai),
 * die Zahl zählt die Tage der Hälfte ab 1.
 */
export function halbjahr(datum: string): { name: 'kasim' | 'hizir'; tag: number } {
  const [j = 1970, m = 1, t = 1] = datum.split('-').map(Number);
  const heute = Date.UTC(j, m - 1, t);
  const hizir = Date.UTC(j, 4, 6);
  const kasim = Date.UTC(j, 10, 8);
  const seit = (start: number) => Math.round((heute - start) / 86_400_000) + 1;
  if (heute >= kasim) return { name: 'kasim', tag: seit(kasim) };
  if (heute >= hizir) return { name: 'hizir', tag: seit(hizir) };
  return { name: 'kasim', tag: seit(Date.UTC(j - 1, 10, 8)) };
}
