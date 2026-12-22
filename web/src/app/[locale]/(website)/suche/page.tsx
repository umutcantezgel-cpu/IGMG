import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HadithTrefferliste } from '@/components/website/hadith/HadithTrefferliste';
import { baueMenues } from '@/components/website/navigation';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { SucheFormular, SucheHinweis } from '@/components/website/suche/SucheFormular';
import { SucheLeer } from '@/components/website/suche/SucheLeer';
import { TitelTrefferliste } from '@/components/website/suche/TitelTrefferliste';
import { Trefferliste } from '@/components/website/suche/Trefferliste';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide, funktionAn } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { bereinigeSuche, sucheFuerSeite } from '@/server/queries/suche';

// Die Suche rendert je Anfrage und blockierend, ohne Suspense: Gestreamte Treffer setzt React erst per Skript an ihren
// Platz – ohne JavaScript bliebe der Platzhalter stehen. Das GET-Formular lädt die Seite ohnehin neu; die Treffer selbst
// sind je Begriff gecacht (`suche`). `instant = false` nimmt die Seite aus der Prüfung auf eine statische Hülle aus.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('suche');
  // Trefferseiten nicht indexieren (doppelte Inhalte), Links aber folgen
  return {
    ...(await metadatenFuer({ pfad: '/suche', titel: t('titel'), beschreibung: t('untertitel') })),
    robots: { index: false, follow: true },
  };
}

/**
 * Suche (ADR 0013, D-S1; Gestaltung ADR 0055): je Anfrage gerendert, ohne JavaScript nutzbar (GET-Formular, Treffer im HTML).
 * Das Suchfeld steht riesig im Seitenkopf, darunter die Treffer als Register je Bereich oder die Wege „Ich möchte …“ (kein
 * Begriff / keine Treffer). Mit Schalter `hadith_gesamt` kommen der Filter „Hadith“ (Feld `bereich`) und die Gruppe „Hadith“
 * dazu (AUFTRAG 3.3); „Hadith“ sucht nur dort. Ohne Laufzeit-Datenbank (Beispielmodus) sucht die Seite in den Titeln aus dem
 * Bau-Index und nach Hadith-Nummern und sagt das; ohne Index steht statt „Keine Treffer“ ein Hinweis (`sucheFuerSeite`). Den
 * Filter „Hadith“ gibt es nur, wenn er Ergebnisse liefern kann.
 */
export default async function SucheSeite({ searchParams }: PageProps<'/[locale]/suche'>) {
  const sprache = (await getLocale()) as Locale;
  const [sp, t, th, tk, hadithAn] = await Promise.all([
    searchParams,
    getTranslations('suche'),
    getTranslations('hadith.suche'),
    getTranslations('kopf'),
    funktionAn('hadith_gesamt'),
  ]);
  const begriff = bereinigeSuche(Array.isArray(sp.q) ? sp.q[0] : sp.q);
  const bereich = Array.isArray(sp.bereich) ? sp.bereich[0] : sp.bereich;
  const ergebnis = await sucheFuerSeite({
    begriff,
    sprache,
    hadithAn,
    nurHadith: bereich === 'hadith',
    // Feste Seiten wie im Kopfmenü (Schalter aus der Umgebung wie Header.tsx, öffentliche Seiten lesen keine Einstellung)
    feste: () =>
      baueMenues(
        (k) => tk(k),
        (ziel) => pfadFuer(ziel, sprache),
        { hatim: entscheide('hatim', process.env, null), newsletter: entscheide('newsletter', process.env, null) },
      ).flatMap((m) => m.punkte.map((p) => ({ titel: p.label, href: p.href }))),
  });
  const nurHadith = ergebnis.hadithFilter && bereich === 'hadith';
  const titelModus = ergebnis.modus === 'titel';
  const treffer = ergebnis.modus === 'datenbank' ? ergebnis.treffer : [];
  const titel = ergebnis.modus === 'titel' ? ergebnis.titel : [];
  const hadithTreffer = ergebnis.modus === 'ohne' ? [] : ergebnis.hadith;
  const anzahl = treffer.length + titel.length + hadithTreffer.length;
  const hinweis = <SucheHinweis zusatz={ergebnis.hadithFilter ? th(titelModus ? 'hinweisNummer' : 'hinweis') : undefined} />;
  return (
    <Seitenrahmen bereich="keiner" seite="suche" sprachZiel="/suche" pfad={[{ label: t('titel') }]}>
      <PageHeader
        titel={t('titel')}
        // Mit Begriff beginnt die Seite mit dem Ergebnis: kein Untertitel, die Treffer rücken in den ersten Bildschirm
        untertitel={begriff.length >= 2 ? undefined : t('untertitel')}
        kinder={
          <SucheFormular
            begriff={begriff}
            filter={
              ergebnis.hadithFilter
                ? {
                    legende: th('filter'),
                    aktiv: nurHadith ? 'hadith' : 'alle',
                    optionen: [
                      { wert: 'alle', label: th('alle') },
                      { wert: 'hadith', label: th('hadith') },
                    ],
                  }
                : undefined
            }
          />
        }
      />
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-10 pb-abschnitt md:px-8 md:pt-14">
        {ergebnis.modus === 'ohne' ? (
          <SucheLeer status={begriff.length >= 2} text={t('statisch.nichtVerfuegbar')} hinweis={hinweis} />
        ) : begriff.length < 2 ? (
          <SucheLeer text={t('leer')} hinweis={hinweis} />
        ) : anzahl ? (
          <section aria-labelledby="suche-ergebnisse" className="flex flex-col gap-12 md:gap-16">
            <div className="flex flex-col gap-4">
              <h2 id="suche-ergebnisse" aria-live="polite" className="text-display-2 font-bold text-balance wrap-break-word">
                {t('ergebnisse', { anzahl, begriff })}
              </h2>
              {titelModus && !nurHadith ? <p className="max-w-text text-18 text-pretty text-tinte-2">{t('statisch.hinweis')}</p> : null}
            </div>
            {treffer.length ? <Trefferliste treffer={treffer} /> : null}
            {titel.length ? <TitelTrefferliste treffer={titel} /> : null}
            {hadithTreffer.length ? <HadithTrefferliste treffer={hadithTreffer} /> : null}
            {hinweis}
          </section>
        ) : (
          <SucheLeer
            status
            hinweis={hinweis}
            text={titelModus ? t(nurHadith ? 'statisch.keineHadith' : 'statisch.keine', { begriff }) : t('keine', { begriff })}
          />
        )}
      </div>
    </Seitenrahmen>
  );
}
