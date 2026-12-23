import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { locale } from 'next/root-params';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { Rundgang } from '@/components/verwaltung/rundgang/Rundgang';
import { LichtDerZeit } from '@/components/website/LichtDerZeit';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import '@/app/gestaltung/bereich.css';
import '@/app/gestaltung/verwaltung.css';
import '@/app/gestaltung/listen.css';
import '@/app/gestaltung/druckwerkstatt.css';

/**
 * Verwaltung (ADR 0016): nur Deutsch, je Anfrage gerendert (Nonce-CSP aus dem Proxy, ADR 0012),
 * nie indexiert. `instant = false`: Seiten dürfen auf dem Server blockieren (Sitzung).
 *
 * Beispielmodus ohne Datenbank (ADR 0019): Ohne Datenbank gibt es keine Konten – statt des Anmeldeformulars zeigt jede
 * Adresse der Verwaltung den Rundgang mit Aufnahmen aller Bildschirme hinter der Anmeldung (`Rundgang`).
 */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('verwaltung');
  return { title: t('titel'), robots: { index: false, follow: false } };
}

export default async function VerwaltungLayout({ children }: LayoutProps<'/[locale]/verwaltung'>) {
  await connection();
  if ((await locale()) !== 'de') redirect('/verwaltung');
  const [nachrichten, kopf] = await Promise.all([getMessages(), headers()]);
  return (
    <NextIntlClientProvider timeZone="Europe/Berlin" messages={{ verwaltung: nachrichten.verwaltung }}>
      <LichtDerZeit nonce={kopf.get('x-nonce') ?? undefined} />
      <div className="min-h-dvh bg-papier">{datenbankVerfuegbar() ? children : <Rundgang />}</div>
    </NextIntlClientProvider>
  );
}
