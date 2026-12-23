import { FileText, Pencil, Upload } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { HochladenFormular } from '@/components/verwaltung/medien/MedienFormulare';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { Registerabschnitt } from '@/components/verwaltung/register/Registerabschnitt';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { direktUploadAktiv } from '@/lib/medien/eingang';
import { MAX_BYTES } from '@/lib/medien/verarbeiten';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeMedien, medienFilter } from '@/server/queries/verwaltung/medien';

const MELDUNGEN = ['papierkorb', 'wiederhergestellt', 'geloescht'] as const;

/** Vercel nimmt höchstens 4,5 MB je Anfrage an (ADR 0020); mit Rand für die übrigen Formularfelder. */
const GRENZE_VERCEL = 4_200_000;

/** Verwaltung › Medien (C11, Blatt V11): Raster mit Alt-Text, Filter, Papierkorb, Hochladen. */
export default async function MedienVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/medien'>) {
  const a = await verlangeSeitenRecht('medium.lesen');
  const sp = await searchParams;
  const filter = medienFilter.parse(sp);
  const [t, medien] = await Promise.all([getTranslations('verwaltung.medien'), ladeMedien(filter)]);
  const meldung = MELDUNGEN.find((m) => m === sp.meldung);
  const papierkorb = filter.ansicht === 'papierkorb';
  const hochladen = !papierkorb && darf(a.rollen, 'medium.hochladen');
  const tg = await getTranslations('verwaltung.shell');
  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        einleitung={t('untertitel')}
        aktion={
          hochladen ? (
            <Button asChild>
              <a href="#medien-hochladen">
                <Upload aria-hidden />
                {t('hochladen.titel')}
              </a>
            </Button>
          ) : null
        }
      />
      {meldung ? <Meldung art="erfolg">{t(`meldung.${meldung}`)}</Meldung> : null}
      <StandReiter
        titel={t('ansichten')}
        reiter={(['aktiv', 'papierkorb'] as const).map((ansicht) => ({
          schluessel: ansicht,
          label: t(ansicht === 'aktiv' ? 'ansichtAktiv' : 'ansichtPapierkorb'),
          href: ansicht === 'aktiv' ? '/verwaltung/medien' : '/verwaltung/medien?ansicht=papierkorb',
          aktiv: filter.ansicht === ansicht,
        }))}
      />
      {papierkorb ? <p className="text-tinte-2">{t('papierkorbHinweis')}</p> : null}
      <section aria-label={t('titel')} className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="font-display text-30 leading-none font-bold tabular-nums" role="status">
            {t('anzahl', { anzahl: medien.length })}
          </p>
          <form method="get" className="flex flex-wrap items-end gap-3">
            {papierkorb ? <input type="hidden" name="ansicht" value="papierkorb" /> : null}
            <label className="flex flex-col gap-1 text-16 font-bold">
              {t('art')}
              <select name="art" defaultValue={filter.art ?? ''} className="min-h-11 rounded-md border border-rand bg-weiss px-3 text-18">
                <option value="">{t('alleArten')}</option>
                <option value="bilder">{t('bilder')}</option>
                <option value="pdf">{t('pdf')}</option>
              </select>
            </label>
            <Button type="submit" variant="outline">
              {t('filtern')}
            </Button>
          </form>
        </div>
        {medien.length === 0 ? (
          <ListenLeer text={t(papierkorb ? 'leerPapierkorb' : 'leer')} />
        ) : (
          <ul className="medienwand">
            {medien.map((m) => {
              const bild = m.typ.startsWith('image/');
              const verhaeltnis = bild && m.breite && m.hoehe ? Math.min(2.4, Math.max(0.6, m.breite / m.hoehe)) : 0.75;
              return (
                <li key={m.id} style={{ '--v': verhaeltnis.toFixed(3) } as CSSProperties} className="group relative flex flex-col bg-weiss">
                  {bild ? (
                    // Verwaltung: einfache Vorschau ohne Bildoptimierung (Datei ist bereits verkleinert)
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/medien/${m.schluessel}`}
                      alt={m.alt.de}
                      width={m.breite ?? undefined}
                      height={m.hoehe ?? undefined}
                      loading="lazy"
                      className="w-full bg-sand object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center bg-gruen-50 text-gruen-800">
                      <FileText aria-hidden strokeWidth={1.25} className="size-20" />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2 py-2 pl-3">
                    <p className="line-clamp-2 text-16 leading-snug">{m.alt.de}</p>
                    <Button asChild variant="link" size="icon" className="static shrink-0 after:absolute after:inset-0">
                      <NextLink href={`/verwaltung/medien/${m.id}`}>
                        <Pencil aria-hidden />
                        <span className="sr-only">{t('bearbeiten', { name: m.dateiname ?? m.alt.de })}</span>
                      </NextLink>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {hochladen ? (
        <Registerabschnitt id="medien-hochladen" titel={t('hochladen.titel')}>
          <HochladenFormular grenzeBytes={process.env.VERCEL === '1' ? GRENZE_VERCEL : MAX_BYTES} direkt={direktUploadAktiv()} />
        </Registerabschnitt>
      ) : null}
    </>
  );
}
