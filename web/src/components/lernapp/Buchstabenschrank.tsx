import { ArrowRight } from 'lucide-react';
import { BUCHSTABEN, zeichen } from '@/lib/elifbe/alphabet';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { richtung, zerlegeRichtung, type Oberflaeche, type RichtungId } from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernTexte } from '@/lib/lernapp/texte';
import { glasurVon } from './Sprachkurse';

/** Fächer je Zielsprache: ihr Alphabet; `auf` ist die offene Schublade (dieselben Buchstaben wie auf den Kurstafeln). */
const SCHRANK: Record<Oberflaeche, { buchstaben: readonly string[]; auf: string }> = {
  de: { buchstaben: [...'AÄBCDEFGHIJKLMNOÖPQRSßTUÜVWXYZ'], auf: 'ß' },
  tr: { buchstaben: [...'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'], auf: 'Ğ' },
  ar: { buchstaben: BUCHSTABEN.map(zeichen), auf: zeichen(BUCHSTABEN.find((b) => b.slug === 'dad')!) },
};

/**
 * Leerer Wortschatz (ADR 0055): je Sprachkurs ein Apothekerschrank mit einer Schublade für jeden Buchstaben des Alphabets –
 * hier sammeln sich die Wörter. Der ganze Schrank führt zum Kurs; die Schubladen sind Schmuck.
 */
export function Buchstabenschrank({ ui, richtungen }: { ui: Oberflaeche; richtungen: RichtungId[] }) {
  const t = lernTexte(ui);
  return (
    <ul className="grid gap-1.5 max-md:-mx-4 lg:grid-cols-2">
      {richtungen.map((r, nr) => {
        const { ziel, ausgang } = zerlegeRichtung(r);
        const s = SCHRANK[ziel];
        const rest = 8 - (s.buchstaben.length % 8);
        return (
          <li key={r} className={`group relative flex druck flex-col gap-5 p-4 text-weiss md:gap-8 md:p-8 ${glasurVon(richtungen, nr)}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="text-display-2 leading-none font-bold">
                <a
                  href={lernAdresse(ui, r)}
                  className="text-weiss no-underline outline-none after:absolute after:inset-0 hover:text-weiss focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-gruen-950 max-md:focus-visible:after:-outline-offset-6 max-md:focus-visible:after:outline-weiss"
                >
                  {kursTitel(ui, r)}
                </a>
              </h2>
              <p className="text-18">
                {t(`kurse.fuer.${ausgang}`)} · <span className="font-bold">{t('kurse.stufen')}</span>
              </p>
            </div>
            <div aria-hidden lang={ziel} dir={richtung(ziel)} className="buchschrank">
              {s.buchstaben.map((b) => (
                <span key={b} className={`buchfach ${b === s.auf ? 'buchfach-auf' : ''}`}>
                  <span className={`buchfach-schild ${ziel === 'ar' ? 'font-arabic' : 'font-display'}`}>{b}</span>
                </span>
              ))}
              <span lang={ui} dir={richtung(ui)} className="buchschrank-weg" style={{ gridColumn: `span ${rest}` }}>
                <span className={rest < 3 ? 'max-sm:hidden' : ''}>{t('kurse.oeffnen')}</span>
                {/* `:dir()` statt `rtl:`: Der Schrank läuft in der Richtung der Lernsprache, dieses Feld in der der Oberfläche */}
                <ArrowRight aria-hidden className="size-6 shrink-0 [&:dir(rtl)]:rotate-180" />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
