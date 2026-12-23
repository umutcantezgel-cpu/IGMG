import { ArrowDown, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Link } from '@/i18n/link';
import { Spendenstein } from './Spendenstein';
import { Szene, ZIELE } from './Szenen';

const KNOPF =
  'inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-gold hover:text-tinte';

/**
 * Kopf der Spendenseite (ADR 0055) nach dem Sadaka taşı, dem Spendenstein osmanischer Städte: Unter dem Himmel der Tageszeit
 * steht der Stein in seiner Nische, eine Münze fällt hinein. Ihr Gold läuft durch den Stein in den Boden und wie Wasser in den
 * Rinnen eines Hofs zu vier Bogenfenstern – dort geht das Licht an (Moschee, Unterricht, Jugend, Nachbarschaft). Alles ist CSS
 * (`gabe.css`). Der Knopf führt zur Bankverbindung oder, solange keine hinterlegt ist, zur Gemeinde.
 */
export async function SpendenKopf({ mitBank }: { mitBank: boolean }) {
  const t = await getTranslations('spenden');
  return (
    <div className="gabe overflow-clip">
      <section aria-labelledby="spenden-stein" className="relative isolate z-10 bg-licht-1 text-licht-text">
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-licht-1 to-licht-2" />
        <Himmel
          id="spenden"
          reihen={[1, 3, 4, 5, 6, 7]}
          kante="var(--color-gruen-950)"
          auslauf="himmel-auslauf-links"
          className="-z-10 seitenkopf-sonne max-md:top-auto max-md:h-44"
        />
        {/* Deckt die Haarlinie zwischen Zinnen und Boden bei Bruchteilen von Pixeln */}
        <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-0.5 bg-gruen-950" />
        <div className="gabe-spalten mx-auto grid max-w-(--container-inhalt) px-4 md:px-8">
          <div className="flex flex-col items-start gap-4 pt-6 pb-10 md:justify-center md:gap-6 md:py-20">
            <h1 className="text-24 leading-tight font-bold md:text-30">{t('titel')}</h1>
            <h2 id="spenden-stein" className="text-display-1 font-bold text-balance">
              {t('stein.titel')}
            </h2>
            <p className="max-w-text text-18 leading-einleitung text-pretty md:text-24 md:leading-snug">{t('stein.text')}</p>
            {mitBank ? (
              <a href="#spenden-bank" className={`${KNOPF} mt-2`}>
                {t('bank.titel')}
                <ArrowDown aria-hidden className="size-5" />
              </a>
            ) : (
              <Link href="/kontakt" className={`${KNOPF} mt-2`}>
                {t('platzhalter.kontaktLink')}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
            )}
          </div>
          {/* Die Nische hat die Farbe des Bodens und wächst aus ihm heraus; der Fuß des Steins steht schon davor */}
          <div aria-hidden className="relative z-10 mx-auto w-full max-w-xs self-end md:mt-10 md:max-w-md">
            <span className="absolute inset-0 bg-gold tor-kiel" />
            <span className="gabe-nische absolute inset-x-1.5 top-1.5 -bottom-px overflow-clip tor-kiel">
              <Gitter art="acht" groesse={96} winkel={67.5} strich={1.4} className="absolute inset-0 size-full text-salbei" />
            </span>
            <div className="relative mx-auto -mb-14 w-6/12 pt-32 md:-mb-20 md:w-7/12 md:pt-44">
              <Spendenstein />
            </div>
          </div>
        </div>
      </section>
      <section aria-labelledby="spenden-traegt" className="bg-gruen-950 text-weiss">
        <div className="mx-auto max-w-(--container-inhalt) px-4 pb-abschnitt md:px-8">
          <div className="relative pt-28 md:pt-32 md:pb-12">
            <span aria-hidden className="gabe-lauf gabe-stamm" />
            <div className="gabe-einleitung flex flex-col gap-3 md:max-w-7/12 md:gap-4">
              <span aria-hidden className="gabe-lauf gabe-knie" data-knie="oben" />
              <span aria-hidden className="gabe-lauf gabe-knie" data-knie="seite" />
              <span aria-hidden className="gabe-lauf gabe-knie" data-knie="unten" />
              <h2 id="spenden-traegt" className="text-display-2 font-bold text-balance">
                {t('stein.traegt')}
              </h2>
              <p className="max-w-text text-18 leading-einleitung text-pretty text-minze md:text-20">{t('untertitel')}</p>
            </div>
          </div>
          <div className="gabe-hof relative">
            <span aria-hidden className="gabe-lauf gabe-quer" data-quer="links" />
            <span aria-hidden className="gabe-lauf gabe-quer" data-quer="rechts" />
            <ul aria-labelledby="spenden-traegt" className="grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4 md:gap-x-6 lg:gap-x-8">
              {ZIELE.map((z, i) => (
                <li key={z} className="gabe-ziel relative flex flex-col gap-3 md:gap-4" style={{ '--i': i } as CSSProperties}>
                  <span aria-hidden className="gabe-lauf gabe-arm" />
                  <Szene ziel={z} nr={i} />
                  <span className="font-display text-20 leading-tight font-bold md:text-center lg:text-30">{t(`stein.ziele.${z}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
