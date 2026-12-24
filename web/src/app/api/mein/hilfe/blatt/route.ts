import { hilfeAbruf, KOPF } from '@/lib/handbuch/abruf';
import { adressenVon, kurzband, schlageAuf } from '@/lib/handbuch/buecher';
import { aufnahmenIn, eigeneBaende, wegeFuer, weitereZu } from '@/lib/handbuch/mein-bereich';
import type { Blattdaten } from '@/lib/handbuch/typen';

/**
 * Ein Kapitel für das Blatt „So geht das“ in „Mein Bereich“: `GET /api/mein/hilfe/blatt?sprache=tr&band=eltern&kapitel=hatim`. Nur
 * aus den Bänden des Kontos, sonst 404. Kommt erst beim Öffnen, damit die Seiten klein bleiben.
 */
export async function GET(anfrage: Request) {
  const a = await hilfeAbruf(anfrage);
  if (a instanceof Response) return a;
  const { konto, sprache, p } = a;
  const baende = eigeneBaende(konto, sprache);
  const anker = p.get('kapitel') ?? '';
  const band = baende.find((b) => b.band === p.get('band'));
  const stelle = band && schlageAuf(band, anker);
  if (!stelle) return new Response(null, { status: 404, headers: KOPF });
  const daten: Blattdaten = {
    band: kurzband(band),
    kapitel: stelle.kapitel,
    aufnahmen: aufnahmenIn([stelle.kapitel], sprache),
    wege: await wegeFuer(konto, baende, sprache, adressenVon([stelle.kapitel])),
    nachbarn: weitereZu(baende, band, anker, stelle.nachbarn),
  };
  return Response.json(daten, { headers: KOPF });
}
