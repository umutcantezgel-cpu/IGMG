import { connection } from 'next/server';

/**
 * Die Zeit des Servers für „Geht Ihre Uhr richtig?“ und die Moschee-Anzeige (Welle 24, `lib/zeit/abgleich.ts`). Je Anfrage neu,
 * nie zwischenspeichern: Eine gemerkte Zeit wäre eine falsche.
 */
export async function GET() {
  await connection();
  return Response.json({ jetzt: Date.now() }, { headers: { 'Cache-Control': 'no-store' } });
}
