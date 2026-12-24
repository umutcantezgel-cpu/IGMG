import { Eye, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { BeitragsTitel } from '@/components/verwaltung/schaufenster/BeitragsTitel';
import { NachrichtFenster } from '@/components/verwaltung/schaufenster/Schaufenster';
import { Meldung } from '@/components/verwaltung/Meldung';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { eintragsmenue } from '@/components/verwaltung/register/eintragsmenue';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { Zeilenfliese } from '@/components/verwaltung/register/Zeilenfliese';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { darf, organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { endgueltigLoeschen, inPapierkorb, wiederherstellen } from '@/server/actions/neuigkeiten';
import { ladeVerwaltungsListe } from '@/server/queries/verwaltung/neuigkeiten';

const pille = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap';

type Zeile = Awaited<ReturnType<typeof ladeVerwaltungsListe>>[number];

/** Verwaltung › Neuigkeiten (design/Dashboard.dc.html section=news, Blatt V03): Tabelle, Papierkorb. */
export default async function NeuigkeitenVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/neuigkeiten'>) {
  const a = await verlangeSeitenRecht('nachricht.lesen');
  const papierkorb = (await searchParams).ansicht === 'papierkorb';
  // Organisationsredaktion sieht nur die eigene Organisation (K-06)
  const filter = organisationsFilter(a.rollen, 'nachricht.lesen');
  const [t, tk, liste] = await Promise.all([
    getTranslations('verwaltung.neuigkeiten'),
    getTranslations('karten'),
    ladeVerwaltungsListe(papierkorb, filter),
  ]);
  const darfAnlegen = organisationsFilter(a.rollen, 'nachricht.bearbeiten')?.length !== 0;
  const ansichten = [
    { schluessel: 'aktiv', label: t('ansichtAktiv'), href: '/verwaltung/neuigkeiten', aktiv: !papierkorb },
    { schluessel: 'papierkorb', label: t('ansichtPapierkorb'), href: '/verwaltung/neuigkeiten?ansicht=papierkorb', aktiv: papierkorb },
  ];
  const tg = await getTranslations('verwaltung.shell');
  const leer = liste.length === 0;
  // Anlegen steht im Kopf oder – bei leerer Liste – im Leerzustand, nie an beiden Stellen (K-16)
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/neuigkeiten/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );

  /** Rechte je Zeile: gleich in der Tabelle und im Menü am Telefon */
  const rechte = (z: Zeile) => ({
    bearbeiten: darf(a.rollen, 'nachricht.bearbeiten', { organisation: z.organisation }),
    loeschen: darf(a.rollen, 'nachricht.loeschen', { organisation: z.organisation }),
  });
  /** Knöpfe einer Tabellenzeile */
  const aktionen = (z: Zeile) => {
    const { bearbeiten: darfBearbeiten, loeschen: darfLoeschen } = rechte(z);
    return papierkorb ? (
      <>
        {darfBearbeiten ? (
          <form action={wiederherstellen}>
            <input type="hidden" name="id" value={z.id} />
            <Button type="submit" variant="outline" size="icon">
              <RotateCcw aria-hidden />
              <span className="sr-only">{t('aktionWiederherstellen', { titel: z.titel })}</span>
            </Button>
          </form>
        ) : null}
        {darfLoeschen ? (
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
    ) : (
      <>
        <Button asChild variant="outline" size="icon">
          <NextLink href={`/verwaltung/neuigkeiten/${z.id}`}>
            {darfBearbeiten ? <Pencil aria-hidden /> : <Eye aria-hidden />}
            <span className="sr-only">{t('aktionBearbeiten', { titel: z.titel })}</span>
          </NextLink>
        </Button>
        {darfLoeschen ? (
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
  };

  const beispiel = <span className={cn(pille, 'bg-warnung-toenung font-text tracking-normal text-warnung')}>{t('status.beispiel')}</span>;
  // Die Liste steht nach Datum, neueste zuerst: Der erste veröffentlichte Beitrag steht auf der Website vorn
  const vorn = papierkorb ? undefined : liste.find((z) => z.status === 'veroeffentlicht');

  const status = (z: Zeile, karte = false) => (
    <Statusstern ton={z.status === 'veroeffentlicht' ? 'gut' : 'offen'} nurStern={karte && z.status === 'veroeffentlicht'}>
      {t(`status.${z.status}`)}
    </Statusstern>
  );

  // Telefon: Die ganze Zeile öffnet die Nachricht, Papierkorb und Löschen liegen im Menü der drei Punkte (H-B06, ADR 0055)
  const mobil = (
    <Listenreihe>
      {liste.map((z) => (
        <ListenKarte
          wandert={z.id}
          key={z.id}
          id={z.id}
          name={z.titel}
          titel={z.titel}
          href={papierkorb ? undefined : `/verwaltung/neuigkeiten/${z.id}`}
          oeffnen={t('aktionBearbeiten', { titel: z.titel })}
          bild={<Zeilenfliese kennung={z.slug} blass={papierkorb || z.status !== 'veroeffentlicht'} />}
          angaben={[
            { label: t('spalte.status'), wert: status(z, true) },
            {
              label: papierkorb ? t('spalte.imPapierkorbSeit') : t('spalte.datum'),
              wert: datumKnapp(papierkorb && z.imPapierkorbSeit ? z.imPapierkorbSeit : z.datum),
              zahl: true,
              zeigen: papierkorb,
            },
            {
              label: t('spalte.kategorie'),
              wert: [z.organisation?.toUpperCase(), tk(`nkat_${z.kategorie}`)].filter(Boolean).join(' '),
            },
            ...(z.istBeispiel ? [{ label: t('spalte.status'), wert: t('status.beispiel') }] : []),
          ]}
          menue={eintragsmenue({
            id: z.id,
            titel: z.titel,
            papierkorb,
            ...rechte(z),
            website: z.status === 'veroeffentlicht' ? `/nachrichten/${z.slug}` : undefined,
            aktionen: { inPapierkorb, wiederherstellen, endgueltigLoeschen },
            t,
          })}
        />
      ))}
    </Listenreihe>
  );

  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} aktion={darfAnlegen && !leer ? anlegen : null} />
      {vorn ? <NachrichtFenster titel={vorn.titel} slug={vorn.slug} datum={vorn.datum} /> : null}
      <StandReiter titel={t('ansichten')} reiter={ansichten} />
      {papierkorb ? <Meldung art="info">{t('papierkorbHinweis')}</Meldung> : null}
      {leer ? (
        <ListenLeer text={papierkorb ? t('leerPapierkorb') : t('leer')} aktion={darfAnlegen && !papierkorb ? anlegen : undefined} />
      ) : (
        <TabellenRahmen folge={liste.map((z) => z.id).join('|')} beschriftung={t('titel')} mobil={mobil}>
          <table className="w-full min-w-192 border-collapse text-left">
            <thead className="tabellenkopf">
              <tr>
                {(['titel', 'datum', 'kategorie', 'status', 'aktionen'] as const).map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                    {s === 'datum' && papierkorb ? t('spalte.imPapierkorbSeit') : t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((z) => (
                <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
                  <th scope="row" className="py-2 pr-4 pl-2">
                    <BeitragsTitel kennung={z.slug} blass={papierkorb || z.status !== 'veroeffentlicht'}>
                      <span>{z.titel}</span>
                      {z.istBeispiel ? beispiel : null}
                    </BeitragsTitel>
                  </th>
                  <td className="px-4 py-3">{datumOhneWochentag(papierkorb && z.imPapierkorbSeit ? z.imPapierkorbSeit : z.datum, 'de')}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold">{z.organisation ? z.organisation.toUpperCase() : t('allgemein')}</span>
                    <span className="block text-16 text-tinte-2">{tk(`nkat_${z.kategorie}`)}</span>
                  </td>
                  <td className="px-4 py-3">{status(z)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">{aktionen(z)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabellenRahmen>
      )}
    </>
  );
}
