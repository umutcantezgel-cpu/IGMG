import { ArrowLeft, ArrowRight, Eye, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { PILLE, PRIORITAET_KANTE, PRIORITAET_TON, STATUS_FUELLUNG, ticketNummer } from '@/components/verwaltung/tickets/anzeige';
import { Faecherwand } from '@/components/verwaltung/brief/Faecherwand';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { type Leiste } from '@/components/verwaltung/tickets/leisten';
import { Zettelbrett } from '@/components/verwaltung/tickets/Zettelbrett';
import { Statusstern, TICKET_STERN } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { lokaleTeile } from '@/lib/termine';
import { aendereTicket } from '@/server/actions/tickets';
import { cn } from '@/lib/utils';
import { listenFilterSchema, TICKET_PRIORITAETEN, TICKET_STATUS, TICKET_TYPEN } from '@/lib/validierung/ticket';
import { darfBearbeiten, ladeTicketListe } from '@/server/queries/verwaltung/tickets';

const feld = 'min-h-12 rounded-md border border-rand bg-weiss px-3.5 text-18 text-tinte';

type Zeile = Awaited<ReturnType<typeof ladeTicketListe>>[number];

/** So viele gelöste Tickets hängen höchstens am Brett, die übrigen stehen in der Liste */
const GELOESTE = 6;

/**
 * Verwaltung › Tickets (V10): zuerst das Zettelbrett (Welle 28), je Stand eine Leiste. Mit `ansicht=liste` oder einem Filter steht die
 * Liste da, nach Status, Priorität und Typ über Suchparameter (GET-Formular wie im Audit-Log), auch mit den geschlossenen.
 * Keine Kontaktangaben in Brett und Liste (G-07). Die Organisationsredaktion sieht nur Tickets ihrer Organisation
 * oder ohne Organisation (K-06); das setzt die Abfrage durch.
 */
export default async function TicketsVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/tickets'>) {
  const a = await verlangeSeitenRecht('ticket.lesen');
  const suche = await searchParams;
  const filter = listenFilterSchema.parse(suche);
  const filterAktiv = Boolean(filter.status || filter.prioritaet || filter.typ);
  // Die Fächer zählen alle sichtbaren Tickets je Stand; ohne Filter genügt die eine Abfrage
  const [t, zeilen, alle] = await Promise.all([
    getTranslations('verwaltung.tickets'),
    ladeTicketListe(filter, a),
    filterAktiv ? ladeTicketListe({}, a) : null,
  ]);
  const wand = alle ?? zeilen;
  const amBrett = !filterAktiv && suche.ansicht !== 'liste' && zeilen.length > 0;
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
          wandert={z.id}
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
              wert: <Statusstern ton={TICKET_STERN[z.status]}>{t(`status.${z.status}`)}</Statusstern>,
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

  /** Dringendes zuerst (sortiert das Brett), Gelöstes nach der letzten Änderung */
  const brett = () => {
    const geloest = zeilen.filter((z) => z.status === 'geloest').sort((x, y) => +y.aktualisiertAm - +x.aktualisiertAm);
    const haengen = [...zeilen.filter((z) => z.status === 'offen' || z.status === 'in_bearbeitung'), ...geloest.slice(0, GELOESTE)];
    const geschlossen = zeilen.filter((z) => z.status === 'geschlossen').length;
    return (
      <div className="flex flex-col gap-4">
        <Zettelbrett
          aktion={aendereTicket}
          weitere={Math.max(0, geloest.length - GELOESTE)}
          zettel={haengen.map((z) => ({
            id: z.id,
            nummer: z.nummer,
            titel: z.titel,
            prioritaet: z.prioritaet,
            status: z.status as Leiste,
            angaben: [
              z.typ === 'intern' ? null : t(`typ.${z.typ}`),
              z.kategorie,
              z.organisation?.toUpperCase(),
              datumKnapp(z.erstelltAm),
            ].filter((x) => x != null),
            bearbeiten: darfBearbeiten(a, z.organisation),
          }))}
        />
        <Button asChild variant="link" className="min-h-12 self-start">
          <NextLink href="/verwaltung/tickets?ansicht=liste">
            {geschlossen ? t('brett.listeMit', { anzahl: geschlossen }) : t('brett.liste')}
            <ArrowRight aria-hidden />
          </NextLink>
        </Button>
      </div>
    );
  };

  const liste = () => (
    <>
      {wand.length ? (
        <Faecherwand
          zettel
          titel={t('faecher')}
          faecher={[undefined, ...TICKET_STATUS].map((f) => ({
            schluessel: f ?? 'alle',
            label: f ? t(`status.${f}`) : t('filter.alle'),
            zusatz: t('fachZusatz'),
            anzahl: f ? wand.filter((z) => z.status === f).length : wand.length,
            href: f ? `/verwaltung/tickets?status=${f}` : '/verwaltung/tickets?ansicht=liste',
            aktiv: filter.status === f,
            fuellung: f ? STATUS_FUELLUNG[f] : 'fill-gold',
          }))}
        />
      ) : null}

      <Button asChild variant="link" className="min-h-12 self-start">
        <NextLink href="/verwaltung/tickets">
          <ArrowLeft aria-hidden />
          {t('brett.zumBrett')}
        </NextLink>
      </Button>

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
        <input type="hidden" name="ansicht" value="liste" />
        <Button type="submit" variant="outline" className="self-end">
          {t('filter.absenden')}
        </Button>
        {filterAktiv ? (
          <Button asChild variant="link" className="min-h-12">
            <NextLink href="/verwaltung/tickets?ansicht=liste">{t('filter.zuruecksetzen')}</NextLink>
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
        <TabellenRahmen folge={zeilen.map((z) => z.id).join('|')} beschriftung={t('tabelle')} mobil={mobil}>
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
                <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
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
                    <Statusstern ton={TICKET_STERN[z.status]} className="whitespace-nowrap">
                      {t(`status.${z.status}`)}
                    </Statusstern>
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

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.kommunikation')}
        einleitung={t('einleitung')}
        aktion={darfAnlegen && !leer ? anlegen : null}
      />

      {amBrett ? brett() : liste()}
    </>
  );
}
