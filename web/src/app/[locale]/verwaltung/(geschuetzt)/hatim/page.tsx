import { Pencil, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { HatimRose } from '@/components/verwaltung/hatim/HatimRose';
import { pille, SICHTBAR_FARBE, STATUS_FARBE } from '@/components/verwaltung/hatim/stil';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { ladeHatimVerwaltungsListe, type HatimVerwaltung } from '@/server/queries/verwaltung/hatim';

const tag = (d: string) => datumOhneWochentag(new Date(`${d}T12:00:00Z`), 'de');

/** Verwaltung › Hatim (AUFTRAG 3.10): je Hatim eine Rose aus dreißig Blättern (ADR 0055), dazu Sichtbarkeit,
 * Stand und Fortschritt (nur Zahlen). */
export default async function HatimVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/hatim'>) {
  await verlangeSeitenRecht('hatim.bearbeiten');
  const [t, tg, liste, suche] = await Promise.all([
    getTranslations('verwaltung.hatim'),
    getTranslations('verwaltung.shell'),
    ladeHatimVerwaltungsListe(),
    searchParams,
  ]);
  const titel = (h: HatimVerwaltung) => h.titel.de;
  const zeitraum = (h: HatimVerwaltung) =>
    h.ziel ? t('zeitraumBis', { beginn: tag(h.beginn), ziel: tag(h.ziel) }) : t('zeitraum', { beginn: tag(h.beginn) });
  const fortschritt = (h: HatimVerwaltung) =>
    t('fortschritt', { gelesen: h.gelesen, vergeben: h.vergeben - h.gelesen, frei: 30 - h.vergeben });
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/hatim/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );
  const bearbeiten = (h: HatimVerwaltung) => (
    <Button asChild variant="aufDunkel">
      <NextLink href={`/verwaltung/hatim/${h.id}`} aria-label={t('aktionBearbeiten', { titel: titel(h) })}>
        <Pencil aria-hidden />
        {t('bearbeitenKurz')}
      </NextLink>
    </Button>
  );
  const pillen = (h: HatimVerwaltung) => (
    <span className="inline-flex flex-wrap gap-2">
      <span className={cn(pille, SICHTBAR_FARBE[h.oeffentlich])}>{t(`sichtbarkeit.${h.oeffentlich}`)}</span>
      <span className={cn(pille, STATUS_FARBE[h.status])}>{t(`status.${h.status}`)}</span>
    </span>
  );
  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        einleitung={t('einleitung')}
        aktion={liste.length ? anlegen : null}
      />
      {suche.geloescht ? <Meldung art="erfolg">{t('geloescht')}</Meldung> : null}
      {liste.length === 0 ? (
        <ListenLeer text={t('leerText')} aktion={anlegen} />
      ) : (
        <ul aria-label={t('tabelle')} className="grid gap-4 xl:grid-cols-2">
          {liste.map((h) => (
            <li
              key={h.id}
              className={cn(
                'grid items-center gap-x-8 gap-y-5 p-5 text-weiss sm:grid-cols-[13rem_minmax(0,1fr)] md:p-8 xl:only:col-span-2',
                h.status === 'archiviert' ? 'bg-tinte-2' : 'bg-gruen-950',
              )}
            >
              <HatimRose gelesen={h.gelesen} vergeben={h.vergeben} className="h-auto w-full max-w-64" />
              <div className="flex min-w-0 flex-col items-start gap-3">
                {pillen(h)}
                <h2 className="text-24 font-bold text-balance break-words">{titel(h)}</h2>
                <p className="text-18 text-gruen-100">{zeitraum(h)}</p>
                <p className="text-18 tabular-nums">{fortschritt(h)}</p>
                {bearbeiten(h)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
