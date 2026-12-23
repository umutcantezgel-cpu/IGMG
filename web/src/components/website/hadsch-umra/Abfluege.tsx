import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { abfluegeNachArt, flughaefen } from '@/lib/hadsch-umra/auswahl';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { waehle } from '@/lib/i18n/inhalt';
import type { HadschUmraInhalt } from '@/lib/validierung/seiteninhalte/hadsch-umra';
import { ZielLink } from './ZielLink';

/** Kalendertag JJJJ-MM-TT als Datum (Mittag UTC hält den Tag in Europe/Berlin stabil). */
const tag = (datum: string) => new Date(`${datum}T12:00:00Z`);

/**
 * Abflüge ab Frankfurt und Hessen (Plan Marktstart P4): je Art eine Tabelle mit Beschriftung (`caption`), Gruppe, Flug,
 * Hin- und Rückflug – als Abflugtafel auf der Fläche der Seite, die Farben erbt sie (ADR 0055). Vergangene Abflüge entfallen (`heute` aus `heuteBerlin()`, statische Seite). Darunter Stand, Quellen
 * bei IGMG Reisen und der Hinweis, dass nur deren Angaben verbindlich sind. Server-Komponente ohne Client-JavaScript.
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

  const zelle = 'md:py-5 md:pe-6 md:last:pe-0';
  return (
    <div className="flex flex-col gap-14 max-md:gap-10">
      {gruppen.length ? (
        gruppen.map((g) => (
          // Am Telefon ist jede Zeile eine Karte: Gruppe, Strecke, darunter Hin- und Rückflug mit eigener Beschriftung statt
          // eines Tabellenkopfs weit oben. Die Rollen halten die Tabelle für Hilfstechnik zusammen
          <table key={g.art} role="table" className="w-full border-collapse max-md:block">
            <caption className="pb-6 text-left font-display text-24 leading-tight font-bold text-balance text-gold max-md:block max-md:pb-4 md:text-30">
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
                return (
                  <tr
                    key={`${a.hin}-${i}`}
                    role="row"
                    className="border-b-2 border-weiss/30 max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-0.5 max-md:py-4 min-[24rem]:max-md:grid-cols-[11.5rem_minmax(0,1fr)] md:align-baseline"
                  >
                    <th
                      role="rowheader"
                      scope="row"
                      lang={gruppe.rueckfall ? 'de' : undefined}
                      className={`${zelle} text-left font-display text-24 leading-tight font-bold text-balance max-md:col-span-2 max-md:text-20`}
                    >
                      {gruppe.text}
                    </th>
                    <td role="cell" className={`${zelle} text-18 max-md:col-span-2 max-md:text-16`}>
                      {flughaefen(a.abflughafen).length
                        ? t('flugText', { von: flughafenText(a.abflughafen), nach: flughafenText(a.zielflughafen) })
                        : t('flugOhneStart', { nach: flughafenText(a.zielflughafen) })}
                    </td>
                    <td
                      role="cell"
                      className={`${zelle} zeit text-20 font-bold max-md:text-18 min-[24rem]:max-md:whitespace-nowrap lg:text-24 lg:whitespace-nowrap`}
                    >
                      <span aria-hidden className="block text-16 font-normal text-weiss md:hidden">
                        {t('hin')}
                      </span>
                      <time dateTime={a.hin}>{datumOhneWochentag(tag(a.hin), sprache)}</time>
                    </td>
                    <td
                      role="cell"
                      className={`${zelle} zeit text-20 font-bold max-md:text-18 min-[24rem]:max-md:whitespace-nowrap lg:text-24 lg:whitespace-nowrap`}
                    >
                      <span aria-hidden className="block text-16 font-normal text-weiss md:hidden">
                        {t('rueck')}
                      </span>
                      <time dateTime={a.rueck}>{datumOhneWochentag(tag(a.rueck), sprache)}</time>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))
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
