import { ExternalLink } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Fliese } from '@/components/website/ornament/Fliese';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { lokaleTeile } from '@/lib/termine';
import { terminTon } from './BeitragsTitel';

const weiterLink =
  'inline-flex min-h-12 items-center gap-2 self-start font-bold text-weiss underline underline-offset-4 outline-current hover:text-weiss';

/**
 * Schaufenster über der Nachrichtenliste (ADR 0055): der zuletzt veröffentlichte Beitrag, aufgebaut wie der Aufmacher der
 * Website – links die Fliese, rechts der Titel auf Tiefgrün. So sieht man vor der Tabelle, was Besuchende zuerst sehen.
 */
export async function NachrichtFenster({ titel, slug, datum }: { titel: string; slug: string; datum: Date }) {
  const t = await getTranslations('verwaltung.neuigkeiten.fenster');
  return (
    <section
      aria-labelledby="fenster-titel"
      className="grid overflow-clip bg-gruen-950 text-weiss sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      <div aria-hidden className="relative min-h-40 overflow-clip md:min-h-72">
        <Fliese kennung={slug} className="absolute inset-0 size-full" />
      </div>
      <div className="flex flex-col justify-between gap-6 p-5 md:p-8">
        <h2 id="fenster-titel" className="font-text text-18 font-bold tracking-normal text-gold">
          {t('titel')}
        </h2>
        <div className="flex flex-col gap-2">
          <p className="font-display text-24 leading-tight font-bold text-balance break-words hyphens-auto md:text-36">{titel}</p>
          <p className="text-18 text-gruen-100">{datumLang(datum, 'de')}</p>
        </div>
        <NextLink href={`/nachrichten/${slug}`} prefetch={false} className={weiterLink}>
          {t('ansehen')}
          <ExternalLink aria-hidden className="size-4" />
        </NextLink>
      </div>
    </section>
  );
}

const MONAT = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'Europe/Berlin' });
const TAG = new Intl.DateTimeFormat('de-DE', { weekday: 'long', timeZone: 'Europe/Berlin' });

export type FensterTermin = { id: string; slug: string; titel: string; beginn: Date; organisation: 'at' | 'kt' | 'gt' | 'kgt' | null };

/** Schaufenster über der Terminliste: die nächsten drei veröffentlichten Termine als Kalenderblätter mit ihrer Fliese. */
export async function TerminFenster({ termine }: { termine: FensterTermin[] }) {
  const t = await getTranslations('verwaltung.neuigkeiten.fenster');
  return (
    <section aria-labelledby="fenster-titel" className="flex flex-col gap-4">
      <h2 id="fenster-titel" className="text-24">
        {t('termine')}
      </h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {termine.map((v) => (
          <li key={v.id} className="kalenderblatt @container flex bg-weiss pt-3.5 shadow-s2 md:flex-col">
            <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 md:p-5">
              <p className="flex items-center gap-3">
                <span aria-hidden className="zeit text-anzeige-64 leading-none md:@2xs:text-anzeige-96">
                  {lokaleTeile(v.beginn).tag}
                </span>
                <span className="flex flex-col text-16">
                  <span className="text-18 font-bold">{TAG.format(v.beginn)}</span>
                  <span className="text-tinte-2">
                    <span className="sr-only">{lokaleTeile(v.beginn).tag}. </span>
                    {MONAT.format(v.beginn)}
                  </span>
                  <span className="text-tinte-2 tabular-nums">{uhrzeit(v.beginn, 'de')}</span>
                </span>
              </p>
              <p className="font-display text-20 leading-tight font-bold text-balance break-words hyphens-auto">{v.titel}</p>
            </div>
            <div aria-hidden className="relative w-24 shrink-0 overflow-clip md:h-28 md:w-full">
              <Fliese kennung={v.slug} ton={terminTon(v.organisation)} className="absolute inset-0 size-full" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Anschlagbrett über den Ankündigungen: was gerade aushängt, je Ankündigung ein Zettel mit Nagel. */
export async function Anschlagbrett({ zettel }: { zettel: { id: string; titel: string; hoch: boolean; bis: string }[] }) {
  const t = await getTranslations('verwaltung.neuigkeiten.fenster');
  return (
    <section aria-labelledby="fenster-titel" className="flex flex-col gap-6 border-8 border-gold bg-gruen-950 p-5 text-weiss md:p-8">
      <h2 id="fenster-titel" className="text-24">
        {t('brett')}
      </h2>
      <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
        {zettel.map((z, i) => (
          <li
            key={z.id}
            className={`relative flex min-h-36 flex-col justify-between gap-3 bg-weiss p-5 pt-8 text-tinte shadow-s2 ${['-rotate-1', 'rotate-1', 'rotate-0'][i % 3]}`}
          >
            <span
              aria-hidden
              className={`absolute -top-4 left-1/2 size-9 -translate-x-1/2 sternform ${z.hoch ? 'bg-koralle' : 'bg-gold'}`}
            />
            <p className="font-display text-20 leading-tight font-bold text-balance break-words hyphens-auto">{z.titel}</p>
            <p className="text-16 text-tinte-2">{z.bis}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
