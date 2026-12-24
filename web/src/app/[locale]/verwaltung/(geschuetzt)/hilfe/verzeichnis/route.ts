import { connection } from 'next/server';
import { baendeFuer, verzeichnis } from '@/lib/handbuch/buecher';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';

/** Alle Kapitel zum Suchen, für die Sprungwand (Strg+K). Sie holt es beim ersten Öffnen, keine Seite trägt es mit. */
export async function GET() {
  await connection();
  try {
    await verlangeRecht('verwaltung.betreten');
  } catch (f) {
    if (f instanceof KeinRecht) return new Response(null, { status: 403 });
    throw f;
  }
  return Response.json(verzeichnis(baendeFuer('verwaltung')), { headers: { 'Cache-Control': 'no-store' } });
}
