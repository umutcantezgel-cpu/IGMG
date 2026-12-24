import { Plus, Printer, Soup } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Geraetevorrat } from '@/components/ehrenamt/Geraetevorrat';
import { Speisenvorrat } from '@/components/ehrenamt/Speisen';
import { Button } from '@/components/ui/button';
import { Dienstblatt } from '@/components/verwaltung/ehrenamt/Dienstblatt';
import { Dienstliste } from '@/components/verwaltung/ehrenamt/Dienstliste';
import { ZEILENSPEISEN } from '@/components/verwaltung/ehrenamt/Tafelzeile';
import { Klappe } from '@/components/verwaltung/Klappe';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { gruppiere, wocheAb, wochenspanne } from '@/lib/ehrenamt/wochen';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { datumKurz, zeitspanne } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { type DienstZeile, ladeDienste, ladeTafelZeilen, type TafelZeile, zaehleLuecken } from '@/server/queries/verwaltung/ehrenamt';

const TAG = 86_400_000;
/** So weit reicht die offene Liste; alles danach liegt in der Klappe „Später“ */
const WOCHEN = 8;
const VIER_WOCHEN = 28 * TAG;
const istTafel = (x: DienstZeile | TafelZeile): x is TafelZeile => 'teller' in x;

/**
 * Verwaltung › Ehrenamt (Dienstwand): Wo fehlt noch jemand? Dienste und gemeinsame Tafeln der nächsten acht Wochen, dazu die Liste
 * der Dienste zum Aushängen; eine Tafel druckt ihre eigene.
 */
export default async function EhrenamtVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/ehrenamt'>) {
  await verlangeSeitenRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) notFound();
  const jetzt = new Date();
  const seit = new Date(jetzt.getTime() - VIER_WOCHEN);
  const in4Wochen = new Date(jetzt.getTime() + VIER_WOCHEN);
  const in14Tagen = new Date(jetzt.getTime() + 14 * TAG);
  const [t, tt, tg, dienste, tafeln, suche] = await Promise.all([
    getTranslations('verwaltung.ehrenamt'),
    getTranslations('verwaltung.tafel'),
    getTranslations('verwaltung.shell'),
    ladeDienste(seit),
    ladeTafelZeilen(seit),
    searchParams,
  ]);
  const heute = berlinerDatum(jetzt);
  const eintraege = [...dienste, ...tafeln].sort((x, y) => x.beginn.getTime() - y.beginn.getTime());
  const vergangen = eintraege.filter((d) => d.ende <= jetzt).reverse();
  const kommend = eintraege.filter((d) => d.ende > jetzt);
  const bald = kommend.filter((d) => wocheAb(heute, berlinerDatum(d.beginn)) < WOCHEN);
  const spaeter = kommend.filter((d) => wocheAb(heute, berlinerDatum(d.beginn)) >= WOCHEN);
  const luecken = zaehleLuecken(dienste, jetzt, in14Tagen);
  const freieTeller = tafeln
    .filter((x) => !x.abgesagt && x.beginn > jetzt && x.beginn < in14Tagen)
    .reduce((n, x) => n + x.teller - x.vergeben, 0);
  const anzahl = (liste: typeof eintraege) => {
    const n = liste.filter(istTafel).length;
    return [n < liste.length ? t('anzahl', { n: liste.length - n }) : '', n ? tt('anzahl', { n }) : ''].filter(Boolean).join(', ');
  };
  // Gerade angelegt: Die Meldung nennt den (ersten) Dienst und führt zu seiner Zeile
  const neu = kommend.find((d): d is DienstZeile => !istTafel(d) && d.id === suche.neu);
  const zahl = (w: unknown) => (typeof w === 'string' && /^\d{1,2}$/.test(w) ? Number(w) : 0);
  const anlegen = (
    <div className="flex flex-wrap gap-3">
      <Button asChild className="gross:shrink">
        <NextLink href="/verwaltung/ehrenamt/neu">
          <Plus aria-hidden />
          {t('neu')}
        </NextLink>
      </Button>
      <Button asChild variant="secondary">
        <NextLink href="/verwaltung/ehrenamt/tafel">
          <Soup aria-hidden />
          {tt('titel')}
        </NextLink>
      </Button>
      {kommend.length ? (
        <DruckKnopf>
          <Printer aria-hidden className="size-5" />
          {t('drucken')}
        </DruckKnopf>
      ) : null}
    </div>
  );
  return (
    <>
      {/* Ein echter Kasten, nicht `contents`: Sonst findet Next nach dem Anlegen den Seitenanfang nicht und rollt nicht hinauf */}
      <div className="flex min-w-0 flex-col gap-8 print:hidden">
        <Geraetevorrat symbole={dienste.map((d) => d.symbol)} />
        {tafeln.length ? <Speisenvorrat speisen={ZEILENSPEISEN} /> : null}
        <VerwaltungsKopf
          titel={t('titel')}
          kennung={tg('gruppe.betrieb')}
          einleitung={
            kommend.length ? (
              <>
                {luecken.fehlen ? t('esFehlen', luecken) : t('fehltNiemand')} {freieTeller ? tt('nochFrei', { frei: freieTeller }) : null}
              </>
            ) : undefined
          }
          aktion={kommend.length ? anlegen : null}
        />
        {zahl(suche.angelegt) ? (
          <Meldung art="erfolg">
            <p>{t('angelegt', { n: zahl(suche.angelegt) })}</p>
            {neu ? (
              <p className="flex flex-wrap items-center gap-x-4 text-18 text-tinte">
                {t('angelegtWas', {
                  n: zahl(suche.angelegt),
                  titel: neu.titel,
                  tag: datumKurz(neu.beginn, 'de'),
                  zeit: zeitspanne(neu.beginn, neu.ende, 'de'),
                })}
                <a href={`#dienst-${neu.id}`} className="inline-flex min-h-12 items-center underline underline-offset-4">
                  {t('zurZeile')}
                </a>
              </p>
            ) : null}
          </Meldung>
        ) : null}
        {zahl(suche.geloescht) ? <Meldung art="erfolg">{t('geloescht', { n: zahl(suche.geloescht) })}</Meldung> : null}
        {kommend.length === 0 ? <ListenLeer text={t('leer')} aktion={anlegen} /> : null}
        {kommend.length && !bald.length ? <p className="text-20">{t('leerBald')}</p> : null}
        {gruppiere(bald, (d) => String(wocheAb(heute, berlinerDatum(d.beginn)))).map(([woche, liste]) => (
          <section key={woche} aria-labelledby={`woche-${woche}`} className="flex flex-col gap-3">
            <h2 id={`woche-${woche}`} className="text-24 font-bold md:text-30">
              {Number(woche) <= 0 ? t('dieseWoche') : woche === '1' ? t('naechsteWoche') : wochenspanne(berlinerDatum(liste[0].beginn))}
            </h2>
            <Dienstliste eintraege={liste} jetzt={jetzt} />
          </section>
        ))}
        {spaeter.length ? (
          <Klappe titel={t('spaeter')} stand={anzahl(spaeter)} kopfKlasse="text-24" open={neu ? spaeter.includes(neu) : undefined}>
            <div className="pt-3">
              <Dienstliste eintraege={spaeter} jetzt={jetzt} />
            </div>
          </Klappe>
        ) : null}
        {vergangen.length ? (
          <Klappe titel={t('vergangen')} stand={anzahl(vergangen)} kopfKlasse="text-24">
            <div className="pt-3">
              <Dienstliste eintraege={vergangen} jetzt={jetzt} />
            </div>
          </Klappe>
        ) : null}
      </div>
      <Dienstblatt
        dienste={dienste.filter((d) => !d.entwurf && !d.abgesagt && d.beginn > jetzt && d.beginn < in4Wochen)}
        von={jetzt}
        bis={in4Wochen}
      />
    </>
  );
}
