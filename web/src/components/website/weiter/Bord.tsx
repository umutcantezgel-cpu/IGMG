import '@/app/gestaltung/bord.css';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { baueMenues } from '../navigation';
import { Gegenstand } from './Gegenstand';
import { OHNE_ZEICHNUNG, TUERZIELE } from './ziele';

/**
 * Wandbord (ADR 0055, Welle 14): In osmanischen Zimmern läuft unter der Decke ein Bord um, auf dem die schönsten Dinge des Hauses
 * stehen. Hier stehen Seiten, die man leicht übersieht – Gebetskette, Astrolabium, Fliesenwerkstatt –, jede als ihr Gegenstand
 * mit einem Schild darunter. Namen, Sätze und Adressen kommen aus dem Menü (`navigation.ts`), was dort fehlt, fehlt auch hier.
 */
export async function Bord({ seiten, kennung = 'bord' }: { seiten: readonly string[]; kennung?: string }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, hatim, newsletter] = await Promise.all([
    getTranslations('bord'),
    getTranslations('kopf'),
    funktionAn('hatim'),
    funktionAn('newsletter'),
  ]);
  const punkte = baueMenues(tk as unknown as (s: string) => string, (z) => pfadFuer(z, sprache), { hatim, newsletter }).flatMap(
    (m) => m.punkte,
  );
  const dinge = seiten.flatMap((s) => punkte.find((p) => p.schluessel === s) ?? []);
  if (!dinge.length) return null;
  return (
    <nav aria-labelledby={kennung} className="bord print:hidden">
      <h2 id={kennung} className="bord-titel">
        {t('titel')}
      </h2>
      <ul className="bord-reihe">
        {dinge.map((p) => (
          <li key={p.schluessel}>
            <NextLink href={p.href} className="bord-platz">
              <Gegenstand name={(TUERZIELE[p.schluessel] ?? OHNE_ZEICHNUNG).ding} className="bord-ding" />
              <span className="bord-schild">
                <span data-titelwort className="bord-name">
                  {p.label}
                </span>
                <span className="bord-satz">{p.beschreibung}</span>
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
