import '@/app/gestaltung/wissen.css';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { baueMenues } from '@/components/website/navigation';
import { Ding } from '@/components/website/ornament/Dinge';
import { Titelmedaillon } from '@/components/website/ornament/Titelmedaillon';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { dingFuerThema } from './themenbild';
import { wegeFuerThema } from './themenwege';
import type { Anzeige, ArtikelAnzeige } from './typen';

type Weg = { href: string; titel: string; text: string; sprache?: Locale; hinweis?: string };

/**
 * Das Buch eines Themas mit Register (ADR 0055, Welle 20): Links steht, worum es geht, rechts ragen Registerzungen über den Einband,
 * jede ein Weg zu einer Seite, die es gibt – zuerst im Haus, dann beim Dachverband (mit Sprache und schrägem Pfeil), zuletzt „Fragen
 * Sie uns“. Es liegt dort, wo ein Thema noch keinen Text hat, und schließt sonst den Erklärtext ab (dann ohne `titel`). Keine eigenen
 * Sätze zum Thema. Ohne Text trägt das Titelblatt ein vergoldetes Medaillon wie in Handschriften. Server-Komponente ohne Client-Code (K-12); beim Heranrollen schlägt sich die Seite auf (`aufschlag`, wissen.css).
 */
export async function Themenbuch({ slug, titel, artikel = [] }: { slug: string; titel?: Anzeige; artikel?: ArtikelAnzeige[] }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tw, tk, td] = await Promise.all([
    getTranslations('wissenThema.buch'),
    getTranslations('wissen.artikel'),
    getTranslations('kopf'),
    getTranslations('dachverband'),
  ]);
  const punkte = baueMenues(tk as unknown as (s: string) => string, (z) => pfadFuer(z, sprache)).flatMap((m) => m.punkte);
  const { haus, verband } = wegeFuerThema(slug);
  const sprachHinweis: Partial<Record<Locale, string>> = { de: td('aufDeutsch'), tr: td('aufTuerkisch'), en: td('aufEnglisch') };
  const wege: Weg[] = [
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
  const [erster, ...weitere] = artikel;
  const kopf = erster?.titel ?? titel;
  const ding = dingFuerThema(slug);

  return (
    <section aria-label={t('wege')} className="aufschlag themenbuch">
      <div className="aufschlag-seite themenbuch-titelblatt" data-leer={kopf && !erster ? '' : undefined}>
        <h2 id="themenbuch-titel" lang={kopf?.lang} className="aufschlag-titel">
          {kopf?.text ?? t('wege')}
        </h2>
        {weitere.map((a) => (
          <p key={a.schluessel} lang={a.titel.lang} className="font-feder text-24 leading-snug">
            {a.titel.text}
          </p>
        ))}
        {kopf && !erster ? <Titelmedaillon className="themenbuch-medaillon" /> : null}
        {kopf ? <p className="themenbuch-hinweis">{erster ? tw('beispiel') : t('ohneText')}</p> : null}
        {!kopf && ding ? <Ding name={ding} className="themenbuch-bild" /> : null}
      </div>
      <div className="aufschlag-seite aufschlag-rechts themenbuch-wege">
        {kopf ? <h3 className="text-20 font-bold text-gruen-700">{t('wege')}</h3> : null}
        <ul aria-labelledby={kopf ? undefined : 'themenbuch-titel'} className="themenbuch-register">
          {wege.map((w) => {
            const Pfeil = w.sprache ? ArrowUpRight : ArrowRight;
            const inhalt = (
              <>
                {w.titel}
                {w.hinweis ? <span className="text-16 font-normal text-tinte-2"> {w.hinweis}</span> : null}
              </>
            );
            return (
              <li key={w.href} data-wohin={w.sprache ? 'verband' : undefined} className="themenbuch-zeile">
                {w.sprache ? (
                  <a
                    href={w.href}
                    hrefLang={w.sprache}
                    rel="noopener noreferrer"
                    aria-label={`${[w.titel, w.hinweis].filter(Boolean).join(' ')}: ${td('externeSeite')}`}
                    className="themenbuch-weg"
                  >
                    {inhalt}
                  </a>
                ) : (
                  <NextLink href={w.href} prefetch={false} className="themenbuch-weg">
                    {inhalt}
                  </NextLink>
                )}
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
