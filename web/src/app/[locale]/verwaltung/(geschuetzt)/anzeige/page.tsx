import { ArrowDown, ArrowUp, ExternalLink, Eye, Pencil, Plus, Settings } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Bildschirm } from '@/components/verwaltung/anzeige/Bildschirm';
import { Plakat } from '@/components/verwaltung/anzeige/Plakat';
import { folienName, FolienStand, zeitplanText } from '@/components/verwaltung/anzeige/Teile';
import { verlangeAnzeigeZugang } from '@/components/verwaltung/anzeige/zugang';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { anzeigeTexte } from '@/components/website/anzeige/texte';
import { anzeigeZustand } from '@/lib/anzeige/plan';
import { runde, type Folie } from '@/lib/anzeige/programm';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { uhrzeitNackt } from '@/lib/i18n/format';
import { cn } from '@/lib/utils';
import { verschiebeFolie } from '@/server/actions/anzeige';
import { ladeAnzeige } from '@/server/queries/anzeige';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { ladeFolienListe, type FolieVerwaltung } from '@/server/queries/verwaltung/anzeige';

/**
 * Verwaltung › Anzeige (AUFTRAG 3.10, B-25): was gerade auf dem Bildschirm im Gebetsraum läuft, alle Folien in der
 * Reihenfolge der Anzeige mit Zeitplan, Sichtbarkeit und religiöser Freigabe; sortieren mit Pfeilknöpfen.
 * Redaktion pflegt (`anzeige.bearbeiten`), die religiöse Prüfung sieht die Liste und prüft Vers- und Hadith-Folien.
 */
export default async function AnzeigeVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/anzeige'>) {
  const { bearbeiten } = await verlangeAnzeigeZugang();
  const [t, tg, texte, liste, suche, oeffentlich, fenster] = await Promise.all([
    getTranslations('verwaltung.anzeige'),
    getTranslations('verwaltung.shell'),
    anzeigeTexte('de'),
    ladeFolienListe(),
    searchParams,
    ladeAnzeige(),
    ladeGebetszeitenFenster(),
  ]);
  const jetzt = new Date();
  const heute = fenster.tage.find((d) => d.datum === berlinerDatum(jetzt));
  // Dieselbe Runde wie auf dem Bildschirm: eigene Folien und die von selbst entstehenden
  const folien = runde(oeffentlich.folien, oeffentlich.programm, jetzt);
  const cmsAktiv = folien.length > 0 || Object.keys(oeffentlich.einstellung.iqama).length > 0;
  const plan = heute && cmsAktiv ? anzeigeZustand(heute.datum, heute, folien, oeffentlich.einstellung, jetzt) : null;
  const uhr = (ms: number) => uhrzeitNackt(new Date(ms), 'de');
  const stand =
    plan?.modus === 'ruhe'
      ? plan.iqama
        ? t('jetzt.ruheIqama', { gebet: texte.namen[plan.gebet], iqama: plan.iqama, bis: uhr(plan.bisMs) })
        : t('jetzt.ruhe', { gebet: texte.namen[plan.gebet], bis: uhr(plan.bisMs) })
      : plan?.modus === 'freitag'
        ? t('jetzt.freitag', { bis: uhr(plan.bisMs) })
        : folien.length
          ? t('jetzt.folien', { anzahl: folien.length })
          : t('jetzt.keineFolien');

  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/anzeige/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );
  const name = (f: FolieVerwaltung) => folienName(f, t);
  const rundenName = (f: Folie) => {
    const eigene = liste.find((z) => z.id === f.id);
    if (eigene) return name(eigene);
    if (f.art === 'termin') return t('runde.folie.termin', { titel: f.termin.titel.de });
    return t(`runde.folie.${f.art === 'termine' ? f.spanne : f.art === 'tag' ? 'tag' : 'code'}`);
  };
  // Die Pfeile als Symbole mit Tooltip und vollem Namen (SL-1)
  const pfeile = (f: FolieVerwaltung, i: number) => (
    <>
      {bearbeiten && i > 0 ? (
        <form action={verschiebeFolie}>
          <input type="hidden" name="id" value={f.id} />
          <input type="hidden" name="richtung" value="hoch" />
          <Button
            type="submit"
            variant="outline"
            size="icon"
            title={t('aktion.hochKurz')}
            aria-label={t('aktion.hoch', { titel: name(f) })}
          >
            <ArrowUp aria-hidden />
          </Button>
        </form>
      ) : null}
      {bearbeiten && i < liste.length - 1 ? (
        <form action={verschiebeFolie}>
          <input type="hidden" name="id" value={f.id} />
          <input type="hidden" name="richtung" value="runter" />
          <Button
            type="submit"
            variant="outline"
            size="icon"
            title={t('aktion.runterKurz')}
            aria-label={t('aktion.runter', { titel: name(f) })}
          >
            <ArrowDown aria-hidden />
          </Button>
        </form>
      ) : null}
    </>
  );
  // „Bearbeiten“ mit sichtbarem Text (SL-1); am Telefon öffnet die ganze Zeile
  const aktionen = (f: FolieVerwaltung, i: number) => (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {pfeile(f, i)}
      <Button asChild variant="outline">
        <NextLink
          href={`/verwaltung/anzeige/${f.id}`}
          aria-label={t(bearbeiten ? 'aktion.bearbeiten' : 'aktion.ansehen', { titel: name(f) })}
        >
          {bearbeiten ? <Pencil aria-hidden /> : <Eye aria-hidden />}
          {t(bearbeiten ? 'aktion.bearbeitenKurz' : 'aktion.ansehenKurz')}
        </NextLink>
      </Button>
    </div>
  );

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        einleitung={t('einleitung')}
        aktion={bearbeiten && liste.length ? anlegen : null}
      />
      {suche.geloescht ? <Meldung art="erfolg">{t('geloescht')}</Meldung> : null}
      {bearbeiten ? null : <p className="max-w-einleitung text-16 text-tinte-2">{t('nurLesen')}</p>}

      <section aria-labelledby="anzeige-jetzt" className="grid items-center gap-x-10 gap-y-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Bildschirm titel={t('jetzt.titel')} />
        <div className="flex flex-col items-start gap-4">
          <h2 id="anzeige-jetzt" className="text-24 font-bold md:text-36">
            {t('jetzt.titel')}
          </h2>
          <p className="text-20 font-bold" role="status">
            {stand}
          </p>
          <p className="max-w-text text-16 text-tinte-2">{t('jetzt.hinweis')}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <NextLink href="/gebetszeiten/anzeige" target="_blank" rel="noopener">
                <ExternalLink aria-hidden />
                {t('oeffnen')}
              </NextLink>
            </Button>
            {bearbeiten ? (
              <Button asChild variant="outline">
                <NextLink href="/verwaltung/anzeige/einstellungen">
                  <Settings aria-hidden />
                  {t('einstellungen')}
                </NextLink>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="anzeige-runde" className="flex flex-col gap-4">
        <h2 id="anzeige-runde" className="text-24 font-bold">
          {t('runde.titel')}
        </h2>
        <p className="max-w-einleitung text-16 text-tinte-2">{t(folien.length ? 'runde.text' : 'runde.leer')}</p>
        {folien.length ? (
          <ol className={cn('grid gap-x-6 gap-y-8 sm:grid-cols-2', folien.length === 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-3')}>
            {folien.map((f, i) => {
              const eigene = liste.some((z) => z.id === f.id);
              return (
                <li key={f.id} className="flex flex-col gap-2">
                  <div inert>
                    <Plakat folie={f} texte={texte} />
                  </div>
                  <p className="flex items-baseline gap-2 text-16">
                    <span className="zeit text-20 font-bold">{i + 1}</span>
                    <span className="flex flex-col">
                      {eigene ? (
                        <NextLink href={`/verwaltung/anzeige/${f.id}`} className="font-bold underline underline-offset-4">
                          {rundenName(f)}
                        </NextLink>
                      ) : (
                        <span className="font-bold">{rundenName(f)}</span>
                      )}
                      <span className="text-tinte-2">{t(eigene ? 'runde.gepflegt' : 'runde.vonSelbst')}</span>
                    </span>
                  </p>
                </li>
              );
            })}
          </ol>
        ) : null}
      </section>

      {liste.length === 0 ? (
        <ListenLeer text={t('leerText')} aktion={bearbeiten ? anlegen : undefined} />
      ) : (
        <TabellenRahmen
          beschriftung={t('tabelle')}
          mobil={
            <Listenreihe geordnet>
              {liste.map((f, i) => (
                <ListenKarte
                  key={f.id}
                  titel={name(f)}
                  href={`/verwaltung/anzeige/${f.id}`}
                  oeffnen={t(bearbeiten ? 'aktion.bearbeiten' : 'aktion.ansehen', { titel: name(f) })}
                  bild={<span className="grid h-full place-items-center bg-gruen-100 zeit text-30 text-gruen-950">{i + 1}</span>}
                  angaben={[
                    { label: t('spalte.art'), wert: t(`art.${f.art}`) },
                    { label: t('spalte.zeitplan'), wert: zeitplanText(f, t, jetzt) },
                    { label: t('spalte.stand'), wert: <FolienStand f={f} t={t} /> },
                  ]}
                  aktionen={bearbeiten && liste.length > 1 ? pfeile(f, i) : undefined}
                />
              ))}
            </Listenreihe>
          }
        >
          <table className="w-full min-w-220 border-collapse text-left">
            <caption className="sr-only">{t('tabelle')}</caption>
            <thead className="tabellenkopf">
              <tr>
                {(['reihenfolge', 'folie', 'zeitplan', 'stand', 'aktionen'] as const).map((s) => (
                  <th key={s} scope="col" className={cn('px-4 py-3 text-16 font-bold', s === 'aktionen' && 'text-right')}>
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((f, i) => (
                <tr key={f.id} className="border-t border-linie align-middle">
                  <td className="px-4 py-3">
                    {/* Die Folie als kleiner Bildschirm mit ihrem Platz in der Reihe */}
                    <span className="grid h-12 w-20 place-items-center rounded-sm border-4 border-tinte bg-salbei zeit text-24 leading-none text-weiss">
                      {i + 1}
                    </span>
                  </td>
                  <th scope="row" className="px-4 py-3 text-left">
                    <span className="flex flex-col">
                      <span className="font-bold">{name(f)}</span>
                      <span className="text-16 font-normal text-tinte-2">{t(`art.${f.art}`)}</span>
                    </span>
                  </th>
                  <td className="px-4 py-3 text-16">{zeitplanText(f, t, jetzt)}</td>
                  <td className="px-4 py-3">
                    <FolienStand f={f} t={t} />
                  </td>
                  <td className="px-4 py-3">{aktionen(f, i)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabellenRahmen>
      )}
    </>
  );
}
