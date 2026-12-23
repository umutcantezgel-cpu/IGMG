import { routing } from '@/i18n/routing';
import type { SofortEintrag } from '@/lib/suche/sofort';
import { suchVerzeichnis } from '@/lib/suche/verzeichnis';

/** Nur diese drei Dateien; alles andere ist 404 */
export function generateStaticParams() {
  return routing.locales.map((sprache) => ({ datei: `${sprache}.json` }));
}

/** Verzeichnis der Sofortsuche als Datei je Sprache (`suchVerzeichnis`), im Bau erzeugt */
export async function GET(_anfrage: Request, { params }: RouteContext<'/suchindex/[datei]'>) {
  const { datei } = await params;
  const sprache = routing.locales.find((l) => datei === `${l}.json`);
  if (!sprache) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  // Schlüssel und Bereich braucht nur die Trefferseite
  const eintraege = (await suchVerzeichnis(sprache)).map(({ schluessel: _s, bereich: _b, ...e }): SofortEintrag => e);
  return Response.json(eintraege, {
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400' },
  });
}
