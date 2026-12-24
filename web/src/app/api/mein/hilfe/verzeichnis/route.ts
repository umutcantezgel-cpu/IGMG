import { hilfeAbruf, KOPF } from '@/lib/handbuch/abruf';
import { verzeichnis } from '@/lib/handbuch/buecher';
import { eigeneBaende } from '@/lib/handbuch/mein-bereich';

/** Kapitel der eigenen Bände, für die Suche über dem Regal: `GET /api/mein/hilfe/verzeichnis?sprache=tr` */
export async function GET(anfrage: Request) {
  const a = await hilfeAbruf(anfrage);
  if (a instanceof Response) return a;
  return Response.json(verzeichnis(eigeneBaende(a.konto, a.sprache)), { headers: KOPF });
}
