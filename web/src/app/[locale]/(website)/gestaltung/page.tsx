import { ArrowRight, Download } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Regelbild, type Regel } from '@/components/website/gestaltung/Regelbild';
import type { Ziel } from '@/components/website/navigation';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import { FARBEN, MUSTER } from '@/lib/gestaltung/marke';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';

export const ensureStatic = 'navigation';

const SCHRIFTEN = [
  { id: 'anzeige', name: 'IGMG Wetzlar Kufi', klasse: 'font-display font-bold tracking-titel text-buehne' },
  { id: 'lesen', name: 'Atkinson Hyperlegible Next', klasse: 'font-text font-bold text-display-1 md:text-ziffer' },
  { id: 'feder', name: 'Source Serif 4', klasse: 'font-feder text-display-1 md:text-ziffer' },
  { id: 'kufi', name: 'IGMG Wetzlar Kufi', klasse: 'font-kufi font-bold text-display-1 leading-normal! md:text-ziffer' },
] as const;
/** Alphabet der arabischen Titelschrift: die ersten Buchstaben als Zeichennummern (KI-Regel, ADR 0030) */
const BUCHSTABEN = [0x627, 0x628, 0x62c, 0x62f].map((n) => String.fromCodePoint(n)).join(' ');
const REGELN = ['frei', 'wort', 'eins', 'gold'] as const satisfies readonly Regel[];
const MACHEN = [
  { id: 'grusskarte', ziel: '/grusskarte' },
  { id: 'fliesenwerkstatt', ziel: '/fliesenwerkstatt' },
  { id: 'urkunde', ziel: '/urkunde' },
  { id: 'muster', ziel: '/muster' },
] as const satisfies readonly { id: string; ziel: Ziel }[];
const LADEN =
  'inline-flex min-h-12 items-center gap-2 font-bold underline decoration-2 underline-offset-6 text-current outline-current hover:text-current hover:decoration-4';

/** Hintergrundbilder aus `scripts/gestaltung/torbilder.mjs` */
const FORMATE = ['handy', 'bildschirm'] as const;
const LICHTER = ['tag', 'nacht'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('gestaltung');
  return metadatenFuer({ pfad: '/gestaltung', titel: t('titel'), beschreibung: t('untertitel') });
}

const rgb = (hex: string) => [1, 3, 5].map((s) => parseInt(hex.slice(s, s + 2), 16)).join(' ');

function Kopf({ id, titel, text, children }: { id: string; titel: string; text: string; children?: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-(--container-inhalt) items-end gap-x-16 gap-y-4 px-4 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <h2 id={id} className="text-display-1 font-bold text-balance">
        {titel}
      </h2>
      <div className="flex max-w-text flex-col items-start gap-2">
        <p className="text-20 leading-einleitung text-pretty">{text}</p>
        {children}
      </div>
    </div>
  );
}

/**
 * Unsere Gestaltung (ADR 0055): Glasuren, Schriften, Muster, Zeichen und Regeln der Gemeinde auf einer Seite, mit Dateien zum
 * Mitnehmen für Druckerei, Presse und alle, die einen Flyer machen. Farbwerte und Muster kommen aus `lib/gestaltung/marke.ts`,
 * die Dateien aus `scripts/gestaltung/ausgeben.mts`. Kein Browser-Code; Farbwerte lassen sich mit einem Klick markieren.
 */
export default async function GestaltungSeite() {
  const t = await getTranslations('gestaltung');
  return (
    <Seitenrahmen bereich="keiner" seite="gestaltung" sprachZiel="/gestaltung" pfad={[{ label: t('titel') }]}>
      <PageHeader kennung={t('kennung')} titel={t('titel')} untertitel={t('untertitel')} />

      <section aria-labelledby="farben" className="flex flex-col gap-10 pt-abschnitt md:gap-14">
        <Kopf id="farben" titel={t('farben.titel')} text={t('farben.text')}>
          <a href="/gestaltung/igmg-wetzlar-farben.ase" download className={LADEN}>
            <Download aria-hidden className="size-5" />
            {t('farben.laden')}
          </a>
        </Kopf>
        {/* Glasuren als Streifen: am Telefon übereinander, ab lg nebeneinander wie Farbfelder am Regal */}
        <ul data-taglicht="" className="flex flex-col lg:h-[82svh] lg:min-h-136 lg:flex-row">
          {FARBEN.map((f) => (
            <li key={f.id} className={cn('flex min-w-0 flex-1 flex-col justify-between gap-6 px-4 py-6 md:px-8 lg:px-5 lg:py-8', f.klasse)}>
              <h3 className="text-30 leading-tight font-bold hyphens-auto lg:text-24 2xl:text-36">{t(`farben.${f.id}.name`)}</h3>
              <div className="flex flex-col gap-4">
                <p className="max-w-text text-18 leading-snug text-pretty">{t(`farben.${f.id}.text`)}</p>
                <p className="flex flex-wrap gap-x-5 zeit text-18 leading-snug font-bold lg:flex-col lg:text-20">
                  <span className="select-all">{f.hex.toUpperCase()}</span>
                  <span className="font-normal select-all">{rgb(f.hex)}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="schriften" className="flex flex-col gap-10 bg-papier py-abschnitt md:gap-14">
        <Kopf id="schriften" titel={t('schriften.titel')} text={t('schriften.text')}>
          <Link href={{ pathname: '/quellen' }} className={LADEN}>
            {t('schriften.lizenzen')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </Kopf>
        <ul className="mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8">
          {SCHRIFTEN.map((s) => (
            <li
              key={s.id}
              className="grid items-end gap-x-12 gap-y-3 border-t-2 border-tinte py-6 last:border-b-2 md:py-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]"
            >
              <p
                aria-hidden={s.id === 'kufi'}
                lang={s.id === 'kufi' ? 'ar' : undefined}
                dir={s.id === 'kufi' ? 'rtl' : undefined}
                className={cn('min-w-0 leading-none wrap-anywhere', s.id === 'kufi' && 'text-left', s.klasse)}
              >
                {s.id === 'kufi' ? BUCHSTABEN : t(`schriften.${s.id}.probe`)}
              </p>
              <div className="flex flex-col gap-1">
                <h3 className="text-24 leading-tight font-bold">{t(`schriften.${s.id}.titel`)}</h3>
                <p className="text-18 leading-snug text-pretty text-tinte-2">
                  <span lang="en" className="font-bold">
                    {s.name}
                  </span>
                  . {t(`schriften.${s.id}.text`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mustersatz" className="flex flex-col gap-10 bg-sand pt-abschnitt md:gap-14">
        <Kopf id="mustersatz" titel={t('muster.titel')} text={t('muster.text')} />
        <ul data-taglicht="" className="grid md:grid-cols-2">
          {MUSTER.map((m) => (
            <li
              key={m.id}
              className="flex aspect-4/3 items-end bg-center bg-repeat max-md:aspect-square"
              style={{ backgroundImage: `url(/gestaltung/muster-${m.id}.svg)` }}
            >
              <div className="flex flex-col bg-papier px-4 pt-4 pb-2 text-tinte md:px-8 md:pt-6">
                <h3 className="text-24 leading-tight font-bold md:text-30">{t(`muster.${m.id}`)}</h3>
                <p className="flex gap-x-6">
                  {(['svg', 'png'] as const).map((art) => (
                    <a
                      key={art}
                      href={`/gestaltung/muster-${m.id}.${art}`}
                      download={`igmg-wetzlar-${m.id}.${art}`}
                      aria-label={t('muster.laden', { name: t(`muster.${m.id}`), art: art.toUpperCase() })}
                      className={LADEN}
                    >
                      <Download aria-hidden className="size-5" />
                      {art.toUpperCase()}
                    </a>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="zeichen" data-taglicht="" className="bg-gold text-gruen-950">
        <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-10 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- feste Größe, kein Browser-Code */}
          <img
            src="/symbole/symbol-512.png"
            alt={t('zeichen.bild')}
            width={512}
            height={512}
            loading="lazy"
            className="w-full max-w-md rounded-[18%] outline-2 outline-offset-24 outline-gruen-950/40 outline-dashed max-lg:mx-auto max-lg:my-6 max-lg:max-w-60"
          />
          <div className="flex flex-col items-start gap-5">
            <h2 id="zeichen" className="text-display-1 font-bold text-balance">
              {t('zeichen.titel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('zeichen.text')}</p>
            <p className="max-w-text text-18 text-pretty">{t('zeichen.verband')}</p>
            <a href="/symbole/symbol-512.png" download="igmg-wetzlar-zeichen.png" className={LADEN}>
              <Download aria-hidden className="size-5" />
              {t('zeichen.laden')}
            </a>
          </div>
        </div>
      </section>

      <section aria-labelledby="hintergrundbilder" data-taglicht="" className="overflow-clip bg-minze text-gruen-950">
        <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-16 gap-y-12 px-4 pt-abschnitt md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col items-start gap-5 lg:self-center lg:pb-abschnitt">
            <h2 id="hintergrundbilder" className="text-display-1 font-bold text-balance">
              {t('bilder.titel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('bilder.text')}</p>
            <dl className="grid w-full max-w-md gap-y-4">
              {FORMATE.map((f) => (
                <div key={f} className="flex flex-wrap items-center justify-between gap-x-6 border-t-2 border-current pt-2">
                  <dt className="font-display text-20 font-bold">{t(`bilder.${f}`)}</dt>
                  {LICHTER.map((l) => (
                    <dd key={l} className="first-of-type:ml-auto">
                      <a
                        href={`/gestaltung/tor-${f}-${l}.jpg`}
                        download={`igmg-wetzlar-tor-${f}-${l}.jpg`}
                        aria-label={t('bilder.laden', { format: t(`bilder.${f}`), licht: t(`bilder.${l}`) })}
                        className={LADEN}
                      >
                        <Download aria-hidden className="size-5" />
                        {t(`bilder.${l}`)}
                      </a>
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          </div>
          <div aria-hidden className="mx-auto flex h-[min(34rem,130vw)] w-full max-w-2xl items-start justify-center gap-6 md:gap-10">
            {LICHTER.map((l) => (
              // eslint-disable-next-line @next/next/no-img-element -- fertige Vorschau, kein Browser-Code
              <img
                key={l}
                src={`/gestaltung/tor-handy-${l}-klein.webp`}
                alt=""
                width={576}
                height={1248}
                loading="lazy"
                className={cn(
                  'w-[min(18rem,46%)] rounded-t-[2rem] border-x-8 border-t-8 border-gruen-950 shadow-xl',
                  l === 'nacht' && 'mt-12 md:mt-20',
                )}
              />
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="regeln" data-dunkel="" className="bg-gruen-950 text-weiss">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-14 md:px-8">
          <h2 id="regeln" className="text-display-1 font-bold text-balance">
            {t('regeln.titel')}
          </h2>
          <ol className="grid gap-x-10 gap-y-12 md:grid-cols-2">
            {REGELN.map((r) => (
              <li key={r} className="flex flex-col gap-4">
                <Regelbild regel={r} ja={t('regeln.ja')} nein={t('regeln.nein')} />
                <h3 className="text-30 leading-tight font-bold text-balance md:text-36">{t(`regeln.${r}.titel`)}</h3>
                <p className="max-w-text text-18 leading-snug text-pretty text-gruen-100 md:text-20">{t(`regeln.${r}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="selbermachen" className="bg-papier">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 py-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-4">
            <h2 id="selbermachen" className="text-display-2 font-bold text-balance">
              {t('machen.titel')}
            </h2>
            <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('machen.text')}</p>
          </div>
          <ul className="border-b-2 border-tinte">
            {MACHEN.map(({ id, ziel }) => (
              <li key={id} className="border-t-2 border-tinte">
                <Link
                  href={ziel}
                  className="flex min-h-20 druck items-center gap-5 py-4 font-display text-24 leading-tight font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss md:-mx-4 md:px-4 md:text-36"
                >
                  <span className="min-w-0 flex-1 text-balance">{t(`machen.${id}`)}</span>
                  <ArrowRight aria-hidden className="size-7 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Seitenrahmen>
  );
}
