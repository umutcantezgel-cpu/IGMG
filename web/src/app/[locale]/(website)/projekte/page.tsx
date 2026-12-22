import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Achtstern } from '@/components/website/Icons';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { DetailKopf } from '@/components/website/nachrichten/DetailKopf';
import { Bauprojekt, StatusPille } from '@/components/website/projekte/Bauprojekt';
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
 * Projekte (ADR 0055), erzählt in vier Schritten: das Ergebnis im Kopf – die Fliese (später das Foto der Moschee) randlos,
 * darauf „{Name} ist eröffnet“ mit gefülltem Achtstern samt Haken (PR-4) –, das Vorhaben in einem Satz mit dem Jahr, die
 * Meilensteine als goldene Linie auf tiefer Glasur, der Aufruf auf Gold. Redaktionelle Inhalte kommen aus dem Seiteninhalt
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
  return (
    <Seitenrahmen bereich="moschee" seite="projekte" sprachZiel="/projekte" pfad={[{ label: t('kopf.eyebrow') }]}>
      <DetailKopf
        // Bildfläche, bis die Gemeinde ein Foto hinterlegt; feste Kennung, damit jede Sprache dieselbe Fliese zeigt
        bild={
          <Bildplatzhalter
            beschriftung={name ? t('3d.text', { name }) : t('kopf.eyebrow')}
            kennung="Foto: Neue Fatih-Moschee"
            className="size-full"
          />
        }
        kennung={
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-18 font-bold">
            {t('kopf.eyebrow')}
            {eroeffnet ? <StatusPille status={inhalt.projekt.status} text={t(`status.${inhalt.projekt.status}`)} /> : null}
          </p>
        }
        titel={eroeffnet ? t('kopf.titelFertig', { name }) : t('kopf.titel')}
        titelZeichen={
          eroeffnet ? (
            <span
              aria-hidden
              className="relative mt-1 inline-flex size-10 shrink-0 items-center justify-center text-gruen-700 md:mt-2 md:size-18"
            >
              <Achtstern viewBox="3.5 3.5 17 17" className="absolute inset-0 size-full" />
              <Check className="relative size-5 text-weiss md:size-9" strokeWidth={3} />
            </span>
          ) : undefined
        }
        kinder={
          <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2 md:text-24 md:leading-snug">
            {eroeffnet ? t('kopf.titel') : t('kopf.untertitel')}
          </p>
        }
      />
      <Bauprojekt inhalt={inhalt} sprache={sprache} statusImKopf={eroeffnet} />
      <Meilensteine inhalt={inhalt} sprache={sprache} />
      <Unterstuetzen inhalt={inhalt} sprache={sprache} />
    </Seitenrahmen>
  );
}
