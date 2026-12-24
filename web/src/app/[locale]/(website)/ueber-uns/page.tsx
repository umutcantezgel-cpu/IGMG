import '@/app/gestaltung/reise.css';
import { ChevronDown } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { GemeindeJsonLd } from '@/components/website/GemeindeJsonLd';
import { Leitsatz } from '@/components/website/Leitsatz';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { textMitSprache } from '@/components/website/Text';
import { Quellenzeile } from '@/components/website/dachverband/Quellenzeile';
import { Aufruf } from '@/components/website/ueber-uns/Aufruf';
import { ersterSatz } from '@/components/website/ueber-uns/leitsatz';
import { Werte } from '@/components/website/ueber-uns/Werte';
import { stationsTitel, Zeitleiste } from '@/components/website/ueber-uns/Zeitleiste';
import { Zielwand } from '@/components/website/ueber-uns/Zielwand';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

/**
 * Stand der übernommenen Angaben (Gründungsjahr 1978, Stationen 2008 und 2011, Regionalverband Hessen): Tag der Prüfung
 * der IGMG-Berichte vom 07.04.2008 und 17.10.2011 (E-044). Die Belege stehen im Seed und auf /quellen.
 */
const QUELLEN_STAND = '2026-10-27';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.ueberUns');
  return metadatenFuer({ pfad: '/ueber-uns', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Über uns (ADR 0055, Muster 8 und 17): Der Leitsatz in der Federschrift eröffnet den „Weg der Gemeinde“, gleich darunter beginnt
 * die Arkade vom Kellerfenster zum Tor – die eine laute Geste der Seite. Sie endet in einer goldenen Fliesenwand über die ganze
 * Breite, in der „Gebet, Gemeinschaft, Einheit“ auf einem Papierfeld steht. Erst danach dieselbe Geschichte in Worten (zwei Absätze,
 * der Rest aufklappbar), dann die Werte als Säulengang und der Aufruf.
 * Redaktionelle Texte kommen aus dem Seiteninhalt „ueber-uns“, feste Überschriften und Schaltflächen aus messages. Der
 * Leitsatz ist der erste Satz aus „Gebet, Gemeinschaft, Einheit“ (`ersterSatz`); dort steht der Rest des Absatzes. Ohne
 * Stationen steht er über der Geschichte.
 * Marktstart (E-044): Unter der Geschichte ordnet ein fester Satz die Gemeinde in den Dachverband ein (Link auf /igmg),
 * die Quellenzeile nennt Herkunft und Stand der übernommenen Angaben.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Sätze mit Platzhalter entfallen,
 * Stationen und Werte ohne Titel ebenso; ein Abschnitt ohne Inhalt entfällt samt Überschrift.
 */
export default async function UeberUnsSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('ueberUns');
  const tp = await getTranslations('kopf');
  const inhalt = await ladeSeiteninhalt('ueber-uns');
  const lese = (feld: Parameters<typeof textMitSprache>[0]) => textMitSprache(feld, sprache, { platzhalter: true });
  const zeitleiste = [...inhalt.zeitleiste].sort((a, b) => a.reihenfolge - b.reihenfolge).filter((e) => stationsTitel(e, sprache).text);
  const werte = [...inhalt.werte].sort((a, b) => a.reihenfolge - b.reihenfolge).filter((w) => lese(w.titel).text);
  const geschichte = inhalt.geschichte.absaetze.map((a) => lese(a.absatz)).filter((a) => a.text);
  const absaetze = inhalt.gemeinschaft.absaetze.map((a) => lese(a.absatz)).filter((a) => a.text);
  const leitsatz = absaetze.length > 0 ? ersterSatz(absaetze[0].text) : null;
  const gemeinschaft = (leitsatz ? [{ ...absaetze[0], text: leitsatz.rest }, ...absaetze.slice(1)] : absaetze).filter((a) => a.text);
  const aufrufTitel = t('aufrufTitel');
  const satz = leitsatz ? (
    <Leitsatz lang={absaetze[0].lang} className="text-display-1! leading-[1.15]!">
      {leitsatz.satz}
    </Leitsatz>
  ) : null;
  return (
    <Seitenrahmen bereich="moschee" seite="ueber-uns" sprachZiel="/ueber-uns" pfad={[{ label: tp('ueberUns') }]}>
      <GemeindeJsonLd />
      <PageHeader seite="ueber-uns" kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      {/* Weg der Gemeinde: der Leitsatz, dann gleich die Arkade, die beim Rollen vorbeizieht */}
      {zeitleiste.length > 0 ? (
        <section aria-labelledby="ueber-reise" className="bg-papier">
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-3 px-4 py-12 md:px-8 md:py-16">
            <h2 id="ueber-reise" className="text-24 leading-tight font-bold text-gruen-800">
              {t('reiseTitel')}
            </h2>
            {satz}
          </div>
          <Zeitleiste eintraege={zeitleiste} sprache={sprache} />
        </section>
      ) : null}

      {/* Ziel des Wegs: Das Bild der letzten Station wird zur Wand, darin ein Papierfeld */}
      {gemeinschaft.length > 0 ? (
        <section aria-labelledby="ueber-gemeinschaft">
          <Zielwand station={zeitleiste.at(-1)} sprache={sprache}>
            <div className="flex flex-col gap-6">
              <h2 id="ueber-gemeinschaft" className="text-display-2 font-bold text-balance">
                {t('gemeinschaftTitel')}
              </h2>
              <div className="flex max-w-text flex-col gap-5 text-20 leading-einleitung text-pretty">
                {gemeinschaft.map((a, i) => (
                  <p key={i} lang={a.lang}>
                    {a.text}
                  </p>
                ))}
              </div>
            </div>
          </Zielwand>
        </section>
      ) : zeitleiste.length > 0 ? (
        <Zielwand station={zeitleiste.at(-1)} sprache={sprache} />
      ) : null}

      {/* Die Geschichte in Worten: zwei Absätze, der Rest nach einem Tipp */}
      <section aria-labelledby="ueber-geschichte" className="bg-papier">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt px-4 py-abschnitt md:px-8">
          {zeitleiste.length > 0 ? null : satz}
          <div className="grid items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <h2 id="ueber-geschichte" className="text-display-2 font-bold text-balance">
              {t('geschichteTitel')}
            </h2>
            <div className="reise-mehr-raum flex min-w-0 flex-col items-start gap-8 max-md:gap-5">
              <div className="flex max-w-text flex-col gap-5 text-18 text-pretty md:text-20">
                {geschichte.map((a, i) => (
                  <p key={i} lang={a.lang} data-weiter={i > 1 ? '' : undefined}>
                    {a.text}
                  </p>
                ))}
                {/* Einordnung in den Dachverband (E-044): fester Text, damit Entität und Region überall gleich lauten */}
                <p className="font-bold">
                  {t.rich('dachverband', {
                    link: (teil) => (
                      <Link href="/igmg" className="font-bold underline decoration-2 underline-offset-4">
                        {teil}
                      </Link>
                    ),
                  })}
                </p>
              </div>
              {geschichte.length > 2 ? (
                <details className="reise-mehr max-md:w-full">
                  <summary className="rounded-pill border-2 border-tinte px-7 text-20 font-bold">
                    {t('geschichteMehr')}
                    <ChevronDown aria-hidden className="size-5" />
                  </summary>
                </details>
              ) : null}
              <div className="w-full">
                <Quellenzeile quelle={t('quelle')} stand={QUELLEN_STAND} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {werte.length > 0 ? (
        <section aria-labelledby="ueber-werte" className="relative isolate overflow-clip bg-zypresse text-weiss">
          <Gitter
            art="acht"
            groesse={180}
            winkel={67.5}
            className="absolute inset-0 -z-10 size-full platte-auslauf text-minze opacity-25"
          />
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-3 px-4 pt-abschnitt pb-10 md:px-8 md:pb-14">
            <h2 id="ueber-werte" className="text-display-1 font-bold text-balance">
              {t('wertTitel')}
            </h2>
            <p className="text-20 leading-einleitung text-pretty md:text-24">{t('wertUntertitel')}</p>
          </div>
          <div className="haus-wisch-rahmen">
            <Werte eintraege={werte} sprache={sprache} titelId="ueber-werte" />
            <span aria-hidden className="wisch-schnur mx-4 mb-6 [--perle:var(--color-gold)] [--schnur:var(--color-weiss)]" />
          </div>
        </section>
      ) : null}

      <div className="bg-papier">
        <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt md:px-8">
          <Aufruf
            titel={aufrufTitel}
            text={t('aufrufText')}
            kontakt={{ text: t('aufrufKontakt'), label: t('linkKontext', { sichtbar: t('aufrufKontakt'), titel: aufrufTitel }) }}
            mehr={{ text: t('aufrufMehr'), label: t('linkKontext', { sichtbar: t('aufrufMehr'), titel: aufrufTitel }) }}
          />
        </div>
      </div>
    </Seitenrahmen>
  );
}
