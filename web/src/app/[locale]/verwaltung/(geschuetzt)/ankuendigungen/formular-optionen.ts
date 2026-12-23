import 'server-only';
import { getTranslations } from 'next-intl/server';
import type { BlockWoerter } from '@/components/verwaltung/formularstand/AnkuendigungVorschau';
import { BLICKSPRACHEN } from '@/components/verwaltung/formularstand/blicksprachen';
import { organisationsFilter, type Angemeldet } from '@/lib/rechte/pruefe';

const ORGANISATIONEN = ['at', 'kt', 'gt', 'kgt'] as const;

/**
 * Auswahl der Organisation im Formular (K-06): je Rolle nur die erlaubten Organisationen. „Allgemein“ gibt es nur mit
 * uneingeschränktem Recht; eine Organisationsredaktion muss eine eigene Organisation wählen. Dazu die Wörter des Blocks auf der
 * Website in allen drei Sprachen: Die Vorschau zeigt sie so, wie Besuchende sie lesen.
 */
export async function formularOptionen(a: Angemeldet) {
  const [tk, t] = await Promise.all([getTranslations('karten'), getTranslations('verwaltung.ankuendigungen')]);
  const filter = organisationsFilter(a.rollen, 'ankuendigung.bearbeiten');
  const orgs = ORGANISATIONEN.filter((o) => filter === null || filter.includes(o));
  const woerter = Object.fromEntries(
    await Promise.all(
      BLICKSPRACHEN.map(async (locale) => {
        const tn = await getTranslations({ locale, namespace: 'nachrichten.ankuendigungen' });
        return [locale, { titel: tn('titel'), kategorie: tn('kategorie'), wichtig: tn('wichtig'), mehrErfahren: tn('mehrErfahren') }];
      }),
    ),
  ) as BlockWoerter;
  return {
    woerter,
    organisationen: [
      ...(filter === null ? [{ wert: '', label: t('allgemein') }] : []),
      ...orgs.map((o) => ({ wert: o, label: `${tk(`orgName_${o}`)} (${o.toUpperCase()})` })),
    ],
  };
}
