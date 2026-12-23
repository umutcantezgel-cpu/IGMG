import { Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Spur } from '@/components/verwaltung/rezitationen/Tonspur';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { ladeRezitationsListe, type RezitationZeile } from '@/server/queries/verwaltung/rezitationen';

const PILLE = 'inline-flex rounded-pill px-3 text-16 leading-normal font-bold whitespace-nowrap';

/**
 * Verwaltung › Rezitationen (O-Q02, H-Q05, ADR 0029): Liste mit Vollständigkeit (Suren mit Audio, mit Verszeiten, mit
 * geprüften Wortzeiten – als drei Spuren von 114 Suren, ADR 0055), Status und Vereinbarung. Anlegen, Vereinbarung und Freigabe auf der Detailseite.
 */
export default async function RezitationenSeite() {
  await verlangeSeitenRecht('rezitation.bearbeiten');
  const [t, tg, zeilen] = await Promise.all([
    getTranslations('verwaltung.rezitationen'),
    getTranslations('verwaltung.shell'),
    ladeRezitationsListe(),
  ]);
  const name = (z: RezitationZeile) => z.name.de;
  const status = (z: RezitationZeile) => (
    <span className="flex flex-wrap gap-1">
      <span className={cn(PILLE, z.aktiv ? 'bg-gruen-50 text-gruen-800' : 'bg-sand text-tinte-2')}>
        {z.aktiv ? t('status.aktiv') : t('status.inaktiv')}
      </span>
      {z.standard ? <span className={cn(PILLE, 'bg-info-toenung text-info')}>{t('status.standard')}</span> : null}
    </span>
  );
  const vereinbarung = (z: RezitationZeile) =>
    z.vereinbarung && !z.vereinbarung.imPapierkorb ? (
      <span className="text-gruen-800">{t('liste.vereinbarungDa')}</span>
    ) : (
      <span className="font-bold text-fehler">{t('liste.vereinbarungFehlt')}</span>
    );
  const spuren = (z: RezitationZeile) => [
    { titel: t('spalte.audio'), wert: z.mitAudio, farbe: 'stroke-gold' },
    { titel: t('spalte.verse'), wert: z.mitVerszeiten, farbe: 'stroke-tuerkis' },
    { titel: t('spalte.woerter'), wert: z.mitWortzeiten, farbe: 'stroke-gruen-950' },
  ];
  const neu = (
    <Button asChild>
      <NextLink href="/verwaltung/rezitationen/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );

  return (
    <div className="flex flex-col gap-8">
      <VerwaltungsKopf kennung={tg('gruppe.inhalte')} titel={t('titel')} einleitung={t('einleitung')} aktion={neu} />
      <Meldung art="info">{t('reihenfolge')}</Meldung>
      {zeilen.length === 0 ? (
        <ListenLeer text={t('liste.leer')} aktion={neu} />
      ) : (
        <ul aria-label={t('liste.beschriftung')} className="flex flex-col border-b-2 border-tinte">
          {zeilen.map((z) => (
            <li
              key={z.id}
              className="group relative grid items-center gap-x-10 gap-y-5 border-t-2 border-tinte py-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
            >
              <div className="flex min-w-0 flex-col items-start gap-2">
                <h2 className="text-24 leading-tight font-bold text-balance md:text-30">
                  <NextLink
                    href={`/verwaltung/rezitationen/${z.id}`}
                    className="text-tinte no-underline decoration-koralle decoration-3 underline-offset-6 group-hover:underline after:absolute after:inset-0"
                  >
                    {name(z)}
                  </NextLink>
                </h2>
                <p className="text-tinte-2">
                  {z.rezitator} · {t(`art.${z.art}`)}
                </p>
                {status(z)}
                <p className="text-16">
                  {t('spalte.vereinbarung')}: {vereinbarung(z)}
                </p>
              </div>
              <dl className="grid gap-3">
                {spuren(z).map((x) => (
                  <div key={x.titel} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <dt className="font-bold">{x.titel}</dt>
                    <dd className="contents">
                      <span className="tabular-nums">{t('liste.zaehler', { anzahl: x.wert })}</span>
                      <Spur wert={x.wert} farbe={x.farbe} />
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
