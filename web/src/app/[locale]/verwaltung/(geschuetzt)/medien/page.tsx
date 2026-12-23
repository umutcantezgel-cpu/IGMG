import { RotateCcw } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { HochladenFormular } from '@/components/verwaltung/medien/MedienFormulare';
import { Medienbild, Medienplatz, Medienwand, dateiart, dateigroesse, medienart } from '@/components/verwaltung/medien/Medienkachel';
import { Meldung } from '@/components/verwaltung/Meldung';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { Zeilenfliese } from '@/components/verwaltung/register/Zeilenfliese';
import { ListenKarte, ListenLeer, Listenreihe } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { direktUploadAktiv } from '@/lib/medien/eingang';
import { MAX_BYTES } from '@/lib/medien/verarbeiten';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { wiederherstellen } from '@/server/actions/medien';
import { ladeMedien, medienFilter } from '@/server/queries/verwaltung/medien';

const MELDUNGEN = ['papierkorb', 'wiederhergestellt', 'geloescht'] as const;
const ARTEN = [
  { art: undefined, text: 'alleArten' },
  { art: 'bilder', text: 'bilder' },
  { art: 'pdf', text: 'pdf' },
] as const;

/** Vercel nimmt höchstens 4,5 MB je Anfrage an (ADR 0020); mit Rand für die übrigen Formularfelder. */
const GRENZE_VERCEL = 4_200_000;

/** Verwaltung › Medien (C11, Blatt V11): oben die Ablage zum Hochladen, darunter die Bilderwand mit Name und Beschreibung. */
export default async function MedienVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/medien'>) {
  const a = await verlangeSeitenRecht('medium.lesen');
  const sp = await searchParams;
  const filter = medienFilter.parse(sp);
  const [t, medien] = await Promise.all([getTranslations('verwaltung.medien'), ladeMedien(filter)]);
  const meldung = MELDUNGEN.find((m) => m === sp.meldung);
  const papierkorb = filter.ansicht === 'papierkorb';
  const hochladen = !papierkorb && darf(a.rollen, 'medium.hochladen');
  const zurueckholen = darf(a.rollen, 'medium.loeschen');
  const tg = await getTranslations('verwaltung.shell');
  const adresse = (art?: string) => {
    const q = new URLSearchParams({ ...(papierkorb ? { ansicht: 'papierkorb' } : {}), ...(art ? { art } : {}) }).toString();
    return `/verwaltung/medien${q ? `?${q}` : ''}`;
  };
  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={t('untertitel')} />
      {meldung ? <Meldung art="erfolg">{t(`meldung.${meldung}`)}</Meldung> : null}
      {hochladen ? (
        <section aria-labelledby="medien-hochladen">
          <HochladenFormular grenzeBytes={process.env.VERCEL === '1' ? GRENZE_VERCEL : MAX_BYTES} direkt={direktUploadAktiv()} />
        </section>
      ) : null}
      <StandReiter
        titel={t('ansichten')}
        reiter={(['aktiv', 'papierkorb'] as const).map((ansicht) => ({
          schluessel: ansicht,
          label: t(ansicht === 'aktiv' ? 'ansichtAktiv' : 'ansichtPapierkorb'),
          href: ansicht === 'aktiv' ? '/verwaltung/medien' : '/verwaltung/medien?ansicht=papierkorb',
          aktiv: filter.ansicht === ansicht,
        }))}
      />
      {papierkorb ? <p className="max-w-text text-18">{t('papierkorbHinweis')}</p> : null}
      <section aria-label={t('titel')} className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="font-display text-30 leading-none font-bold tabular-nums" role="status">
            {t('anzahl', { anzahl: medien.length })}
          </p>
          <nav aria-label={t('art')}>
            <ul className="flex gap-1">
              {ARTEN.map(({ art, text }) => (
                <li key={text}>
                  <NextLink
                    href={adresse(art)}
                    scroll={false}
                    aria-current={filter.art === art ? 'page' : undefined}
                    className={cn(
                      'flex min-h-12 items-center rounded-pill px-5 font-bold no-underline',
                      filter.art === art ? 'bg-gruen-950 text-weiss hover:text-weiss' : 'text-tinte hover:bg-gruen-100 hover:text-tinte',
                    )}
                  >
                    {t(text)}
                  </NextLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {medien.length === 0 ? (
          <ListenLeer text={t(papierkorb ? 'leerPapierkorb' : 'leer')} />
        ) : papierkorb ? (
          // Im Papierkorb liefert der Server keine Bilder aus: eine ruhige Liste mit dem Weg zurück
          <Listenreihe>
            {medien.map((m) => (
              <ListenKarte
                key={m.id}
                titel={m.dateiname ?? m.alt.de}
                href={`/verwaltung/medien/${m.id}`}
                oeffnen={t('bearbeiten', { name: m.dateiname ?? m.alt.de })}
                bild={<Zeilenfliese kennung={m.id} blass />}
                angaben={[
                  { label: t('beschreibung'), wert: m.alt.de || t('beschreibungFehlt') },
                  { label: t('detail.typ'), wert: `${dateiart(m.typ)}, ${dateigroesse(m.groesse)}` },
                  ...(m.imPapierkorbSeit
                    ? [{ label: t('geloeschtAm'), wert: datumKnapp(m.imPapierkorbSeit), zahl: true, zeigen: true }]
                    : []),
                ]}
                aktionen={
                  zurueckholen ? (
                    <form action={wiederherstellen}>
                      <input type="hidden" name="id" value={m.id} />
                      <Button type="submit" variant="outline">
                        <RotateCcw aria-hidden />
                        {t('detail.wiederherstellen')}
                      </Button>
                    </form>
                  ) : null
                }
              />
            ))}
          </Listenreihe>
        ) : (
          <Medienwand>
            {medien.map((m) => (
              <Medienplatz key={m.id} breite={m.breite} hoehe={m.hoehe}>
                <div className="medienkachel">
                  <Medienbild typ={m.typ} url={`/medien/${m.schluessel}`} alt={m.alt.de} breite={m.breite} hoehe={m.hoehe} />
                  <div className="flex flex-col gap-0.5">
                    <NextLink
                      href={`/verwaltung/medien/${m.id}`}
                      aria-label={t('bearbeiten', { name: m.dateiname ?? m.alt.de })}
                      className="line-clamp-2 text-18 leading-tight font-bold wrap-anywhere text-tinte no-underline after:absolute after:inset-0 hover:text-tinte hover:underline"
                    >
                      {m.dateiname ?? m.alt.de}
                    </NextLink>
                    {m.alt.de ? (
                      <p className="line-clamp-3 text-16 leading-snug text-tinte-2">{m.alt.de}</p>
                    ) : (
                      <Statusstern ton="warnung" className="text-16">
                        {t('beschreibungFehlt')}
                      </Statusstern>
                    )}
                    {medienart(m.typ) !== 'bild' ? (
                      <p className="text-16 text-tinte-2 tabular-nums">
                        {dateiart(m.typ)}, {dateigroesse(m.groesse)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Medienplatz>
            ))}
          </Medienwand>
        )}
      </section>
    </>
  );
}
