import { ImageResponse } from 'next/og';
import { connection } from 'next/server';
import type { ReactElement } from 'react';
import { Blatt } from '@/components/verwaltung/aushang/Blatt';
import { ausSuche, FORMATE } from '@/lib/aushang/angaben';
import { KeinRecht, verlangeRecht } from '@/lib/rechte/pruefe';
import { fuerSatori, ladeOgSchriften, ladeOgSymbol, ohneEmoji } from '@/lib/seo/og-bild';
import { oeffentlicheAdresse } from '@/lib/umgebung';

/**
 * Bild der Aushang-Werkstatt als PNG (ADR 0055): dieselbe Gestaltung wie die Vorschau (`Blatt`), gezeichnet mit next/og.
 * Der A4-Aushang entsteht doppelt so groß, damit er auch gedruckt scharf ist. Nur für Rollen, die Termine sehen dürfen;
 * gespeichert wird nichts.
 */
export async function GET(anfrage: Request) {
  await connection();
  try {
    await verlangeRecht('veranstaltung.lesen');
  } catch (f) {
    if (f instanceof KeinRecht) return new Response(null, { status: 403 });
    throw f;
  }
  const roh = ausSuche(new URL(anfrage.url).searchParams);
  if (!roh) return new Response(null, { status: 400 });
  const a = { ...roh };
  // next/og lüde für Emoji Bilder aus einem fremden Netz (K-14)
  for (const feld of ['titel', 'zweit', 'tagzeile', 'zeit', 'ort', 'zusatz'] as const) a[feld] = ohneEmoji(a[feld]);
  const mal = a.format === 'aushang' ? 2 : 1;
  const { breite, hoehe } = FORMATE[a.format];
  const [symbol, fonts] = await Promise.all([ladeOgSymbol(), ladeOgSchriften()]);
  const blatt = fuerSatori(
    <Blatt
      a={a}
      m={(px) => px * mal}
      schrift={{ titel: 'Titel', text: 'Text' }}
      symbol={symbol}
      adresse={oeffentlicheAdresse(process.env)}
    />,
  );
  return new ImageResponse(blatt as ReactElement, {
    width: breite * mal,
    height: hoehe * mal,
    ...(fonts ? { fonts } : {}),
    headers: { 'Cache-Control': 'no-store' },
  });
}
