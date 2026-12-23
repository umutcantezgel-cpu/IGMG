import '@/app/gestaltung/besuch.css';
import { Bus, Car, Footprints } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { JetztGeoeffnet } from '@/components/website/fuss/JetztGeoeffnet';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Locale } from '@/i18n/routing';
import { stern } from '@/lib/ornament/stern';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { BetreffSetzen } from './BetreffSetzen';

/** Schuh von oben, Spitze in Gehrichtung (nach unten), 22 × 62; `Sohle` ist derselbe Umriss als Abdruck in zwei Teilen */
const SCHUH = 'M-1-31C6-31 9-25 9-16C9-8 8-3 10 6C12 18 8 31-1 31C-10 31-13 19-11 7C-9-2-9-8-9-16C-9-25-8-31-1-31Z';
const BALLEN = 'M-10 4C-6 1 5 1 10 4C12 17 8 31-1 31C-10 31-12 17-10 4Z';
const ABSATZ = 'M-1-31C6-31 9-25 9-16L8-10H-9L-9-16C-9-25-8-31-1-31Z';

/** Schritte vom Auto zur Tür: quer zum Weg versetzt, leicht nach außen gedreht */
const SCHRITTE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** Drei Paare, wie man sie eben stehen lässt; das kleine gehört einem Kind */
const PAARE = [
  { x: -55, y: 5, dreh: 4, mass: 1, art: 'gross' },
  { x: 2, y: -10, dreh: -8, mass: 0.68, art: 'kind' },
  { x: 56, y: 9, dreh: -2, mass: 0.94, art: 'halb' },
] as const;

function Schuhe() {
  return (
    <svg viewBox="-90 -60 180 120" className="besuchsweg-ding" data-ding="schuhe">
      {PAARE.map((p) => (
        <g key={p.art} data-paar={p.art} transform={`translate(${p.x} ${p.y}) rotate(${p.dreh}) scale(${p.mass})`}>
          {[-13, 13].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0) scale(${dx < 0 ? 1 : -1} 1)`}>
              <path d={SCHUH} className="besuchsweg-schatten" transform="translate(3 4)" />
              <path d={SCHUH} className="besuchsweg-leder" />
              <path d="M-1-26C4-26 6-21 5-14C5-9 4-6 4-3H-6C-6-7-7-10-7-14C-7-21-6-26-1-26Z" className="besuchsweg-oeffnung" />
              <path d="M-7 3H5M-7 9H6" className="besuchsweg-naht" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Der Weg vom Parkplatz: ein Auto in seiner Bucht, davor die Schritte zur Tür. Gezeichnet wird nur, wozu es eine Angabe gibt. */
function Ankunft({ auto, fuss }: { auto: boolean; fuss: boolean }) {
  return (
    <svg viewBox="-70 -140 140 280" className="besuchsweg-ding" data-ding="ankunft">
      {auto ? (
        <g transform={fuss ? 'translate(0 -80)' : undefined}>
          <path d="M-36-60V52M36-60V52" className="besuchsweg-bucht" />
          <path
            d="M-22-38C-22-50-14-54 0-54S22-50 22-38V34C22 44 16 48 0 48S-22 44-22 34Z"
            transform="translate(4 5)"
            className="besuchsweg-schatten"
          />
          <path d="M-22-38C-22-50-14-54 0-54S22-50 22-38V34C22 44 16 48 0 48S-22 44-22 34Z" className="fill-koralle" />
          <path d="M-17-26C-8-31 8-31 17-26L14-14H-14ZM-17 22C-8 27 8 27 17 22L14 8H-14Z" className="fill-gruen-950" />
          <path d="M-13-12H13V6H-13Z" className="fill-weiss/20" />
          <path d="M-19 42-12 46M19 42 12 46" className="besuchsweg-leuchte" />
        </g>
      ) : null}
      {fuss
        ? SCHRITTE.map((i) => {
            const links = i % 2 === 0;
            return (
              <g
                key={i}
                className="besuchsweg-tritt"
                style={{ '--i': i } as CSSProperties}
                transform={`translate(${links ? 12 : -12} ${(auto ? -2 : -120) + i * (auto ? 23 : 40)}) rotate(${links ? -7 : 7}) scale(${links ? -0.5 : 0.5} 0.5)`}
              >
                <path d={BALLEN} />
                <path d={ABSATZ} />
              </g>
            );
          })
        : null}
    </svg>
  );
}

/** Die Tür im Grundriss: Mauer mit geradem Durchgang, zwei Flügel an ihren Angeln, davor das Licht, wenn offen ist */
function Durchgang() {
  return (
    <svg viewBox="-70 -70 140 140" className="besuchsweg-ding" data-ding="tuer">
      <defs>
        <linearGradient id="besuchsweg-licht" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" className="besuchsweg-licht-nah" />
          <stop offset="1" className="besuchsweg-licht-fern" />
        </linearGradient>
      </defs>
      <path d="M-46-18H46L74-96H-74Z" fill="url(#besuchsweg-licht)" className="besuchsweg-schein" />
      <path d="M-46-18H46V18H-46Z" className="besuchsweg-schwelle" />
      {[-1, 1].map((s) => (
        <g key={s} transform={s > 0 ? undefined : 'scale(-1 1)'}>
          <path d="M46-18H600V18H46Z" className="fill-gruen-950" />
          <path d="M600-15H49V15H600" className="besuchsweg-kante" />
          <g className="besuchsweg-fluegel">
            <path d="M0-5H48V5H0Z" transform="translate(46 12) scale(-1 1)" className="besuchsweg-holz" />
            <circle cx={6} cy={17} r={3.5} className="fill-gold" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Ein Brief auf dem Teppich: Fragen und Führung beginnen mit einer Nachricht */
function Brieflein() {
  return (
    <svg viewBox="-90 -70 180 140" className="besuchsweg-ding" data-ding="brief">
      <path d={stern(8, 66, 50)} className="besuchsweg-medaillon" />
      <g transform="rotate(-7)">
        <path d="M-50-33H50V33H-50Z" transform="translate(4 6)" className="besuchsweg-schatten" />
        <path d="M-50-33H50V33H-50Z" className="besuchsweg-umschlag" />
        <path d="M-50 33-8-3H8L50 33M-50-33 0 8 50-33" className="besuchsweg-falz" />
        <path d={stern(12, 13, 10.5)} transform="translate(0 6)" className="fill-gruen-700" />
        <path d={stern(8, 6, 4.4)} transform="translate(0 6)" className="fill-gold" />
      </g>
    </svg>
  );
}

function Station({ name, boden, bild, children }: { name: string; boden: string; bild: ReactNode; children: ReactNode }) {
  return (
    <li className="besuchsweg-station">
      <span aria-hidden className="besuchsweg-boden" data-boden={boden}>
        {bild}
      </span>
      <div className="besuchsweg-text">
        <h3 className="text-20 leading-tight font-bold">{name}</h3>
        {children}
      </div>
    </li>
  );
}

/** So groß, dass das längste Wort („Hauptbahnhof“, „istasyonundan“: 7,7 em) neben dem Zeichen in die Spalte passt */
const ANTWORT =
  'font-display text-[length:min(var(--text-24),(100cqi-2.25rem)/7.8)] gross:text-[length:min(var(--text-24),100cqi/7.8)] leading-tight font-bold text-pretty';

/**
 * Der erste Besuch als Weg (Welle 20, C1): ein Boden von oben, so wie man ihn beim Gehen sieht – Pflaster, Schwelle, Vorraum,
 * Teppich. Am Telefon führt er am Rand nach unten, am Rechner quer durch die Seite. Vier Stationen: hinkommen, die Tür (offen
 * oder zu, `JetztGeoeffnet`), die Schuhe, Fragen und Führung. Es stehen nur Angaben da, die es schon gibt; eine Station, deren
 * Angabe noch Platzhalter „[…]“ ist, entfällt.
 */
export async function Besuchsweg({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tr, tf, tk] = await Promise.all([
    getTranslations('kontakt'),
    getTranslations('raum'),
    getTranslations('fuss'),
    getTranslations('kontaktformular'),
  ]);
  const [bus, auto, fuss] = [kontakt.anfahrtOeffentlich, kontakt.anfahrtAuto, kontakt.anfahrtFuss].map((feld) =>
    textMitSprache(feld, sprache, { platzhalter: true }),
  );
  const wege = [
    { Icon: Car, ...auto },
    { Icon: Bus, ...bus },
    { Icon: Footprints, ...fuss },
  ].filter((w) => w.text);
  const zeiten = kontakt.oeffnungszeiten.filter((z) => z.start && z.ende);
  return (
    <ol className="besuchsweg">
      {wege.length ? (
        <Station
          name={t('besuch.hinkommen')}
          boden="strasse"
          bild={<Ankunft auto={Boolean(auto.text)} fuss={Boolean(fuss.text || bus.text)} />}
        >
          <ul className="flex flex-col gap-4">
            {wege.map(({ Icon, text, lang }) => (
              <li key={text} lang={lang} className={`${ANTWORT} flex gap-3`}>
                <Icon aria-hidden className="mt-0.5 size-6 shrink-0 gross:hidden" />
                <span className="min-w-0">{text}</span>
              </li>
            ))}
          </ul>
        </Station>
      ) : null}
      {zeiten.length ? (
        <Station name={t('besuch.tuer')} boden="tuer" bild={<Durchgang />}>
          <p className="flex flex-wrap items-baseline gap-x-2 font-display text-[length:min(var(--text-36),15cqi)] leading-none! font-bold">
            <span className="text-[0.55em] font-medium">{tf('jetzt')}</span>
            <strong className="[&_svg]:hidden">
              <JetztGeoeffnet
                zeitraeume={zeiten.map((z) => ({ tage: z.von, start: z.start, ende: z.ende }))}
                geoeffnet={tf('geoeffnet')}
                geschlossen={tf('geschlossen')}
              />
            </strong>
          </p>
          <ul className="text-18 leading-normal">
            {zeiten.map((z, i) => (
              <li key={i} className="flex flex-wrap gap-x-2">
                <Text feld={z.tage} sprache={sprache} platzhalter />
                <span className="font-bold whitespace-nowrap">{oeffnungszeitText(z, sprache)}</span>
              </li>
            ))}
          </ul>
        </Station>
      ) : null}
      <Station name={t('besuch.schuhe')} boden="vorraum" bild={<Schuhe />}>
        {/* Zwei Sätze: erst das Bild, dann groß, was gilt */}
        {tr('stationen.tuer.schau')
          .split(/(?<=[.!])\s+/u)
          .map((satz, i, alle) => (
            <p key={i} className={i === alle.length - 1 ? ANTWORT : 'text-18 leading-normal text-pretty'}>
              {satz}
            </p>
          ))}
      </Station>
      <Station name={t('besuch.fragen')} boden="teppich" bild={<Brieflein />}>
        <p className="text-18 leading-normal text-pretty">{tk('einleitung')}</p>
        <BetreffSetzen
          betreff={t('besuch.betreff')}
          className="mt-1 inline-flex min-h-14 druck items-center gap-3 self-start rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
        >
          {t('besuch.vereinbaren')}
        </BetreffSetzen>
      </Station>
    </ol>
  );
}
