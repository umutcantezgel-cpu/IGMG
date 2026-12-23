import { getTranslations } from 'next-intl/server';
import { Registerabschnitt } from '@/components/verwaltung/register/Registerabschnitt';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import type { AuditAktion } from '@/lib/audit';
import { AuditFilter, type Auswahl, type Schnellgruppe } from '@/components/verwaltung/audit/AuditFilter';
import { AuditSeiten } from '@/components/verwaltung/audit/AuditSeiten';
import { AuditTabelle, type AnzeigeZeile } from '@/components/verwaltung/audit/AuditTabelle';
import { aktionsArt, benutzerAnzeige, detailZeilen, wochenbeginn, zeitpunktText, zielAnzeige } from '@/components/verwaltung/audit/anzeige';
import { Meldung } from '@/components/verwaltung/Meldung';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumLang, isoZeit, uhrzeitNackt } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import {
  AKTION_SCHLUESSEL,
  AKTIONEN,
  filterAusSuche,
  istAktion,
  ladeAuditSeite,
  ladeKonten,
  ladeZielTypen,
  OHNE_KONTO,
  PERSONENDATEN,
} from '@/server/queries/verwaltung/audit';

/** Stellt einen Wert in die Auswahl, wenn er dort fehlt (z. B. ein Konto, das es nicht mehr gibt). */
function mitAktuellem(optionen: Auswahl[], wert: string, bezeichnung: string): Auswahl[] {
  if (wert === '' || optionen.some((o) => o.wert === wert)) return optionen;
  return [...optionen, { wert, label: bezeichnung }];
}

/**
 * Verwaltung › Audit-Log (C13, G-07). Nur lesen: Recht `audit.lesen` (nur Administration, matrix.ts), Filter und
 * Seiten über Suchparameter (?von, ?bis, ?aktion, ?zielTyp, ?benutzer, ?seite). Keine Aktionen, kein Export.
 */
export default async function AuditLogSeite({ searchParams }: PageProps<'/[locale]/verwaltung/audit'>) {
  await verlangeSeitenRecht('audit.lesen');
  const suche = filterAusSuche(await searchParams);
  const [t, ergebnis, konten, zielTypen] = await Promise.all([
    getTranslations('verwaltung.audit'),
    ladeAuditSeite(suche.filter, suche.seite),
    ladeKonten(),
    ladeZielTypen(),
  ]);

  const aktionNamen = Object.fromEntries(AKTIONEN.map((aktion) => [aktion, t(`aktion.${AKTION_SCHLUESSEL[aktion]}`)])) as Record<
    AuditAktion,
    string
  >;
  const zielNamen = t.raw('ziel') as Record<string, string>;
  const keinWert = t('keinWert');
  const system = t('system');
  const kontoFehlt = t('kontoFehlt');

  const aktionen: Auswahl[] = [
    { wert: PERSONENDATEN, label: t('schnell.personendaten') },
    ...AKTIONEN.map((aktion) => ({ wert: aktion, label: aktionNamen[aktion] })).sort((x, y) => x.label.localeCompare(y.label, 'de')),
  ];
  const ziele = mitAktuellem(
    zielTypen.map((typ) => ({ wert: typ, label: Object.hasOwn(zielNamen, typ) ? zielNamen[typ] : typ })),
    suche.werte.zielTyp,
    suche.werte.zielTyp,
  );
  const benutzer = mitAktuellem(
    [{ wert: OHNE_KONTO, label: system }, ...konten.map((k) => ({ wert: k.id, label: `${k.name} (${k.email})` }))],
    suche.werte.benutzer,
    kontoFehlt,
  );

  const fehlerVon = suche.fehler.von ? t('fehler.datum') : undefined;
  const fehlerBis = suche.fehler.bis ? t('fehler.datum') : suche.fehler.zeitraum ? t('fehler.zeitraum') : undefined;
  const mitFehler = suche.fehler.von || suche.fehler.bis || suche.fehler.zeitraum;
  const filterAktiv = Object.values(suche.werte).some((w) => w !== '');

  const zeilen: AnzeigeZeile[] = ergebnis.zeilen.map((z) => ({
    id: z.id,
    zeitpunkt: zeitpunktText(z.zeitpunkt),
    iso: isoZeit(z.zeitpunkt),
    tag: datumLang(z.zeitpunkt, 'de'),
    uhr: uhrzeitNackt(z.zeitpunkt, 'de'),
    art: aktionsArt(z.aktion),
    benutzer: benutzerAnzeige(z, { system, kontoFehlt }),
    aktion: istAktion(z.aktion) ? aktionNamen[z.aktion] : z.aktion,
    ziel: zielAnzeige(z.zielTyp, z.zielId, zielNamen, keinWert),
    details: detailZeilen(z.details),
  }));

  /** Adresse derselben Filter mit der Seite `nummer` (ohne Seitenangabe für Seite 1). */
  const adresse = (nummer: number): string => {
    const p = new URLSearchParams(Object.entries(suche.werte).filter(([, w]) => w !== ''));
    if (nummer > 1) p.set('seite', String(nummer));
    const q = p.toString();
    return q ? `/verwaltung/audit?${q}` : '/verwaltung/audit';
  };

  // Schnellwege: genau dieser eine Filter ist gesetzt
  const heute = berlinerDatum(new Date());
  const weg = (label: string, filter: Record<string, string>) => {
    const gesetzt = Object.entries(suche.werte).filter(([, w]) => w !== '');
    return {
      label,
      href: `/verwaltung/audit?${new URLSearchParams(filter)}`,
      aktiv: gesetzt.length === Object.keys(filter).length && gesetzt.every(([k, w]) => filter[k] === w),
    };
  };
  const schnell: Schnellgruppe[] = [
    {
      id: 'zeit',
      titel: t('schnell.zeit'),
      wege: [weg(t('schnell.heute'), { von: heute }), weg(t('schnell.woche'), { von: wochenbeginn(heute) })],
    },
    {
      id: 'personendaten',
      titel: t('schnell.personendaten'),
      blatt: { knopf: t('schnell.personendatenKurz'), schliessen: t('schnell.schliessen') },
      wege: [
        weg(t('schnell.alle'), { aktion: PERSONENDATEN }),
        weg(t('schnell.konten'), { aktion: 'benutzer.gelesen' }),
        weg(t('schnell.eingaenge'), { aktion: 'eingang.gelesen' }),
        weg(t('schnell.lernende'), { aktion: 'lernende.gelesen' }),
        weg(t('schnell.tabelle'), { aktion: 'lernende.tabelle_gelesen' }),
        weg(t('schnell.bankdaten'), { aktion: 'lernende.bankdaten_gelesen' }),
      ],
    },
  ];
  const schnellAktiv = schnell.some((g) => g.wege.some((w) => w.aktiv));

  const tg = await getTranslations('verwaltung.shell');
  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.betrieb')} einleitung={t('einleitung')} />
      <Registerabschnitt id="audit-filter-titel" titel={t('filterTitel')}>
        {mitFehler ? <Meldung art="fehler">{t('fehler.zusammenfassung')}</Meldung> : null}
        <AuditFilter
          werte={suche.werte}
          fehler={{ von: fehlerVon, bis: fehlerBis }}
          aktionen={aktionen}
          ziele={ziele}
          benutzer={benutzer}
          schnell={schnell}
          offen={mitFehler || (filterAktiv && !schnellAktiv)}
          texte={{
            weitere: t('schnell.weitere'),
            aktiv:
              filterAktiv && !schnellAktiv
                ? t('schnell.aktiv', { anzahl: Object.values(suche.werte).filter((w) => w !== '').length })
                : undefined,
            von: t('filter.von'),
            bis: t('filter.bis'),
            aktion: t('filter.aktion'),
            zielTyp: t('filter.zielTyp'),
            benutzer: t('filter.benutzer'),
            alle: t('filter.alle'),
            absenden: t('filter.absenden'),
            zuruecksetzen: t('filter.zuruecksetzen'),
          }}
        />
      </Registerabschnitt>
      <section aria-labelledby="audit-liste-titel" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="audit-liste-titel" className="text-24 font-bold">
            {t('listeTitel')}
          </h2>
          <p className="text-18 font-bold tabular-nums">{t('anzahl', { anzahl: ergebnis.gesamt })}</p>
        </div>
        {zeilen.length === 0 ? (
          <ListenLeer text={filterAktiv ? t('leerMitFilter') : t('leer')} />
        ) : (
          <AuditTabelle
            zeilen={zeilen}
            texte={{
              beschriftung: t('tabelle'),
              keinWert,
              mal: (anzahl) => t('mal', { anzahl }),
              spalten: {
                zeitpunkt: t('spalte.zeitpunkt'),
                benutzer: t('spalte.benutzer'),
                aktion: t('spalte.aktion'),
                ziel: t('spalte.ziel'),
                details: t('spalte.details'),
              },
            }}
          />
        )}
        <AuditSeiten
          seite={ergebnis.seite}
          seiten={ergebnis.seiten}
          zurueckHref={adresse(ergebnis.seite - 1)}
          weiterHref={adresse(ergebnis.seite + 1)}
          texte={{
            navName: t('seitenNav'),
            zurueck: t('zurueck'),
            weiter: t('weiter'),
            seite: t('seite', { seite: ergebnis.seite, seiten: ergebnis.seiten }),
          }}
        />
      </section>
    </>
  );
}
