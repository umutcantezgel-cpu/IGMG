import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';

/** Entwurf einer Startseite für eine andere Moschee (`/webseite-fuer-moscheen`): Name, Farbton und Himmel */
export type Entwurf = { name: string; ton: number; licht: Gebet };

/** Farbton der Website selbst (Grad im Farbkreis OKLCH); so sehen die Glasuren aus wie hier */
export const EIGENER_TON = 160;
export const NAME_LAENGE = 40;
export const ANFANG: Entwurf = { name: '', ton: EIGENER_TON, licht: 'gunes' };

/** Namen der Farbtöne, je mit dem Grad, bis zu dem sie gelten */
export const TOENE = [
  ['rot', 38],
  ['kupfer', 70],
  ['gold', 100],
  ['oliv', 135],
  ['gruen', 172],
  ['petrol', 218],
  ['blau', 275],
  ['violett', 320],
  ['purpur', 355],
  ['rot', 361],
] as const;
export type Ton = (typeof TOENE)[number][0];
export const tonName = (ton: number): Ton => TOENE.find(([, bis]) => ton < bis)?.[0] ?? 'rot';

/** Der Entwurf steht im Teil hinter `#`: Den Namen schickt der Browser nie an den Server. */
export const alsAnker = ({ name, ton, licht }: Entwurf): string => `#entwurf=${ton}.${licht}.${encodeURIComponent(name.trim())}`;

export function ausAnker(anker: string): Entwurf | null {
  const m = /^#entwurf=(\d{1,3})\.([a-z]+)\.(.*)$/.exec(anker);
  if (!m) return null;
  const ton = Number(m[1]);
  const licht = GEBETE.find((g) => g === m[2]);
  if (ton > 359 || !licht) return null;
  try {
    // Steuerzeichen und Umbrüche weg, höchstens so lang wie das Eingabefeld
    const name = decodeURIComponent(m[3] ?? '')
      .replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
      .trim();
    return { name: Array.from(name).slice(0, NAME_LAENGE).join(''), ton, licht };
  } catch {
    return null;
  }
}

/** Name in der Adresszeile des gezeichneten Browsers, ohne Endung: Es ist keine echte Adresse */
export const adresse = (name: string): string =>
  name
    .toLocaleLowerCase('de')
    .replace(/[äöüßığşç]/g, (z) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', ı: 'i', ğ: 'g', ş: 's', ç: 'c' })[z] ?? z)
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
