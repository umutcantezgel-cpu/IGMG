import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { BUCHSTABEN, zeichen } from '@/lib/elifbe/alphabet';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { zerlegeRichtung, type Oberflaeche, type RichtungId } from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernTexte } from '@/lib/lernapp/texte';
import { ersteLektion } from './geruest';
import { glasurVon, ZEICHEN } from './Sprachkurse';

/** Lettern in den kleinen Fächern: zuerst die, die es nur in dieser Sprache gibt; die Lücke ist das Fach des großen Buchstabens. */
const LETTERN: Record<Oberflaeche, readonly string[]> = {
  de: [...'äÖü zWchÄeKö'],
  tr: [...'şİç ıYüĞöÇkÜ'],
  ar: ['ayin', 'shin', 'sad', '', 'cim', 'lam', 'gayin', 'nun', 'ha', 'te', 'kef', 'ye'].map((slug) => {
    const b = BUCHSTABEN.find((x) => x.slug === slug);
    return b ? zeichen(b) : ' ';
  }),
};

/**
 * Kurswahl als zwei Laden eines Setzkastens (Welle 14): im großen Fach der Buchstabe der Sprache, daneben ihr Schild, darunter
 * kleine Fächer mit Lettern; vorn der goldene Griff zur ersten Lektion. Wer hier schon gelernt hat (`data-lernstand`), sieht
 * die Laden ohne Griff – für ihn steht „Weiter lernen“ darüber. Die Fächer sind Schmuck, der Name der Sprache führt zum Kurs.
 */
export async function Setzkasten({ ui, richtungen }: { ui: Oberflaeche; richtungen: readonly RichtungId[] }) {
  const t = lernTexte(ui);
  const erste = await Promise.all(richtungen.map((r) => ersteLektion(r)));
  return (
    <ul className="kursladen">
      {richtungen.map((r, nr) => {
        const { ziel, ausgang } = zerlegeRichtung(r);
        const lektion = erste[nr];
        const adresse = lernAdresse(ui, r);
        return (
          <li key={r} className={`kurslade ${glasurVon(richtungen, nr)}`}>
            <div className="kurslade-faecher">
              <span aria-hidden lang={ziel} className={`kurslade-gross ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}>
                {ZEICHEN[ziel]}
              </span>
              <div className="kurslade-schild">
                <h3 className="text-30 leading-none font-bold md:text-48">
                  <a href={adresse} className="text-weiss no-underline outline-none after:absolute after:inset-0 hover:text-weiss">
                    {kursTitel(ui, r)}
                  </a>
                </h3>
                <p className="text-16 leading-tight md:text-20">
                  {t(`kurse.fuer.${ausgang}`)}
                  <span className="max-md:sr-only md:block"> {t('kurse.stufen')}</span>
                </p>
              </div>
              {LETTERN[ziel].map((b, i) => (
                <span
                  key={i}
                  aria-hidden
                  lang={ziel}
                  className={`kurslade-fach ${i > 4 ? 'kurslade-fach-mehr' : ''} ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}
                  style={{ '--dreh': ((i * 5 + nr) % 7) - 3 } as CSSProperties}
                >
                  {b === ' ' ? null : <span className="kurslade-letter">{b}</span>}
                </span>
              ))}
            </div>
            <a href={lektion ? `${adresse}/ueben?l=${encodeURIComponent(lektion)}` : adresse} className="kurslade-griff">
              <span>
                {t(lektion ? 'kurse.ersteLektion' : 'kurse.oeffnen')}
                <span className="sr-only">: {kursTitel(ui, r)}</span>
              </span>
              <ArrowRight aria-hidden className="size-7 shrink-0 md:size-9 rtl:rotate-180" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
