import '@/app/gestaltung/lernseiten.css';
import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { pfadFuer } from '@/i18n/navigation';
import { BUCHSTABEN, zeichen } from '@/lib/elifbe/alphabet';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import { lernTexte } from '@/lib/lernapp/texte';

/**
 * Weg vom Lernbereich zum Elifbe der Website (Welle 23): die ersten Buchstaben als Lettern auf einem Bord, daneben der Name. Nur in
 * der deutschen und türkischen Oberfläche; wer die arabische wählt, liest die Buchstaben schon. Die Lettern sind Schmuck.
 */
export function ElifbeWeg({ ui }: { ui: Exclude<Oberflaeche, 'ar'> }) {
  const t = lernTexte(ui);
  return (
    <a href={pfadFuer('/elifbe', ui)} className="elifbeweg druck">
      <span aria-hidden lang="ar" dir="rtl" className="elifbeweg-bord font-arabic">
        {BUCHSTABEN.slice(0, 7).map((b, i) => (
          <span key={b.slug} style={{ '--dreh': ((i * 5) % 7) - 3 } as CSSProperties}>
            {zeichen(b)}
          </span>
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-display text-24 leading-tight font-bold md:text-36">{t('koranpfad.elifbeTitel')}</span>
        <span className="text-16 text-pretty md:text-20">{t('koranpfad.elifbeText')}</span>
      </span>
      <ArrowRight aria-hidden className="size-8 shrink-0 md:size-10 rtl:rotate-180" />
    </a>
  );
}
