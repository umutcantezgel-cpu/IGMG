import { ArrowLeft, ExternalLink, RotateCcw, Trash2 } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { MediumTextFormular } from '@/components/verwaltung/medien/MedienFormulare';
import { Medienbild, dateiart, dateigroesse, medienart } from '@/components/verwaltung/medien/Medienkachel';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Zeilenfliese } from '@/components/verwaltung/register/Zeilenfliese';
import { ListenKarte, Listenreihe } from '@/components/verwaltung/TabellenRahmen';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { endgueltigLoeschen, inPapierkorb, wiederherstellen } from '@/server/actions/medien';
import { ladeMedium, verwendungVon, type Verwendung } from '@/server/queries/verwaltung/medien';

const abschnitt = 'flex flex-col gap-4 border-t-2 border-tinte pt-5';
const PFAD: Partial<Record<Verwendung['art'], string>> = {
  veranstaltung: '/verwaltung/veranstaltungen',
  nachricht: '/verwaltung/neuigkeiten',
  kurs: '/verwaltung/kurse',
  seite: '/verwaltung/seiten',
};

/** Verwaltung › Medium (C11): links das große Bild mit den Daten der Datei, rechts Beschreibung und Verwendung. */
export default async function MediumBearbeiten({ params, searchParams }: PageProps<'/[locale]/verwaltung/medien/[id]'>) {
  const a = await verlangeSeitenRecht('medium.lesen');
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const m = await ladeMedium(id);
  if (!m) notFound();
  const [t, tg, verwendung] = await Promise.all([
    getTranslations('verwaltung.medien'),
    getTranslations('verwaltung.shell'),
    verwendungVon(m.id),
  ]);
  const loeschen = darf(a.rollen, 'medium.loeschen');
  const url = `/medien/${m.schluessel}`;
  const papierkorb = Boolean(m.imPapierkorbSeit);
  return (
    <>
      <NextLink
        href={papierkorb ? '/verwaltung/medien?ansicht=papierkorb' : '/verwaltung/medien'}
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('detail.zurueck')}
      </NextLink>
      <VerwaltungsKopf titel={m.dateiname ?? m.alt.de} kennung={tg('gruppe.inhalte')} />
      {sp.meldung === 'hochgeladen' ? <Meldung art="erfolg">{t('meldung.hochgeladen')}</Meldung> : null}
      {sp.fehler === 'verwendet' ? <Meldung art="fehler">{t('fehler.verwendet')}</Meldung> : null}
      {papierkorb ? <Meldung art="info">{t('papierkorbHinweis')}</Meldung> : null}
      <div className="grid items-start gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-8">
          <div className="medienbuehne">
            {medienart(m.typ) === 'bild' && !papierkorb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={m.alt.de} width={m.breite ?? undefined} height={m.hoehe ?? undefined} />
            ) : (
              // Im Papierkorb wird die Datei nicht mehr ausgeliefert: nur ihre Art als Blatt
              <Medienbild typ={m.typ} />
            )}
          </div>
          <section aria-labelledby="medium-daten" className={abschnitt}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="medium-daten" className="text-24 font-bold">
                {t('detail.typ')}
              </h2>
              {!papierkorb ? (
                <Button asChild variant="outline">
                  <a href={url} target="_blank" rel="noopener">
                    <ExternalLink aria-hidden />
                    {t('detail.oeffnen')}
                  </a>
                </Button>
              ) : null}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 [&_dt]:text-16 [&_dt]:text-tinte-2">
              <div>
                <dt>{t('detail.typ')}</dt>
                <dd className="font-bold">{dateiart(m.typ)}</dd>
              </div>
              <div>
                <dt>{t('detail.groesse')}</dt>
                <dd className="font-bold tabular-nums">{dateigroesse(m.groesse)}</dd>
              </div>
              {m.breite && m.hoehe ? (
                <div>
                  <dt>{t('detail.masse')}</dt>
                  <dd className="font-bold tabular-nums">
                    {m.breite} × {m.hoehe} px
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>{t('detail.hochgeladen')}</dt>
                <dd className="font-bold tabular-nums">
                  {datumLang(m.erstelltAm, 'de')}, {uhrzeit(m.erstelltAm, 'de')}
                </dd>
              </div>
              <div className="col-span-full">
                <dt>{t('detail.adresse')}</dt>
                <dd className="font-mono text-16 break-all">{url}</dd>
              </div>
            </dl>
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          <section aria-labelledby="medium-text" className={abschnitt}>
            <h2 id="medium-text" className="text-24 font-bold">
              {t('detail.angaben')}
            </h2>
            <MediumTextFormular
              id={m.id}
              darf={darf(a.rollen, 'medium.hochladen')}
              start={{ altDe: m.alt.de, altTr: m.alt.tr ?? '', altEn: m.alt.en ?? '', bildrechte: m.bildrechte ?? '' }}
            />
          </section>
          <section aria-labelledby="medium-verwendung" className={abschnitt}>
            <h2 id="medium-verwendung" className="text-24 font-bold">
              {t('detail.verwendung')}
            </h2>
            {verwendung.length ? (
              <>
                <Listenreihe>
                  {verwendung.map((v) => (
                    <ListenKarte
                      key={`${v.art}-${v.id}`}
                      ebene={3}
                      titel={v.titel}
                      href={PFAD[v.art] ? `${PFAD[v.art]}/${v.id}` : undefined}
                      oeffnen={`${t(`detail.art.${v.art}`)}: ${v.titel}`}
                      bild={<Zeilenfliese kennung={v.id} />}
                      angaben={[{ label: t('art'), wert: t(`detail.art.${v.art}`) }]}
                    />
                  ))}
                </Listenreihe>
                <p className="text-16 text-tinte-2">{t('detail.verwendetHinweis')}</p>
              </>
            ) : (
              <p>{t('detail.keineVerwendung')}</p>
            )}
            {loeschen && !verwendung.length ? (
              papierkorb ? (
                <div className="flex flex-wrap gap-3">
                  <form action={wiederherstellen}>
                    <input type="hidden" name="id" value={m.id} />
                    <Button type="submit">
                      <RotateCcw aria-hidden />
                      {t('detail.wiederherstellen')}
                    </Button>
                  </form>
                  <LoeschenBestaetigen
                    id={m.id}
                    symbol="loeschen"
                    aktion={endgueltigLoeschen}
                    texte={{
                      ausloeser: t('detail.loeschen'),
                      titel: t('detail.loeschenTitel'),
                      text: t('detail.loeschenText'),
                      bestaetigen: t('detail.loeschenBestaetigen'),
                      abbrechen: t('detail.abbrechen'),
                    }}
                  />
                </div>
              ) : (
                <form action={inPapierkorb}>
                  <input type="hidden" name="id" value={m.id} />
                  <Button type="submit" variant="outline">
                    <Trash2 aria-hidden />
                    {t('detail.inPapierkorb')}
                  </Button>
                </form>
              )
            ) : null}
          </section>
        </div>
      </div>
    </>
  );
}
