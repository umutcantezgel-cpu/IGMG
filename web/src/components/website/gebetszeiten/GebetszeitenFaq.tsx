import { getLocale, getTranslations } from 'next-intl/server';
import { FaqAnsicht, Frage } from '@/components/website/bloecke/TextBloecke';
import type { Locale } from '@/i18n/routing';
import { ZeitmeisterBeiTipp } from './ZeitmeisterBeiTipp';

/** Fragen der Gebetszeiten-Seite in fester Reihenfolge (Texte: `gebetszeitenFaq.<schluessel>.frage|antwort`). */
export const GEBETSZEITEN_FAQ = ['quelle', 'vorlaeufig', 'offiziell', 'anzeige'] as const;

/**
 * Fragen und Antworten in der Sprache der Seite (ADR 0048) – für die sichtbare Liste und für strukturierte Daten
 * (FAQPage, P8). Die erste Frage ist „Woher stammen die Gebetszeiten?“.
 */
export async function gebetszeitenFaq(sprache?: Locale): Promise<{ titel: string; eintraege: { frage: string; antwort: string }[] }> {
  const t = await getTranslations({ locale: sprache ?? ((await getLocale()) as Locale), namespace: 'gebetszeitenFaq' });
  return { titel: t('titel'), eintraege: GEBETSZEITEN_FAQ.map((s) => ({ frage: t(`${s}.frage`), antwort: t(`${s}.antwort`) })) };
}

/** Sichtbare Fragen unter der Seite: Baustein „Fragen und Antworten“ (native Aufklapper, ohne JavaScript). */
export async function GebetszeitenFaq() {
  const sprache = (await getLocale()) as Locale;
  const [faq, t] = await Promise.all([gebetszeitenFaq(sprache), getTranslations('gebetszeitenFaq.uhr')]);
  // Texte stehen schon in der Seitensprache; als Deutsch und als Seitensprache eingetragen, damit kein Rückfall-Hinweis entsteht
  const text = (wert: string) => ({ de: wert, [sprache]: wert });
  return (
    // Gedruckt wird nur die Monatstabelle: Zugeklappte Fragen helfen auf Papier niemandem
    <div className="print:hidden">
      <FaqAnsicht
        zweispaltig
        // Nur sichtbar, nicht in den strukturierten Daten: Die Antwort hängt vom Gerät ab
        zuerst={
          <Frage frage={t('frage')}>
            <div className="flex max-w-text flex-col gap-6 pb-7">
              <p className="text-20">{t('antwort')}</p>
              <ZeitmeisterBeiTipp
                sprache={sprache}
                texte={{
                  laeuft: t('laeuft'),
                  richtig: t('richtig'),
                  nach: t.raw('nach') as string,
                  vor: t.raw('vor') as string,
                  folge: t('folge'),
                  ohne: t('ohne'),
                  genau: t('genau'),
                }}
              />
            </div>
          </Frage>
        }
        sprache={sprache}
        b={{
          typ: 'faq',
          id: 'gebetszeiten-faq',
          titel: text(faq.titel),
          eintraege: faq.eintraege.map((e) => ({ frage: text(e.frage), antwort: text(e.antwort) })),
        }}
      />
    </div>
  );
}
