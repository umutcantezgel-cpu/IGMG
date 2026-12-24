import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Dienstwand } from '@/components/mein-bereich/ehrenamt/Dienstwand';
import { Tafeln } from '@/components/mein-bereich/ehrenamt/Tafel';
import { FachOeffner } from '@/components/mein-bereich/FachOeffner';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { ladeDienstwand, ladeTafelnFuer } from '@/server/queries/mein-bereich/ehrenamt';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  if (!(await funktionAn('ehrenamt'))) notFound();
  const t = await getTranslations('ehrenamt');
  return { title: t('titel') };
}

/**
 * Mithelfen (Ehrenamt): zuerst die gemeinsamen Tafeln (Welle 30), darunter die Dienstwand der nächsten fünf Wochen (Welle 25). Nicht
 * für Kinderkonten; Schalter aus heißt 404.
 */
export default async function EhrenamtSeite() {
  await connection();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache);
  if (k.istKind || !(await funktionAn('ehrenamt'))) notFound();
  const jetzt = new Date();
  const [t, tafeln, dienste] = await Promise.all([
    getTranslations('ehrenamt'),
    ladeTafelnFuer(k.benutzerId, jetzt),
    ladeDienstwand(k.benutzerId, jetzt),
  ]);
  return (
    <MeinBereichRahmen konto={k} aktuell="ehrenamt" titel={t('titel')} sprachZiel="/mein-bereich/ehrenamt">
      {/* „Was ansteht“ führt auch zu Diensten und Tafeln, die noch zugeklappt sind */}
      <FachOeffner />
      <Tafeln tafeln={tafeln} jetzt={jetzt} sprache={sprache} />
      {/* „Zurzeit fehlt niemand“ stimmt nicht, solange oben ein Tisch zu decken ist */}
      {dienste.length || tafeln.every((x) => x.faelltAus) ? <Dienstwand dienste={dienste} jetzt={jetzt} sprache={sprache} /> : null}
    </MeinBereichRahmen>
  );
}
