import { getTranslations } from 'next-intl/server';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Text } from '@/components/website/Text';
import { formatKennzahl, formatStand } from '@/lib/dachverband/kennzahl';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { waehle, type Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { IgmgInhalt, Kennzahl, ZahlArt } from '@/lib/validierung/seiteninhalte/igmg';

import { SPIEGEL } from './spiegel';
import { Sternfeld } from './Sternfeld';
import { Teller } from './Teller';

type Kachel = { schluessel: string; label: string; wert: string; zusatz?: Mehrsprachig };

/** Zahl einer gepflegten Kennzahl, sonst null (freier Text oder Platzhalter zeichnet kein Bild) */
const zahlVon = (k: Kennzahl | null | undefined) => (k && typeof k === 'object' ? k.wert : null);

/** „rund 2.500“ → kleines Wort davor, die Zahl als Bild; Texte ohne Zahl am Ende bleiben ganz. */
function teile(wert: string): [vor: string, zahl: string] {
  const treffer = /^(\D*\s)(\d[\d.,\s]*\+?)$/u.exec(wert);
  return treffer ? [treffer[1], treffer[2]] : ['', wert];
}

/** Eine Kennzahl: Zahl als Bild, darunter Bezeichnung und Zusatz. In der Gruppe einer <dl> sind nur dt und dd erlaubt. */
function Zahl({ kachel, sprache, gross, className }: { kachel: Kachel; sprache: Sprache; gross?: boolean; className?: string }) {
  const [vor, zahl] = teile(kachel.wert);
  return (
    <div className={cn('flex flex-col-reverse justify-end gap-2', className)}>
      <dt className={cn('leading-snug font-medium text-pretty', gross ? 'text-20 md:text-30' : 'text-20 md:text-24')}>{kachel.label}</dt>
      {kachel.zusatz ? (
        <dd className="-order-1 text-18 text-gruen-100">
          <Text feld={kachel.zusatz} sprache={sprache} />
        </dd>
      ) : null}
      <dd
        className={cn(
          'zeit leading-none! font-bold break-words',
          !/\d/.test(zahl) ? 'text-display-2' : gross ? 'text-[clamp(4.5rem,2rem+10vw,11rem)]' : 'text-ziffer',
        )}
      >
        {vor ? <span className="text-24 font-medium text-gold md:text-30">{vor}</span> : null}
        {zahl}
      </dd>
    </div>
  );
}

/**
 * Reiter „Überblick“ (design/IGMGInfo.dc.html Z. 28–44; Plan Marktstart P1): Was die IGMG ist, darunter die Kennzahlen
 * mit Stand und Quelle (Broschüre), darunter das Leitbild. ADR 0055: Die Zahlen sind das Bild der Seite – ein Teller mit einer
 * Spirale je Region (`Teller`) und eine Wand mit einem Stern je Zweigstelle (`Sternfeld`); ohne gepflegte Zahl entfällt das Bild.
 * Kennzahlen ohne Angabe entfallen; alte Texte erscheinen unverändert (`formatKennzahl`). IGMG-Zahlen stehen nur hier, nie neben
 * Zahlen der Gemeinde (Plan, Grundsätze).
 */
export async function Ueberblick({ inhalt, sprache }: { inhalt: IgmgInhalt; sprache: Sprache }) {
  const [t, td] = await Promise.all([getTranslations('igmg'), getTranslations('dachverband')]);
  const z = inhalt.zahlen;
  const vorlage = (art: ZahlArt, zahl: string) => t(`zahlArt.${art}`, { zahl });

  const kacheln: Kachel[] = (
    [
      { schluessel: 'moscheen', label: t('moscheen'), k: z.moscheen },
      { schluessel: 'zweigstellen', label: t('zweigstellen'), k: z.zweigstellen },
      { schluessel: 'regionen', label: t('regionen'), k: z.regionen },
      { schluessel: 'mitglieder', label: t('mitglieder'), k: z.mitglieder },
      { schluessel: 'mitwirkende', label: t('mitwirkende'), k: z.mitwirkende },
      ...(z.region ? [{ schluessel: 'region', label: t('regionHessen', { name: z.region.name }), k: z.region.zweigstellen }] : []),
      { schluessel: 'menschenErreicht', label: t('menschenErreicht'), k: z.menschenErreicht },
    ] satisfies { schluessel: string; label: string; k: Kennzahl | null }[]
  ).flatMap(({ schluessel, label, k }) => {
    const wert = formatKennzahl(k, sprache, vorlage);
    if (!wert) return [];
    return [{ schluessel, label, wert, ...(typeof k === 'object' && k?.zusatz ? { zusatz: k.zusatz } : {}) }];
  });

  const stand = formatStand(z.stand, sprache);
  const quelle = z.quelle ? waehle(z.quelle.titel, sprache) : null;
  const quelleHref = z.quelle ? (z.quelle.url[sprache] ?? z.quelle.url.de) : null;

  // Bilder nur aus gepflegten Zahlen; die Grenzen halten das SVG klein, falls sich jemand vertippt
  const [regionen, moscheen, zweige, eigene] = [
    zahlVon(z.regionen),
    zahlVon(z.moscheen),
    zahlVon(z.zweigstellen),
    zahlVon(z.region?.zweigstellen),
  ];
  const teller =
    regionen && moscheen && regionen >= 20 && regionen <= 80
      ? {
          regionen,
          blaetter: Math.min(24, Math.max(6, Math.round(moscheen / regionen))),
          aufbau: Number(/(\d+) im Aufbau/u.exec((typeof z.regionen === 'object' && z.regionen?.zusatz?.de) || '')?.[1] ?? 0),
        }
      : null;
  const feld = zweige && eigene && zweige >= 200 && zweige <= 9000 && eigene < zweige ? { gesamt: zweige, davon: eigene } : null;
  const imFeld = (k: Kachel) => Boolean(feld) && (k.schluessel === 'zweigstellen' || k.schluessel === 'region');
  const amTeller = kacheln.filter((k) => !imFeld(k));
  const region = z.region?.name ?? '';

  return (
    <>
      <section aria-labelledby="igmg-ueberblick" className={cn(SPIEGEL, 'py-abschnitt')}>
        <h2 id="igmg-ueberblick" className="text-display-2 font-bold text-balance">
          {t('ueberblickTitel')}
        </h2>
        <div className="flex max-w-einleitung flex-col gap-8">
          <Text feld={inhalt.ueberblick.text} sprache={sprache} als="p" className="text-20 leading-einleitung text-pretty md:text-24" />
          <Text feld={inhalt.ueberblick.auftrag} sprache={sprache} als="p" className="fuge max-w-text text-18 text-pretty text-tinte-2" />
        </div>
      </section>
      {/* Die große Geste der Seite: Zahlen auf tiefer Glasur */}
      <section aria-labelledby="igmg-zahlen" className="relative isolate overflow-clip bg-gruen-950 text-weiss">
        <Gitter
          art="zwoelf"
          groesse={320}
          winkel={60}
          strich={1.5}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-25"
        />
        <div
          className={cn(
            'mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-10 px-4 py-abschnitt md:gap-y-14 md:px-8',
            teller && 'md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:max-lg:gap-x-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]',
          )}
        >
          <div className="flex flex-col gap-4">
            <h2 id="igmg-zahlen" className="text-display-2 font-bold text-balance">
              {t('zahlenTitel')}
            </h2>
            {stand || quelle ? (
              // Stand und Beleg der Zahlen (E-044 Nr. 1); helle Schrift auf dunklem Grund statt der Quellenzeile der Seite
              <p className="flex flex-col gap-1 text-18 text-gruen-100">
                {stand ? <span>{t('stand', { datum: stand })}</span> : null}
                {quelle && quelleHref ? (
                  <span>
                    {t('quelle')}:{' '}
                    <a
                      href={quelleHref}
                      rel="noopener noreferrer"
                      lang={quelle.rueckfall ? 'de' : undefined}
                      aria-label={`${quelle.text}: ${td('externeSeite')}`}
                      className="inline-flex min-h-12 items-center font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
                    >
                      {quelle.text}
                    </a>
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
          {teller ? (
            <figure className="m-0 flex flex-col items-center gap-6 md:col-start-2 md:row-span-2 md:row-start-1">
              <Teller
                {...teller}
                eigene={Boolean(region)}
                className="h-auto w-full max-w-184 overflow-visible lg:-mr-16 lg:w-[calc(100%+4rem)] wand:max-w-none"
              />
              <figcaption className="max-w-text text-center text-18 text-pretty text-gruen-100">
                {t('tellerText')} {region ? t('tellerRegion', { name: region }) : null}
              </figcaption>
            </figure>
          ) : null}
          <dl className={cn('grid content-start gap-y-9', !teller && 'gap-x-16 md:grid-cols-2')}>
            {amTeller.map((k) => (
              <Zahl key={k.schluessel} kachel={k} sprache={sprache} />
            ))}
          </dl>
        </div>
        {feld ? (
          // Wand aus Sternen: jede Zweigstelle einer, unsere Region zuerst
          <div className="border-t-4 border-gold">
            <dl className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-16 gap-y-10 px-4 pt-abschnitt pb-10 md:grid-cols-2 md:px-8">
              {kacheln
                .filter(imFeld)
                .toReversed()
                .map((k) => (
                  <Zahl
                    key={k.schluessel}
                    kachel={k}
                    sprache={sprache}
                    gross
                    className={cn('h-full', k.schluessel === 'zweigstellen' && 'md:items-end md:text-right')}
                  />
                ))}
            </dl>
            <Sternfeld {...feld} />
            <p className="mx-auto max-w-(--container-inhalt) px-4 pt-6 pb-abschnitt text-18 text-pretty text-gruen-100 md:px-8">
              {t('sternfeldText', { name: region })}
            </p>
          </div>
        ) : null}
      </section>
      {inhalt.leitbild.punkte.length ? (
        <section aria-labelledby="igmg-leitbild" className={cn(SPIEGEL, 'py-abschnitt')}>
          <h2 id="igmg-leitbild" className="text-display-2 font-bold text-balance lg:sticky lg:top-10 lg:self-start">
            {t('leitbildTitel')}
          </h2>
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col border-b-2 border-tinte">
              {inhalt.leitbild.punkte.map((punkt, i) => (
                <li key={i} className="border-t-2 border-tinte py-5 text-20 leading-snug font-medium text-pretty md:py-7 md:text-30">
                  <Text feld={punkt} sprache={sprache} />
                </li>
              ))}
            </ul>
            {inhalt.leitbild.quelle ? <Verweisliste eintraege={[inhalt.leitbild.quelle]} mitBeschreibung={false} /> : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
