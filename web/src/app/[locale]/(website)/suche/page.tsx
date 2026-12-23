import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HadithTrefferliste } from '@/components/website/hadith/HadithTrefferliste';
import { baueMenues } from '@/components/website/navigation';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Direktziele } from '@/components/website/suche/Direktziele';
import { SucheFormular, SucheHinweis } from '@/components/website/suche/SucheFormular';
import { SucheLeer } from '@/components/website/suche/SucheLeer';
import { TitelTrefferliste } from '@/components/website/suche/TitelTrefferliste';
import { Trefferliste } from '@/components/website/suche/Trefferliste';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { entscheide, funktionAn } from '@/lib/funktionen';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { direktZiele } from '@/lib/suche/direkt';
import { TITEL_ARTEN } from '@/lib/suche/titelindex';
import { surenFuer } from '@/lib/quran/surennamen';
import { ladeQuranStand } from '@/server/queries/quran';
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
 * Das Suchfeld ist als Befehlszeile der Seitenkopf, darunter die Sprungziele und die Treffer als Register je Bereich oder die Wege „Ich möchte …“ mit dem Register
 * aller Seiten (kein Begriff / keine Treffer). Mit Schalter `hadith_gesamt` kommen der Filter „Hadith“ (Feld `bereich`) und die Gruppe „Hadith“
 * dazu (AUFTRAG 3.3); „Hadith“ sucht nur dort. Ohne Laufzeit-Datenbank (Beispielmodus) sucht die Seite in den Titeln aus dem
 * Bau-Index und nach Hadith-Nummern und sagt das; ohne Index steht statt „Keine Treffer“ ein Hinweis (`sucheFuerSeite`). Den
 * Filter „Hadith“ gibt es nur, wenn er Ergebnisse liefern kann.
 */
export default async function SucheSeite({ searchParams }: PageProps<'/[locale]/suche'>) {
  const sprache = (await getLocale()) as Locale;
  const [sp, t, th, tk, ta, tm, tg, hadithAn] = await Promise.all([
    searchParams,
    getTranslations('suche'),
    getTranslations('hadith.suche'),
    getTranslations('kopf'),
    getTranslations('alleSeiten'),
    getTranslations('meldung'),
    getTranslations('mitglied'),
    funktionAn('hadith_gesamt'),
  ]);
  const begriff = bereinigeSuche(Array.isArray(sp.q) ? sp.q[0] : sp.q);
  const bereich = Array.isArray(sp.bereich) ? sp.bereich[0] : sp.bereich;
  // Feste Seiten wie im Kopfmenü (Schalter aus der Umgebung wie Header.tsx, öffentliche Seiten lesen keine Einstellung)
  const weg = (ziel: Ziel) => pfadFuer(ziel, sprache);
  const menues = baueMenues((k) => tk(k), weg, {
    hatim: entscheide('hatim', process.env, null),
    newsletter: entscheide('newsletter', process.env, null),
    lernApp: entscheide('lernapp', process.env, null) ? `/lern-app/${sprache === 'tr' ? 'tr' : 'de'}` : undefined,
  });
  const seiten = menues.flatMap((m) => m.punkte.map((p) => ({ titel: p.label, href: p.href })));
  const ergebnis = await sucheFuerSeite({
    begriff,
    sprache,
    hadithAn,
    nurHadith: bereich === 'hadith',
    feste: () => seiten,
  });
  const nurHadith = ergebnis.hadithFilter && bereich === 'hadith';
  const titelModus = ergebnis.modus === 'titel';
  const treffer = ergebnis.modus === 'datenbank' ? ergebnis.treffer : [];
  const titel = ergebnis.modus === 'titel' ? ergebnis.titel : [];
  const hadithTreffer = ergebnis.modus === 'ohne' ? [] : ergebnis.hadith;
  // Der Volltext kennt keine Seiten und Suren: Benennt der Begriff eine, steht sie als Platte über den Treffern
  const direkt =
    ergebnis.modus === 'datenbank' && !nurHadith
      ? direktZiele(
          begriff,
          [
            ...menues.flatMap((m) =>
              m.punkte.map((p) => ({
                schluessel: p.schluessel,
                titel: p.label,
                text: p.beschreibung,
                href: p.href,
                bereich: m.schluessel,
              })),
            ),
            {
              schluessel: 'mitglied-werden',
              titel: ta('mitglied'),
              text: tg('kennung'),
              href: weg('/mitglied-werden'),
              bereich: 'moschee',
            },
            { schluessel: 'meldung', titel: tm('titel'), text: ta('meldung'), href: weg('/meldung'), bereich: 'moschee' },
          ],
          surenFuer((await ladeQuranStand()).suren, sprache),
        )
      : [];
  const anzahl = direkt.length + treffer.length + titel.length + hadithTreffer.length;
  // Sprungziele zu den Bereichen der Trefferliste, in deren Reihenfolge (`TrefferGruppe`)
  const bereiche = [
    ...(['nachricht', 'veranstaltung', 'wissen'] as const).map((art) => ({
      art,
      name: t(`gruppen.${art}`),
      zahl: treffer.filter((z) => z.art === art).length,
    })),
    ...TITEL_ARTEN.map((art) => ({ art, name: t(`gruppen.${art}`), zahl: titel.filter((z) => z.art === art).length })),
    { art: 'hadith', name: th('gruppe'), zahl: hadithTreffer.length },
  ].filter((g) => g.zahl > 0);
  const hinweis = <SucheHinweis zusatz={ergebnis.hadithFilter ? th(titelModus ? 'hinweisNummer' : 'hinweis') : undefined} />;
  return (
    <Seitenrahmen bereich="keiner" seite="suche" sprachZiel="/suche" pfad={[{ label: t('titel') }]}>
      {/* Befehlszeile (ADR 0055, Welle 6): Das Feld ist die Überschrift – eine Goldlinie über die ganze Breite, der Begriff riesig */}
      <section className="suche-zeile relative isolate overflow-clip bg-kobalt text-weiss">
        <Gitter
          art="quadrat10"
          groesse={360}
          winkel={54}
          strich={2}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-tuerkis-hell opacity-25"
        />
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-2 px-4 pt-10 pb-12 md:px-8 md:pt-12 md:pb-14">
          <h1 className="text-30 font-bold md:text-36">{t('titel')}</h1>
          {/* Mit Begriff beginnt die Seite mit dem Ergebnis: kein Untertitel, die Treffer rücken in den ersten Bildschirm */}
          {begriff.length >= 2 ? null : <p className="max-w-text text-20 text-pretty">{t('untertitel')}</p>}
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
        </div>
      </section>
      <Direktziele ziele={direkt} />
      <div className="mx-auto max-w-(--container-inhalt) px-4 pt-10 pb-abschnitt md:px-8 md:pt-14">
        {ergebnis.modus === 'ohne' ? (
          <SucheLeer status={begriff.length >= 2} text={t('statisch.nichtVerfuegbar')} hinweis={hinweis} seiten={seiten} />
        ) : begriff.length < 2 ? (
          <SucheLeer text={t('leer')} hinweis={hinweis} seiten={seiten} />
        ) : anzahl ? (
          <section aria-labelledby="suche-ergebnisse" className="flex flex-col gap-12 md:gap-16">
            <div className="flex flex-col gap-4">
              <h2 id="suche-ergebnisse" aria-live="polite" className="text-display-2 font-bold text-balance wrap-break-word">
                {t('ergebnisse', { anzahl, begriff })}
              </h2>
              {bereiche.length > 1 ? (
                <nav aria-labelledby="suche-ergebnisse" className="flex flex-wrap gap-2.5">
                  {bereiche.map((g) => (
                    <a
                      key={g.art}
                      href={`#suche-gruppe-${g.art}`}
                      className="inline-flex min-h-12 druck items-center gap-3 rounded-pill bg-sand ps-5 pe-2 text-18 font-bold text-tinte no-underline transition duration-(--dauer-rueckmeldung) hover:bg-kobalt hover:text-weiss"
                    >
                      {g.name} <span className="grid size-9 place-items-center bg-gold text-16 text-tinte sternform">{g.zahl}</span>
                    </a>
                  ))}
                </nav>
              ) : null}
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
            seiten={seiten}
            hinweis={hinweis}
            text={titelModus ? t(nurHadith ? 'statisch.keineHadith' : 'statisch.keine', { begriff }) : t('keine', { begriff })}
          />
        )}
      </div>
    </Seitenrahmen>
  );
}
