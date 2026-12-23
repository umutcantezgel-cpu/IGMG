import { ArrowLeft, ArrowRight, CircleCheck, CircleOff, ExternalLink, Star } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Klappe } from '@/components/verwaltung/Klappe';
import { Meldung } from '@/components/verwaltung/Meldung';
import { AktionsKnopf, VereinbarungFormular } from '@/components/verwaltung/rezitationen/FreigabeFormulare';
import { Freigabeweg } from '@/components/verwaltung/rezitationen/Freigabeweg';
import { RezitationsFormular } from '@/components/verwaltung/rezitationen/RezitationsFormular';
import { wegstand } from '@/components/verwaltung/rezitationen/stand';
import { SurenRaster } from '@/components/verwaltung/rezitationen/SurenRaster';
import { Gesamtspur } from '@/components/verwaltung/rezitationen/Tonspur';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { freigabeSetzen, rezitationAendern, standardSetzen, vereinbarungLoesen, vereinbarungSetzen } from '@/server/actions/rezitationen';
import { ladeRezitation, ladeVereinbarungsAuswahl } from '@/server/queries/verwaltung/rezitationen';

const ABSCHNITT = 'flex flex-col gap-4 border-t-2 border-tinte pt-5';

/**
 * Eine Rezitation (O-Q02, H-Q05, ADR 0029): oben der Weg in vier Schritten, dann Vereinbarung und Freigabe (Aktivieren/Standard nur mit Vereinbarung und `religioes.freigeben`),
 * Vereinbarung als PDF, Vollständigkeit als Tonspur des ganzen Korans (ADR 0055), Suren-Raster in die Werkstatt und die Angaben.
 */
export default async function RezitationSeite({ params, searchParams }: PageProps<'/[locale]/verwaltung/rezitationen/[id]'>) {
  const a = await verlangeSeitenRecht('rezitation.bearbeiten');
  const { id } = await params;
  const { angelegt } = await searchParams;
  const [t, tg, r] = await Promise.all([
    getTranslations('verwaltung.rezitationen'),
    getTranslations('verwaltung.shell'),
    ladeRezitation(id),
  ]);
  const zurueck = (
    <NextLink
      href="/verwaltung/rezitationen"
      className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {t('zurueck')}
    </NextLink>
  );
  if (!r)
    return (
      <div className="flex flex-col gap-6">
        {zurueck}
        <ListenLeer text={t('fehler.nichtGefunden')} />
      </div>
    );
  const darfFreigeben = darf(a.rollen, 'religioes.freigeben');
  const darfHochladen = darf(a.rollen, 'medium.hochladen');
  const auswahl = await ladeVereinbarungsAuswahl();
  const vereinbarung = r.vereinbarung && !r.vereinbarung.imPapierkorb ? r.vereinbarung : null;
  const suren = r.suren;
  const zaehle = (f: (s: (typeof suren)[number]) => boolean) => suren.filter(f).length;
  const weg = wegstand(r);
  const formular = (
    <VereinbarungFormular
      aktion={vereinbarungSetzen}
      id={r.id}
      darfHochladen={darfHochladen}
      auswahl={auswahl.map((m) => ({ id: m.id, titel: m.dateiname ? `${m.dateiname} – ${m.alt}` : m.alt }))}
    />
  );
  const stand = [
    { label: t('stand.audio'), wert: zaehle((s) => s.stufe !== 'leer'), farbe: 'border-gold' },
    { label: t('stand.verse'), wert: zaehle((s) => s.stufe === 'verse' || s.stufe === 'fertig'), farbe: 'border-minze' },
    { label: t('stand.woerter'), wert: zaehle((s) => s.stufe === 'fertig'), farbe: 'border-weiss' },
  ];

  return (
    <div className="flex flex-col gap-8">
      {zurueck}
      <VerwaltungsKopf
        kennung={tg('gruppe.inhalte')}
        titel={r.name.de}
        einleitung={`${r.rezitator} · ${t(`art.${r.art}`)} · ${r.lizenz}`}
      />
      {angelegt ? <Meldung art="erfolg">{t('angelegt')}</Meldung> : null}

      <section aria-labelledby="rz-weg" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 id="rz-weg" className="text-24 font-bold md:text-36">
            {t('weg.titel')}
          </h2>
          <p className="max-w-text text-tinte-2">{t('weg.einleitung')}</p>
        </div>
        <Freigabeweg stand={weg} gross />
      </section>

      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-2">
        <section aria-labelledby="rz-vereinbarung" className={ABSCHNITT}>
          <h2 id="rz-vereinbarung" className="text-24 font-bold">
            {t('vereinbarung.titel')}
          </h2>
          <p className="text-16 text-tinte-2">{t('vereinbarung.einleitung')}</p>
          {r.vereinbarung?.imPapierkorb ? <Meldung art="fehler">{t('vereinbarung.imPapierkorb')}</Meldung> : null}
          {vereinbarung ? (
            <>
              <p className="font-bold">{t('vereinbarung.hinterlegt', { datei: vereinbarung.dateiname ?? vereinbarung.schluessel })}</p>
              <a
                href={`/medien/${vereinbarung.schluessel}`}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-800 underline underline-offset-4"
              >
                <ExternalLink aria-hidden className="size-5" />
                {t('vereinbarung.ansehen')}
              </a>
            </>
          ) : (
            <p className="font-bold text-fehler">{t('vereinbarung.fehlt')}</p>
          )}
          {vereinbarung ? (
            <Klappe titel={t('vereinbarung.andere')} className="border-y border-linie">
              <div className="pt-1 pb-4">{formular}</div>
            </Klappe>
          ) : (
            formular
          )}
          {r.vereinbarung && !r.aktiv ? (
            <div className="flex flex-col gap-1">
              <AktionsKnopf
                aktion={vereinbarungLoesen}
                felder={{ id: r.id }}
                knopf={t('vereinbarung.loesen')}
                erfolg={t('vereinbarung.geloest')}
                variante="outline"
              />
              <p className="text-16 text-tinte-2">{t('vereinbarung.loesenHinweis')}</p>
            </div>
          ) : null}
        </section>

        <section aria-labelledby="rz-freigabe" className={ABSCHNITT}>
          <h2 id="rz-freigabe" className="text-24 font-bold">
            {t('freigabe.titel')}
          </h2>
          <p className={r.aktiv ? 'flex items-start gap-2 font-bold text-gruen-800' : 'flex items-start gap-2 text-tinte-2'}>
            {r.aktiv ? (
              <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
            ) : (
              <CircleOff aria-hidden className="mt-0.5 size-5 shrink-0" />
            )}
            {r.aktiv ? t('freigabe.aktiv') : t('freigabe.inaktiv')}
          </p>
          {r.standard ? (
            <p className="flex items-start gap-2 font-bold">
              <Star aria-hidden className="mt-0.5 size-5 shrink-0 fill-gold text-gold" />
              {t('freigabe.standard')}
            </p>
          ) : null}
          {r.aktiv ? (
            <AktionsKnopf
              aktion={freigabeSetzen}
              felder={{ id: r.id, an: '0' }}
              knopf={t('freigabe.deaktivieren')}
              erfolg={t('freigabe.gespeichert')}
              variante="outline"
            />
          ) : darfFreigeben && vereinbarung ? (
            <AktionsKnopf
              aktion={freigabeSetzen}
              felder={{ id: r.id, an: '1' }}
              knopf={t('freigabe.aktivieren')}
              erfolg={t('freigabe.gespeichert')}
            />
          ) : (
            <p className="text-16 text-tinte-2">{darfFreigeben ? t('freigabe.ohneVereinbarung') : t('freigabe.ohneRecht')}</p>
          )}
          {r.aktiv && !r.standard && darfFreigeben ? (
            <AktionsKnopf
              aktion={standardSetzen}
              felder={{ id: r.id }}
              knopf={t('freigabe.alsStandard')}
              erfolg={t('freigabe.gespeichert')}
              variante="secondary"
              icon={<Star aria-hidden />}
            />
          ) : null}
        </section>
      </div>

      <section aria-labelledby="rz-stand" className="flex flex-col gap-6 bg-gruen-950 px-4 py-6 text-weiss max-md:-mx-4 md:gap-8 md:p-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <h2 id="rz-stand" className="text-24 font-bold md:text-36">
            {t('stand.titel')}
          </h2>
          <p className="text-16 text-gruen-100">{t('stand.spur')}</p>
        </div>
        <Gesamtspur suren={suren} className="h-32 md:h-48" />
        <dl className="grid gap-x-8 gap-y-4 md:grid-cols-3">
          {stand.map((s) => (
            <div key={s.label} className={cn('flex items-end justify-between gap-x-4 border-t-6 pt-2 md:flex-col md:items-start', s.farbe)}>
              <dt className="font-bold">{s.label}</dt>
              <dd className="font-display text-30 leading-none font-bold tabular-nums max-md:shrink-0 md:order-first md:text-48">
                {t('liste.zaehler', { anzahl: s.wert })}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="rz-suren" className={ABSCHNITT}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="flex flex-col gap-1">
            <h2 id="rz-suren" className="text-24 font-bold">
              {t('raster.titel')}
            </h2>
            <p className="max-w-text text-tinte-2">{t('raster.einleitung')}</p>
          </div>
          {weg.naechste ? (
            <Button asChild className="max-md:w-full">
              <NextLink href={`/verwaltung/rezitationen/${r.id}/abgleich/${weg.naechste.nr}`}>
                {t('weg.weiter', { nr: weg.naechste.nr, name: weg.naechste.umschrift })}
                <ArrowRight aria-hidden />
              </NextLink>
            </Button>
          ) : null}
        </div>
        <SurenRaster id={r.id} suren={r.suren} />
      </section>

      <section aria-labelledby="rz-angaben" className={ABSCHNITT}>
        <h2 id="rz-angaben" className="text-24 font-bold">
          {t('formular.stammdaten')}
        </h2>
        <div className="max-w-text">
          <RezitationsFormular
            aktion={rezitationAendern}
            modus="bearbeiten"
            id={r.id}
            startwerte={{
              nameDe: r.name.de,
              nameTr: r.name.tr ?? '',
              nameEn: r.name.en ?? '',
              rezitator: r.rezitator,
              art: r.art,
              lizenz: r.lizenz,
              kennung: r.id,
            }}
          />
        </div>
      </section>
    </div>
  );
}
