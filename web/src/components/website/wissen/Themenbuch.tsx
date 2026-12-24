import '@/app/gestaltung/wissen.css';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { baueMenues } from '@/components/website/navigation';
import { Ding } from '@/components/website/ornament/Dinge';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { dingFuerThema } from './themenbild';
import { wegeFuerThema } from './themenwege';

type Weg = { href: string; titel: string; text: string; sprache?: Locale; hinweis?: string };

/** Wege von einem Thema zu Seiten, die es gibt: zuerst im Haus, dann beim Dachverband (mit Sprache), zuletzt „Fragen Sie uns“ */
async function ladeWege(slug: string): Promise<Weg[]> {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, td] = await Promise.all([getTranslations('wissenThema.buch'), getTranslations('kopf'), getTranslations('dachverband')]);
  const punkte = baueMenues(tk as unknown as (s: string) => string, (z) => pfadFuer(z, sprache)).flatMap((m) => m.punkte);
  const { haus, verband } = wegeFuerThema(slug);
  const sprachHinweis: Partial<Record<Locale, string>> = { de: td('aufDeutsch'), tr: td('aufTuerkisch'), en: td('aufEnglisch') };
  return [
    ...haus.flatMap((k) => {
      const p = punkte.find((punkt) => punkt.schluessel === k);
      return p ? [{ href: p.href, titel: p.label, text: p.beschreibung }] : [];
    }),
    ...verband.map((k) => {
      const ziel = netzwerkZiel(k, sprache);
      return {
        href: ziel.href,
        titel: td(`ziele.${k}.titel`),
        text: td(`ziele.${k}.beschreibung`),
        sprache: ziel.zielSprache,
        hinweis: ziel.rueckfall ? sprachHinweis[ziel.zielSprache] : undefined,
      };
    }),
    { href: `${pfadFuer('/kontakt', sprache)}#nachricht`, titel: t('fragen'), text: t('fragenText') },
  ];
}

/** Name und Verweis eines Wegs; die ganze Zeile ist die Trefferfläche (`themenbuch-weg`) */
async function Wegverweis({ weg: w }: { weg: Weg }) {
  const inhalt = (
    <>
      {w.titel}
      {w.hinweis ? <span className="text-16 font-normal text-tinte-2"> {w.hinweis}</span> : null}
    </>
  );
  if (!w.sprache)
    return (
      <NextLink href={w.href} prefetch={false} className="themenbuch-weg">
        {inhalt}
      </NextLink>
    );
  const td = await getTranslations('dachverband');
  return (
    <a
      href={w.href}
      hrefLang={w.sprache}
      rel="noopener noreferrer"
      aria-label={`${[w.titel, w.hinweis].filter(Boolean).join(' ')}: ${td('externeSeite')}`}
      className="themenbuch-weg"
    >
      {inhalt}
    </a>
  );
}

/**
 * Thema ohne Text (Welle 21): „Hier geht es weiter“ gleich unter dem Kopf, als Register ohne leere Buchseite. Server-Komponente ohne
 * Client-Code (K-12).
 */
export async function Themenwegweiser({ slug }: { slug: string }) {
  const [t, wege] = await Promise.all([getTranslations('wissenThema.buch'), ladeWege(slug)]);
  return (
    <section aria-labelledby="themenwege-titel" className="themenwege">
      <h2 id="themenwege-titel" className="text-display-2 font-bold text-balance">
        {t('wege')}
      </h2>
      <ul aria-labelledby="themenwege-titel" className="themenwege-liste">
        {wege.map((w) => {
          const Pfeil = w.sprache ? ExternalLink : ArrowRight;
          return (
            <li key={w.href} className="themenwege-zeile">
              <Wegverweis weg={w} />
              <p className="text-16 leading-snug text-pretty text-tinte-2 md:text-18">{w.text}</p>
              <Pfeil aria-hidden className="themenwege-pfeil" />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Das Buch eines Themas mit Register (ADR 0055, Welle 20) schließt den Erklärtext ab: Rechts ragen Registerzungen über den Einband, jede
 * ein Weg zu einer Seite, die es gibt. Keine eigenen Sätze zum Thema. Server-Komponente ohne Client-Code (K-12); beim Heranrollen schlägt
 * sich die Seite auf (`aufschlag`, wissen.css).
 */
export async function Themenbuch({ slug }: { slug: string }) {
  const [t, wege] = await Promise.all([getTranslations('wissenThema.buch'), ladeWege(slug)]);
  const ding = dingFuerThema(slug);
  return (
    <section aria-label={t('wege')} className="aufschlag themenbuch">
      <div className="aufschlag-seite themenbuch-titelblatt">
        <h2 id="themenbuch-titel" className="aufschlag-titel">
          {t('wege')}
        </h2>
        {ding ? <Ding name={ding} className="themenbuch-bild" /> : null}
      </div>
      <div className="aufschlag-seite aufschlag-rechts themenbuch-wege">
        <ul aria-labelledby="themenbuch-titel" className="themenbuch-register">
          {wege.map((w) => {
            const Pfeil = w.sprache ? ExternalLink : ArrowRight;
            return (
              <li key={w.href} data-wohin={w.sprache ? 'verband' : undefined} className="themenbuch-zeile">
                <Wegverweis weg={w} />
                <p className="text-16 leading-snug text-pretty text-tinte-2 md:text-18">{w.text}</p>
                <span aria-hidden className="themenbuch-zunge">
                  <Pfeil className="size-5" />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
