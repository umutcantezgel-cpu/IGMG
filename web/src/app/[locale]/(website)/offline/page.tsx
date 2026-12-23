import '@/app/gestaltung/offline.css';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { ErneutLadenKnopf } from '@/components/website/fehler/ErneutLadenKnopf';
import { OfflineNische } from '@/components/website/fehler/OfflineNische';
import { Kandil } from '@/components/website/kalender/Kandil';
import { leisteDaten } from '@/components/website/leiste/leiste-daten';
import { Ding } from '@/components/website/ornament/Dinge';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

/** Offline-Seite (K-15). Eine Suchmaschine soll sie nicht aufnehmen, die Adressen und hreflang setzt metadatenFuer. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('fehlerseiten');
  const meta = await metadatenFuer({ pfad: '/offline', titel: t('offline.titel'), beschreibung: t('offline.text') });
  return { ...meta, robots: { index: false, follow: true } };
}

/**
 * Offline-Seite (Welle 20, „Die Moschee in der Tasche“): eine Nische mit Lampe, darin das nächste Gebet, darunter die Zeiten bis
 * morgen und was sonst auf dem Gerät liegt. `public/sw.js` hält sie vor und zeigt sie unter der Adresse, die jemand öffnen
 * wollte. Keine Gebetszeitenleiste: Die Zeiten stehen in der Nische.
 */
export default async function OfflineSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tg, tk, tq, { tage, referenz, texte }] = await Promise.all([
    getTranslations('fehlerseiten'),
    getTranslations('gebetszeiten'),
    getTranslations('kopf'),
    getTranslations('quranSeite'),
    leisteDaten(),
  ]);
  return (
    <Seitenrahmen bereich="keiner" seite="offline" sprachZiel="/offline" leiste={null} pfad={[{ label: t('offline.titel') }]}>
      <OfflineNische
        tage={tage}
        referenz={referenz}
        pfadSure={pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__s__' } }, sprache)}
        kopf={<h1 className="text-display-1 leading-none font-bold text-pretty">{t('offline.h2')}</h1>}
        knopf={<ErneutLadenKnopf text={t('aktion.erneut')} />}
        lampe={<Kandil kennung="offline" lochung={{ zacken: 8, rund: 13, umriss: 'ei' }} className="offline-lampe" />}
        buch={<Ding name="buch" />}
        wege={[
          { pfad: pfadFuer('/gebetszeiten', sprache), titel: tk('gebetszeiten'), text: tk('bGebetszeiten'), bild: <Ding name="uhr" /> },
          { pfad: pfadFuer('/tesbih', sprache), titel: tk('tesbih'), text: tk('bTesbih'), bild: <Ding name="gebetskette" /> },
          { pfad: pfadFuer('/kalender', sprache), titel: tk('kalender'), text: tk('bKalender'), bild: <Ding name="kalender" /> },
        ]}
        texte={{
          leiste: { ...texte, hinweis: texte.hinweis ? tg('berechnetVorlaeufig') : null },
          heute: tg('tabHeute'),
          morgen: tg('tageswahl.morgen'),
          zeiten: t('offline.zeiten'),
          bis: t('offline.bis', { datum: '{datum}' }),
          auch: t('offline.auch'),
          dabei: t('offline.text'),
          zurueck: t('offline.zurueck'),
          da: t('offline.da'),
          weiterlesen: tq('uebersicht.weiterlesenTitel'),
          stelle: tq.raw('uebersicht.weiterlesenStelle') as string,
          gespeichert: t('offline.gespeichert'),
        }}
      />
    </Seitenrahmen>
  );
}
