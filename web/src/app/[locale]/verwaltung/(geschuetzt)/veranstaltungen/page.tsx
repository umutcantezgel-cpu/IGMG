import { CalendarPlus, Eye, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { Button } from '@/components/ui/button';
import { BeitragsTitel, terminTon } from '@/components/verwaltung/schaufenster/BeitragsTitel';
import { TerminFenster } from '@/components/verwaltung/schaufenster/Schaufenster';
import { Meldung } from '@/components/verwaltung/Meldung';
import { KUERZEL_TON } from '@/components/verwaltung/organisationTon';
import { KENNUNG } from '@/components/verwaltung/seiteninhalte-organisationen/bereiche';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { datumKnapp, monatKurz } from '@/components/verwaltung/register/datum';
import { eintragsmenue } from '@/components/verwaltung/register/eintragsmenue';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { Zeilenfliese } from '@/components/verwaltung/register/Zeilenfliese';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumKurz, datumLang, zeitspanne } from '@/lib/i18n/format';
import { lokaleTeile } from '@/lib/termine';
import { darf, organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { endgueltigLoeschen, inPapierkorb, wiederherstellen } from '@/server/actions/veranstaltungen';
import { ladeVerwaltungsListe } from '@/server/queries/verwaltung/veranstaltungen';

const pille = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap';

type Zeile = Awaited<ReturnType<typeof ladeVerwaltungsListe>>[number];

/**
 * Knöpfe einer Tabellenzeile (Bearbeiten, Papierkorb, Wiederherstellen, endgültig löschen); am Telefon liegen dieselben
 * Aktionen im Menü der drei Punkte (`eintragsmenue`). Die Rechte gibt die Seite vor.
 */
async function ZeilenAktionen({
  z,
  papierkorb,
  bearbeiten,
  loeschen,
}: {
  z: Zeile;
  papierkorb: boolean;
  bearbeiten: boolean;
  loeschen: boolean;
}) {
  const t = await getTranslations('verwaltung.veranstaltungen');
  if (papierkorb) {
    return (
      <>
        {bearbeiten ? (
          <form action={wiederherstellen}>
            <input type="hidden" name="id" value={z.id} />
            <Button type="submit" variant="outline" size="icon">
              <RotateCcw aria-hidden />
              <span className="sr-only">{t('aktionWiederherstellen', { titel: z.titel })}</span>
            </Button>
          </form>
        ) : null}
        {loeschen ? (
          <LoeschenBestaetigen
            id={z.id}
            aktion={endgueltigLoeschen}
            texte={{
              ausloeser: t('aktionLoeschen', { titel: z.titel }),
              titel: t('loeschenTitel'),
              text: t('loeschenText', { titel: z.titel }),
              bestaetigen: t('endgueltigLoeschen'),
              abbrechen: t('abbrechen'),
            }}
          />
        ) : null}
      </>
    );
  }
  return (
    <>
      <Button asChild variant="outline" size="icon">
        <NextLink href={`/verwaltung/veranstaltungen/${z.id}`}>
          {bearbeiten ? <Pencil aria-hidden /> : <Eye aria-hidden />}
          <span className="sr-only">{t('aktionBearbeiten', { titel: z.titel })}</span>
        </NextLink>
      </Button>
      {bearbeiten ? (
        <Button asChild variant="outline" size="icon">
          <NextLink href={`/verwaltung/veranstaltungen/neu?von=${z.id}`} prefetch={false}>
            <CalendarPlus aria-hidden />
            <span className="sr-only">{t('aktionNochmal', { titel: z.titel })}</span>
          </NextLink>
        </Button>
      ) : null}
      {loeschen ? (
        <form action={inPapierkorb}>
          <input type="hidden" name="id" value={z.id} />
          <Button
            type="submit"
            variant="outline"
            size="icon"
            className="hover:border-fehler hover:bg-fehler-toenung hover:text-fehler focus-visible:text-fehler"
          >
            <Trash2 aria-hidden />
            <span className="sr-only">{t('aktionPapierkorb', { titel: z.titel })}</span>
          </Button>
        </form>
      ) : null}
    </>
  );
}

/** Verwaltung › Veranstaltungen (design/Dashboard.dc.html section=events, Blatt V02): Tabelle, Papierkorb. */
export default async function VeranstaltungenVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/veranstaltungen'>) {
  const a = await verlangeSeitenRecht('veranstaltung.lesen');
  const papierkorb = (await searchParams).ansicht === 'papierkorb';
  // Organisationsredaktion sieht nur die eigene Organisation (K-06, Befund SP-P3 M1)
  const filter = organisationsFilter(a.rollen, 'veranstaltung.lesen');
  const [t, tk, tg, liste] = await Promise.all([
    getTranslations('verwaltung.veranstaltungen'),
    getTranslations('karten'),
    getTranslations('verwaltung.shell'),
    ladeVerwaltungsListe(papierkorb, filter),
  ]);
  const darfAnlegen = organisationsFilter(a.rollen, 'veranstaltung.bearbeiten')?.length !== 0;
  const ansichten = [
    { schluessel: 'aktiv', label: t('ansichtAktiv'), href: '/verwaltung/veranstaltungen', aktiv: !papierkorb },
    { schluessel: 'papierkorb', label: t('ansichtPapierkorb'), href: '/verwaltung/veranstaltungen?ansicht=papierkorb', aktiv: papierkorb },
  ];

  const rechte = (z: Zeile) => ({
    bearbeiten: darf(a.rollen, 'veranstaltung.bearbeiten', { organisation: z.organisation }),
    loeschen: darf(a.rollen, 'veranstaltung.loeschen', { organisation: z.organisation }),
  });
  const datum = (z: Zeile) =>
    papierkorb && z.imPapierkorbSeit ? (
      datumLang(z.imPapierkorbSeit, 'de')
    ) : (
      <span className="flex flex-col items-start gap-1 text-16 whitespace-nowrap text-tinte-2 tabular-nums">
        <span>
          {datumKurz(z.beginn, 'de')} {lokaleTeile(z.beginn).jahr}
        </span>
        <span>{zeitspanne(z.beginn, z.ende, 'de')}</span>
        {z.wiederkehrend ? <span>{t('wiederkehrend')}</span> : null}
      </span>
    );
  const orgPille = (z: Zeile) =>
    z.organisation ? (
      <span className={cn(pille, KUERZEL_TON[z.organisation])}>{KENNUNG[z.organisation]}</span>
    ) : (
      <span className={cn(pille, 'bg-sand text-tinte-2')}>{t('allgemein')}</span>
    );
  const kategorie = (z: Zeile) => (
    <>
      {orgPille(z)}
      <span className="block text-16 text-tinte-2">{tk(`kat_${z.kategorie}`)}</span>
    </>
  );
  // In „Aktuell“ zeigt der Status nur den Stern; im Papierkorb steht zusätzlich kommend/vergangen darunter
  const status = (z: Zeile, karte = false) => (
    <>
      <Statusstern ton={z.status === 'veroeffentlicht' ? 'gut' : 'offen'} nurStern={karte && !papierkorb && z.status === 'veroeffentlicht'}>
        {t(`status.${z.status}`)}
      </Statusstern>
      {papierkorb ? <span className="block text-16 text-tinte-2">{t(z.vergangen ? 'status.vergangen' : 'status.kommend')}</span> : null}
    </>
  );
  const teilnehmer = (z: Zeile) =>
    !z.anmeldungAktiv
      ? t('keineAnmeldung')
      : z.plaetze !== null
        ? `${z.angemeldet} / ${z.plaetze}`
        : t('unbegrenzt', { angemeldet: z.angemeldet });
  const leer = liste.length === 0;
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/veranstaltungen/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );

  // Aktuell: kommende und vergangene Veranstaltungen als Gruppen, leere Gruppen entfallen (H-C04); der Papierkorb bleibt ungegliedert
  const gruppen = papierkorb
    ? null
    : (['kommend', 'vergangen'] as const)
        .map((g) => ({ g, eintraege: liste.filter((z) => z.vergangen === (g === 'vergangen')) }))
        .filter((gruppe) => gruppe.eintraege.length > 0);

  const beispiel = <span className={cn(pille, 'bg-warnung-toenung font-text tracking-normal text-warnung')}>{t('status.beispiel')}</span>;
  const blass = (z: Zeile) => papierkorb || z.vergangen || z.status !== 'veroeffentlicht';
  const naechste = papierkorb ? [] : liste.filter((z) => !z.vergangen && z.status === 'veroeffentlicht').slice(0, 3);

  const zeile = (z: Zeile) => (
    <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
      <th scope="row" className="py-2 pr-3 pl-2">
        <BeitragsTitel klein kennung={z.slug} ton={terminTon(z.organisation)} blass={blass(z)}>
          <span>{z.titel}</span>
          {z.istBeispiel ? beispiel : null}
        </BeitragsTitel>
      </th>
      <td className="px-2 py-3 tabular-nums">
        <span className="flex items-center gap-2">
          {papierkorb ? null : (
            <span aria-hidden className={cn('w-11 shrink-0 zeit text-36 leading-none', z.vergangen && 'text-tinte-3')}>
              {lokaleTeile(z.beginn).tag}
            </span>
          )}
          {datum(z)}
        </span>
      </td>
      <td className="px-2 py-3">{kategorie(z)}</td>
      <td className="px-2 py-3">{status(z)}</td>
      <td className="px-2 py-3 tabular-nums">{teilnehmer(z)}</td>
      <td className="py-3 pl-1">
        <div className="flex gap-1">
          <ZeilenAktionen z={z} papierkorb={papierkorb} {...rechte(z)} />
        </div>
      </td>
    </tr>
  );

  // Telefon: Die ganze Zeile öffnet die Veranstaltung, links steht der Tag wie auf dem Kalenderblatt (H-C04, ADR 0055)
  const tagesblatt = (z: Zeile) => (
    <span
      aria-hidden
      data-vorbei={z.vergangen || undefined}
      className={cn('listentag', z.organisation ? KUERZEL_TON[z.organisation] : 'bg-gruen-100 text-gruen-950')}
    >
      <span className="zeit text-30 leading-none">{lokaleTeile(z.beginn).tag}</span>
      <span className="text-16 leading-none font-bold">{monatKurz(z.beginn)}</span>
    </span>
  );
  const jahr = lokaleTeile(new Date()).jahr;
  /** Tag und Monat stehen links auf dem Blatt: sichtbar bleiben Wochentag und Uhrzeit, das Jahr nur, wenn es nicht das laufende ist */
  const terminZeile = (z: Zeile) => {
    const tag = datumKurz(z.beginn, 'de');
    const voll = `${tag} ${lokaleTeile(z.beginn).jahr}, `;
    return z.vergangen || lokaleTeile(z.beginn).jahr !== jahr ? (
      `${voll}${zeitspanne(z.beginn, z.ende, 'de')}`
    ) : (
      <>
        <span className="sr-only">{voll}</span>
        <span aria-hidden>{tag.split(',')[0]} </span>
        <span className="whitespace-nowrap">{zeitspanne(z.beginn, z.ende, 'de')}</span>
      </>
    );
  };
  const karte = (z: Zeile) => (
    <ListenKarte
      wandert={z.id}
      key={z.id}
      id={z.id}
      name={z.titel}
      titel={z.titel}
      ebene={papierkorb ? 2 : 3}
      href={papierkorb ? undefined : `/verwaltung/veranstaltungen/${z.id}`}
      oeffnen={t('aktionBearbeiten', { titel: z.titel })}
      bild={papierkorb ? <Zeilenfliese kennung={z.slug} ton={terminTon(z.organisation)} blass /> : tagesblatt(z)}
      angaben={[
        { label: t('spalte.status'), wert: status(z, true) },
        papierkorb && z.imPapierkorbSeit
          ? { label: t('spalte.imPapierkorbSeit'), wert: datumKnapp(z.imPapierkorbSeit), zahl: true, zeigen: true }
          : {
              label: t('spalte.datum'),
              wert: terminZeile(z),
              zahl: true,
            },
        ...(z.wiederkehrend && !papierkorb ? [{ label: t('spalte.datum'), wert: t('wiederkehrend') }] : []),
        {
          label: t('spalte.kategorie'),
          wert: [z.organisation ? KENNUNG[z.organisation] : null, tk(`kat_${z.kategorie}`)].filter(Boolean).join(' '),
        },
        ...(z.istBeispiel ? [{ label: t('spalte.status'), wert: t('status.beispiel') }] : []),
        ...(z.anmeldungAktiv ? [{ label: t('spalte.teilnehmer'), wert: teilnehmer(z), zahl: true, zeigen: true }] : []),
      ]}
      menue={eintragsmenue({
        id: z.id,
        titel: z.titel,
        papierkorb,
        ...rechte(z),
        website: z.status === 'veroeffentlicht' ? `/veranstaltungen/${z.slug}` : undefined,
        nochmal: { href: `/verwaltung/veranstaltungen/neu?von=${z.id}`, wort: t('nochmal') },
        aktionen: { inPapierkorb, wiederherstellen, endgueltigLoeschen },
        t,
      })}
    />
  );
  const mobil = gruppen ? (
    <div className="flex flex-col gap-10">
      {gruppen.map(({ g, eintraege }) => (
        <section key={g} aria-labelledby={`veranstaltungen-${g}`} className="flex flex-col gap-3">
          <h2 id={`veranstaltungen-${g}`} className="text-24">
            {t(`status.${g}`)}
          </h2>
          <Listenreihe>{eintraege.map(karte)}</Listenreihe>
        </section>
      ))}
    </div>
  ) : (
    <Listenreihe>{liste.map(karte)}</Listenreihe>
  );

  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} aktion={darfAnlegen && !papierkorb && !leer ? anlegen : null} />
      {naechste.length ? <TerminFenster termine={naechste} /> : null}
      <StandReiter titel={t('ansichten')} reiter={ansichten} />
      {papierkorb ? <Meldung art="info">{t('papierkorbHinweis')}</Meldung> : null}
      {leer ? (
        <ListenLeer text={papierkorb ? t('leerPapierkorb') : t('leer')} aktion={darfAnlegen && !papierkorb ? anlegen : undefined} />
      ) : (
        <TabellenRahmen folge={liste.map((z) => z.id).join('|')} beschriftung={t('titel')} mobil={mobil}>
          <table className="w-full min-w-220 border-collapse text-left">
            <thead className="tabellenkopf">
              <tr>
                {(['titel', 'datum', 'kategorie', 'status', 'teilnehmer', 'aktionen'] as const).map((s) => (
                  <th key={s} scope="col" className="px-2 py-3 text-16 font-bold">
                    {s === 'datum' && papierkorb ? t('spalte.imPapierkorbSeit') : t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            {gruppen ? (
              gruppen.map(({ g, eintraege }) => (
                <tbody key={g}>
                  <tr className="border-t border-linie">
                    <th scope="rowgroup" colSpan={6} className="bg-papier px-2 py-2 text-left text-16 font-bold text-tinte-2">
                      {t(`status.${g}`)}
                    </th>
                  </tr>
                  {eintraege.map(zeile)}
                </tbody>
              ))
            ) : (
              <tbody>{liste.map(zeile)}</tbody>
            )}
          </table>
        </TabellenRahmen>
      )}
    </>
  );
}
