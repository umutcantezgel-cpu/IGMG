import { ArrowRight } from 'lucide-react';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { richtung, zerlegeRichtung, type Oberflaeche, type RichtungId } from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernTexte } from '@/lib/lernapp/texte';
import { GLASUR, type KursGlasur, KursKarte } from './KursKarte';

/** Glasur und Charakterbuchstabe je Zielsprache: ß, ğ und ض (Arabisch heißt „die Sprache des Ḍād“). */
const ZIEL: Record<Oberflaeche, { glasur: KursGlasur; zeichen: string }> = {
  de: { glasur: 'koralle', zeichen: 'ß' },
  tr: { glasur: 'kobalt', zeichen: 'ğ' },
  ar: { glasur: 'tuerkis', zeichen: 'ض' },
};

/** Die drei Zielsprachen als Fliesen Kante an Kante (Lern-Hub der Website): dieselben Glasuren und Buchstaben wie in der Kurswahl. */
export function Kursfliesen({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`grid grid-cols-3 text-48 leading-none font-bold text-gold ${className}`}>
      {(['de', 'tr', 'ar'] as const).map((ziel) => (
        <span
          key={ziel}
          lang={ziel}
          className={`flex items-center justify-center ${GLASUR[ZIEL[ziel].glasur].flaeche} ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}
        >
          {ZIEL[ziel].zeichen}
        </span>
      ))}
    </span>
  );
}

/** Tafeln der Sprachkurse auf der Startseite. */
export function Sprachkurse({ ui, richtungen }: { ui: Oberflaeche; richtungen: RichtungId[] }) {
  const t = lernTexte(ui);
  return (
    <ul className="wischreihe gap-1.5 [--wischbreite:68vw] md:grid md:grid-cols-2">
      {richtungen.map((r) => {
        const { ziel, ausgang } = zerlegeRichtung(r);
        return (
          <KursKarte
            key={r}
            adresse={lernAdresse(ui, r)}
            titel={kursTitel(ui, r)}
            eigenname={{ text: lernTexte(ziel)('sprache.eigenname'), lang: ziel, dir: richtung(ziel) }}
            text={t(`kurse.fuer.${ausgang}`)}
            stufen={t('kurse.stufen')}
            glasur={ZIEL[ziel].glasur}
            zeichen={
              <span lang={ziel} className={ziel === 'ar' ? 'font-arabic font-bold' : 'font-display font-bold'}>
                {ZIEL[ziel].zeichen}
              </span>
            }
          />
        );
      })}
    </ul>
  );
}

/** Dieselben Kurse als Zeilen: auf „Fortschritt“, solange noch nichts gelernt ist (dort trägt die Woche das Bild). */
export function Kurszeilen({ ui, richtungen }: { ui: Oberflaeche; richtungen: RichtungId[] }) {
  const t = lernTexte(ui);
  return (
    <ul className="flex flex-col border-b-2 border-tinte">
      {richtungen.map((r) => {
        const { ziel, ausgang } = zerlegeRichtung(r);
        return (
          <li key={r} className="border-t-2 border-tinte">
            <a href={lernAdresse(ui, r)} className="group flex items-center gap-4 text-tinte no-underline hover:text-tinte md:gap-8">
              <span
                aria-hidden
                lang={ziel}
                className={`flex size-24 shrink-0 items-center justify-center text-48 leading-none font-bold text-gold md:size-32 md:text-display-1 ${GLASUR[ZIEL[ziel].glasur].flaeche} ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}
              >
                {ZIEL[ziel].zeichen}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-baseline md:gap-6">
                <span className="font-display text-30 leading-none font-bold underline-offset-6 group-hover:underline md:text-48">
                  {kursTitel(ui, r)}
                </span>
                <span className="text-18 text-tinte-2">{t(`kurse.fuer.${ausgang}`)}</span>
              </span>
              <span className="text-18 font-bold max-lg:hidden">{t('kurse.stufen')}</span>
              <ArrowRight aria-hidden className="size-8 shrink-0 md:size-10 rtl:rotate-180" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
