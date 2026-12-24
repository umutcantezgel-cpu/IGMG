import '@/app/gestaltung/abflug.css';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import type { Locale } from '@/i18n/routing';
import { abfluegeNachArt, flughaefen, reisejahr } from '@/lib/hadsch-umra/auswahl';
import { klassen } from '@/lib/klassen';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { waehle } from '@/lib/i18n/inhalt';
import type { HadschUmraInhalt } from '@/lib/validierung/seiteninhalte/hadsch-umra';
import { ZielLink } from './ZielLink';

/** Kalendertag JJJJ-MM-TT als Datum (Mittag UTC hält den Tag in Europe/Berlin stabil). */
const tag = (datum: string) => new Date(`${datum}T12:00:00Z`);

const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
const anteil = (x: number) => Math.round(x * 10_000) / 10_000;

/**
 * Abflüge ab Frankfurt und Hessen (Plan Marktstart P4): je Art eine Tabelle mit Beschriftung (`caption`), Gruppe, Flug,
 * Hin- und Rückflug – als Abflugtafel auf der Fläche der Seite, die Farben erbt sie (ADR 0055). Vergangene Abflüge entfallen (`heute` aus `heuteBerlin()`, statische Seite). Darunter Stand, Quellen
 * bei IGMG Reisen und der Hinweis, dass nur deren Angaben verbindlich sind. Server-Komponente ohne Client-JavaScript.
 * Über beiden Tafeln steht das Reisejahr als Achse, jede Zeile trägt ihre Bahn darauf (`reisejahr`, `gestaltung/abflug.css`). Achse
 * und Bahnen sind Bild; „noch … Tage“ und „… Reisetage“ stehen als Text bei Hin- und Rückflug.
 */
export async function Abfluege({ abfluege, heute, sprache }: { abfluege: HadschUmraInhalt['abfluege']; heute: string; sprache: Locale }) {
  const [t, td] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'hadschUmra.abfluege' }),
    getTranslations({ locale: sprache, namespace: 'dachverband' }),
  ]);
  const gruppen = abfluegeNachArt(abfluege.eintraege, heute);
  /** „Frankfurt (FRA)“ für bekannte Codes, sonst der Code selbst; mehrere mit Schrägstrich. */
  const flughafenText = (angabe: string | undefined) => {
    const codes = flughaefen(angabe);
    if (!codes.length) return t('ohneAngabe');
    return codes.map((c) => (t.has(`flughaefen.${c}`) ? t(`flughaefen.${c}`) : c)).join(' / ');
  };

  const jahr = reisejahr(
    gruppen.flatMap((g) => g.eintraege),
    heute,
  );
  const monatsname = (monat: string, month: 'narrow' | 'short') =>
    new Intl.DateTimeFormat(LOCALE[sprache], { month, timeZone: 'UTC' }).format(tag(`${monat}-01`)).replace('.', '');
  // Ein Strich an jedem Monatsersten, auf der Bahn jeder Zeile an derselben Stelle wie auf der Achse
  const tageBis = jahr?.monate.map((_, i) => jahr.monate.slice(0, i).reduce((summe, m) => summe + m.tage, 0)) ?? [];
  const laenge = jahr?.monate.reduce((summe, m) => summe + m.tage, 0) ?? 1;
  const striche = tageBis
    .slice(1)
    .map(
      (n) =>
        `linear-gradient(color-mix(in oklab, var(--color-weiss) 35%, transparent) 0 0) ${anteil((n / laenge) * 100)}% 0 / 2px 100% no-repeat`,
    )
    .join(', ');

  const zelle = 'md:pt-5 md:pb-14 md:pe-4 md:last:pe-0 xl:pe-6';
  const nebenbei = 'block font-text text-18 leading-snug font-normal max-md:text-16';
  return (
    <div className="flex flex-col gap-14 max-md:gap-10">
      {jahr ? (
        <div
          className="flex flex-col gap-10 md:gap-14"
          style={
            {
              '--heute': anteil(jahr.heute),
              '--monate': jahr.monate.map((m) => `minmax(0, ${m.tage}fr)`).join(' '),
              '--monatsstriche': striche || 'none',
            } as CSSProperties
          }
        >
          <div aria-hidden className="abflugachse">
            {jahr.monate.map(({ monat }, i) => (
              <span key={monat} className="abflugachse-monat">
                <span className="md:hidden">{monatsname(monat, 'narrow')}</span>
                <span className="max-md:hidden">{monatsname(monat, 'short')}</span>
                {/* Das Jahr am Anfang und an jedem Januar; am Telefon stünden zwei Zahlen nebeneinander im Weg */}
                {i === 0 || monat.endsWith('-01') ? (
                  <span className={klassen('abflugachse-jahr block', i === 0 && jahr.monate[1]?.monat.endsWith('-01') && 'max-md:hidden')}>
                    {monat.slice(0, 4)}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
          {gruppen.map((g) => (
            // Am Telefon ist jede Zeile eine Karte: Gruppe, Strecke, darunter Hin- und Rückflug mit eigener Beschriftung statt
            // eines Tabellenkopfs weit oben. Die Rollen halten die Tabelle für Hilfstechnik zusammen
            <table key={g.art} role="table" data-art={g.art} className="w-full border-collapse max-md:block">
              <caption
                className={klassen(
                  'pb-6 text-left font-display text-24 leading-tight font-bold text-balance max-md:block max-md:pb-4 md:text-30',
                  g.art === 'umra' ? 'text-minze' : 'text-gold',
                )}
              >
                {t(`tabelle.${g.art}`)}
              </caption>
              <thead className="max-md:sr-only">
                <tr role="row" className="border-b-2 border-weiss text-left text-18 md:align-bottom">
                  <th role="columnheader" scope="col" className="md:pe-6 md:pb-3">
                    {t('gruppe')}
                  </th>
                  <th role="columnheader" scope="col" className="md:pe-6 md:pb-3">
                    {t('flug')}
                  </th>
                  <th role="columnheader" scope="col" className="md:pe-6 md:pb-3">
                    {t('hin')}
                  </th>
                  <th role="columnheader" scope="col" className="md:pb-3">
                    {t('rueck')}
                  </th>
                </tr>
              </thead>
              <tbody className="max-md:block max-md:border-t-2 max-md:border-weiss">
                {g.eintraege.map((a, i) => {
                  const gruppe = waehle(a.gruppe, sprache);
                  const bahn = jahr.bahnen.get(a)!;
                  return (
                    <tr
                      key={`${a.hin}-${i}`}
                      role="row"
                      className="relative border-b-2 border-weiss/30 max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-0.5 max-md:pt-4 max-md:pb-14 min-[24rem]:max-md:grid-cols-[11.5rem_minmax(0,1fr)] md:align-baseline"
                    >
                      <th
                        role="rowheader"
                        scope="row"
                        lang={gruppe.rueckfall ? 'de' : undefined}
                        className={`${zelle} text-left font-display text-20 leading-tight font-bold text-balance max-md:col-span-2 xl:text-24`}
                      >
                        {gruppe.text}
                        <span
                          aria-hidden
                          className="abflugbahn"
                          style={{ '--von': anteil(bahn.von), '--bis': anteil(bahn.bis) } as CSSProperties}
                        >
                          <span className="abflugbahn-heute" />
                          <span className="abflugbahn-reise" />
                        </span>
                      </th>
                      <td role="cell" className={`${zelle} text-18 max-md:col-span-2 max-md:text-16`}>
                        {flughaefen(a.abflughafen).length
                          ? t('flugText', { von: flughafenText(a.abflughafen), nach: flughafenText(a.zielflughafen) })
                          : t('flugOhneStart', { nach: flughafenText(a.zielflughafen) })}
                      </td>
                      <td role="cell" className={`${zelle} zeit text-18 font-bold min-[24rem]:whitespace-nowrap xl:text-24`}>
                        <span aria-hidden className="block text-16 font-normal text-weiss md:hidden">
                          {t('hin')}
                        </span>
                        <time dateTime={a.hin}>{datumOhneWochentag(tag(a.hin), sprache)}</time>
                        <span className={nebenbei}>{t('noch', { tage: bahn.noch })}</span>
                      </td>
                      <td role="cell" className={`${zelle} zeit text-18 font-bold min-[24rem]:whitespace-nowrap xl:text-24`}>
                        <span aria-hidden className="block text-16 font-normal text-weiss md:hidden">
                          {t('rueck')}
                        </span>
                        <time dateTime={a.rueck}>{datumOhneWochentag(tag(a.rueck), sprache)}</time>
                        <span className={nebenbei}>{t('reisetage', { tage: bahn.reisetage })}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}
        </div>
      ) : (
        <p className="max-w-text text-24 leading-snug font-bold">{t('keine')}</p>
      )}
      <div className="flex flex-col gap-3 text-18">
        <p className="max-w-text">
          {abfluege.stand ? `${t('stand', { datum: datumOhneWochentag(tag(abfluege.stand), sprache) })} ` : null}
          <strong className="font-bold">{t('verbindlich')}</strong>
        </p>
        {abfluege.quellen.length ? (
          <div className="flex flex-wrap items-center gap-x-6">
            <span>{t('quelle')}</span>
            {abfluege.quellen.map((q, i) => (
              <ZielLink key={i} ziel={q} sprache={sprache} text={typeof q === 'string' ? td(`ziele.${q}.titel`) : new URL(q.de).hostname} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
