import { Info } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

/** Kennzahl als Zeile: Begriff und Wert. */
function Kennzahl({ begriff, wert }: { begriff: string; wert: string }) {
  return (
    <div className="grid gap-x-6 gap-y-0.5 border-t-2 border-tinte py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-baseline">
      <dt className="text-18 text-tinte-2">{begriff}</dt>
      <dd className="m-0 text-20 font-bold wrap-break-word">{wert}</dd>
    </div>
  );
}

const TIPPS = ['tipp_kompass', 'tipp_deklination', 'tipp_imam', 'tipp_apps'] as const;

/**
 * „Qibla Information“ als Zeilen (Server-Komponente, ohne Interaktion). Der Winkel ist fest berechnet und
 * kommt bereits in der Sprache der Seite formatiert herein; Kaaba-Koordinaten sind feste Angaben aus dem Design.
 */
export async function QiblaInformation({ winkelGenau }: { winkelGenau: string }) {
  const t = await getTranslations('gebetszeitenQibla');
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h3 className="text-24 leading-tight">{t('information_titel')}</h3>
        <p className="text-18 leading-einleitung text-tinte-2">{t('information_untertitel')}</p>
      </div>
      <dl className="border-b-2 border-tinte">
        <Kennzahl begriff={t('genauer_winkel')} wert={t('genauer_winkel_wert', { winkel: winkelGenau })} />
        {/* Die Entfernung zur Kaaba entfällt, bis ein belegter Wert vorliegt (MENSCHEN.md); nicht selbst rechnen. */}
        <Kennzahl begriff={t('kaaba_koordinaten')} wert={t('kaaba_koordinaten_wert')} />
        <Kennzahl begriff={t('berechnungsmethode')} wert={t('berechnungsmethode_wert')} />
      </dl>
      <div className="flex flex-col gap-2 pt-3">
        <h4 className="flex items-center gap-2 font-text text-20 font-bold tracking-normal">
          <Info aria-hidden className="size-5 shrink-0" />
          {t('tipps_titel')}
        </h4>
        <ul className="flex list-disc flex-col gap-1.5 pl-5.5 text-18">
          {TIPPS.map((schluessel) => (
            <li key={schluessel}>{t(schluessel)}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
