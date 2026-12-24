import { connection } from 'next/server';
import { zerlegeVariante } from '@/lib/medien/varianten';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { pruefeSchluessel, speicher } from '@/lib/storage';
import { ladeMediumNachSchluessel } from '@/server/queries/verwaltung/medien';

/** Vereinbarungen zur Rezitation oder zur Lern-App: Wer eine der beiden Arten hinterlegen darf, darf sie auch öffnen. */
async function darfVertrauliches(): Promise<boolean> {
  for (const recht of ['rezitation.bearbeiten', 'lernapp.audio.bearbeiten'] as const) {
    try {
      await verlangeRecht(recht);
      return true;
    } catch (f) {
      if (!(f instanceof KeinRecht)) throw f;
    }
  }
  return false;
}

/**
 * Auslieferung der Medien (C11, ADR 0007): nur bekannte Einträge außerhalb des Papierkorbs, Typ aus der Datenbank
 * (beim Upload über Magic Bytes bestimmt). Gecacht für 1 Tag, nicht „immutable“: Der Schlüssel enthält zwar den
 * Inhalts-Hash, nach Papierkorb oder Löschung sollen Kopien verfallen (K-05, Tor B/C SP-C2 B7). Die Bildoptimierung
 * (`/_next/image`) übernimmt dieses Höchstalter für ihre Kopien und kennt keine Invalidierung (C11b). PDF in einer Sandbox.
 * Bildvarianten (`<schlüssel>.w<breite>.webp`, ADR 0020) gelten nur, solange ihr Original gilt; fehlt die Variante
 * (Medien von vor ADR 0020), kommt das Original. Vertrauliche Medien (unterschriebene Vereinbarungen) gibt es nur mit Sitzung,
 * zweitem Faktor und passendem Recht und nie aus einem Zwischenspeicher; sonst dieselbe 404 wie bei Unbekanntem. HEAD bedient
 * Next.js über GET; `/_next/image` fragt ohne Cookies und bekommt sie deshalb nie.
 */
export async function GET(_anfrage: Request, { params }: RouteContext<'/medien/[...schluessel]'>) {
  await connection();
  const { schluessel: teile } = await params;
  let schluessel: string;
  try {
    schluessel = pruefeSchluessel(teile.join('/'));
  } catch {
    return new Response(null, { status: 404 });
  }
  const variante = zerlegeVariante(schluessel);
  const medium = await ladeMediumNachSchluessel(variante?.original ?? schluessel);
  if (!medium || medium.imPapierkorbSeit) return new Response(null, { status: 404 });
  if (medium.vertraulich && !(await darfVertrauliches())) return new Response(null, { status: 404 });
  const variantenStrom = variante && medium.typ.startsWith('image/') ? await speicher().lies(schluessel) : null;
  const strom = variantenStrom ?? (await speicher().lies(medium.schluessel));
  if (!strom) return new Response(null, { status: 404 });
  const kopf: Record<string, string> = {
    'Content-Type': variantenStrom ? 'image/webp' : medium.typ,
    ...(variantenStrom ? {} : { 'Content-Length': String(medium.groesse) }),
    'Cache-Control': medium.vertraulich ? 'private, no-store' : 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  };
  if (medium.typ === 'application/pdf') kopf['Content-Security-Policy'] = "sandbox; default-src 'none'";
  return new Response(strom, { headers: kopf });
}
