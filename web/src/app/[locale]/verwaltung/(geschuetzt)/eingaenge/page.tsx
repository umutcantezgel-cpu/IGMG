import { Download, Eye } from 'lucide-react';
import NextLink from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { Statusstern, type SternTon } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { Faecherwand, StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { ART_FARBE, Umschlag } from '@/components/verwaltung/brief/Umschlag';
import { EINGANG_STATUS } from '@/lib/eingaenge/arten';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { lokaleTeile } from '@/lib/termine';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { ladeEingangsListe, listenFilterSchema, SEITENGROESSE, sichtbarkeit } from '@/server/queries/verwaltung/eingaenge';

const pille = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap';
const STATUS_TOENUNG: Record<string, string> = {
  neu: 'bg-info-toenung text-info',
  in_bearbeitung: 'bg-warnung-toenung text-warnung',
  erledigt: 'bg-gruen-50 text-gruen-800',
  abgelehnt: 'bg-sand text-tinte-2',
};
const STATUS_STERN: Record<string, SternTon> = { neu: 'warnung', in_bearbeitung: 'offen', erledigt: 'gut', abgelehnt: 'offen' };
const exportLink = 'inline-flex min-h-12 items-center gap-2 font-bold underline underline-offset-4';

type Zeile = Awaited<ReturnType<typeof ladeEingangsListe>>['zeilen'][number];

/**
 * Verwaltung › Eingänge (C08, Blatt V08): Liste ohne Personendaten (G-07), Brieffächer je Art mit der Zahl
 * offener Eingänge, Reiter je Stand, Export.
 * Nur Arten mit Leserecht; Organisationsredaktion nur Anmeldungen zu Veranstaltungen der eigenen Organisation.
 */
export default async function EingaengeVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/eingaenge'>) {
  const a = await verlangeSeitenRecht('verwaltung.betreten');
  const { arten } = sichtbarkeit(a);
  if (!arten.length) redirect('/verwaltung/kein-zugriff');
  const sp = await searchParams;
  const filter = listenFilterSchema.parse(sp);
  const jetzt = new Date();
  // Die Wand zählt neue Eingänge je Art, wie die Zahl in der Seitenleiste; was schon in Arbeit ist, steht als Wort dabei. Dieselbe
  // Abfrage wie die Liste, also mit denselben Rechten und ohne Personendaten
  const zaehle = (status: 'neu' | 'in_bearbeitung') =>
    Promise.all(arten.map(async (art) => (await ladeEingangsListe({ art, status, seite: 1 }, a)).gesamt));
  const [t, { zeilen, gesamt }, neu, inArbeit] = await Promise.all([
    getTranslations('verwaltung.eingaenge'),
    ladeEingangsListe(filter, a),
    zaehle('neu'),
    zaehle('in_bearbeitung'),
  ]);
  const seiten = Math.max(1, Math.ceil(gesamt / SEITENGROESSE));
  const abfrage = (zusatz: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const werte: Record<string, string | number | undefined> = { art: filter.art, status: filter.status, ...zusatz };
    for (const [k, v] of Object.entries(werte)) if (v !== undefined && v !== '') p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  const summe = (zahlen: number[]) => zahlen.reduce((s, n) => s + n, 0);
  const tg = await getTranslations('verwaltung.shell');

  /** Eine Eingangszeile: datum als Überschrift, Art, Bezug, Status, Sprache, Löschfrist, Ansehen (K-16). */
  const datumVon = (z: Zeile) => `${datumKurz(z.erstelltAm, 'de')} ${lokaleTeile(z.erstelltAm).jahr}, ${uhrzeit(z.erstelltAm, 'de')}`;
  /** „heute, 17:00 Uhr“ sagt mehr als ein Datum; ab vorgestern steht es da */
  const heute = berlinerDatum(jetzt);
  const gestern = berlinerDatum(new Date(jetzt.getTime() - 86_400_000));
  const wann = (z: Zeile) => {
    const tag = berlinerDatum(z.erstelltAm);
    if (tag !== heute && tag !== gestern) return datumVon(z);
    return t(tag === heute ? 'heute' : 'gestern', { uhrzeit: uhrzeit(z.erstelltAm, 'de') });
  };
  const ansehen = (z: Zeile) => (
    <Button asChild variant="outline" size="icon">
      <NextLink href={`/verwaltung/eingaenge/${z.id}`}>
        <Eye aria-hidden />
        <span className="sr-only">{t('ansehen', { datum: datumVon(z) })}</span>
      </NextLink>
    </Button>
  );

  // Telefon: Die ganze Zeile öffnet den Eingang, links liegt sein Umschlag in der Farbe der Art (H-B06, ADR 0055)
  const mobil = (
    <Listenreihe>
      {zeilen.map((z) => (
        <ListenKarte
          key={z.id}
          titel={t(`art.${z.art}`)}
          href={`/verwaltung/eingaenge/${z.id}`}
          oeffnen={t('ansehen', { datum: datumVon(z) })}
          bild={
            <span className="grid h-full place-items-center">
              <Umschlag neu={z.status === 'neu'} fuellung={ART_FARBE[z.art].fuellung} />
            </span>
          }
          angaben={[
            { label: t('spalte.eingegangen'), wert: <span className="tabular-nums">{wann(z)}</span> },
            {
              label: t('spalte.status'),
              wert: <Statusstern ton={STATUS_STERN[z.status] ?? 'offen'}>{t(`status.${z.status}`)}</Statusstern>,
            },
            ...(z.bezugTitel
              ? [
                  {
                    label: t('spalte.bezug'),
                    wert: z.art === 'veranstaltungsanmeldung' && z.anzahl > 1 ? `${z.bezugTitel} × ${z.anzahl}` : z.bezugTitel,
                  },
                ]
              : []),
            { label: t('spalte.sprache'), wert: t(`sprachen.${z.sprache}`) },
            ...(z.loeschenAb ? [{ label: t('spalte.loeschenAb'), wert: datumKnapp(z.loeschenAb), zahl: true, zeigen: true }] : []),
          ]}
        />
      ))}
    </Listenreihe>
  );

  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.kommunikation')} einleitung={t('untertitel')} />
      {sp.geloescht === '1' ? <Meldung art="erfolg">{t('geloescht')}</Meldung> : null}
      <Faecherwand
        titel={t('filter')}
        faecher={[
          {
            schluessel: 'alle',
            label: t('alleArten'),
            zusatz: t('fachNeu'),
            anzahl: summe(neu),
            leise: summe(inArbeit) ? t('fachInArbeit', { anzahl: summe(inArbeit) }) : undefined,
            href: `/verwaltung/eingaenge${abfrage({ art: undefined })}`,
            aktiv: !filter.art,
            fuellung: 'fill-gold',
          },
          ...arten.map((art, i) => ({
            schluessel: art,
            label: t(`art.${art}`),
            zusatz: t('fachNeu'),
            anzahl: neu[i] ?? 0,
            leise: inArbeit[i] ? t('fachInArbeit', { anzahl: inArbeit[i] }) : undefined,
            href: `/verwaltung/eingaenge${abfrage({ art })}`,
            aktiv: filter.art === art,
            fuellung: ART_FARBE[art].fuellung,
          })),
        ]}
      />
      <StandReiter
        titel={t('spalte.status')}
        reiter={([undefined, 'offen', ...EINGANG_STATUS] as const).map((s) => ({
          schluessel: s ?? 'alle',
          label: s === undefined ? t('alleStatus') : s === 'offen' ? t('reiterOffen') : t(`status.${s}`),
          href: `/verwaltung/eingaenge${abfrage({ status: s })}`,
          aktiv: filter.status === s,
        }))}
      />
      {/* Zählzeile nur bei Treffern (wie Tickets): ohne Einträge sagt der Leerzustand dasselbe */}
      {gesamt > 0 ? (
        <p className="text-16 text-tinte-2" role="status">
          {t('anzahl', { anzahl: gesamt })}
        </p>
      ) : null}
      {zeilen.length === 0 ? (
        <ListenLeer text={t('leer')} />
      ) : (
        <TabellenRahmen beschriftung={t('titel')} mobil={mobil}>
          <table className="w-full min-w-220 border-collapse text-left">
            <thead className="tabellenkopf">
              <tr>
                {(['eingegangen', 'art', 'bezug', 'status', 'sprache', 'loeschenAb', 'aktion'] as const).map((s) => (
                  <th key={s} scope="col" className="px-3 py-3 text-16 font-bold">
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zeilen.map((z) => (
                <tr key={z.id} className="border-t border-linie align-middle">
                  <th scope="row" className={cn('px-3 py-3 whitespace-nowrap', z.status === 'neu' ? 'font-bold' : 'font-normal')}>
                    <span className="flex items-center gap-4">
                      <Umschlag neu={z.status === 'neu'} fuellung={ART_FARBE[z.art].fuellung} />
                      {wann(z)}
                    </span>
                  </th>
                  <td className="px-3 py-3">{t(`art.${z.art}`)}</td>
                  <td className="px-3 py-3">
                    {z.bezugTitel ?? '–'}
                    {z.art === 'veranstaltungsanmeldung' && z.anzahl > 1 ? (
                      <span className="block text-16 text-tinte-2">× {z.anzahl}</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3">
                    <span className={cn(pille, STATUS_TOENUNG[z.status])}>{t(`status.${z.status}`)}</span>
                  </td>
                  <td className="px-3 py-3">{t(`sprachen.${z.sprache}`)}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{z.loeschenAb ? datumKnapp(z.loeschenAb) : '–'}</td>
                  <td className="px-3 py-3">{ansehen(z)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabellenRahmen>
      )}
      {seiten > 1 ? (
        <nav aria-label={t('seiten', { seite: filter.seite, seiten })} className="flex items-center gap-3">
          {filter.seite > 1 ? (
            <Button asChild variant="outline">
              <NextLink href={`/verwaltung/eingaenge${abfrage({ seite: filter.seite - 1 })}`}>{t('zurueck')}</NextLink>
            </Button>
          ) : null}
          <span>{t('seiten', { seite: filter.seite, seiten })}</span>
          {filter.seite < seiten ? (
            <Button asChild variant="outline">
              <NextLink href={`/verwaltung/eingaenge${abfrage({ seite: filter.seite + 1 })}`}>{t('weiter')}</NextLink>
            </Button>
          ) : null}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-linie pt-4 text-16">
        <a href={`/verwaltung/eingaenge/export${abfrage({ format: 'csv' })}`} className={exportLink}>
          <Download aria-hidden className="size-5" />
          {t('exportCsv')}
        </a>
        <a href={`/verwaltung/eingaenge/export${abfrage({ format: 'json' })}`} className={exportLink}>
          <Download aria-hidden className="size-5" />
          {t('exportJson')}
        </a>
        <p className="max-w-text text-tinte-2">{t('exportHinweis')}</p>
      </div>
    </>
  );
}
