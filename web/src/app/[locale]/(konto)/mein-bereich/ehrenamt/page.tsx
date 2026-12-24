import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Dienstwand } from '@/components/mein-bereich/ehrenamt/Dienstwand';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { ladeDienstwand } from '@/server/queries/mein-bereich/ehrenamt';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  if (!(await funktionAn('ehrenamt'))) notFound();
  const t = await getTranslations('ehrenamt');
  return { title: t('titel') };
}

/** Mithelfen (Ehrenamt, Welle 25): die Dienstwand der nächsten fünf Wochen. Nicht für Kinderkonten; Schalter aus heißt 404. */
export default async function EhrenamtSeite() {
  await connection();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache);
  if (k.istKind || !(await funktionAn('ehrenamt'))) notFound();
  const jetzt = new Date();
  const [t, dienste] = await Promise.all([getTranslations('ehrenamt'), ladeDienstwand(k.benutzerId, jetzt)]);
  return (
    <MeinBereichRahmen konto={k} aktuell="ehrenamt" titel={t('titel')} sprachZiel="/mein-bereich/ehrenamt">
      <Dienstwand dienste={dienste} jetzt={jetzt} sprache={sprache} />
    </MeinBereichRahmen>
  );
}
