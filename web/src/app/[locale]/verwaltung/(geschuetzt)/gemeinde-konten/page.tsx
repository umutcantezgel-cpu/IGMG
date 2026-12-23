import { MailPlus } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { Umschlag } from '@/components/verwaltung/brief/Umschlag';
import { Kartei } from '@/components/verwaltung/konten/Kartei';
import { pille, pilleFehler, pilleNeutral, pilleWarnung } from '@/components/verwaltung/lernen/stil';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { funktionAn } from '@/lib/funktionen';
import { datumLang, datumOhneWochentag, uhrzeit } from '@/lib/i18n/format';
import { GEMEINDE_ROLLEN, loeschZustand } from '@/lib/lernen/verwaltung';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { gemeindeEinladungWiderrufen } from '@/server/actions/gemeinde-konten';
import {
  kontenFilterSchema,
  ladeGemeindeKonten,
  ladeLoeschantraege,
  ladeOffeneGemeindeEinladungen,
  type KontoZeile,
} from '@/server/queries/verwaltung/gemeinde-konten';

const MELDUNGEN = ['geloescht', 'widerrufen'] as const;
const TON: Record<'alle' | (typeof GEMEINDE_ROLLEN)[number], string> = {
  alle: 'bg-gruen-950 text-weiss hover:text-weiss',
  gemeinde: 'bg-gruen-700 text-weiss hover:text-weiss',
  eltern: 'bg-koralle text-weiss hover:text-weiss',
  lehrkraft: 'bg-kobalt text-weiss hover:text-weiss',
  schueler: 'bg-tuerkis text-weiss hover:text-weiss',
};
const zeitpunkt = (d: Date) => `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;

/**
 * Verwaltung › Gemeinde-Konten (H-L05): Karteikasten der Konten (ADR 0055) mit Reitern je Kontoart, Löschanträge mit
 * Frist, offene Einladungen. Jeder Abruf steht im Audit-Log (Namen und Adressen sind Personendaten).
 */
export default async function GemeindeKonten({ searchParams }: PageProps<'/[locale]/verwaltung/gemeinde-konten'>) {
  const a = await verlangeSeitenRecht('gemeindekonto.lesen');
  if (!(await funktionAn('konten'))) notFound();
  const sp = await searchParams;
  const filter = kontenFilterSchema.parse({ rolle: sp.rolle, zustand: sp.zustand });
  const [t, tg, konten, antraege, einladungen] = await Promise.all([
    getTranslations('verwaltung.gemeindeKonten'),
    getTranslations('verwaltung.shell'),
    ladeGemeindeKonten(filter, a),
    ladeLoeschantraege(),
    ladeOffeneGemeindeEinladungen(),
  ]);
  const bearbeiten = darf(a.rollen, 'gemeindekonto.bearbeiten');
  const meldung = MELDUNGEN.find((m) => m === sp.meldung);
  const jetzt = new Date();
  const adresse = (rolle: string, zustand: string) => {
    const suche = new URLSearchParams(Object.entries({ rolle, zustand }).filter(([, v]) => v !== 'alle')).toString();
    return `/verwaltung/gemeinde-konten${suche ? `?${suche}` : ''}`;
  };
  /** Kontoarten und Zustand; „Aktiv“ ist der Normalfall und steht darum nicht eigens da */
  const angaben = (k: KontoZeile) => (
    <>
      {k.rollen.map((r) => (
        <span key={r} className={cn(pille, TON[r])}>
          {t(`rolle.${r}`)}
        </span>
      ))}
      {k.rollen.length === 0 ? <span className="text-16 text-tinte-2">{t('keineRolle')}</span> : null}
      {k.verwaltung ? <span className={pilleWarnung}>{t('verwaltung')}</span> : null}
      {k.gesperrtAm ? (
        <span className={pilleFehler}>{t('zustand.gesperrt')}</span>
      ) : k.loeschenAb ? (
        <span className={pilleWarnung}>{t('zustand.loeschantrag')}</span>
      ) : !k.bestaetigt && !k.istKind ? (
        <span className={cn(pille, 'border-2 border-dashed border-rand')}>{t('zustand.unbestaetigt')}</span>
      ) : null}
    </>
  );

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.betrieb')}
        einleitung={t('einleitung')}
        aktion={
          bearbeiten ? (
            <Button asChild>
              <NextLink href="/verwaltung/gemeinde-konten/einladen">
                <MailPlus aria-hidden />
                {t('einladen.titel')}
              </NextLink>
            </Button>
          ) : null
        }
      />
      {meldung ? <Meldung art="erfolg">{t(`meldung.${meldung}`)}</Meldung> : null}

      {antraege.length ? (
        <section
          aria-labelledby="konten-antraege"
          className="flex flex-col gap-2 border-t-8 border-koralle bg-lampe p-4 max-md:-mx-4 md:p-6"
        >
          <h2 id="konten-antraege" className="text-30 font-bold">
            {t('antraege.titel')}
          </h2>
          <p className="text-16">{t('antraege.hinweis')}</p>
          <ul className="mt-2 flex flex-col divide-y-2 divide-tinte border-t-2 border-tinte">
            {antraege.map((k) => {
              const z = loeschZustand(k.loeschenAb, jetzt);
              return (
                <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-bold">{k.name}</span>
                    <span className="text-16 break-all text-tinte-2">{k.kennung}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-16">
                      <span className={z === 'faellig' ? pilleFehler : pilleWarnung}>
                        {z === 'faellig' ? t('antraege.faellig') : t('antraege.laeuft')}
                      </span>
                      {k.loeschenAb ? <span>{t('antraege.frist', { datum: datumLang(k.loeschenAb, 'de') })}</span> : null}
                    </span>
                  </span>
                  <Button asChild variant={z === 'faellig' ? 'default' : 'outline'} size="sm">
                    <NextLink href={`/verwaltung/gemeinde-konten/${k.id}#loeschen`}>
                      {z === 'faellig' ? t('antraege.pruefenLoeschen') : t('antraege.ansehen')}
                      <span className="sr-only">: {k.name}</span>
                    </NextLink>
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="konten-liste">
        <h2 id="konten-liste" className="sr-only">
          {t('listeTitel')}
        </h2>
        <Kartei
          titel={t('filter.rolle')}
          reiter={(['alle', ...GEMEINDE_ROLLEN] as const).map((r) => ({
            schluessel: r,
            label: r === 'alle' ? t('filter.alle') : t(`rolle.${r}`),
            href: adresse(r, filter.zustand),
            aktiv: r === filter.rolle,
            ton: TON[r],
          }))}
          kopf={
            <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
              <StandReiter
                titel={t('filter.zustand')}
                reiter={(['alle', 'unbestaetigt', 'gesperrt', 'loeschantrag'] as const).map((z) => ({
                  schluessel: z,
                  label: z === 'alle' ? t('filter.alle') : t(`zustand.${z}`),
                  href: adresse(filter.rolle, z),
                  aktiv: z === filter.zustand,
                }))}
              />
              <p className="text-18 font-bold" role="status">
                {t('anzahl', { anzahl: konten.length })}
              </p>
            </div>
          }
          karten={konten.map((k) => ({
            id: k.id,
            name: k.name,
            zeile: k.istKind ? `${k.kennung} · ${t('kinderkonto')}` : k.kennung,
            href: `/verwaltung/gemeinde-konten/${k.id}`,
            angaben: angaben(k),
            seit: t('seit', { datum: datumOhneWochentag(k.erstelltAm, 'de') }),
          }))}
          leer={<ListenLeer text={t('leer')} />}
        />
      </section>

      <section id="einladungen" aria-labelledby="konten-einladungen" className="flex flex-col gap-3">
        <h2 id="konten-einladungen" className="text-30 font-bold">
          {t('einladungen.titel')}
        </h2>
        {einladungen.length === 0 ? (
          <p className="text-tinte-2">{t('einladungen.leer')}</p>
        ) : (
          <ul className="grid gap-x-10 border-b-2 border-tinte lg:grid-cols-2">
            {einladungen.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-tinte py-4">
                <Umschlag neu={!e.abgelaufen} fuellung="fill-koralle" />
                <span className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
                  <span className="font-bold">{e.name}</span>
                  <span className="text-16 break-all text-tinte-2">{e.email}</span>
                  <span className="flex flex-wrap items-center gap-1.5 text-16">
                    <span className={pilleNeutral}>{t(`rolle.${e.art}` as never)}</span>
                    {e.lernende ? <span>{t('einladungen.fuer', { name: e.lernende })}</span> : null}
                  </span>
                  {e.wartet ? (
                    <span className="text-16 font-bold text-warnung">{t('einladungen.wartet')}</span>
                  ) : (
                    <span className={e.abgelaufen ? 'text-16 font-bold text-fehler' : 'text-16 text-tinte-2'}>
                      {e.abgelaufen ? t('einladungen.abgelaufen') : t('einladungen.gueltigBis', { datum: zeitpunkt(e.laeuftAb) })}
                    </span>
                  )}
                </span>
                {bearbeiten ? (
                  <form action={gemeindeEinladungWiderrufen}>
                    <input type="hidden" name="id" value={e.id} />
                    <Button type="submit" variant="outline" size="sm" aria-label={t('einladungen.widerrufenLabel', { name: e.name })}>
                      {t('einladungen.widerrufen')}
                    </Button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
