import { uhrzeitNackt } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';

/**
 * Uhrzeit-Zeile eines Termins („18:30–20:00 Uhr“), deren Beginn beim Antippen mitfliegt: Er wächst zur großen Uhrzeit auf dem
 * Abriss der Eintrittskarte (`data-morph="zeit"`, `gestaltung/karte.css`).
 * `erstAbTablet`: Am Telefon steht die Zeile nur für das Vorlesen da, von dort fliegt nichts los.
 */
export function Uhrzeit({
  v,
  zeit,
  sprache,
  erstAbTablet = false,
}: {
  v: VeranstaltungsDaten;
  zeit: string;
  sprache: Sprache;
  erstAbTablet?: boolean;
}) {
  const ab = uhrzeitNackt(new Date(v.beginn), sprache);
  if (v.ganztaegig || !zeit.startsWith(ab)) return zeit;
  return (
    <>
      <span data-morph="zeit" className={erstAbTablet ? 'inline-block max-md:[view-transition-name:none]!' : 'inline-block'}>
        {ab}
      </span>
      {zeit.slice(ab.length)}
    </>
  );
}
