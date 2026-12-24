import '@/app/gestaltung/vorstand.css';
import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { PersonCard } from '@/components/website/PersonCard';
import { brauchtRueckfall } from '@/components/website/projekte/hilfen';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Amtszeiten } from '@/components/website/vorstand/Amtszeiten';
import { amtszeitenLinie, inReihenfolge, streckeAuf } from '@/components/website/vorstand/amtszeiten';
import { achse, Jahresrad } from '@/components/website/vorstand/Jahresrad';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { stern } from '@/lib/ornament/stern';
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

/** Glasur der Kissen in der Reihenfolge der Ämter; der Vorsitz auf Koralle */
const KISSEN = ['bg-koralle', 'bg-zypresse', 'bg-salbei', 'bg-gruen-800', 'bg-gruen-800', 'bg-salbei', 'bg-zypresse'];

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
 * Vorstand (ADR 0055, Muster 7): Die heutigen Ämter sitzen im Rund wie im Diwan (Sedir entlang der Wände, der Ehrenplatz dem Eingang gegenüber), in der Mitte der Teppich
 * mit der Überschrift. Die Vorsitzenden seit der Gründung stehen als Stammtafel auf einer Rolle: ab 64rem neben dem Jahresrad,
 * das beim Lesen mitgeht (eine Zeile je Amtszeit, Jahre links, Stichworte laufend), darunter Medaillon an Medaillon, so groß wie ihre Amtszeit. Personen und Jahre kommen aus dem Seiteninhalt (G-04), „heute“ aus dem stündlich erneuerten Datum
 * (`heuteBerlin`). Namen, die noch Platzhalter „[…]“ sind, erscheinen nicht: Das Amt steht dann in der Hauptzeile (`PersonCard`).
 */
export default async function VorstandSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, tp, tb] = await Promise.all([getTranslations('vorstand'), getTranslations('kopf'), getTranslations('bloecke')]);
  const [inhalt, heute] = await Promise.all([ladeSeiteninhalt('vorstand'), heuteBerlin()]);
  // Nächster Schritt im Leerzustand erscheint, sobald vorstand.leerSchritt in den Sprachdateien steht (Bedarf)
  const leerSchritt = t.has('leerSchritt') ? t('leerSchritt') : null;
  // „Führung seit …“ nur mit bestätigtem Jahr (Platzhalter „[Jahr]“ erscheinen öffentlich nicht)
  const fuehrungSeit = angabe(inhalt.fuehrungSeit);
  // Solange keine Namen gepflegt sind, verspricht die Seite auch keine Menschen, sondern Zuständigkeiten und Adressen
  const mitNamen = inhalt.vorstand.some((m) => angabe(m.name));
  // „Nur auf Deutsch“ einmal je Seite, am ersten Abschnitt, den es betrifft
  const heutigeDeutsch = brauchtRueckfall(
    sprache,
    inhalt.vorstand.flatMap((m) => [m.funktion, ...m.aufgaben]),
  );
  const chronikDeutsch =
    !heutigeDeutsch &&
    brauchtRueckfall(
      sprache,
      inhalt.vorsitzende.flatMap((v) => v.erfolge),
    );
  const linie = amtszeitenLinie(inhalt.vorsitzende, heute.jahr);
  const rad = linie && inReihenfolge(linie, inhalt.vorsitzende) ? linie : null;
  return (
    <Seitenrahmen bereich="moschee" seite="vorstand" sprachZiel="/vorstand" pfad={[{ label: tp('vorstand') }]}>
      <PageHeader
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={mitNamen ? t('untertitel') : t('untertitelOhneNamen')}
        seite="vorstand"
        kante="var(--diwanwand)"
      />

      <section aria-labelledby="vorstand-aktuell" className="diwan-raum text-tinte">
        <div className="diwan haus-wisch-rahmen mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
          <div className="diwan-teppich">
            <span aria-hidden className="diwan-borte">
              <Gitter art="acht" groesse={56} winkel={67.5} strich={2.5} className="absolute inset-0 size-full text-gold" />
            </span>
            <div className="diwan-feld">
              {t.has('aktuellKennung') ? <p className="text-18 font-bold text-weiss">{t('aktuellKennung')}</p> : null}
              <h2 id="vorstand-aktuell" className="text-display-2 font-bold text-balance">
                {t('aktuellTitel')}
              </h2>
              {mitNamen ? <p className="text-18 leading-einleitung text-pretty md:text-20">{t('aktuellText')}</p> : null}
              {heutigeDeutsch ? <p className="text-16">{tb('nurDeutsch')}</p> : null}
              <svg aria-hidden="true" viewBox="-100 -100 200 200" className="diwan-stern">
                <path d={stern(12, 96, 74)} className="fill-gold" />
                <path d={stern(12, 80, 60)} className="fill-gruen-950" />
                <path d={stern(12, 52, 34)} className="fill-papier" />
                <path d={stern(12, 24, 16)} className="fill-koralle" />
              </svg>
            </div>
          </div>
          {inhalt.vorstand.length > 0 ? (
            <ul className="diwan-sitze haus-wisch [--karte:84vw] max-md:pb-6">
              {inhalt.vorstand.map((m, i) => (
                <li key={i} data-platz={i < 2 ? 'oben' : i % 2 ? 'rechts' : 'links'} className={KISSEN[i % KISSEN.length]}>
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
          <span aria-hidden className="wisch-schnur -mt-4" />
        </div>
      </section>

      <section aria-labelledby="vorstand-vorsitz" className="silsile relative isolate overflow-clip bg-salbei pt-abschnitt">
        <Gitter art="acht" groesse={170} winkel={67.5} strich={1} className="absolute inset-0 -z-10 size-full text-minze opacity-25" />
        <span aria-hidden className="silsile-stab" />
        <div data-taglicht="papier" className="silsile-rolle">
          <div className="mx-auto flex max-w-seitenkopf flex-col gap-10 lg:gap-4">
            <div className="flex flex-col items-center gap-3 text-center lg:gap-2">
              {fuehrungSeit ? <p className="text-20 font-bold text-gruen-700">{t('fuehrungSeit', { jahr: fuehrungSeit })}</p> : null}
              <h2 id="vorstand-vorsitz" className="scroll-mt-24 text-display-1 font-bold text-balance">
                {t('vorsitzTitel')}
              </h2>
              <p className="text-20 text-tinte-2 md:text-24">{t('vorsitzUntertitel')}</p>
              {chronikDeutsch ? <p className="text-16 text-tinte-2">{tb('nurDeutsch')}</p> : null}
            </div>
            {/* Achse vom ersten Amtsbeginn bis heute (AUFTRAG 4, statisch); ab 64rem übernimmt das Jahresrad */}
            <div className={rad ? 'lg:hidden' : undefined}>
              <Amtszeiten liste={inhalt.vorsitzende} heuteJahr={heute.jahr} heute={t('heute')} />
            </div>
            {linie ? (
              <p className="text-center text-18 text-pretty text-tinte-2">
                <span className="lg:hidden">{t('tafelText')}</span>
                {rad ? <span className="max-lg:hidden">{t('radText')}</span> : null}
              </p>
            ) : null}
          </div>
          {inhalt.vorsitzende.length > 0 ? (
            <div className="amtsfolge" style={{ '--amter': inhalt.vorsitzende.map((_, i) => `--amt-${i}`).join(', ') } as CSSProperties}>
              {rad ? <Jahresrad linie={rad} zeitraeume={inhalt.vorsitzende.map((v) => zeitraum(v, t('heute')))} /> : <span />}
              <ol className="silsile-kette amtsliste">
                {inhalt.vorsitzende.map((v, i) => (
                  <li key={i} style={achse(i)}>
                    <PersonCard
                      variante="leader"
                      sprache={sprache}
                      person={{
                        name: v.name,
                        rolle: v.aktuell ? t('rolleAktuell') : t('rolleEhemalig'),
                        zeitraum: zeitraum(v, t('heute')),
                        aktuell: v.aktuell,
                        jahre: linie ? Math.round((streckeAuf(linie, v)?.laenge ?? 0) * (linie.ende - linie.start)) : null,
                        liste: v.erfolge,
                      }}
                    />
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <Leerzustand text={t('leer')} schritt={leerSchritt} />
          )}
        </div>
        {/* Der Rest der Rolle ist noch nicht beschrieben */}
        <span aria-hidden className="silsile-wulst" />
      </section>

      <section aria-labelledby="vorstand-dank" className="relative isolate overflow-clip bg-zypresse text-weiss">
        <Gitter art="acht" groesse={151} winkel={67.5} className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40" />
        <div className="mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-6 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h2 id="vorstand-dank" className="text-display-1 font-bold text-balance">
            {t('dankTitel')}
          </h2>
          <div className="flex flex-col items-start gap-6">
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('dankText')}</p>
            <Link
              href="/kontakt"
              aria-label={`${t('dankLink')}: ${t('dankTitel')}`}
              className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte max-md:w-full max-md:justify-center"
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
