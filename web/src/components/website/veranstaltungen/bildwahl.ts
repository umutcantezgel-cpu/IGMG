import { dingFuerNachricht } from '@/components/website/nachrichten/bildwahl';
import type { DingName } from '@/components/website/ornament/Dinge';

/** Stichwörter, die nur bei Terminen vorkommen; Vorrang vor denen der Beiträge */
const STICHWORT: readonly (readonly [RegExp, DingName])[] = [
  [/arabisch|türkisch(kurs|unterricht)|sprachkurs|kalligra/, 'handschrift'],
  [/erziehung|eltern|mütter/, 'regal'],
  [/kreis\b|abend\b|kandil/, 'laterne'],
  [/familienfest|sommerfest|kermes/, 'zelt'],
];
const RUBRIK: Partial<Record<string, DingName>> = {
  gebet: 'gebetsraum',
  bildung: 'tafel',
  gemeinde: 'tee',
  kultur: 'laterne',
  jugend: 'tee',
  frauen: 'tee',
};

/**
 * Welche Zeichnung ein Termin ohne Foto trägt (ADR 0055): Stichwort im deutschen Titel, sonst die Rubrik – wie bei den Beiträgen
 * (`nachrichten/bildwahl.ts`, von dort kommen auch die ruhige Fliese bei Trauer und die übrigen Stichwörter). `null` = Fliese.
 */
export function dingFuerTermin({ titel, kategorie }: { titel: string; kategorie: string }): DingName | null {
  const t = titel.toLocaleLowerCase('de');
  const ausBeitrag = dingFuerNachricht({ titel, kategorie: '' });
  if (ausBeitrag === null && dingFuerNachricht({ titel, kategorie: 'soziales' }) === null) return null;
  return STICHWORT.find(([muster]) => muster.test(t))?.[1] ?? ausBeitrag ?? RUBRIK[kategorie] ?? null;
}
