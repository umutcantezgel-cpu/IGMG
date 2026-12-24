import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { DetailKopf } from '@/components/website/DetailKopf';
import { Bauprojekt, StatusPille } from '@/components/website/projekte/Bauprojekt';
import { Mauerkopf } from '@/components/website/projekte/Mauerkopf';
import { Meilensteine } from '@/components/website/projekte/Meilensteine';
import { Unterstuetzen } from '@/components/website/projekte/Unterstuetzen';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.projekte');
  return metadatenFuer({ pfad: '/projekte', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Projekte (ADR 0055), erzählt in vier Schritten: das Ergebnis im Kopf – die Ziegelwand mit dem Jahr randlos, darunter
 * „{Name} ist eröffnet“ mit gefülltem Achtstern samt Haken (PR-4) –, das Vorhaben in einem Satz, die Meilensteine als goldene Linie auf tiefer Glasur, der Aufruf auf Gold. Redaktionelle Inhalte kommen aus dem Seiteninhalt
 * „projekte“, feste Überschriften und Schaltflächen aus messages/bereiche/projekte.json. Keine Formulare, keine Anfragen an
 * Dritte (K-14). Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Ein Name, der noch
 * Platzhalter ist, bleibt aus dem Titel; ohne Meilensteine entfällt deren Abschnitt.
 */
export default async function ProjekteSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('projekte');
  const inhalt = await ladeSeiteninhalt('projekte');
  const name = textMitSprache(inhalt.projekt.name, sprache, { platzhalter: true }).text;
  const eroeffnet = inhalt.projekt.status === 'fertiggestellt' && name !== '';
  const jahr = inhalt.projekt.fertigstellung;
  const kennung = (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-18 font-bold">
      {t('kopf.eyebrow')}
      {/* Mauer, Haken und Titel sagen es schon: „Fertiggestellt“ nur zum Vorlesen */}
      {eroeffnet ? (
        <span className="sr-only">
          <StatusPille status={inhalt.projekt.status} text={t(`status.${inhalt.projekt.status}`)} />
        </span>
      ) : null}
    </p>
  );
  const unterzeile = 'max-w-text text-20 leading-einleitung text-pretty text-tinte-2 md:text-24 md:leading-snug';
  return (
    <Seitenrahmen bereich="moschee" seite="projekte" sprachZiel="/projekte" pfad={[{ label: t('kopf.eyebrow') }]}>
      {eroeffnet && jahr !== null ? (
        <Mauerkopf
          jahr={String(jahr)}
          jahrText={`${t('bezeichnungen.fertigstellung')}: ${jahr}`}
          kennung={kennung}
          titel={t('kopf.titelFertig', { name })}
          kinder={<p className={unterzeile}>{t('kopf.titel')}</p>}
        />
      ) : (
        <DetailKopf
          // Bildfläche, bis die Gemeinde ein Foto hinterlegt; feste Kennung, damit jede Sprache dieselbe Fliese zeigt
          bild={
            <Bildplatzhalter
              beschriftung={name ? t('3d.text', { name }) : t('kopf.eyebrow')}
              kennung="Foto: Neue Fatih-Moschee"
              className="size-full"
            />
          }
          kennung={kennung}
          titel={eroeffnet ? t('kopf.titelFertig', { name }) : t('kopf.titel')}
          kinder={<p className={unterzeile}>{eroeffnet ? t('kopf.titel') : t('kopf.untertitel')}</p>}
        />
      )}
      <Bauprojekt inhalt={inhalt} sprache={sprache} statusImKopf={eroeffnet} jahrImKopf={eroeffnet} />
      <Meilensteine inhalt={inhalt} sprache={sprache} />
      <Unterstuetzen inhalt={inhalt} sprache={sprache} />
    </Seitenrahmen>
  );
}
