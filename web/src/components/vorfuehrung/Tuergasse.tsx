import {
  BookOpenCheck,
  GraduationCap,
  House,
  Landmark,
  Newspaper,
  Presentation,
  ShieldCheck,
  Smile,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Himmel } from '@/components/website/ornament/Himmel';
import { VORFUEHRUNG_KONTEN, type VorfuehrungsSchluessel } from '@/lib/vorfuehrung/konten';
import '@/app/gestaltung/vorfuehrung.css';

/** Holz der Tür und das Zeichen, das im Licht dahinter steht */
const TUER: Record<VorfuehrungsSchluessel, { holz: string; Zeichen: LucideIcon }> = {
  admin: { holz: 'gruen-950', Zeichen: ShieldCheck },
  redaktion: { holz: 'koralle', Zeichen: Newspaper },
  bildung: { holz: 'salbei', Zeichen: GraduationCap },
  vorstand: { holz: 'zypresse', Zeichen: Landmark },
  imam: { holz: 'gruen-700', Zeichen: BookOpenCheck },
  mitglieder: { holz: 'koralle', Zeichen: Users },
  lehrkraft: { holz: 'zypresse', Zeichen: Presentation },
  eltern: { holz: 'gruen-700', Zeichen: House },
  kind: { holz: 'salbei', Zeichen: Smile },
};

const GASSEN = [
  { bereich: 'verwaltung', titel: 'gruppeVerwaltung' },
  { bereich: 'mein-bereich', titel: 'gruppeMeinBereich' },
] as const;

/**
 * Gasse der neun Türen (ADR 0052, 0055): je Benutzername eine Tür in der Fliesenwand der Tageszeit. Jede steht einen Spalt
 * offen; beim Zeigen und beim Tastaturfokus schwingt sie auf, im Licht dahinter steht das Zeichen des Bereichs. Ein Klick
 * auf die Tür oder ihr Schild meldet an – gewöhnliche Links, kein Client-JavaScript. Auf dem Gehweg davor steht, was der
 * Benutzername sieht und darf.
 */
export async function Tuergasse({ anmelden, weiter }: { anmelden: string; weiter: string | null }) {
  const t = await getTranslations('verwaltung.vorfuehrung');
  return (
    <section aria-labelledby="zugaenge-titel" className="relative isolate min-w-0 overflow-clip bg-licht-1 text-licht-text">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="sticky top-0 h-[125dvh] buehne-himmel">
          <Himmel id="gasse" auslauf="himmel-auslauf" />
        </div>
      </div>
      <h2 id="zugaenge-titel" className="px-4 pt-10 text-display-2 font-bold text-balance md:px-8 lg:pt-14 xl:px-12">
        {t('zugaenge')}
      </h2>
      {GASSEN.map((g) => (
        <div key={g.bereich} className="mt-8 last:mb-14">
          <h3 className="px-4 font-display text-24 font-bold md:px-8 xl:px-12">{t(g.titel)}</h3>
          <ul className="mt-5 grid gap-y-3 sm:grid-cols-3 sm:gap-y-10">
            {VORFUEHRUNG_KONTEN.filter((k) => k.bereich === g.bereich).map((k) => {
              const { holz, Zeichen } = TUER[k.schluessel];
              const name = t(`konten.${k.schluessel}.name`);
              return (
                <li key={k.schluessel} className="tuerchen group" style={{ '--holz': `var(--color-${holz})` } as CSSProperties}>
                  <span aria-hidden className="tuerchen-bogen">
                    <span className="tuerchen-laibung bogenform" />
                    <span className="tuerchen-oeffnung bogenform">
                      <span className="tuerchen-licht">
                        <Zeichen className="size-9 sm:size-12" strokeWidth={1.75} />
                      </span>
                      {(['links', 'rechts'] as const).map((seite) => (
                        <span key={seite} data-seite={seite} className="tuerchen-fluegel">
                          <span className="tuerchen-feld">
                            <Gitter art="acht" groesse={36} winkel={67.5} strich={1.5} className="size-full" />
                          </span>
                          <span className="tuerchen-knauf sternform" />
                        </span>
                      ))}
                    </span>
                  </span>
                  <div className="tuerchen-schild">
                    <a
                      href={`${anmelden}?als=${k.schluessel}${weiter ? `&weiter=${encodeURIComponent(weiter)}` : ''}`}
                      title={t('direkt')}
                      className="font-display text-24 leading-tight font-bold break-words text-tinte no-underline after:absolute after:inset-0 hover:text-tinte lg:text-30"
                    >
                      {k.benutzername}
                      <span className="sr-only"> – {t('anmeldenAls', { name })}</span>
                    </a>
                    <p className="text-16 text-pretty text-tinte-2">
                      <span className="block text-18 font-bold text-tinte">{name}</span>
                      {t(`konten.${k.schluessel}.text`)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
