import { Eye, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { inWorten } from '@/components/verwaltung/ankuendigungen/laufzeit';
import { Zettelbild } from '@/components/verwaltung/ankuendigungen/Zettelbild';
import { Anschlagbrett } from '@/components/verwaltung/schaufenster/Schaufenster';
import { Meldung } from '@/components/verwaltung/Meldung';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { eintragsmenue } from '@/components/verwaltung/register/eintragsmenue';
import { Statusstern, type SternTon } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { uhrzeit } from '@/lib/i18n/format';
import { darf, organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { endgueltigLoeschen, inPapierkorb, wiederherstellen } from '@/server/actions/ankuendigungen';
import { ladeVerwaltungsListe, type Zustand } from '@/server/queries/verwaltung/ankuendigungen';

const pille = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap';
const ZUSTAND_STERN: Record<Zustand, SternTon> = { aktiv: 'gut', geplant: 'warnung', entwurf: 'offen', abgelaufen: 'offen' };
type Zeile = Awaited<ReturnType<typeof ladeVerwaltungsListe>>[number];

/** Verwaltung › Ankündigungen (V04): Liste mit Zustand und Priorität, Papierkorb, endgültiges Löschen mit Rückfrage. */
export default async function AnkuendigungenVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/ankuendigungen'>) {
  const a = await verlangeSeitenRecht('ankuendigung.lesen');
  const papierkorb = (await searchParams).ansicht === 'papierkorb';
  // Organisationsredaktion sieht nur die eigene Organisation (K-06)
  const filter = organisationsFilter(a.rollen, 'ankuendigung.lesen');
  const [t, liste] = await Promise.all([getTranslations('verwaltung.ankuendigungen'), ladeVerwaltungsListe(papierkorb, filter)]);
  const darfAnlegen = organisationsFilter(a.rollen, 'ankuendigung.bearbeiten')?.length !== 0;
  const ansichten = [
    { schluessel: 'aktiv', label: t('ansichtAktiv'), href: '/verwaltung/ankuendigungen', aktiv: !papierkorb },
    { schluessel: 'papierkorb', label: t('ansichtPapierkorb'), href: '/verwaltung/ankuendigungen?ansicht=papierkorb', aktiv: papierkorb },
  ];
  const tg = await getTranslations('verwaltung.shell');
  const leer = liste.length === 0;
  // Anlegen steht im Kopf oder – bei leerer Liste – im Leerzustand, nie an beiden Stellen (K-16)
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/ankuendigungen/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );

  /** Rechte je Zeile: gleich in der Tabelle und im Menü am Telefon */
  const rechte = (z: Zeile) => ({
    bearbeiten: darf(a.rollen, 'ankuendigung.bearbeiten', { organisation: z.organisation }),
    loeschen: darf(a.rollen, 'ankuendigung.loeschen', { organisation: z.organisation }),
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
          <NextLink href={`/verwaltung/ankuendigungen/${z.id}`}>
            {darfBearbeiten ? <Pencil aria-hidden /> : <Eye aria-hidden />}
            <span className="sr-only">
              {darfBearbeiten ? t('aktionBearbeiten', { titel: z.titel }) : t('aktionAnsehen', { titel: z.titel })}
            </span>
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

  const aktive = papierkorb ? [] : liste.filter((z) => z.zustand === 'aktiv').slice(0, 6);

  /** Hängt gerade nicht: Entwurf, abgelaufen oder im Papierkorb */
  const blass = (z: Zeile) => papierkorb || z.zustand === 'entwurf' || z.zustand === 'abgelaufen';
  const stand = (z: Zeile, karte = false) => (
    <Statusstern ton={ZUSTAND_STERN[z.zustand]} nurStern={karte && z.zustand === 'aktiv'}>
      {t(`zustand.${z.zustand}`)}
    </Statusstern>
  );
  const prioritaet = (z: Zeile) => (
    <span className={z.prioritaet === 'hoch' ? 'font-bold text-fehler' : undefined}>{t(`prioritaet.${z.prioritaet}`)}</span>
  );

  const zeitKurz = (d: Date) => `${datumKnapp(d)}, ${uhrzeit(d, 'de')}`;
  // Telefon: Die ganze Zeile öffnet die Ankündigung, Papierkorb und Löschen liegen im Menü der drei Punkte (H-B06, ADR 0055)
  const mobil = (
    <Listenreihe>
      {liste.map((z) => {
        const recht = rechte(z);
        return (
          <ListenKarte
            wandert={z.id}
            key={z.id}
            id={z.id}
            name={z.titel}
            titel={z.titel}
            href={papierkorb ? undefined : `/verwaltung/ankuendigungen/${z.id}`}
            bild={<Zettelbild kennung={z.id} prioritaet={z.prioritaet} blass={blass(z)} />}
            oeffnen={t(recht.bearbeiten ? 'aktionBearbeiten' : 'aktionAnsehen', { titel: z.titel })}
            angaben={[
              ...(papierkorb && z.imPapierkorbSeit
                ? [{ label: t('spalte.imPapierkorbSeit'), wert: zeitKurz(z.imPapierkorbSeit), zahl: true, zeigen: true }]
                : [
                    {
                      label: t('spalte.status'),
                      wert: stand(z, true),
                    },
                    ...(z.sichtbarAb && z.zustand === 'geplant'
                      ? [
                          {
                            label: t('spalte.sichtbarkeit'),
                            wert: t('sichtbarAb', { zeit: inWorten(z.sichtbarAb, 'von', datumKnapp) }),
                            zahl: true,
                          },
                        ]
                      : []),
                    {
                      label: t('spalte.sichtbarkeit'),
                      wert: z.laeuftAb ? t('laeuftAb', { zeit: inWorten(z.laeuftAb, 'bis', datumKnapp) }) : t('laeuftNicht'),
                      zahl: true,
                    },
                  ]),
              {
                label: t('spalte.prioritaet'),
                zeigen: true,
                wert: prioritaet(z),
              },
              { label: t('spalte.organisation'), wert: z.organisation ? z.organisation.toUpperCase() : t('allgemein') },
              ...(z.istBeispiel ? [{ label: t('spalte.status'), wert: t('status.beispiel') }] : []),
            ]}
            menue={eintragsmenue({
              id: z.id,
              titel: z.titel,
              papierkorb,
              ...recht,
              website: z.zustand === 'aktiv' ? '/nachrichten#ankuendigungen-titel' : undefined,
              aktionen: { inPapierkorb, wiederherstellen, endgueltigLoeschen },
              t,
            })}
          />
        );
      })}
    </Listenreihe>
  );

  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} aktion={darfAnlegen && !leer ? anlegen : null} />
      {aktive.length ? (
        <Anschlagbrett
          zettel={aktive.map((z) => ({
            id: z.id,
            titel: z.titel,
            hoch: z.prioritaet === 'hoch',
            bis: z.laeuftAb ? t('laeuftAb', { zeit: inWorten(z.laeuftAb, 'bis', datumKnapp) }) : t('laeuftNicht'),
          }))}
        />
      ) : null}
      <StandReiter titel={t('ansichten')} reiter={ansichten} />
      {papierkorb ? <Meldung art="info">{t('papierkorbHinweis')}</Meldung> : null}
      {leer ? (
        <ListenLeer text={papierkorb ? t('leerPapierkorb') : t('leer')} aktion={darfAnlegen && !papierkorb ? anlegen : undefined} />
      ) : (
        <TabellenRahmen folge={liste.map((z) => z.id).join('|')} beschriftung={t('titel')} mobil={mobil}>
          <table className="w-full min-w-220 border-collapse text-left">
            <thead className="tabellenkopf">
              <tr>
                {(['titel', 'sichtbarkeit', 'prioritaet', 'organisation', 'status', 'aktionen'] as const).map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                    {s === 'sichtbarkeit' && papierkorb ? t('spalte.imPapierkorbSeit') : t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((z) => (
                <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
                  <th scope="row" className="py-2 pr-4 pl-2">
                    <span className="flex items-center gap-4">
                      <span className="relative size-20 shrink-0 overflow-clip">
                        <Zettelbild kennung={z.id} prioritaet={z.prioritaet} blass={blass(z)} />
                      </span>
                      <span className="flex min-w-0 flex-col items-start gap-1 font-display text-20 leading-tight font-bold text-balance">
                        <span>{z.titel}</span>
                        {z.istBeispiel ? (
                          <span className={cn(pille, 'bg-warnung-toenung font-text tracking-normal text-warnung')}>
                            {t('status.beispiel')}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </th>
                  <td className="px-4 py-3">
                    {papierkorb && z.imPapierkorbSeit ? (
                      zeitKurz(z.imPapierkorbSeit)
                    ) : (
                      <>
                        <span className="block whitespace-nowrap">
                          {z.sichtbarAb ? t('sichtbarAb', { zeit: inWorten(z.sichtbarAb, 'von', datumKnapp) }) : t('sofort')}
                        </span>
                        <span className="block text-16 whitespace-nowrap text-tinte-2">
                          {z.laeuftAb ? t('laeuftAb', { zeit: inWorten(z.laeuftAb, 'bis', datumKnapp) }) : t('laeuftNicht')}
                        </span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3">{prioritaet(z)}</td>
                  <td className="px-4 py-3 font-bold">{z.organisation ? z.organisation.toUpperCase() : t('allgemein')}</td>
                  <td className="px-4 py-3">{papierkorb ? <Statusstern ton="offen">{t('status.papierkorb')}</Statusstern> : stand(z)}</td>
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
