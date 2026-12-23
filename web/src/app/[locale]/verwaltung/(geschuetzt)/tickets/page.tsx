import { Eye, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import {
  PILLE,
  PRIORITAET_KANTE,
  PRIORITAET_TON,
  STATUS_FUELLUNG,
  STATUS_TON,
  ticketNummer,
} from '@/components/verwaltung/tickets/anzeige';
import { Faecherwand } from '@/components/verwaltung/brief/Faecherwand';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { Statusstern, type SternTon } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { lokaleTeile } from '@/lib/termine';
import { cn } from '@/lib/utils';
import { listenFilterSchema, TICKET_PRIORITAETEN, TICKET_STATUS, TICKET_TYPEN } from '@/lib/validierung/ticket';
import { ladeTicketListe } from '@/server/queries/verwaltung/tickets';

const feld = 'min-h-12 rounded-md border border-rand bg-weiss px-3.5 text-18 text-tinte';

const STATUS_STERN: Record<(typeof TICKET_STATUS)[number], SternTon> = {
  offen: 'warnung',
  in_bearbeitung: 'offen',
  geloest: 'gut',
  geschlossen: 'gut',
};

type Zeile = Awaited<ReturnType<typeof ladeTicketListe>>[number];

/**
 * Verwaltung › Tickets (V10): Liste mit Filtern nach Status, Priorität und Typ über Suchparameter (GET-Formular wie im
 * Audit-Log). Keine Kontaktangaben in der Liste (G-07). Die Organisationsredaktion sieht nur Tickets ihrer Organisation
 * oder ohne Organisation (K-06); das setzt die Abfrage durch.
 */
export default async function TicketsVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/tickets'>) {
  const a = await verlangeSeitenRecht('ticket.lesen');
  const filter = listenFilterSchema.parse(await searchParams);
  const filterAktiv = Boolean(filter.status || filter.prioritaet || filter.typ);
  // Die Fächer zählen alle sichtbaren Tickets je Stand; ohne Filter genügt die eine Abfrage
  const [t, zeilen, alle] = await Promise.all([
    getTranslations('verwaltung.tickets'),
    ladeTicketListe(filter, a),
    filterAktiv ? ladeTicketListe({}, a) : null,
  ]);
  const wand = alle ?? zeilen;
  const darfAnlegen = darf(a.rollen, 'ticket.anlegen');
  const leer = zeilen.length === 0;

  const tg = await getTranslations('verwaltung.shell');
  // Anlegen steht im Kopf oder – bei leerer Liste – im Leerzustand, nie an beiden Stellen (K-16)
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/tickets/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );
  const erstelltVon = (z: Zeile) => `${datumKurz(z.erstelltAm, 'de')} ${lokaleTeile(z.erstelltAm).jahr}, ${uhrzeit(z.erstelltAm, 'de')}`;
  const ansehen = (z: Zeile) => (
    <Button asChild variant="outline" size="icon">
      <NextLink href={`/verwaltung/tickets/${z.id}`}>
        <Eye aria-hidden />
        <span className="sr-only">{t('aktionAnsehen', { titel: z.titel })}</span>
      </NextLink>
    </Button>
  );

  // Telefon: Die ganze Zeile öffnet das Ticket, die Kante links zeigt die Priorität wie in der Tabelle (H-B06, K-16, ADR 0055)
  const mobil = (
    <Listenreihe>
      {zeilen.map((z) => (
        <ListenKarte
          key={z.id}
          titel={z.titel}
          href={`/verwaltung/tickets/${z.id}`}
          oeffnen={t('aktionAnsehen', { titel: z.titel })}
          bild={
            <span
              className={cn(
                'grid h-full place-items-center border-l-8 bg-papier zeit text-18 whitespace-nowrap',
                PRIORITAET_KANTE[z.prioritaet],
              )}
            >
              {ticketNummer(z.nummer)}
            </span>
          }
          angaben={[
            {
              label: t('spalte.status'),
              wert: <Statusstern ton={STATUS_STERN[z.status]}>{t(`status.${z.status}`)}</Statusstern>,
            },
            {
              label: t('spalte.prioritaet'),
              zeigen: true,
              wert: (
                <span className={z.prioritaet === 'hoch' ? 'font-bold text-fehler' : undefined}>{t(`prioritaet.${z.prioritaet}`)}</span>
              ),
            },
            { label: t('spalte.typ'), wert: t(`typ.${z.typ}`) },
            ...(z.organisation ? [{ label: t('spalte.organisation'), wert: z.organisation.toUpperCase() }] : []),
            ...(z.kategorie ? [{ label: t('spalte.typ'), wert: z.kategorie }] : []),
            { label: t('spalte.erstellt'), wert: datumKnapp(z.erstelltAm), zahl: true },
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
        einleitung={t('einleitung')}
        aktion={darfAnlegen && !leer ? anlegen : null}
      />

      {wand.length ? (
        <Faecherwand
          zettel
          titel={t('faecher')}
          faecher={[undefined, ...TICKET_STATUS].map((f) => ({
            schluessel: f ?? 'alle',
            label: f ? t(`status.${f}`) : t('filter.alle'),
            zusatz: t('fachZusatz'),
            anzahl: f ? wand.filter((z) => z.status === f).length : wand.length,
            href: f ? `/verwaltung/tickets?status=${f}` : '/verwaltung/tickets',
            aktiv: filter.status === f,
            fuellung: f ? STATUS_FUELLUNG[f] : 'fill-gold',
          }))}
        />
      ) : null}

      <form
        method="get"
        action="/verwaltung/tickets"
        aria-label={t('filter.titel')}
        className="relative flex items-end gap-x-3 gap-y-3 max-md:-mx-4 max-md:snap-x max-md:scroll-px-4 max-md:overflow-x-auto max-md:px-4 max-md:py-1 md:flex-wrap md:gap-x-4 max-md:[&>*]:shrink-0 max-md:[&>label]:w-42 max-md:[&>label]:flex-none max-md:[&>label]:snap-start"
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-16 font-bold md:max-w-64">
          {t('filter.status')}
          <select name="status" defaultValue={filter.status ?? ''} className={cn(feld, 'w-full')}>
            <option value="">{t('filter.alle')}</option>
            {TICKET_STATUS.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-16 font-bold md:max-w-64">
          {t('filter.prioritaet')}
          <select name="prioritaet" defaultValue={filter.prioritaet ?? ''} className={cn(feld, 'w-full')}>
            <option value="">{t('filter.alle')}</option>
            {TICKET_PRIORITAETEN.map((p) => (
              <option key={p} value={p}>
                {t(`prioritaet.${p}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-16 font-bold md:max-w-64">
          {t('filter.typ')}
          <select name="typ" defaultValue={filter.typ ?? ''} className={cn(feld, 'w-full')}>
            <option value="">{t('filter.alle')}</option>
            {TICKET_TYPEN.map((y) => (
              <option key={y} value={y}>
                {t(`typ.${y}`)}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline" className="self-end">
          {t('filter.absenden')}
        </Button>
        {filterAktiv ? (
          <Button asChild variant="link" className="min-h-12">
            <NextLink href="/verwaltung/tickets">{t('filter.zuruecksetzen')}</NextLink>
          </Button>
        ) : null}
      </form>

      {/* Die Zählzeile nur bei Treffern; der Leerzustand steht darunter (DP-C1 N2) */}
      {zeilen.length > 0 ? (
        <p className="text-16 text-tinte-2 tabular-nums" role="status">
          {t('anzahl', { anzahl: zeilen.length })}
        </p>
      ) : null}

      {leer ? (
        <ListenLeer text={filterAktiv ? t('leerMitFilter') : t('leer')} aktion={darfAnlegen ? anlegen : undefined} />
      ) : (
        <TabellenRahmen beschriftung={t('tabelle')} mobil={mobil}>
          <table className="w-full min-w-220 border-collapse text-left">
            <caption className="sr-only">{t('tabelle')}</caption>
            <thead className="tabellenkopf">
              <tr>
                {(['titel', 'typ', 'prioritaet', 'status', 'organisation', 'erstellt', 'aktion'] as const).map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zeilen.map((z) => (
                <tr key={z.id} className="border-t border-linie align-middle">
                  <th scope="row" className={cn('border-l-8 px-4 py-3 text-left font-bold', PRIORITAET_KANTE[z.prioritaet])}>
                    <span className="block zeit text-24 leading-tight">{ticketNummer(z.nummer)}</span>
                    {z.titel}
                    {z.kategorie ? <span className="block text-16 font-normal text-tinte-2">{z.kategorie}</span> : null}
                  </th>
                  <td className="px-4 py-3">{t(`typ.${z.typ}`)}</td>
                  <td className="px-4 py-3">
                    <span className={cn(PILLE, PRIORITAET_TON[z.prioritaet])}>{t(`prioritaet.${z.prioritaet}`)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(PILLE, STATUS_TON[z.status])}>{t(`status.${z.status}`)}</span>
                  </td>
                  <td className="px-4 py-3">{z.organisation ? z.organisation.toUpperCase() : t('allgemeinKurz')}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{erstelltVon(z)}</td>
                  <td className="px-4 py-3">{ansehen(z)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabellenRahmen>
      )}
    </>
  );
}
