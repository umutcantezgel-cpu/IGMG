import { ArrowRight, LayoutDashboard, UserRound } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { redirect } from 'next/navigation';
import { AbmeldenKnopf } from '@/components/konto/AbmeldenKnopf';
import { AnmeldeBereich } from '@/components/konto/AnmeldeBereich';
import { KontoEinstieg } from '@/components/konto/KontoEinstieg';
import { ZweiFaktorSchritt } from '@/components/konto/ZweiFaktorSchritt';
import { Meldung } from '@/components/verwaltung/Meldung';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { sichererRuecksprung } from '@/lib/konto/regeln';
import { hatZugang, verlangeKontenSeite } from '@/lib/konto/zugang';
import { ladeKonto } from '@/lib/rechte/gemeinde';
import { testzugangAdresse } from '@/lib/vorfuehrung/konten';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  // Konten aus: auch Titel und Inhalt der Seite nicht ausliefern (Layout und Seite rendern parallel)
  await verlangeKontenSeite();
  const t = await getTranslations('konto.meta');
  return { title: t('anmelden') };
}

const HINWEISE = ['abgemeldet', 'bestaetigt', 'eingeladen', 'passwort', 'unbestaetigt'] as const;
type Hinweis = (typeof HINWEISE)[number];

/**
 * Anmeldung (ADR 0026, AUFTRAG 2.1): E-Mail + Passwort oder Kinderzugang, danach ggf. der zweite Faktor
 * (`?schritt=zwei-faktor`). Angemeldete Konten mit Verwaltungsrolle wählen hier zwischen Verwaltung und Mein Bereich;
 * alle anderen gehen direkt nach Mein Bereich. Die Verwaltungsanmeldung bleibt verlinkt („Zugang für Mitarbeitende“).
 */
export default async function AnmeldenSeite({ searchParams }: PageProps<'/[locale]/anmelden'>) {
  await verlangeKontenSeite();
  const sprache = (await getLocale()) as Locale;
  const s = await searchParams;
  const weiter = sichererRuecksprung(s.weiter);
  const hinweis = HINWEISE.find((h) => h === s.hinweis) as Hinweis | undefined;
  const t = await getTranslations('konto');
  const k = await ladeKonto();
  // Vorführung mit Testzugang (ADR 0052): eine Anmeldeseite für alle Zugänge
  if (vorfuehrung() && !k) redirect(testzugangAdresse(weiter));

  if (k && hatZugang(k) && k.verwaltungsRollen.length === 0) redirect(weiter ?? pfadFuer('/mein-bereich', sprache));

  if (k) {
    const zugang = hatZugang(k);
    return (
      <KontoEinstieg seite="anmelden" sprachZiel="/anmelden" titel={zugang ? t('wahl.titel') : t('wahl.unbestaetigtTitel')}>
        <div className="flex flex-col gap-5">
          <p className="text-pretty text-tinte-2">{zugang ? t('wahl.text', { name: k.anzeigename }) : t('wahl.unbestaetigtText')}</p>
          {zugang ? (
            <ul className="flex flex-col divide-y-2 divide-tinte border-y-2 border-tinte">
              <WahlKachel href="/verwaltung" Icon={LayoutDashboard} titel={t('wahl.verwaltung')} text={t('wahl.verwaltungText')} />
              <WahlKachel
                href={weiter ?? pfadFuer('/mein-bereich', sprache)}
                Icon={UserRound}
                titel={t('wahl.meinBereich')}
                text={t('wahl.meinBereichText')}
              />
            </ul>
          ) : null}
          <div>
            <AbmeldenKnopf sprache={sprache} text={t('wahl.abmelden')} />
          </div>
        </div>
      </KontoEinstieg>
    );
  }

  if (s.schritt === 'zwei-faktor') {
    return (
      <KontoEinstieg seite="anmelden" sprachZiel="/anmelden" titel={t('zweiFaktor.titel')} untertitel={t('zweiFaktor.text')}>
        <ZweiFaktorSchritt weiter={weiter} zurueck={pfadFuer('/anmelden', sprache)} />
      </KontoEinstieg>
    );
  }

  return (
    <KontoEinstieg seite="anmelden" sprachZiel="/anmelden" titel={t('anmelden.titel')} untertitel={t('anmelden.untertitel')}>
      <div className="flex flex-col gap-6">
        {hinweis ? (
          <Meldung art={hinweis === 'unbestaetigt' ? 'info' : hinweis === 'abgemeldet' ? 'info' : 'erfolg'}>
            {t(`hinweis.${hinweis}`)}
          </Meldung>
        ) : null}
        <AnmeldeBereich
          startReiter={s.zugang === 'kind' ? 'kinder' : 'email'}
          weiter={weiter}
          links={{ passwortVergessen: pfadFuer('/passwort-vergessen', sprache) }}
        />
        <div className="mt-2 grid gap-x-8 border-t-2 border-tinte sm:grid-cols-2 md:max-xl:grid-cols-1">
          <div className="flex flex-col gap-1 py-5">
            <p className="text-20 font-bold">{t('anmelden.keinKonto')}</p>
            <a href={pfadFuer('/registrieren', sprache)} className="inline-flex min-h-12 items-center self-start font-bold">
              {t('anmelden.registrieren')}
            </a>
          </div>
          <div className="flex flex-col gap-1 py-5 max-sm:border-t-2 max-sm:border-tinte md:max-xl:border-t-2 md:max-xl:border-tinte">
            <p className="text-20 font-bold">{t('anmelden.mitarbeitende')}</p>
            <p className="text-16 text-pretty text-tinte-2">{t('anmelden.mitarbeitendeText')}</p>
            <NextLink href="/verwaltung/anmelden" prefetch={false} className="inline-flex min-h-12 items-center gap-2 self-start font-bold">
              {t('anmelden.verwaltung')}
              <ArrowRight aria-hidden className="size-5" />
            </NextLink>
          </div>
        </div>
      </div>
    </KontoEinstieg>
  );
}

function WahlKachel({ href, Icon, titel, text }: { href: string; Icon: typeof LayoutDashboard; titel: string; text: string }) {
  return (
    <li>
      <NextLink
        href={href}
        prefetch={false}
        className="group flex min-h-24 items-center gap-5 py-5 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-100 hover:text-tinte"
      >
        <span className="grid size-14 shrink-0 place-items-center bg-gruen-950 text-weiss sternform">
          <Icon aria-hidden className="size-6" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-display text-30 leading-tight font-bold">{titel}</span>
          <span className="text-16 text-tinte-2">{text}</span>
        </span>
        <ArrowRight
          aria-hidden
          className="size-7 shrink-0 transition-transform duration-(--dauer-wechsel) motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
        />
      </NextLink>
    </li>
  );
}
