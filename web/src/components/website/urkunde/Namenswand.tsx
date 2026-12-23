import { getTranslations } from 'next-intl/server';
import { Fliese } from '@/components/website/ornament/Fliese';

/** Geläufige Vornamen als Beispiel; dieselbe Kennung wie im Urkundenblatt, also dieselbe Fliese wie auf der Urkunde */
const NAMEN = ['Elif', 'Yusuf', 'Meryem', 'Emre'] as const;

/** Wand am Ende der Urkundenseite: vier Namen, vier Fliesen von Rand zu Rand. Die Rechnung steht in `Fliese`. */
export async function Namenswand() {
  const t = await getTranslations('urkunde.wand');
  return (
    <section aria-labelledby="urkunde-wand" className="bg-sand print:hidden">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-14 gap-y-4 px-4 pt-abschnitt-klein pb-6 md:px-8 md:pt-abschnitt md:pb-10 lg:grid-cols-2 lg:items-end">
        <h2 id="urkunde-wand" className="text-display-2 font-bold text-balance">
          {t('titel')}
        </h2>
        <p className="max-w-text text-18 text-pretty text-tinte-2 md:text-20">{t('text')}</p>
      </div>
      <ul className="grid grid-cols-2 lg:grid-cols-4">
        {NAMEN.map((name) => (
          <li key={name} className="group relative overflow-clip">
            <Fliese
              kennung={`urkunde-elifbe-${name}`}
              ton="tuerkis"
              className="aspect-square size-full motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-108"
            />
            <span className="absolute bottom-0 left-0 bg-papier px-4 pt-2 pb-1 font-display text-30 leading-tight font-bold md:px-6 md:text-48">
              {name}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
