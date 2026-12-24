import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ReihenfolgeEditor } from '@/components/verwaltung/reihenfolge/ReihenfolgeEditor';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { PILLE } from '@/components/verwaltung/seiten/Ansichten';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { eintragsmenue } from '@/components/verwaltung/register/eintragsmenue';
import { FREIGABE_STERN, Statusstern } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { ThemaFliese } from '@/components/website/wissen/ThemaFliese';
import { funktionAn } from '@/lib/funktionen';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { type WebsiteStand, websiteStand } from '@/lib/wissen/entwurf';
import {
  speichereWissensReihenfolge,
  wissensThemaEndgueltigLoeschen,
  wissensThemaInPapierkorb,
  wissensThemaWiederherstellen,
} from '@/server/actions/wissen';
import { ladeWissensListe, type WissenListenZeile } from '@/server/queries/verwaltung/wissen';

const FREIGABE_FARBE = {
  entwurf: 'bg-sand text-tinte-2',
  zur_pruefung: 'bg-info-toenung text-info',
  geprueft: 'bg-gruen-50 text-gruen-800',
} as const;

const WEBSITE_FARBE = {
  oeffentlich: 'bg-gruen-50 text-gruen-800',
  alsEntwurf: 'bg-info-toenung text-info',
  nichtOeffentlich: 'bg-sand text-tinte-2',
  ausgeblendet: 'bg-sand text-tinte-2',
} as const satisfies Record<WebsiteStand, string>;

const ZERSTOEREND = 'border-fehler text-fehler hover:bg-fehler-toenung hover:text-fehler';

/**
 * Verwaltung › Islamisches Wissen (F-40, ADR 0030): Themen mit Stand der religiösen Prüfung, Sichtbarkeit und
 * Übersetzungsstand je Sprache; Ansichten „Reihenfolge“ (per Tastatur) und „Papierkorb“ (endgültig löschen mit
 * Rückfrage). Freigeben geschieht unter „Freigaben“.
 */
export default async function WissenVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/wissen'>) {
  await verlangeSeitenRecht('wissen.bearbeiten');
  const ansicht = (await searchParams).ansicht;
  const papierkorb = ansicht === 'papierkorb';
  const reihenfolge = ansicht === 'reihenfolge';
  const [t, tg, liste, vorschau] = await Promise.all([
    getTranslations('verwaltung.wissen'),
    getTranslations('verwaltung.shell'),
    ladeWissensListe(papierkorb),
    funktionAn('website_wissen_vorschau'),
  ]);
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/wissen/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );

  const freigabe = (z: WissenListenZeile) => (
    <span className="flex flex-col items-start gap-1">
      <span className={cn(PILLE, FREIGABE_FARBE[z.freigabe])}>{t(`freigabe.${z.freigabe}`)}</span>
      {z.bestand ? <span className="text-16 text-tinte-2">{t('bestand')}</span> : null}
    </span>
  );
  const website = (z: WissenListenZeile) => {
    const stand = websiteStand(z, vorschau);
    return <span className={cn(PILLE, WEBSITE_FARBE[stand])}>{t(`website.${stand}`)}</span>;
  };
  const uebersetzung = (z: WissenListenZeile) => (
    <span className="flex flex-col gap-0.5 text-16 tabular-nums">
      {(['tr', 'en'] as const).map((s) => (
        <span key={s} className="whitespace-nowrap">
          <span aria-hidden className="inline-block w-8 font-bold">
            {s.toUpperCase()}
          </span>
          <span className="sr-only">{t(`uebersetzungSprache.${s}`)}: </span>
          {t('uebersetzungKurz', { anzahl: z.uebersetzung[s], gesamt: z.uebersetzung.gesamt })}
        </span>
      ))}
    </span>
  );
  const titel = (z: WissenListenZeile) => (
    <span className="flex items-center gap-3">
      <ThemaFliese slug={z.slug} ausschnitt={220} className="size-14" />
      <span className="flex min-w-0 flex-col">
        <span>{z.titel}</span>
        <span className="text-16 font-normal wrap-anywhere text-tinte-2">/islamisches-wissen/{z.slug}</span>
      </span>
    </span>
  );
  const aktionen = (z: WissenListenZeile) =>
    papierkorb ? (
      <>
        <form action={wissensThemaWiederherstellen}>
          <input type="hidden" name="id" value={z.id} />
          <Button type="submit" variant="outline" aria-label={t('aktionWiederherstellen', { titel: z.titel })}>
            <RotateCcw aria-hidden />
            {t('wiederherstellenKurz')}
          </Button>
        </form>
        <span title={t('endgueltigLoeschen')} className="contents">
          <LoeschenBestaetigen
            id={z.id}
            aktion={wissensThemaEndgueltigLoeschen}
            texte={{
              ausloeser: t('aktionLoeschen', { titel: z.titel }),
              titel: t('loeschenTitel'),
              text: t('loeschenText', { titel: z.titel }),
              bestaetigen: t('endgueltigLoeschen'),
              abbrechen: t('abbrechen'),
            }}
          />
        </span>
      </>
    ) : (
      <>
        <Button asChild variant="outline">
          <NextLink href={`/verwaltung/wissen/${z.id}`} aria-label={t('aktionBearbeiten', { titel: z.titel })}>
            <Pencil aria-hidden />
            {t('bearbeitenKurz')}
          </NextLink>
        </Button>
        <form action={wissensThemaInPapierkorb}>
          <input type="hidden" name="id" value={z.id} />
          <Button
            type="submit"
            variant="outline"
            size="icon"
            className={ZERSTOEREND}
            title={t('inDenPapierkorb')}
            aria-label={t('aktionPapierkorb', { titel: z.titel })}
          >
            <Trash2 aria-hidden />
          </Button>
        </form>
      </>
    );
  const datum = (z: WissenListenZeile) =>
    datumOhneWochentag(papierkorb && z.imPapierkorbSeit ? z.imPapierkorbSeit : z.aktualisiertAm, 'de');

  const inhalt = reihenfolge ? (
    <>
      <p className="max-w-einleitung text-18 text-tinte-2">{t('reihenfolgeHinweis')}</p>
      {liste.length ? (
        <ReihenfolgeEditor
          aktion={speichereWissensReihenfolge}
          namensraum="verwaltung.wissen.editor"
          eintraege={liste.map((z) => ({
            schluessel: z.id,
            titel: z.titel,
            beschreibung: `/islamisches-wissen/${z.slug}`,
            marke: t(`website.${websiteStand(z, vorschau)}`),
            band: { farbe: [...z.slug].reduce((n, c) => n + c.charCodeAt(0), 0), blass: !z.oeffentlich },
          }))}
        />
      ) : (
        <ListenLeer text={t('leer')} aktion={anlegen} />
      )}
    </>
  ) : liste.length === 0 ? (
    <ListenLeer text={papierkorb ? t('leerPapierkorb') : t('leer')} aktion={papierkorb ? undefined : anlegen} />
  ) : (
    <TabellenRahmen
      folge={liste.map((z) => z.id).join('|')}
      beschriftung={papierkorb ? t('tabellePapierkorb') : t('tabelle')}
      mobil={
        <Listenreihe>
          {liste.map((z) => (
            <ListenKarte
              wandert={z.id}
              key={z.id}
              id={z.id}
              name={z.titel}
              titel={z.titel}
              href={papierkorb ? undefined : `/verwaltung/wissen/${z.id}`}
              oeffnen={t('aktionBearbeiten', { titel: z.titel })}
              bild={<ThemaFliese slug={z.slug} ausschnitt={220} className="listennische" />}
              angaben={[
                {
                  label: t('spalte.freigabe'),
                  wert: <Statusstern ton={FREIGABE_STERN[z.freigabe]}>{t(`freigabe.${z.freigabe}`)}</Statusstern>,
                },
                ...(z.bestand ? [{ label: t('spalte.freigabe'), wert: t('bestand') }] : []),
                ...(z.oeffentlich
                  ? []
                  : [
                      {
                        label: t('spalte.website'),
                        wert: t(`website.${websiteStand(z, vorschau)}`),
                      },
                    ]),
                // Fertige Übersetzungen brauchen hier keine Zeile, offene schon
                ...(['tr', 'en'] as const)
                  .filter((s) => z.uebersetzung[s] < z.uebersetzung.gesamt)
                  .map((s) => ({
                    label: t(`uebersetzungSprache.${s}`),
                    wert: (
                      <>
                        <span aria-hidden className="font-bold">
                          {s.toUpperCase()}{' '}
                        </span>
                        {t('uebersetzungKurz', { anzahl: z.uebersetzung[s], gesamt: z.uebersetzung.gesamt })}
                      </>
                    ),
                    zahl: true,
                  })),
                {
                  label: papierkorb ? t('spalte.imPapierkorbSeit') : t('spalte.geaendert'),
                  wert: datumKnapp(papierkorb && z.imPapierkorbSeit ? z.imPapierkorbSeit : z.aktualisiertAm),
                  zahl: true,
                  zeigen: true,
                },
              ]}
              menue={eintragsmenue({
                id: z.id,
                titel: z.titel,
                papierkorb,
                bearbeiten: true,
                loeschen: true,
                website: ['oeffentlich', 'alsEntwurf'].includes(websiteStand(z, vorschau)) ? `/islamisches-wissen/${z.slug}` : undefined,
                aktionen: {
                  inPapierkorb: wissensThemaInPapierkorb,
                  wiederherstellen: wissensThemaWiederherstellen,
                  endgueltigLoeschen: wissensThemaEndgueltigLoeschen,
                },
                t,
              })}
            />
          ))}
        </Listenreihe>
      }
    >
      <table className="w-full min-w-220 border-collapse text-left">
        <caption className="sr-only">{papierkorb ? t('tabellePapierkorb') : t('tabelle')}</caption>
        <thead className="tabellenkopf">
          <tr>
            {(['titel', 'freigabe', 'website', 'uebersetzung', 'geaendert', 'aktionen'] as const).map((s) => (
              <th key={s} scope="col" className="px-2 py-3 text-16 font-bold">
                {s === 'geaendert' && papierkorb ? t('spalte.imPapierkorbSeit') : t(`spalte.${s}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {liste.map((z) => (
            <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
              <th scope="row" className="px-2 py-3 font-bold">
                {titel(z)}
              </th>
              <td className="px-2 py-3">{freigabe(z)}</td>
              <td className="px-2 py-3">{website(z)}</td>
              <td className="px-2 py-3">{uebersetzung(z)}</td>
              <td className="px-2 py-3 whitespace-nowrap tabular-nums">{datum(z)}</td>
              <td className="px-2 py-3">
                <div className="flex items-center gap-2">{aktionen(z)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TabellenRahmen>
  );

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        einleitung={t('einleitung')}
        aktion={!papierkorb && liste.length ? anlegen : null}
      />
      <StandReiter
        titel={t('ansichten')}
        reiter={[
          { schluessel: 'themen', label: t('ansichtThemen'), href: '/verwaltung/wissen', aktiv: !papierkorb && !reihenfolge },
          { schluessel: 'reihenfolge', label: t('ansichtReihenfolge'), href: '/verwaltung/wissen?ansicht=reihenfolge', aktiv: reihenfolge },
          { schluessel: 'papierkorb', label: t('ansichtPapierkorb'), href: '/verwaltung/wissen?ansicht=papierkorb', aktiv: papierkorb },
        ]}
      />
      <Meldung art="info">{papierkorb ? t('papierkorbHinweis') : t('regel')}</Meldung>
      {inhalt}
    </>
  );
}
