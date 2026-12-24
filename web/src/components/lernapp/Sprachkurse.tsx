import { ArrowRight } from 'lucide-react';
import { BUCHSTABEN, zeichen } from '@/lib/elifbe/alphabet';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { zerlegeRichtung, type Oberflaeche, type RichtungId } from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernTexte } from '@/lib/lernapp/texte';

/** Charakterbuchstabe je Zielsprache: ß, ğ und Ḍād (Arabisch heißt „die Sprache des Ḍād“). */
export const ZEICHEN: Record<Oberflaeche, string> = { de: 'ß', tr: 'ğ', ar: zeichen(BUCHSTABEN.find((b) => b.slug === 'dad')!) };

/** Grün trägt, zwei Stufen nebeneinander: die erste Lade in Zypresse, die zweite in Salbei – egal welche Sprachen darin liegen. */
const GLASUREN = ['bg-zypresse', 'bg-salbei'] as const;
/** Der große Buchstabe steht in Gold: Er braucht das tiefere Grün (Zypresse 4,2:1, Tiefgrün 6,2:1; auf Salbei wären es nur 2,8:1) */
const BUCHSTABENGRUND = ['bg-zypresse', 'bg-gruen-950'] as const;
export const glasurVon = (richtungen: readonly RichtungId[], nr: number) => GLASUREN[nr % Math.min(GLASUREN.length, richtungen.length)]!;

/** Die drei Zielsprachen als Fliesen Kante an Kante (Lern-Hub der Website): dieselben Buchstaben wie in der Kurswahl. */
export function Kursfliesen({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`grid grid-cols-3 text-48 leading-none font-bold text-gold ${className}`}>
      {(
        [
          ['de', 'bg-zypresse'],
          ['tr', 'bg-gruen-950'],
          ['ar', 'bg-zypresse'],
        ] as const
      ).map(([ziel, flaeche]) => (
        <span
          key={ziel}
          lang={ziel}
          className={`flex items-center justify-center ${flaeche} ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}
        >
          {ZEICHEN[ziel]}
        </span>
      ))}
    </span>
  );
}

/** Sprachkurse als Zeilen: auf dem Start für die anderen Ausgangssprachen, auf „Fortschritt“, solange noch nichts gelernt ist. */
export function Kurszeilen({ ui, richtungen }: { ui: Oberflaeche; richtungen: RichtungId[] }) {
  const t = lernTexte(ui);
  return (
    <ul className="flex flex-col border-b-2 border-tinte">
      {richtungen.map((r, nr) => {
        const { ziel, ausgang } = zerlegeRichtung(r);
        return (
          <li key={r} className="border-t-2 border-tinte">
            <a
              href={lernAdresse(ui, r)}
              className="group flex items-center gap-4 text-tinte no-underline hover:text-tinte md:gap-8 gross:flex-wrap gross:pb-3"
            >
              <span
                aria-hidden
                lang={ziel}
                className={`flex size-24 shrink-0 items-center justify-center text-48 leading-none font-bold text-gold md:size-32 md:text-display-1 ${BUCHSTABENGRUND[nr % 2]} ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}
              >
                {ZEICHEN[ziel]}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-baseline md:gap-6 gross:order-last gross:basis-full">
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
