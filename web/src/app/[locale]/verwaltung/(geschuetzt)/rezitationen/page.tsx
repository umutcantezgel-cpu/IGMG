import { ArrowRight, Plus, Star } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Zeilenfliese } from '@/components/verwaltung/register/Zeilenfliese';
import { Freigabeweg } from '@/components/verwaltung/rezitationen/Freigabeweg';
import { gesamtdauer, wegstand } from '@/components/verwaltung/rezitationen/stand';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeRezitationsListe } from '@/server/queries/verwaltung/rezitationen';

/**
 * Verwaltung › Rezitationen (O-Q02, H-Q05, ADR 0029, 0055): je Rezitation eine Zeile mit Sprecher, Suren, Dauer und dem Weg
 * zur Freigabe in vier Sternen. Anlegen, Vereinbarung und Freigabe auf der Detailseite.
 */
export default async function RezitationenSeite() {
  await verlangeSeitenRecht('rezitation.bearbeiten');
  const [t, tg, zeilen] = await Promise.all([
    getTranslations('verwaltung.rezitationen'),
    getTranslations('verwaltung.shell'),
    ladeRezitationsListe(),
  ]);
  const neu = (
    <Button asChild>
      <NextLink href="/verwaltung/rezitationen/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );
  const eintraege = zeilen.map((z) => {
    const stand = wegstand(z);
    const was =
      stand.schritt === 'vereinbarung' || stand.schritt === 'freigabe'
        ? t(`weg.tun.${stand.schritt}`)
        : stand.schritt && stand.naechste
          ? t('weg.tun.sure', { nr: stand.naechste.nr, name: stand.naechste.umschrift })
          : null;
    return { z, stand, was, dauer: gesamtdauer(z.suren) };
  });

  return (
    <div className="flex flex-col gap-8">
      <VerwaltungsKopf kennung={tg('gruppe.inhalte')} titel={t('titel')} einleitung={t('einleitung')} aktion={neu} />
      {zeilen.length === 0 ? (
        <ListenLeer text={t('liste.leer')} aktion={neu} />
      ) : (
        <>
          <p className="text-pretty">{t('reihenfolge')}</p>
          <ul aria-label={t('liste.beschriftung')} className="flex flex-col border-b-2 border-tinte max-md:-mx-4">
            {eintraege.map(({ z, stand, was, dauer }) => (
              <li key={z.id} className="rezitationszeile group">
                <span aria-hidden className="rezitationsbild">
                  <span>
                    <Zeilenfliese kennung={z.id} blass={!z.aktiv} />
                  </span>
                  <span>
                    <Zeilenfliese kennung={z.id} blass={!z.aktiv} />
                  </span>
                </span>
                <div className="flex min-w-0 flex-col items-start gap-1.5">
                  <h2 className="text-24 leading-tight font-bold text-balance break-words hyphens-auto md:text-30">
                    <NextLink
                      href={`/verwaltung/rezitationen/${z.id}`}
                      className="text-tinte no-underline decoration-koralle decoration-3 underline-offset-6 group-hover:underline after:absolute after:inset-0"
                    >
                      {z.name.de}
                    </NextLink>
                  </h2>
                  <p>
                    {z.rezitator} · {t(`art.${z.art}`)}
                  </p>
                  <p className="text-tinte-2 tabular-nums">
                    {t('liste.suren', { anzahl: stand.mitTon })}
                    {dauer ? <span className="whitespace-nowrap"> · {dauer}</span> : null}
                  </p>
                  {z.standard ? (
                    <p className="flex items-center gap-1.5 font-bold">
                      <Star aria-hidden className="size-5 fill-gold text-gold" />
                      {t('status.standard')}
                    </p>
                  ) : null}
                  {was ? (
                    <p className="mt-1 flex items-center gap-2 leading-snug font-bold text-gruen-800">
                      <ArrowRight aria-hidden className="size-5 shrink-0" />
                      {t('weg.naechstes', { was })}
                    </p>
                  ) : null}
                </div>
                <Freigabeweg stand={stand} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
