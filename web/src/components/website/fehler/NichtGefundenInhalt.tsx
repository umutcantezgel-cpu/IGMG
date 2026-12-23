import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { Register, Registerzeile } from '../Registerzeile';
import { Seitenrahmen } from '../Seitenrahmen';
import { knopfBuehne } from './knopf';
import { LichtNachholen } from './LichtNachholen';
import { Zustandsbuehne } from './Zustandsbuehne';

/**
 * Inhalt „Seite nicht gefunden“ (Blatt S24, Variante 404) für die Adressen unter [locale] (Datei [...rest]/page.tsx)
 * und die Datei not-found.tsx des Abschnitts. Server-Komponente ohne Parameter: statisch (K-01), ohne Anfrage an Dritte.
 * Bühne (ADR 0055): In der Fliesenwand fehlt eine Fliese, sie liegt daneben. Darunter sechs Wege als Register (Namen aus
 * den bestehenden Schlüsseln).
 */
export async function NichtGefundenInhalt() {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, ts, ta] = await Promise.all([
    getTranslations('fehlerseiten'),
    getTranslations('kopf'),
    getTranslations('suche'),
    getTranslations('alleSeiten'),
  ]);
  const wege = [
    { ziel: '/gebetszeiten', text: tk('gebetszeiten'), dazu: tk('bGebetszeiten') },
    { ziel: '/veranstaltungen', text: tk('veranstaltungen'), dazu: tk('bVeranstaltungen') },
    { ziel: '/bildung/korankurse', text: tk('korankurse'), dazu: tk('bKorankurse') },
    { ziel: '/kontakt', text: tk('kontakt'), dazu: tk('bKontakt') },
    { ziel: '/suche', text: ts('titel') },
    { ziel: '/alle-seiten', text: ta('titel'), dazu: ta('untertitel') },
  ] as const;
  return (
    <Seitenrahmen bereich="keiner" seite="nicht-gefunden" sprachZiel="/" pfad={[{ label: t('nichtGefunden.titel') }]}>
      <LichtNachholen />
      <Zustandsbuehne kennung={t('nichtGefunden.kennung')} titel={t('nichtGefunden.titel')} text={t('nichtGefunden.text')} luecke>
        <Link href="/" className={knopfBuehne}>
          {t('aktion.startseite')}
        </Link>
      </Zustandsbuehne>
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt-klein pb-abschnitt md:px-8">
        <Register>
          {wege.map((w) => (
            <Registerzeile
              key={w.ziel}
              href={pfadFuer(w.ziel, sprache)}
              titel={w.text}
              stufe={2}
              text={'dazu' in w ? w.dazu : undefined}
              gross
            />
          ))}
        </Register>
      </div>
    </Seitenrahmen>
  );
}
