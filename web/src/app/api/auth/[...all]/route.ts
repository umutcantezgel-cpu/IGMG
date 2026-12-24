import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/lib/auth/server';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import { leseBegrenzt } from '@/lib/validierung/koerper';

/** Better-Auth-Endpunkte. Offen sind nur die der Erlaubnisliste (`OFFENE_ENDPUNKTE`, src/lib/auth/optionen.ts; ADR 0003). */
const endpunkte = toNextJsHandler(auth);
const HOECHSTENS_BYTES = 16 * 1024;
const KEIN_SPEICHER = { 'Cache-Control': 'no-store' };

/** Beispielmodus ohne Datenbank (ADR 0019): keine Anmeldung möglich – 404 statt Fehler. */
function ohneDatenbank(): Response | null {
  return datenbankVerfuegbar() ? null : new Response(null, { status: 404, headers: KEIN_SPEICHER });
}

export async function GET(anfrage: Request): Promise<Response> {
  return ohneDatenbank() ?? endpunkte.GET(anfrage);
}

export async function POST(anfrage: Request): Promise<Response> {
  const ohne = ohneDatenbank();
  if (ohne) return ohne;
  // Better Auth liest den Körper ganz, noch vor Hook und Herkunftsprüfung: hier begrenzt lesen und neu verpackt weitergeben
  const koerper = await leseBegrenzt(anfrage, HOECHSTENS_BYTES);
  if (koerper === 'zuGross') return new Response(null, { status: 413, headers: KEIN_SPEICHER });
  // Als Bytes: Aus einem Text ergänzte `Request` einen Content-Type, den die Anfrage nicht hatte
  const body = koerper ? new TextEncoder().encode(koerper) : null;
  return endpunkte.POST(new Request(anfrage.url, { method: 'POST', headers: anfrage.headers, body }));
}
