import { getLocale, getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { Himmel } from '@/components/website/ornament/Himmel';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { jahrBerlin } from '@/lib/zeit/heute';
import { Lichtwahl } from './Lichtwahl';

/**
 * Schmaler Fuß für Arbeitsbereiche – Lern-App und Konto (ADR 0050, Fortschreibung 23.12.2026): derselbe Himmel mit der
 * Fliesenkante, darin nur Kontakt, die drei Rechtsverweise und Tag/Nacht. Wer übt oder etwas nachsieht, braucht hier keine zweite
 * Übersicht der Website; die steht im Kopf. Während einer Lektion blendet `lernapp.css` ihn aus (`fuss-schmal`).
 */
export async function FussSchmal() {
  const sprache = (await getLocale()) as Locale;
  const [t, tb, jahr] = await Promise.all([getTranslations('fuss'), getTranslations('barrierefreiheit'), jahrBerlin()]);
  const verweise = [
    { href: '/kontakt', name: t('kontakt') },
    { href: '/datenschutz', name: t('datenschutz') },
    { href: '/impressum', name: t('impressum') },
    { href: '/barrierefreiheit', name: tb('fussLink') },
  ] as const;
  return (
    <footer data-geht="fuss" className="fuss-schmal relative isolate overflow-clip pt-14 text-licht-text buehne-himmel md:pt-20">
      <Himmel
        id="fuss-oben"
        reihen={[1]}
        kanteOben="var(--vor-fuss, var(--color-papier))"
        auslauf="himmel-auslauf-unten"
        className="inset-y-auto top-0 -z-10 h-12 md:h-16"
      />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-center justify-between gap-x-10 gap-y-1 px-4 pb-4 text-16 md:px-8 md:pb-6">
        <ul aria-label={t('rechtliches')} className="grid grid-cols-2 gap-x-6 max-md:basis-full md:flex gross:grid-cols-1">
          {verweise.map((v) => (
            <li key={v.href}>
              <NextLink
                href={pfadFuer(v.href, sprache)}
                prefetch={false}
                className="inline-flex min-h-12 items-center text-18 font-bold text-licht-text no-underline decoration-2 underline-offset-4 outline-licht-text hover:text-licht-text hover:underline"
              >
                {v.name}
              </NextLink>
            </li>
          ))}
        </ul>
        <Lichtwahl />
        <p className="max-md:basis-full">{t('rechte', { jahr })}</p>
      </div>
    </footer>
  );
}
