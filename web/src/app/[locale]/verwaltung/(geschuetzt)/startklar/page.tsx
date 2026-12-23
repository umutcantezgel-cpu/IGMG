import { connection } from 'next/server';
import { getTranslations } from 'next-intl/server';
import { ErneutPruefen } from '@/components/verwaltung/startklar/ErneutPruefen';
import { PruefListe, type PruefGruppe, type PruefStatus, type PruefZeile } from '@/components/verwaltung/startklar/PruefListe';
import { mitKennungen } from '@/components/verwaltung/startklar/kennung';
import { StartklarMosaik } from '@/components/verwaltung/startklar/StartklarMosaik';
import { STATUS_STIL } from '@/components/verwaltung/startklar/status';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { db } from '@/lib/db';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { fuehreStartklarAus, type Bereich, type Pruefung } from '@/lib/startklar/pruefungen';
import { cn } from '@/lib/utils';

/** Reihenfolge der Bereiche auf der Seite (Umgebung bis E-Mail, dazu die Gemeinde-Plattform). */
const BEREICHE = [
  'umgebung',
  'auslieferung',
  'datenbank',
  'inhalte',
  'recht',
  'gemeinde',
  'lernapp',
  'mail',
] as const satisfies readonly Bereich[];
/** Reihenfolge der offenen Punkte: Fehler zuerst, erledigte am Ende. */
const RANG: Record<PruefStatus, number> = { fehler: 0, warnung: 1, manuell: 2, hinweis: 3, ok: 4 };
const STATUS_REIHE = ['fehler', 'warnung', 'manuell', 'hinweis', 'ok'] as const satisfies readonly PruefStatus[];

/**
 * Verwaltung › Startklar-Cockpit (AUFTRAG V-11, Z-12): was vor dem Livegang noch fehlt, verständlich ohne Technikwissen.
 * Recht `einstellung.bearbeiten` (kein neues Recht). Die Prüfungen stammen aus `fuehreStartklarAus` und laufen auch
 * auf der Kommandozeile (`pnpm startklar`).
 */
export default async function StartklarSeite() {
  await connection();
  await verlangeSeitenRecht('einstellung.bearbeiten');
  const [t, tg, ergebnis] = await Promise.all([
    getTranslations('verwaltung.startklar'),
    getTranslations('verwaltung.shell'),
    fuehreStartklarAus({ env: process.env, db }),
  ]);

  const zeitpunkt = new Date(ergebnis.zeitpunkt);
  const zeile = (p: Pruefung): PruefZeile => ({
    id: p.id,
    status: p.status,
    statusText: t(`status.${p.status}`),
    titel: p.titel,
    meldung: p.meldung,
    ort: p.ort,
    aufwand: p.aufwand,
    // Der Konzept-Hinweis hat einen Schalter: „ok“ heißt, er ist ausgeschaltet, also bietet die Zeile „einschalten“ an.
    schalter: p.id === 'inhalte.konzepthinweis' ? (p.status === 'ok' ? 'einschalten' : 'ausschalten') : undefined,
  });

  const gruppen: PruefGruppe[] = BEREICHE.map((bereich) => {
    const alle = ergebnis.pruefungen.filter((p) => p.bereich === bereich);
    const offen = alle
      .filter((p) => p.status !== 'ok')
      .sort((a, b) => RANG[a.status] - RANG[b.status])
      .map(zeile);
    const erledigt = alle.filter((p) => p.status === 'ok').map(zeile);
    return {
      schluessel: bereich,
      titel: t(`bereiche.${bereich}`),
      beschreibung: t(`bereichTexte.${bereich}`),
      offen,
      erledigt,
      erledigtText: t('erledigt', { anzahl: erledigt.length }),
    };
  }).filter((g) => g.offen.length + g.erledigt.length > 0);

  const z = ergebnis.zaehler;
  // Hinweise sind keine offenen Punkte (siehe `gesamtText`), sie zählen im Mosaik nicht mit
  const gesamt = z.ok + z.fehler + z.warnung + z.manuell;
  const gesamtText =
    z.fehler > 0 ? t('gesamt.fehlerText', { anzahl: z.fehler }) : t('gesamt.startklarText', { anzahl: z.warnung + z.manuell });

  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.betrieb')} einleitung={t('einleitung')} />
      <section
        aria-labelledby="startklar-gesamt"
        className="grid items-center gap-x-10 gap-y-6 bg-gruen-950 p-5 text-weiss md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:p-8"
      >
        <StartklarMosaik erledigt={z.ok} gesamt={gesamt} />
        <div className="flex min-w-0 flex-col items-start gap-5">
          <h2 id="startklar-gesamt" className="text-30 font-bold text-balance md:text-48">
            {ergebnis.startklar ? t('gesamt.startklar') : t('gesamt.nochNicht')}
          </h2>
          <p className="flex flex-wrap items-baseline gap-x-4 text-20">
            <span className="zeit text-anzeige-96 leading-none text-gold">{z.ok}</span>
            {t('gesamt.von', { gesamt })}
          </p>
          <p className="max-w-text text-18 text-gruen-100">{gesamtText}</p>
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {STATUS_REIHE.filter((s) => s !== 'ok').map((s) => {
              const { Icon } = STATUS_STIL[s];
              return (
                <div key={s} className="flex flex-col-reverse">
                  <dt className="inline-flex items-center gap-1.5 text-16 whitespace-nowrap text-gruen-100">
                    <Icon aria-hidden className="size-4 shrink-0" />
                    {t(`status.${s}`)}
                  </dt>
                  <dd className={cn('zeit text-48 leading-none', z[s] === 0 && 'text-gruen-100/70')}>{z[s]}</dd>
                </div>
              );
            })}
          </dl>
          <ErneutPruefen stand={ergebnis.zeitpunkt} texte={{ knopf: t('erneutPruefen'), laeuft: t('erneutLaeuft') }} />
          <p className="text-16 text-gruen-100">
            {t('zeile', {
              art: t(`betriebsart.${ergebnis.betriebsart}`),
              zeit: `${datumLang(zeitpunkt, 'de')}, ${uhrzeit(zeitpunkt, 'de')}`,
            })}
          </p>
        </div>
      </section>
      <PruefListe
        gruppen={gruppen}
        texte={{
          offenLeer: t('offenLeer'),
          wo: t('wo'),
          aufwand: t('aufwand'),
          konzept: {
            einschalten: t('konzept.einschalten'),
            ausschalten: t('konzept.ausschalten'),
            laeuft: t('konzept.laeuft'),
            eingeschaltet: t('konzept.eingeschaltet'),
            ausgeschaltet: t('konzept.ausgeschaltet'),
            fehler: t('konzept.fehler'),
            keinRecht: t('konzept.keinRecht'),
          },
        }}
      />
      <div className="flex flex-col gap-1 border-t border-linie pt-4 text-16 text-tinte-2">
        <p>{mitKennungen(t('fussnote.kommandozeile'))}</p>
        <p>{mitKennungen(t('fussnote.anleitung'))}</p>
      </div>
    </>
  );
}
