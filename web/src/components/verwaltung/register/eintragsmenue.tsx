import type { ReactNode } from 'react';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { LoeschWort, MenueKnopf, MenueWebsite } from './Zeilenmenue';

type Aktion = (fd: FormData) => Promise<void>;

/**
 * Inhalt des Drei-Punkte-Menüs für Einträge mit Papierkorb (Neuigkeiten, Veranstaltungen, Kurse, Seiten …): auf der Website
 * ansehen, in den Papierkorb, wiederherstellen, endgültig löschen mit Rückfrage. Ohne Erlaubtes gibt es kein Menü
 * (`undefined`). Die Rechte gibt die Seite je Zeile vor, jede Server Action prüft sie noch einmal.
 */
export function eintragsmenue({
  id,
  titel,
  papierkorb,
  bearbeiten,
  loeschen,
  website,
  aktionen,
  t,
}: {
  id: string;
  titel: string;
  /** Die Liste zeigt den Papierkorb */
  papierkorb: boolean;
  /** darf wiederherstellen */
  bearbeiten: boolean;
  /** darf in den Papierkorb legen und endgültig löschen */
  loeschen: boolean;
  /** öffentliche Adresse, nur wenn der Eintrag dort zu sehen ist */
  website?: string;
  aktionen: { inPapierkorb: Aktion; wiederherstellen: Aktion; endgueltigLoeschen: Aktion };
  /** Texte des Bereichs (alle Bereiche mit Papierkorb nutzen dieselben Schlüssel) */
  t: (
    schluessel:
      | 'aktionPapierkorb'
      | 'aktionWiederherstellen'
      | 'aktionLoeschen'
      | 'loeschenTitel'
      | 'loeschenText'
      | 'endgueltigLoeschen'
      | 'abbrechen',
    werte?: { titel: string },
  ) => string;
}): ReactNode | undefined {
  if (!papierkorb) {
    if (!loeschen && !website) return undefined;
    return (
      <>
        {website ? <MenueWebsite href={website} /> : null}
        {loeschen ? <MenueKnopf art="papierkorb" id={id} aktion={aktionen.inPapierkorb} label={t('aktionPapierkorb', { titel })} /> : null}
      </>
    );
  }
  if (!bearbeiten && !loeschen) return undefined;
  return (
    <>
      {bearbeiten ? (
        <MenueKnopf art="wiederherstellen" id={id} aktion={aktionen.wiederherstellen} label={t('aktionWiederherstellen', { titel })} />
      ) : null}
      {loeschen ? (
        <LoeschenBestaetigen
          id={id}
          aktion={aktionen.endgueltigLoeschen}
          menue={{ ziel: `zeile-${id}`, wort: <LoeschWort /> }}
          texte={{
            ausloeser: t('aktionLoeschen', { titel }),
            titel: t('loeschenTitel'),
            text: t('loeschenText', { titel }),
            bestaetigen: t('endgueltigLoeschen'),
            abbrechen: t('abbrechen'),
          }}
        />
      ) : null}
    </>
  );
}
