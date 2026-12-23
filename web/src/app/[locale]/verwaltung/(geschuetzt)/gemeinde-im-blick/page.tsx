import { Printer } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { PLATTEN } from '@/components/mein-bereich/Platte';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { RollenAntraege } from '@/components/verwaltung/benutzer/RollenAntraege';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { type Kennzahl, ladeKennzahlen } from '@/lib/leitung/kennzahlen';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';

const ZEITRAEUME = [30, 90, 365] as const;
const ARTEN = ['kontakt', 'veranstaltungsanmeldung', 'voranmeldung', 'mitgliedsantrag', 'moschee_anfrage'] as const;

/**
 * Verwaltung › Gemeinde im Blick (AUFTRAG 3.10, H-K06): Kennzahlen ohne Personendaten für die Leitung, Werte 1–4 als
 * „< 5“, Anwesenheitsquote erst ab 20 Einträgen. Zahlenwand aus glasierten Platten (ADR 0055), keine hochzählenden Zahlen; druckbar als
 * Monatsbericht. Recht `leitung.lesen`. Darüber: offene Anträge auf Schutzrollen zur Bestätigung (S2/S3).
 */
export default async function GemeindeImBlick({ searchParams }: PageProps<'/[locale]/verwaltung/gemeinde-im-blick'>) {
  const a = await verlangeSeitenRecht('leitung.lesen');
  const sp = await searchParams;
  const roh = Number(sp.tage);
  const tage = ZEITRAEUME.find((z) => z === roh) ?? 30;
  const [t, k] = await Promise.all([getTranslations('verwaltung.gemeindeImBlick'), ladeKennzahlen(tage)]);
  const wert = (z: Kennzahl | undefined) => (z === undefined ? 0 : z === '< 5' ? t('kleinerFuenf') : z.toLocaleString('de-DE'));
  const anfragen = ARTEN.map((art) => ({ art, wert: k.eingaenge[art] ?? 0 })).filter((a) => a.wert !== 0);
  const groesster = Math.max(5, ...anfragen.map((x) => (typeof x.wert === 'number' ? x.wert : 4)));
  const stand = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(new Date());

  return (
    <div className="flex flex-col gap-8">
      <VerwaltungsKopf
        kennung={t('kennung')}
        titel={t('titel')}
        einleitung={t('einleitung')}
        aktion={
          <DruckKnopf>
            <Printer aria-hidden className="size-5" />
            {t('drucken')}
          </DruckKnopf>
        }
      />
      {/* Vier-Augen-Prinzip für Schutzrollen (S2/S3): nur für Leitung bzw. Kinderschutz ohne Administration */}
      <RollenAntraege angemeldet={a} zurueck="/verwaltung/gemeinde-im-blick" meldung={sp.rollenantrag} />
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <nav aria-label={t('zeitraum')} className="print:hidden">
          <ul className="flex flex-wrap gap-2">
            {ZEITRAEUME.map((z) => (
              <li key={z}>
                <NextLink
                  href={`/verwaltung/gemeinde-im-blick?tage=${z}`}
                  aria-current={z === tage ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-12 items-center rounded-pill border-2 px-5 font-bold no-underline transition-colors duration-(--dauer-rueckmeldung)',
                    z === tage
                      ? 'border-gruen-950 bg-gruen-950 text-weiss hover:text-weiss'
                      : 'border-rand bg-weiss text-tinte hover:border-gruen-700 hover:text-gruen-800',
                  )}
                >
                  {t('zeitraumTage', { tage: z })}
                </NextLink>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-16 text-tinte-2">
          <span className="hidden print:inline">{t('zeitraumTage', { tage })} · </span>
          {t('stand', { datum: stand })}
        </p>
      </div>

      <section aria-labelledby="gib-lernen" className="flex flex-col gap-4">
        <h2 id="gib-lernen" className="text-30 font-bold">
          {t('bereiche.lernen')}
        </h2>
        <dl className="grid gap-1.5 sm:grid-cols-2 menu:grid-cols-4 print:grid-cols-4">
          <Zahl nr={0} titel={t('kachel.lernende')} wert={wert(k.lernende)} />
          <Zahl nr={3} titel={t('kachel.gruppen')} wert={wert(k.gruppen)} />
          <Zahl nr={2} titel={t('kachel.unterrichtstermine')} wert={wert(k.unterrichtstermine)} />
          {k.anwesenheitsquote === null ? (
            <Zahl nr={1} titel={t('kachel.anwesenheit')} wert={t('kachel.anwesenheitWenig')} hinweis={t('kachel.anwesenheitHinweis')} />
          ) : (
            <Zahl
              nr={1}
              titel={t('kachel.anwesenheit')}
              wert={t('kachel.anwesenheitWert', { prozent: k.anwesenheitsquote })}
              anteil={k.anwesenheitsquote / 100}
            />
          )}
        </dl>
      </section>

      <section aria-labelledby="gib-anfragen" className="flex break-inside-avoid flex-col gap-4">
        <h2 id="gib-anfragen" className="text-30 font-bold">
          {t('bereiche.anfragen')}
        </h2>
        {anfragen.length ? (
          <dl className="border-t-2 border-tinte">
            {anfragen.map((x) => (
              <div
                key={x.art}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-b-2 border-tinte py-4 md:grid-cols-[14rem_minmax(0,1fr)_6rem]"
              >
                <dt className="text-20 font-bold">{t(`art.${x.art}`)}</dt>
                <dd className="zeit text-36 leading-none md:order-3 md:text-right">{wert(x.wert)}</dd>
                <dd aria-hidden className="h-8 bg-gruen-100 max-md:col-span-2 md:order-2">
                  <span
                    className={cn('block h-full', x.wert === '< 5' ? 'bg-tuerkis-hell' : 'bg-kobalt')}
                    style={{ width: `${((typeof x.wert === 'number' ? x.wert : 4) / groesster) * 100}%` }}
                  />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="border-y-2 border-tinte py-6 text-20 text-tinte-2">{t('keineAnfragen')}</p>
        )}
      </section>

      <section aria-labelledby="gib-gemeinschaft" className="flex break-inside-avoid flex-col gap-4">
        <h2 id="gib-gemeinschaft" className="text-30 font-bold">
          {t('bereiche.gemeinschaft')}
        </h2>
        <dl className="grid grid-cols-2 gap-x-8 border-t-2 border-tinte menu:grid-cols-4 print:grid-cols-4">
          {(['konten', 'pushAbos', 'newsletter', 'hatimGelesen'] as const).map((z) => (
            <div key={z} className="flex flex-col-reverse justify-end gap-1 border-b-2 border-tinte py-5">
              <dt className="text-18 leading-snug text-pretty">{t(`kachel.${z}`)}</dt>
              <dd className="zeit text-48 leading-none">{wert(k[z])}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="gib-inhalte" className="flex break-inside-avoid flex-col gap-4">
        <h2 id="gib-inhalte" className="text-30 font-bold">
          {t('bereiche.inhalte')}
        </h2>
        <dl className="flex items-baseline justify-between gap-6 border-y-2 border-tinte py-4">
          <dt className="text-20 font-bold">{t('kachel.veroeffentlichteNachrichten')}</dt>
          <dd className="zeit text-48 leading-none">{wert(k.veroeffentlichteNachrichten)}</dd>
        </dl>
      </section>
      <p className="text-16 text-tinte-2">{t('fussnote')}</p>
    </div>
  );
}

/** Glasierte Platte mit großer Zahl; eine Quote zeigt zusätzlich zehn Sterne, die sich entsprechend füllen. */
function Zahl({
  nr,
  titel,
  wert,
  hinweis,
  anteil,
}: {
  nr: number;
  titel: string;
  wert: string | number;
  hinweis?: string;
  anteil?: number;
}) {
  const { glasur, gitter } = PLATTEN[nr];
  const lang = String(wert).length > 6;
  return (
    <div
      className={cn(
        'relative isolate flex min-h-52 flex-col-reverse justify-between gap-4 overflow-clip p-5 md:p-6 print:min-h-0 print:border-2 print:border-tinte',
        glasur,
      )}
    >
      <Gitter
        art={gitter.art}
        groesse={gitter.groesse * 0.8}
        winkel={gitter.winkel}
        strich={1.6}
        className={cn('absolute inset-0 -z-10 size-full platte-auslauf', gitter.klasse)}
      />
      <dt className="text-20 leading-tight font-bold text-pretty">{titel}</dt>
      <dd className="flex flex-col gap-3">
        <span className={cn('zeit leading-none', lang ? 'text-30' : 'text-ziffer')}>{wert}</span>
        {hinweis ? <span className="text-16">{hinweis}</span> : null}
        {anteil === undefined ? null : (
          <span aria-hidden className="grid max-w-60 grid-cols-10 gap-1">
            {Array.from({ length: 10 }, (_, i) => {
              const voll = Math.min(1, Math.max(0, anteil * 10 - i));
              return (
                <span key={i} className="relative aspect-square bg-weiss/25 sternform">
                  <span className="absolute inset-y-0 left-0 bg-gold" style={{ width: `${voll * 100}%` }} />
                </span>
              );
            })}
          </span>
        )}
      </dd>
    </div>
  );
}
