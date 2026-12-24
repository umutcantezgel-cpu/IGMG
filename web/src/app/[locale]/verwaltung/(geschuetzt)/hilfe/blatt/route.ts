import { connection } from 'next/server';
import { adressenVon, aufnahmenZu, findeBand, kurzband, schlageAuf } from '@/lib/handbuch/buecher';
import type { Blattdaten } from '@/lib/handbuch/typen';
import { oeffnetVerwaltung, wegeZu } from '@/lib/handbuch/zugang';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { ladeSchalter } from '@/server/queries/verwaltung/uebersicht';

/**
 * Ein Kapitel für das Blatt „So geht das“: `?band=redaktion&kapitel=neuigkeit-schreiben`. Kommt erst beim Öffnen, damit die Seiten der
 * Verwaltung klein bleiben. Ein Layout schützt keine Routen: Sitzung, zweiter Faktor und Rolle prüft sie selbst. Lesen darf in der
 * Verwaltung jeder alle Bände; Links bekommt nur, was die Rolle öffnen darf.
 */
export async function GET(anfrage: Request) {
  await connection();
  let a;
  try {
    a = await verlangeRecht('verwaltung.betreten');
  } catch (f) {
    if (f instanceof KeinRecht) return new Response(null, { status: 403 });
    throw f;
  }
  const { searchParams } = new URL(anfrage.url);
  const band = findeBand('verwaltung', searchParams.get('band') ?? '');
  const stelle = band && schlageAuf(band, searchParams.get('kapitel') ?? '');
  if (!stelle) return new Response(null, { status: 404 });
  const daten: Blattdaten = {
    band: kurzband(band),
    kapitel: stelle.kapitel,
    aufnahmen: aufnahmenZu([stelle.kapitel]),
    wege: wegeZu(adressenVon([stelle.kapitel]), oeffnetVerwaltung(a.rollen, await ladeSchalter())),
    nachbarn: stelle.nachbarn,
  };
  return Response.json(daten, { headers: { 'Cache-Control': 'no-store' } });
}
