import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { HANDLUNGS_MODULE, VIELE, zaehlerText } from '@/components/verwaltung/shell/module';
import { Ding } from '@/components/website/ornament/Dinge';
import { cn } from '@/lib/utils';
import type { KennzahlModul } from './sichtbarkeit';

export type KennzahlKachel = { schluessel: KennzahlModul; pfad: string; label: string; wert: number; hinweis: string };

/** Bereiche, in denen Arbeit liegen bleibt: Ihre Zahl ist eine Aufgabe, nicht nur eine Auskunft */
export const istVorgang = (k: { schluessel: KennzahlModul }) => (HANDLUNGS_MODULE as readonly string[]).includes(k.schluessel);

/**
 * Freigaben in dieser Menge sind ein Dauerauftrag (Bausteine der Lern-App), keine Post von heute: Sie liegen als Zahl unter dem
 * Brett. Sonst stünde jeden Tag derselbe Umschlag vor dem, was wirklich neu ist.
 */
const istDauerauftrag = (k: KennzahlKachel) => k.schluessel === 'freigaben' && k.wert > VIELE;
/** Was nicht warten kann, liegt vorn */
const eilig = (k: KennzahlKachel) => (k.schluessel === 'kinderschutz' ? 0 : 1);

/** Der Umschlag unter dem Brief: vorn die Laschen, die Naht läuft auf das Siegel zu. */
function Umschlagfront() {
  return (
    <svg viewBox="0 0 200 88" preserveAspectRatio="none" aria-hidden className="posthuelle-front">
      <path d="M0 0 100 58 200 0V88H0z" className="fill-gold" />
      <path d="M0 88 78 45l22 13 22-13 78 43z" className="fill-lampe" />
      <path d="M200 0v88l-78-43z" className="fill-gold-tief" fillOpacity=".22" />
    </svg>
  );
}

/**
 * Was wartet und was da ist (Blatt V01, ADR 0055, Welle 14). Auf dem Brett der Startbühne steht die wartende Post: je Bereich ein
 * Umschlag, der Brief darin nennt ihn, das Siegel trägt die Zahl, dahinter schauen weitere Briefe hervor – jeder führt hin.
 * Wartet nichts, ist das Pult aufgeräumt und der Tee steht bereit. Unter dem Brett liegt klein der Bestand; was nichts hat, steht in einer
 * leisen Zeile.
 */
export async function Kennzahlen({ kacheln, titel }: { kacheln: KennzahlKachel[]; titel: string }) {
  const t = await getTranslations('verwaltung.uebersicht.tag');
  const vorgaenge = kacheln.filter((k) => istVorgang(k) && !istDauerauftrag(k));
  const post = vorgaenge.filter((k) => k.wert > 0).sort((a, b) => eilig(a) - eilig(b));
  const summe = vorgaenge.reduce((n, k) => n + k.wert, 0);
  const bestand = kacheln.filter((k) => k.wert > 0 && !post.includes(k));
  const nullen = kacheln.filter((k) => k.wert === 0);
  return (
    <section aria-label={titel} className="pult-ablage">
      <div className="pult-brett">
        {vorgaenge.length ? (
          <p className="pult-satz">{summe > VIELE ? t('wartetViele', { anzahl: VIELE }) : t('wartet', { anzahl: summe })}</p>
        ) : null}
        {post.length ? (
          <ul className="pult-post">
            {post.map((k, i) => (
              <li key={k.schluessel} data-taglicht="" style={{ '--i': i } as CSSProperties}>
                <NextLink href={k.pfad} className="group posthuelle outline-gruen-950">
                  {k.wert > 1 ? <span aria-hidden className="posthuelle-brief posthuelle-dahinter" /> : null}
                  {k.wert > 2 ? <span aria-hidden className="posthuelle-brief posthuelle-dahinter rotate-3!" /> : null}
                  <span className="posthuelle-brief">
                    <span className="text-16 leading-tight font-bold md:text-18">{k.label} </span>
                    <span className="text-16 leading-tight text-tinte-2 max-md:sr-only"> {k.hinweis}</span>
                  </span>
                  <Umschlagfront />
                  <span
                    className={cn(
                      'posthuelle-siegel bg-koralle zeit leading-none text-weiss sternform',
                      k.wert > VIELE ? 'posthuelle-siegel-viele text-20' : 'text-24',
                    )}
                  >
                    <span aria-hidden>{zaehlerText(k.wert)}</span>
                    <span className="sr-only">{k.wert > VIELE ? t('viele', { anzahl: VIELE }) : k.wert}</span>
                  </span>
                </NextLink>
              </li>
            ))}
          </ul>
        ) : vorgaenge.length ? (
          <Ding name="tee" className="pult-tee" />
        ) : null}
      </div>
      {bestand.length || nullen.length ? (
        <ul className="pult-bestand">
          {bestand.map((k) => (
            <li key={k.schluessel}>
              <NextLink href={k.pfad} className="druck text-tinte no-underline hover:text-tinte">
                <span className="flex min-w-0 flex-col">
                  <span className="bestand-name">{k.label} </span>
                  <span className="text-16 leading-tight text-tinte-2"> {k.hinweis}</span>
                </span>
                <span className="bestand-zahl zeit">{zaehlerText(k.wert)}</span>
              </NextLink>
            </li>
          ))}
          {nullen.length ? (
            <li className="bestand-ruhe">
              <span>{t('ruhe')}</span>
              {nullen.map((k) => (
                <NextLink key={k.schluessel} href={k.pfad}>
                  {k.label}
                </NextLink>
              ))}
            </li>
          ) : null}
        </ul>
      ) : null}
    </section>
  );
}
