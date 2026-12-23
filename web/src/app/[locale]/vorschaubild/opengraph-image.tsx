import { ImageResponse } from 'next/og';
import { OG_GROESSE, ladeOgSymbol, ladeRaumbild, ogGestaltung, ogOptionen, ogTexte, seitenbilder, spracheAus } from '@/lib/seo/og-bild';

/**
 * Vorschaubild je Seite des Menüs (ADR 0055): die Glasur und die Wand ihres Bereichs, ihr Name groß, daneben ihre Fliese –
 * so sieht man beim Teilen, wohin der Link führt. Adresse `/vorschaubild/opengraph-image/<seite>`, gesetzt in
 * `metadatenFuer`. Der Ordner hat keine Seite, die Bilder vererben sich also nirgendwohin. Texte aus den Sprachdateien,
 * keine Laufzeitdaten.
 */
type Werte = { locale?: string };
type Parameter = Promise<Werte>;

export async function generateImageMetadata({ params }: { params?: Parameter }) {
  const werte: Werte = (await params) ?? {};
  const sprache = spracheAus(werte.locale);
  const { wortmarke } = ogTexte(sprache);
  return seitenbilder(sprache).map((s) => ({ id: s.id, alt: `${s.titel} – ${wortmarke}`, size: OG_GROESSE, contentType: 'image/png' }));
}

export default async function Seitenbild({ params, id }: { params: Parameter; id: Promise<string> }) {
  const sprache = spracheAus((await params).locale);
  const texte = ogTexte(sprache);
  const kennung = await id;
  const seite = seitenbilder(sprache).find((s) => s.id === kennung);
  const symbol = await ladeOgSymbol();
  const bild = kennung === 'moschee-entdecken' ? await ladeRaumbild() : undefined;
  return new ImageResponse(
    ogGestaltung(
      seite
        ? { ...seite, wortmarke: texte.wortmarke, symbol, fliese: { kennung: seite.id, ton: seite.ton }, bild }
        : { wortmarke: texte.wortmarke, symbol, titel: texte.wortmarke, zeile: texte.untertitel, ohneWortmarke: true },
    ),
    await ogOptionen(),
  );
}
