import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { websiteManifest } from '@/lib/pwa/manifest';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Web-App-Manifest der türkischen und englischen Seite (verwiesen aus dem Wurzel-Layout). Statisch beim Bau erzeugt. */
export async function GET(_anfrage: Request, { params }: RouteContext<'/[locale]/manifest.webmanifest'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return new Response(null, { status: 404 });
  return new Response(JSON.stringify(websiteManifest(locale)), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 's-maxage=31536000' },
  });
}
