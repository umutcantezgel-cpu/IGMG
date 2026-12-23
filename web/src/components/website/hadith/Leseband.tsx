import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { stern } from '@/lib/ornament/stern';
import { HADITH_STELLE } from './lesestelle';
import { LesebandInsel } from './LesebandInsel';

/** Platz vor dem ersten Zeichnen freihalten, wenn dieses Gerät eine Stelle kennt: Nichts springt nach der Hydrierung. */
const VORAB = `(function(){try{if(localStorage.getItem('${HADITH_STELLE}'))document.currentScript.parentElement.dataset.gemerkt=''}catch(e){}})()`;

/**
 * Leseband der Hadith-Sammlung: Der Weg zurück an die letzte Stelle, und im Regal desselben Abschnitts steht das Buch ein Stück vor,
 * das Band hängt heraus (`regal.css`). Ohne gemerkte Stelle – auch auf dem Server – ist nichts zu sehen.
 */
export async function HadithLeseband({ className }: { className?: string }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tq] = await Promise.all([getTranslations('hadith.buch'), getTranslations('quranSeite.uebersicht')]);
  return (
    <div className={`leseband-platz ${className ?? ''}`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: VORAB }} />
      <LesebandInsel
        texte={{ titel: tq('weiterlesenTitel'), stelle: t.raw('stelle') as string, stelleBuch: t.raw('stelleBuch') as string }}
        pfadBuch={pfadFuer({ pathname: '/hadith/bukhari/[buch]', params: { buch: '__b__' } }, sprache)}
        pfadTeil={pfadFuer({ pathname: '/hadith/bukhari/[buch]/teil/[teil]', params: { buch: '__b__', teil: '__t__' } }, sprache)}
        band={
          <svg viewBox="0 0 36 72" aria-hidden="true" className="leseband-zeichen">
            <path d="M0 0H36V72L18 54 0 72Z" className="fill-gold" />
            <path d="M3.5 0V63M32.5 0V63" fill="none" strokeWidth="1.6" strokeDasharray="5 4" className="stroke-gold-tief" />
            <path d={stern(8, 9.5, 7)} transform="translate(18 28)" className="fill-gruen-950" />
          </svg>
        }
      />
    </div>
  );
}
