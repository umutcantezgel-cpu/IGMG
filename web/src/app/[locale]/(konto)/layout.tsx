import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { TestBand } from '@/components/vorfuehrung/TestBand';
import { LichtDerZeit } from '@/components/website/LichtDerZeit';
import { verlangeKontenSeite } from '@/lib/konto/zugang';
import '@/app/gestaltung/bereich.css';
import '@/app/gestaltung/unterricht.css';
import '@/app/gestaltung/aufgabenregal.css';

/**
 * Konto-Einstieg und „Mein Bereich“ (ADR 0026): je Anfrage gerendert (Nonce-CSP, `no-store`, `noindex` aus dem Proxy),
 * hinter dem Funktionsschalter `konten` (aus → 404, ADR 0035). `instant = false`: Die Seiten dürfen auf dem Server auf
 * die Sitzung warten. Im Browser nur die Texte der Konto-Bereiche (kein vollständiger Sprachkatalog).
 */
export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function KontoLayout({ children }: LayoutProps<'/[locale]'>) {
  await connection();
  await verlangeKontenSeite();
  const [n, kopf] = await Promise.all([getMessages(), headers()]);
  return (
    <NextIntlClientProvider timeZone="Europe/Berlin" messages={{ konto: n.konto, meinBereich: n.meinBereich }}>
      <LichtDerZeit nonce={kopf.get('x-nonce') ?? undefined} />
      <TestBand />
      {children}
    </NextIntlClientProvider>
  );
}
