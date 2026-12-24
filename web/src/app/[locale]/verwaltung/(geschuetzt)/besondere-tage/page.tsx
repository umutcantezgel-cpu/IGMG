import { CalendarPlus, Check, Pencil, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { pille } from '@/components/verwaltung/hatim/stil';
import { datumKnapp, monatKurz } from '@/components/verwaltung/register/datum';
import { FREIGABE_STERN, Statusstern } from '@/components/verwaltung/register/Statusstern';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { Registerabschnitt } from '@/components/verwaltung/register/Registerabschnitt';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { datumLang } from '@/lib/i18n/format';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { pruefStand } from '@/lib/religioes/pruefstand';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { bestaetigeBesonderenTag, uebernehmeVorschlaege } from '@/server/actions/besondere-tage';
import { ladeBesondereTageJahr, type BesondererTagZeile } from '@/server/queries/verwaltung/besondere-tage';

const FREIGABE_FARBE = {
  entwurf: 'bg-sand text-tinte-2',
  zur_pruefung: 'bg-warnung-toenung text-warnung',
  geprueft: 'bg-gruen-50 text-gruen-800',
} as const;

const mittag = (d: string) => new Date(`${d}T12:00:00Z`);
const datum = (d: string) => datumLang(mittag(d), 'de');

/**
 * Verwaltung › Besondere Tage (AUFTRAG 3.10, ADR 0030): Einträge je Jahr mit Freigabe, berechnete Vorschläge zum
 * Übernehmen (idempotent), Bestätigen nur für die religiöse Prüfung.
 */
export default async function BesondereTageVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/besondere-tage'>) {
  const a = await verlangeSeitenRecht('kalender.bearbeiten');
  const [t, tg, heute, suche] = await Promise.all([
    getTranslations('verwaltung.besondereTage'),
    getTranslations('verwaltung.shell'),
    heuteBerlin(),
    searchParams,
  ]);
  const gewuenscht = Number(suche.jahr);
  const jahr = Number.isInteger(gewuenscht) && gewuenscht >= 2000 && gewuenscht <= 2100 ? gewuenscht : heute.jahr;
  const { eintraege, offen } = await ladeBesondereTageJahr(jahr);
  const darfFreigeben = darf(a.rollen, 'religioes.freigeben');
  // Seit dem Ansehen geändert: Die Action hat nichts bestätigt, die Liste zeigt den neuen Stand
  const veraltet = eintraege.find((z) => z.id === suche.veraltet && z.freigabe !== 'geprueft');
  const tk = await getTranslations({ locale: 'de', namespace: 'kalender' });

  const bestaetigen = (z: BesondererTagZeile) =>
    darfFreigeben && z.freigabe !== 'geprueft' ? (
      <form action={bestaetigeBesonderenTag}>
        <input type="hidden" name="id" value={z.id} />
        <input type="hidden" name="stand" value={pruefStand('besonderer_tag', z)} />
        <Button type="submit" variant="outline">
          <Check aria-hidden />
          {t('bestaetigenKurz')}
          <span className="sr-only">: {z.titel.de}</span>
        </Button>
      </form>
    ) : null;
  const aktionen = (z: BesondererTagZeile) => (
    <>
      <Button asChild variant="outline" size="icon">
        <NextLink href={`/verwaltung/besondere-tage/${z.id}`}>
          <Pencil aria-hidden />
          <span className="sr-only">{t('aktionBearbeiten', { titel: z.titel.de })}</span>
        </NextLink>
      </Button>
      {bestaetigen(z)}
    </>
  );
  const freigabe = (z: BesondererTagZeile) => (
    <span className="flex flex-col items-start gap-1">
      <span className={cn(pille, FREIGABE_FARBE[z.freigabe])}>{t(`freigabe.${z.freigabe}`)}</span>
      <span className="text-16 text-tinte-2">{t(`quelle.${z.quelle}`)}</span>
    </span>
  );
  const datumZelle = (z: BesondererTagZeile) => (
    <>
      <span className="block">{datum(z.datum)}</span>
      <span className="block text-16 text-tinte-2">{hijriText(z.datum, 'de-DE')}</span>
    </>
  );

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        einleitung={t('einleitung')}
        aktion={
          <Button asChild variant="outline">
            <NextLink href="/verwaltung/besondere-tage/neu">
              <Plus aria-hidden />
              {t('neu')}
            </NextLink>
          </Button>
        }
      />
      {veraltet ? <Meldung art="fehler">{t('veraltet', { titel: veraltet.titel.de })}</Meldung> : null}
      <StandReiter
        titel={t('jahre')}
        reiter={[heute.jahr - 1, heute.jahr, heute.jahr + 1, heute.jahr + 2].map((j) => ({
          schluessel: String(j),
          label: t('jahr', { jahr: j }),
          href: `/verwaltung/besondere-tage?jahr=${j}`,
          aktiv: j === jahr,
        }))}
      />

      <Registerabschnitt
        id="vorschlaege"
        titel={t('vorschlaege.titel', { jahr })}
        einleitung={offen.length ? <p className="text-16 text-tinte-2">{t('vorschlaege.text')}</p> : null}
      >
        {offen.length ? (
          <>
            <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
              {offen.map((v) => (
                <li key={`${v.schluessel}-${v.datum}`} className="flex items-center gap-4">
                  <span
                    aria-hidden
                    className="kalenderblatt grid h-20 w-16 shrink-0 content-end justify-center bg-weiss pb-2 font-display text-36 leading-none font-bold tabular-nums shadow-s2"
                  >
                    {Number(v.datum.slice(8))}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-20 leading-tight font-bold">{tk(`tage.${v.schluessel}`)}</span>
                    <span className="text-16 text-tinte-2">{datum(v.datum)}</span>
                    <span className="text-16 text-tinte-2">{hijriText(v.datum, 'de-DE')}</span>
                  </span>
                </li>
              ))}
            </ul>
            <form action={uebernehmeVorschlaege}>
              <input type="hidden" name="jahr" value={jahr} />
              <Button type="submit">
                <CalendarPlus aria-hidden />
                {t('vorschlaege.uebernehmen', { anzahl: offen.length })}
              </Button>
            </form>
          </>
        ) : (
          <p className="text-16 text-tinte-2">{t('vorschlaege.keine', { jahr })}</p>
        )}
      </Registerabschnitt>

      {eintraege.length === 0 ? (
        <ListenLeer text={t('leer', { jahr })} />
      ) : (
        <TabellenRahmen
          folge={eintraege.map((z) => z.id).join('|')}
          beschriftung={t('tabelle', { jahr })}
          mobil={
            <Listenreihe>
              {eintraege.map((z) => (
                <ListenKarte
                  wandert={z.id}
                  key={z.id}
                  titel={z.titel.de}
                  href={`/verwaltung/besondere-tage/${z.id}`}
                  oeffnen={t('aktionBearbeiten', { titel: z.titel.de })}
                  bild={
                    <span aria-hidden className="listentag bg-gruen-100 text-gruen-950">
                      <span className="zeit text-30 leading-none">{Number(z.datum.slice(8))}</span>
                      <span className="text-16 leading-none font-bold">{monatKurz(mittag(z.datum))}</span>
                    </span>
                  }
                  angaben={[
                    { label: t('spalte.datum'), wert: datumKnapp(mittag(z.datum)), zahl: true },
                    { label: t('spalte.datum'), wert: hijriText(z.datum, 'de-DE'), zahl: true },
                    { label: t('spalte.art'), wert: t(`art.${z.art}`) },
                    {
                      label: t('spalte.freigabe'),
                      wert: <Statusstern ton={FREIGABE_STERN[z.freigabe]}>{t(`freigabe.${z.freigabe}`)}</Statusstern>,
                    },
                    { label: t('spalte.freigabe'), wert: t(`quelle.${z.quelle}`) },
                  ]}
                  aktionen={bestaetigen(z)}
                />
              ))}
            </Listenreihe>
          }
        >
          <table className="w-full min-w-220 border-collapse text-left">
            <caption className="sr-only">{t('tabelle', { jahr })}</caption>
            <thead className="tabellenkopf">
              <tr>
                {(['titel', 'datum', 'art', 'freigabe', 'aktionen'] as const).map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {eintraege.map((z) => (
                <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-middle">
                  <th scope="row" className="px-4 py-3 font-bold">
                    {z.titel.de}
                  </th>
                  <td className="px-4 py-3">{datumZelle(z)}</td>
                  <td className="px-4 py-3">{t(`art.${z.art}`)}</td>
                  <td className="px-4 py-3">{freigabe(z)}</td>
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
