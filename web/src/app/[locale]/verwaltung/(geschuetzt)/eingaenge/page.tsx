import { Download, Eye } from 'lucide-react';
import NextLink from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { EINGANG_STERN, Statusstern } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { Faecherwand, StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { ART_FARBE, Umschlag } from '@/components/verwaltung/brief/Umschlag';
import { EINGANG_STATUS, type EingangArt } from '@/lib/eingaenge/arten';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { lokaleTeile } from '@/lib/termine';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import {
  ladeEingangsListe,
  listenFilterSchema,
  SEITENGROESSE,
  sichtbarkeit,
  zaehleEingaenge,
  type ListenFilter,
} from '@/server/queries/verwaltung/eingaenge';

const exportLink = 'inline-flex min-h-12 items-center gap-2 font-bold underline underline-offset-4';

type Zeile = Awaited<ReturnType<typeof ladeEingangsListe>>['zeilen'][number];

/**
 * Verwaltung › Eingänge (C08, Blatt V08): Liste ohne Personendaten (G-07). Ohne Angabe stehen die offenen da (`status=alle` zeigt
 * alles): Die Frage heißt „Was ist neu?“. Reiter Offen, Erledigt, Alle neben dem Titel, darunter die Brieffächer mit Inhalt, Export.
 * Nur Arten mit Leserecht; Organisationsredaktion nur Anmeldungen zu Veranstaltungen der eigenen Organisation.
 */
export default async function EingaengeVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/eingaenge'>) {
  const a = await verlangeSeitenRecht('verwaltung.betreten');
  const { arten } = sichtbarkeit(a);
  if (!arten.length) redirect('/verwaltung/kein-zugriff');
  const sp = await searchParams;
  const gewaehlt = listenFilterSchema.parse(sp);
  const filter: ListenFilter = { ...gewaehlt, status: sp.status === undefined ? 'offen' : gewaehlt.status };
  const jetzt = new Date();
  const [t, { zeilen, gesamt }, zahlen] = await Promise.all([
    getTranslations('verwaltung.eingaenge'),
    ladeEingangsListe(filter, a),
    zaehleEingaenge(a),
  ]);
  /** Eingänge einer Art (oder aller) mit diesem Stand; ohne Stand alle */
  const zahl = (art: EingangArt | undefined, ...stand: string[]) =>
    zahlen.filter((z) => (!art || z.art === art) && (!stand.length || stand.includes(z.status))).reduce((summe, z) => summe + z.anzahl, 0);
  const seiten = Math.max(1, Math.ceil(gesamt / SEITENGROESSE));
  const abfrage = (zusatz: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const werte: Record<string, string | number | undefined> = { art: filter.art, status: filter.status ?? 'alle', ...zusatz };
    // „Offen“ ist die Vorgabe und steht darum nicht in der Adresse
    for (const [k, v] of Object.entries(werte)) if (v !== undefined && !(k === 'status' && v === 'offen')) p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  /** Der Export kennt keine Vorgabe: Er bekommt den Stand immer mit, sonst enthielte er bei „Offen“ auch alles Abgeschlossene */
  const exportHref = (format: 'csv' | 'json') =>
    `/verwaltung/eingaenge/export?${new URLSearchParams({ ...(filter.art ? { art: filter.art } : {}), status: filter.status ?? 'alle', format })}`;
  const tg = await getTranslations('verwaltung.shell');
  /** Ein Fach zählt, was darin liegt: bei „Offen“ die neuen (wie die Seitenleiste) und als Wort, was in Arbeit ist */
  const fach = (art: EingangArt | undefined) => ({
    ...(filter.status === 'offen'
      ? { anzahl: zahl(art, 'neu'), zusatz: t('fachNeu') }
      : { anzahl: filter.status ? zahl(art, filter.status) : zahl(art), zusatz: '' }),
    leise:
      filter.status === 'offen' && zahl(art, 'in_bearbeitung') ? t('fachInArbeit', { anzahl: zahl(art, 'in_bearbeitung') }) : undefined,
    href: `/verwaltung/eingaenge${abfrage({ art })}`,
    aktiv: filter.art === art,
  });
  /** Die drei Reiter; ein anderer Stand aus der Adresse (z. B. „abgelehnt“) kommt als vierter dazu */
  const staende = ['offen', 'erledigt', 'alle'] as const;
  const weiterer = EINGANG_STATUS.find((s) => s === filter.status && s !== 'erledigt');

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
          wandert={z.id}
          key={z.id}
          titel={t(`art.${z.art}`)}
          href={`/verwaltung/eingaenge/${z.id}`}
          // Der sichtbare Titel gehört in den Namen (WCAG 2.5.3)
          oeffnen={`${t('ansehen', { datum: datumVon(z) })}, ${t(`art.${z.art}`)}`}
          bild={
            <span className="grid h-full place-items-center">
              <Umschlag neu={z.status === 'neu'} fuellung={ART_FARBE[z.art].fuellung} />
            </span>
          }
          angaben={[
            { label: t('spalte.eingegangen'), wert: <span className="tabular-nums">{wann(z)}</span> },
            {
              label: t('spalte.status'),
              wert: <Statusstern ton={EINGANG_STERN[z.status]}>{t(`status.${z.status}`)}</Statusstern>,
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
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.kommunikation')}
        aktion={
          <StandReiter
            titel={t('spalte.status')}
            reiter={[...staende, ...(weiterer ? [weiterer] : [])].map((s) => ({
              schluessel: s,
              label: s === 'alle' ? t('alleStatus') : s === 'offen' ? t('reiterOffen') : t(`status.${s}`),
              href: `/verwaltung/eingaenge${abfrage({ status: s })}`,
              aktiv: (filter.status ?? 'alle') === s,
            }))}
          />
        }
      />
      {sp.geloescht === '1' ? <Meldung art="erfolg">{t('geloescht')}</Meldung> : null}
      <Faecherwand
        titel={t('filter')}
        faecher={[
          { schluessel: 'alle', label: t('alleArten'), fuellung: 'fill-gold', ...fach(undefined) },
          ...arten.map((art) => ({ schluessel: art, label: t(`art.${art}`), fuellung: ART_FARBE[art].fuellung, ...fach(art) })),
        ]}
      />
      <p role="status" className="sr-only">
        {gesamt > 0 ? t('anzahl', { anzahl: gesamt }) : null}
      </p>
      {zeilen.length === 0 ? (
        <ListenLeer text={t(filter.status === 'offen' ? 'leerOffen' : 'leer')} />
      ) : (
        <TabellenRahmen folge={zeilen.map((z) => z.id).join('|')} beschriftung={t('titel')} mobil={mobil}>
          <table className="w-full min-w-220 border-collapse text-left">
            <thead className="tabellenkopf">
              <tr>
                {(['eingegangen', 'art', 'bezug', 'status', 'sprache', 'loeschenAb', 'aktion'] as const).map((s) => (
                  <th key={s} scope="col" className="px-3 py-2 text-16 font-bold">
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zeilen.map((z) => (
                <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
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
                    <Statusstern ton={EINGANG_STERN[z.status]} className="whitespace-nowrap">
                      {t(`status.${z.status}`)}
                    </Statusstern>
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
        <a href={exportHref('csv')} className={exportLink}>
          <Download aria-hidden className="size-5" />
          {t('exportCsv')}
        </a>
        <a href={exportHref('json')} className={exportLink}>
          <Download aria-hidden className="size-5" />
          {t('exportJson')}
        </a>
        <p className="max-w-text text-tinte-2">
          {t('untertitel')} {t('exportHinweis')}
        </p>
      </div>
    </>
  );
}
