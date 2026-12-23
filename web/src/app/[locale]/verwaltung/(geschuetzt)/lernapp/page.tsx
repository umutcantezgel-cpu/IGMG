import { ArrowRight, ChevronDown } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Stein, Steinreihe } from '@/components/verwaltung/lernapp/Kursmosaik';
import { LernappNavigation, StatusPille } from '@/components/verwaltung/lernapp/Navigation';
import { ListenLeer, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { STATUS } from '@/lib/lernapp/freigabe';
import { SPRACHEN } from '@/lib/lernapp/kurse';
import { verlangeLernappSeite } from '@/lib/lernapp/verwaltung/seite';
import { darf } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { ladeLernappUebersicht } from '@/server/queries/lernapp/verwaltung';

/**
 * Verwaltung › Lern-App › Übersicht (L3-06, PLAN §7.1): offene Befunde, Stand je Kurs als Mosaik (ADR 0055: je Einheit
 * ein Stein, Farbe und Form nach Status), Prüfquoten je Prüfsprache, letzter Import und Paketstand. Nur lesen (`lernapp.lesen`).
 */
export default async function LernappUebersicht() {
  const a = await verlangeLernappSeite('lernapp.lesen');
  const [t, tl, tg, u] = await Promise.all([
    getTranslations('verwaltung.lernapp.uebersicht'),
    getTranslations('verwaltung.lernapp'),
    getTranslations('verwaltung.shell'),
    ladeLernappUebersicht(),
  ]);
  const zeit = (d: Date) => `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;
  const darfBearbeiten = darf(a.rollen, 'lernapp.bearbeiten');
  const befunde = [
    {
      schluessel: 'meldungen',
      wert: u.befunde.meldungen,
      titel: t('meldungen'),
      text: null,
      href: darfBearbeiten ? '/verwaltung/lernapp/meldungen' : null,
    },
    { schluessel: 'konflikte', wert: u.befunde.konflikte, titel: t('konflikte'), text: t('konflikteText'), href: null },
    { schluessel: 'kritisch', wert: u.befunde.kritisch, titel: t('kritisch'), text: t('kritischText'), href: null },
    {
      schluessel: 'nachbessern',
      wert: u.befunde.nachbessern,
      titel: t('nachbessern'),
      text: null,
      href: darf(a.rollen, 'lernapp.sprache.pruefen') ? '/verwaltung/lernapp/sprachpruefung' : null,
    },
  ];

  return (
    <>
      <VerwaltungsKopf kennung={tg('gruppe.inhalte')} titel={tl('titel')} einleitung={tl('einleitung')} />
      <LernappNavigation aktiv="uebersicht" rollen={a.rollen} />

      <section aria-labelledby="lernapp-befunde" className="flex flex-col gap-3">
        <h2 id="lernapp-befunde" className="text-30">
          {t('befunde')}
        </h2>
        <p className="text-tinte-2">{t('befundeText')}</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-6 xl:grid-cols-4 xl:gap-x-8">
          {befunde.map((b) => (
            <li
              key={b.schluessel}
              className={cn('group relative flex flex-col gap-1 border-t-8 pt-3', b.wert > 0 ? 'border-koralle' : 'border-rand')}
            >
              <span className={cn('zeit text-anzeige-64 leading-none', b.wert === 0 && 'text-tinte-3')}>{b.wert}</span>
              <span className="text-18 leading-tight font-bold text-pretty hyphens-auto">{b.titel}</span>
              {b.text ? <span className="text-16 leading-snug text-tinte-2">{b.text}</span> : null}
              {b.href && b.wert > 0 ? (
                <NextLink
                  href={b.href}
                  className="inline-flex min-h-12 items-center gap-1 font-bold text-gruen-800 underline underline-offset-4 after:absolute after:inset-0"
                >
                  {tl(`navigation.${b.schluessel === 'meldungen' ? 'meldungen' : 'sprachpruefung'}`)}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </NextLink>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="lernapp-stand" className="flex flex-col gap-4">
        <h2 id="lernapp-stand" className="text-30">
          {t('stand')}
        </h2>
        <p className="text-tinte-2">{t('standText')}</p>
        {u.baum.length === 0 ? (
          <ListenLeer text={t('leer')} />
        ) : (
          <>
            <ul aria-label={t('legende')} className="flex flex-wrap gap-x-6 gap-y-2 text-16">
              {STATUS.map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Stein status={x} />
                  {tl(`status.${x}`)}
                </li>
              ))}
            </ul>
            <ul className="flex flex-col border-b-2 border-tinte">
              {u.baum.map((k) => (
                <li key={k.kurs} className="grid gap-x-10 gap-y-2 border-t-2 border-tinte py-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
                  <div className="flex flex-col items-start gap-1">
                    <h3 className="text-24 font-bold md:text-30">{tl(`kurs.${k.kurs}` as never)}</h3>
                    <p className="text-16 leading-snug text-tinte-2">
                      {t('einheiten', { anzahl: k.einheiten.gesamt })}:{' '}
                      {STATUS.map((s) => `${k.einheiten[s]} ${tl(`status.${s}`)}`).join(', ')}
                      {' · '}
                      {t('eintraege', { anzahl: k.eintraege.gesamt })}
                    </p>
                    <NextLink
                      href={`/verwaltung/lernapp/kurse/${k.kurs}`}
                      className="inline-flex min-h-12 items-center gap-1 font-bold text-gruen-800 underline underline-offset-4"
                    >
                      {t('zumKurs', { kurs: tl(`kurs.${k.kurs}` as never) })}
                      <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                    </NextLink>
                  </div>
                  <div className="flex min-w-0 flex-col divide-y divide-rand">
                    {k.stufen.map((s) => (
                      <details key={s.stufe}>
                        {/* Stufen mit ausgeschriebenem Namen (Wissenskurs) brauchen mehr Platz als „A1“; am Telefon stehen sie darüber */}
                        <summary
                          className={cn(
                            'grid min-h-14 cursor-pointer list-none items-center gap-x-3 py-2',
                            s.stufe.length > 2
                              ? 'grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]'
                              : 'grid-cols-[4.5rem_minmax(0,1fr)_auto]',
                          )}
                        >
                          <span className={cn('font-display text-20 leading-tight font-bold', s.stufe.length > 2 && 'max-sm:col-span-2')}>
                            <span className="sr-only">{t('stufe', { stufe: '' })}</span>
                            {tl(`stufe.${s.stufe}` as never)}
                          </span>
                          <Steinreihe status={s.liste.map((e) => e.status)} />
                          <span className="flex items-center gap-2 text-16 tabular-nums">
                            <span className="sr-only">{t('einheiten', { anzahl: s.einheiten.gesamt })}, </span>
                            <span>
                              {s.einheiten.veroeffentlicht}/{s.einheiten.gesamt}
                              <span className="sr-only"> {tl('status.veroeffentlicht')}</span>
                            </span>
                            <ChevronDown aria-hidden className="size-5 shrink-0 in-open:rotate-180" />
                          </span>
                        </summary>
                        <ul
                          aria-label={t('einheitenListe', { stufe: tl(`stufe.${s.stufe}` as never) })}
                          className="flex flex-col gap-2 pt-1 pb-4"
                        >
                          {s.liste.map((e) => (
                            <li key={e.schluessel} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="font-mono text-16">{e.schluessel}</span>
                              <StatusPille status={e.status} />
                              <span className="text-16 text-tinte-2">
                                {t('eintraege', { anzahl: e.eintraege.gesamt })}
                                {e.eintraege.gesamt > 0
                                  ? ` (${STATUS.filter((x) => e.eintraege[x] > 0)
                                      .map((x) => `${e.eintraege[x]} ${tl(`status.${x}`)}`)
                                      .join(', ')})`
                                  : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby="lernapp-quoten" className="flex flex-col gap-3">
        <h2 id="lernapp-quoten" className="text-30">
          {t('quoten')}
        </h2>
        <p className="text-tinte-2">{t('quotenText')}</p>
        <TabellenRahmen beschriftung={t('quoten')}>
          <table className="w-full text-start">
            <thead className="tabellenkopf">
              <tr>
                {(['sprache', 'stichproben', 'offen', 'bestanden', 'nachbessern', 'geprueft', 'pruefende'] as const).map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 text-start">
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SPRACHEN.map((s) => {
                const q = u.quoten.jeSprache[s]!;
                return (
                  <tr key={s} className="border-t border-linie">
                    <th scope="row" className="px-4 py-3 text-start">
                      {tl(`sprache.${s}`)}
                    </th>
                    <td className="px-4 py-3 tabular-nums">{q.stichproben}</td>
                    <td className="px-4 py-3 tabular-nums">{q.offen}</td>
                    <td className="px-4 py-3 tabular-nums">{q.bestanden}</td>
                    <td className="px-4 py-3 tabular-nums">{q.nachbessern}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {t('geprueftWert', { geprueft: q.geprueft, gezogen: q.gezogen, quote: q.quote })}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{u.pruefende.jeSprache[s] ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TabellenRahmen>
        <p className="text-16 text-tinte-2">{t('pruefendeReligioes', { anzahl: u.pruefende.religioes })}</p>
      </section>

      <section aria-labelledby="lernapp-import" className="flex flex-col gap-3">
        <h2 id="lernapp-import" className="text-30">
          {t('import')}
        </h2>
        <p className="text-tinte-2">{t('importText')}</p>
        <ul className="flex flex-col gap-1">
          {u.importe.length === 0 ? <li>{t('keinImport')}</li> : null}
          {u.importe.map((i) => (
            <li key={i.quelle}>
              {t('importZeile', {
                quelle: t(`quelle.${i.quelle}`),
                am: i.am ? zeit(new Date(i.am)) : '–',
                dateien: i.dateien,
                konflikte: i.konflikte,
              })}
            </li>
          ))}
          {u.kurse.map((k) => (
            <li key={k.id}>
              {t('paketstand', { kurs: tl(`kurs.${k.id}` as never), version: k.version, am: zeit(k.aktualisiertAm) })}
              {k.aktiv ? null : ` ${t('inaktiv')}`}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
