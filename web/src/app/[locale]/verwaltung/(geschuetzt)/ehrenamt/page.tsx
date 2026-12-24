import { Plus, Printer } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Geraetevorrat } from '@/components/ehrenamt/Geraetevorrat';
import { Button } from '@/components/ui/button';
import { Dienstblatt } from '@/components/verwaltung/ehrenamt/Dienstblatt';
import { Dienstliste } from '@/components/verwaltung/ehrenamt/Dienstliste';
import { Klappe } from '@/components/verwaltung/Klappe';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { gruppiere, wocheAb, wochenspanne } from '@/lib/ehrenamt/wochen';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeDienste, zaehleLuecken } from '@/server/queries/verwaltung/ehrenamt';

const TAG = 86_400_000;
/** So weit reicht die offene Liste; alles danach liegt in der Klappe „Später“ */
const WOCHEN = 8;

/** Verwaltung › Ehrenamt (Dienstwand): Wo fehlt noch jemand? Dienste der nächsten acht Wochen, dazu die Liste zum Aushängen. */
export default async function EhrenamtVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/ehrenamt'>) {
  await verlangeSeitenRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) notFound();
  const jetzt = new Date();
  const in4Wochen = new Date(jetzt.getTime() + 28 * TAG);
  const [t, tg, dienste, suche] = await Promise.all([
    getTranslations('verwaltung.ehrenamt'),
    getTranslations('verwaltung.shell'),
    ladeDienste(new Date(jetzt.getTime() - 28 * TAG)),
    searchParams,
  ]);
  const heute = berlinerDatum(jetzt);
  const vergangen = dienste.filter((d) => d.ende <= jetzt).reverse();
  const kommend = dienste.filter((d) => d.ende > jetzt);
  const bald = kommend.filter((d) => wocheAb(heute, berlinerDatum(d.beginn)) < WOCHEN);
  const spaeter = kommend.filter((d) => wocheAb(heute, berlinerDatum(d.beginn)) >= WOCHEN);
  const luecken = zaehleLuecken(kommend, jetzt, new Date(jetzt.getTime() + 14 * TAG));
  const zahl = (w: unknown) => (typeof w === 'string' && /^\d{1,2}$/.test(w) ? Number(w) : 0);
  const anlegen = (
    <Button asChild>
      <NextLink href="/verwaltung/ehrenamt/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  );
  return (
    <>
      {/* Ein echter Kasten, nicht `contents`: Sonst findet Next nach dem Anlegen den Seitenanfang nicht und rollt nicht hinauf */}
      <div className="flex min-w-0 flex-col gap-8 print:hidden">
        <Geraetevorrat symbole={dienste.map((d) => d.symbol)} />
        <VerwaltungsKopf
          titel={t('titel')}
          kennung={tg('gruppe.betrieb')}
          einleitung={kommend.length ? (luecken.fehlen ? t('esFehlen', luecken) : t('fehltNiemand')) : undefined}
          aktion={
            kommend.length ? (
              <div className="flex flex-wrap gap-3">
                {anlegen}
                <DruckKnopf>
                  <Printer aria-hidden className="size-5" />
                  {t('drucken')}
                </DruckKnopf>
              </div>
            ) : null
          }
        />
        {zahl(suche.angelegt) ? <Meldung art="erfolg">{t('angelegt', { n: zahl(suche.angelegt) })}</Meldung> : null}
        {zahl(suche.geloescht) ? <Meldung art="erfolg">{t('geloescht', { n: zahl(suche.geloescht) })}</Meldung> : null}
        {kommend.length === 0 ? <ListenLeer text={t('leer')} aktion={anlegen} /> : null}
        {kommend.length && !bald.length ? <p className="text-20">{t('leerBald')}</p> : null}
        {gruppiere(bald, (d) => String(wocheAb(heute, berlinerDatum(d.beginn)))).map(([woche, liste]) => (
          <section key={woche} aria-labelledby={`woche-${woche}`} className="flex flex-col gap-3">
            <h2 id={`woche-${woche}`} className="text-24 font-bold md:text-30">
              {Number(woche) <= 0 ? t('dieseWoche') : woche === '1' ? t('naechsteWoche') : wochenspanne(berlinerDatum(liste[0].beginn))}
            </h2>
            <Dienstliste dienste={liste} jetzt={jetzt} />
          </section>
        ))}
        {spaeter.length ? (
          <Klappe titel={t('spaeter')} stand={t('anzahl', { n: spaeter.length })} kopfKlasse="text-24">
            <div className="pt-3">
              <Dienstliste dienste={spaeter} jetzt={jetzt} />
            </div>
          </Klappe>
        ) : null}
        {vergangen.length ? (
          <Klappe titel={t('vergangen')} stand={t('anzahl', { n: vergangen.length })} kopfKlasse="text-24">
            <div className="pt-3">
              <Dienstliste dienste={vergangen} jetzt={jetzt} />
            </div>
          </Klappe>
        ) : null}
      </div>
      <Dienstblatt
        dienste={kommend.filter((d) => !d.entwurf && !d.abgesagt && d.beginn > jetzt && d.beginn < in4Wochen)}
        von={jetzt}
        bis={in4Wochen}
      />
    </>
  );
}
