import { getTranslations } from 'next-intl/server';
import { OrgKarte } from './organisation/OrgKarte';
import type { Kuerzel } from './organisation/stil';

/** Kürzel der vier Organisationen (design/OrgCard.dc.html, Varianten at | kt | gt | kgt). */
export type OrgKuerzel = Kuerzel;

/**
 * OrgCard (Blatt C08, ADR 0055): die Platte einer Organisation (`OrgKarte`) mit Namen und Kurzbezeichnung aus messages
 * (karten.orgName_*, karten.org_*); die Beschreibung hat einen Standardtext. Linkname mit Kontext (K-11).
 */
export async function OrgCard({ org, desc }: { org: OrgKuerzel; desc?: string }) {
  const [t, tk] = await Promise.all([getTranslations('karten'), getTranslations('orgKarte')]);
  const name = t(`orgName_${org}`);
  const beschreibung = desc?.trim() ? desc : tk('beschreibungStandard');
  return (
    <OrgKarte
      kuerzel={org}
      name={name}
      nameLang="tr"
      linkLabel={tk('linkKontext', { sichtbar: name, titel: beschreibung })}
      kurz={t(`org_${org}`)}
      beschreibung={beschreibung}
    />
  );
}
