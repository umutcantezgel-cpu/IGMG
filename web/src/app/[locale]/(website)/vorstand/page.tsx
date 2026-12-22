import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { PersonCard } from '@/components/website/PersonCard';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Amtszeiten } from '@/components/website/vorstand/Amtszeiten';
import { amtszeitenLinie, streckeAuf } from '@/components/website/vorstand/amtszeiten';
import { Amtszeitenring } from '@/components/website/vorstand/Amtszeitenring';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.vorstand');
  return metadatenFuer({ pfad: '/vorstand', titel: t('titel'), beschreibung: t('beschreibung') });
}

/** Zeitraum wie im Design: „1975–1979“; die laufende Amtszeit endet mit „Heute“ („2025 – Heute“). */
function zeitraum(v: { von: string; bis: string; aktuell: boolean }, heute: string): string {
  if (v.bis) return `${v.von}–${v.bis}`;
  return v.aktuell ? `${v.von} – ${heute}` : v.von;
}

/** Leerzustand (REFERENZ §2): ein Satz, nächster Schritt als Knopf (nur wenn der Schlüssel steht). */
function Leerzustand({ text, schritt }: { text: string; schritt: string | null }) {
  return (
    <div className="flex flex-col items-start gap-6 border-t-2 border-current pt-8">
      <p className="max-w-text text-24 leading-snug font-medium text-pretty">{text}</p>
      {schritt ? (
        <Link
          href="/kontakt"
          className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
        >
          <span>{schritt}</span>
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      ) : null}
    </div>
  );
}

/**
 * Vorstand (ADR 0055, Muster 7): Im Kopf der Ring der Amtszeiten, gerechnet aus den Zeiträumen der Vorsitzenden. Dann die
 * heutigen Ämter als große Zeilen auf Gold, danach die Vorsitzenden als Register auf einer gemeinsamen Zeitachse – die
 * Balken wandern Zeile für Zeile bis „Heute“ – und der Dank als Koralle-Fläche. Personen und Jahre kommen aus dem
 * Seiteninhalt (G-04), „heute“ aus dem stündlich erneuerten Datum (`heuteBerlin`). Namen, die noch Platzhalter „[…]“ sind,
 * erscheinen nicht: Das Amt steht dann in der Hauptzeile (`PersonCard`).
 */
export default async function VorstandSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('vorstand');
  const tp = await getTranslations('kopf');
  const [inhalt, heute] = await Promise.all([ladeSeiteninhalt('vorstand'), heuteBerlin()]);
  // Nächster Schritt im Leerzustand erscheint, sobald vorstand.leerSchritt in den Sprachdateien steht (Bedarf)
  const leerSchritt = t.has('leerSchritt') ? t('leerSchritt') : null;
  // „Führung seit …“ nur mit bestätigtem Jahr (Platzhalter „[Jahr]“ erscheinen öffentlich nicht)
  const fuehrungSeit = angabe(inhalt.fuehrungSeit);
  const linie = amtszeitenLinie(inhalt.vorsitzende, heute.jahr);
  return (
    <Seitenrahmen bereich="moschee" seite="vorstand" sprachZiel="/vorstand" pfad={[{ label: tp('vorstand') }]}>
      <PageHeader
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        bild={linie ? <Amtszeitenring liste={inhalt.vorsitzende} heuteJahr={heute.jahr} heute={t('heute')} /> : undefined}
      />

      <section aria-labelledby="vorstand-aktuell" className="bg-gold text-tinte">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-14 md:px-8">
          <div className="flex flex-col gap-4">
            {t.has('aktuellKennung') ? <p className="text-20 font-bold">{t('aktuellKennung')}</p> : null}
            <h2 id="vorstand-aktuell" className="text-display-1 font-bold text-balance">
              {t('aktuellTitel')}
            </h2>
            <p className="max-w-einleitung text-20 leading-einleitung text-pretty">{t('aktuellText')}</p>
          </div>
          {inhalt.vorstand.length > 0 ? (
            <ul className="flex flex-col border-b-2 border-current">
              {inhalt.vorstand.map((m, i) => (
                <li key={i}>
                  <PersonCard
                    variante="board"
                    sprache={sprache}
                    person={{
                      name: m.name,
                      funktion: m.funktion,
                      seit: m.seit || undefined,
                      liste: m.aufgaben,
                      email: m.email || undefined,
                      telefon: m.telefon,
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Leerzustand text={t('leer')} schritt={leerSchritt} />
          )}
        </div>
      </section>

      <section aria-labelledby="vorstand-vorsitz" className="bg-papier">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-12 px-4 py-abschnitt md:gap-16 md:px-8">
          <div className="flex flex-col gap-3">
            {fuehrungSeit ? <p className="text-20 font-bold text-kobalt">{t('fuehrungSeit', { jahr: fuehrungSeit })}</p> : null}
            <Abschnittskopf id="vorstand-vorsitz" titel={t('vorsitzTitel')} text={t('vorsitzUntertitel')} />
          </div>
          {/* Achse vom ersten Amtsbeginn bis heute (AUFTRAG 4, statisch); jede Zeile darunter trägt ihren Balken darauf */}
          <Amtszeiten liste={inhalt.vorsitzende} heuteJahr={heute.jahr} heute={t('heute')} />
          {inhalt.vorsitzende.length > 0 ? (
            <ol className="flex flex-col">
              {inhalt.vorsitzende.map((v, i) => (
                <li key={i}>
                  <PersonCard
                    variante="leader"
                    sprache={sprache}
                    person={{
                      name: v.name,
                      rolle: v.aktuell ? t('rolleAktuell') : t('rolleEhemalig'),
                      zeitraum: zeitraum(v, t('heute')),
                      aktuell: v.aktuell,
                      strecke: streckeAuf(linie, v),
                      liste: v.erfolge,
                    }}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <Leerzustand text={t('leer')} schritt={leerSchritt} />
          )}
        </div>
      </section>

      <section aria-labelledby="vorstand-dank" className="relative isolate overflow-clip bg-koralle text-weiss">
        <Gitter art="zwoelf" groesse={260} winkel={60} className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40" />
        <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-6 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h2 id="vorstand-dank" className="text-display-1 font-bold text-balance">
            {t('dankTitel')}
          </h2>
          <div className="flex flex-col items-start gap-6">
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('dankText')}</p>
            <Link
              href="/kontakt"
              aria-label={`${t('dankLink')}: ${t('dankTitel')}`}
              className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-weiss px-7 text-20 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte"
            >
              {t('dankLink')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
      </section>
    </Seitenrahmen>
  );
}
