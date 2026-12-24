import '@/app/gestaltung/spende.css';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { stern } from '@/lib/ornament/geometrie';
import { BriefLink } from './BriefLink';
import { spendenbrief } from './brief';
import { Muenze } from './Spendenstein';

const WEG = 'schlitz-weg flex items-center gap-x-4 text-tinte no-underline outline-tinte hover:text-tinte';

function Geldstueck() {
  return (
    <svg viewBox="-42 -42 84 84" className="schlitz-muenze">
      <Muenze />
    </svg>
  );
}

/**
 * Beschriftung, dahinter der Schlitz mit seinem Fenster: in den Stein geprägt der Umriss einer Münze, davor stehen die goldenen. Bei
 * reduzierter Bewegung steht in jedem Schlitz eine und bleibt stehen.
 */
function Zeile({ Pfeil, text }: { Pfeil: typeof ArrowDown; text: string }) {
  // Der Pfeil bleibt am letzten Wort, wenn die Zeile umbricht
  const ab = text.lastIndexOf(' ') + 1;
  return (
    <>
      <span className="min-w-0 flex-1 font-display text-20 leading-tight font-bold lg:text-24">
        {text.slice(0, ab)}
        <span className="whitespace-nowrap">
          {text.slice(ab)}
          <Pfeil aria-hidden className="mb-1 ml-2 inline size-5 text-gold-tief" />
        </span>
      </span>
      <span aria-hidden className="schlitz-bild">
        <span className="schlitz-spalt" />
        <span className="schlitz-fenster">
          <svg viewBox="-42 -42 84 84" className="schlitz-praegung">
            <circle r="36" />
            <path d={stern(8, 21, 16, 0)} />
          </svg>
          <span className="schlitz-muenzen">
            <Geldstueck />
            <Geldstueck />
          </span>
        </span>
      </span>
    </>
  );
}

/**
 * Drei Münzschlitze im Stein (Welle 17): die Wege, auf denen man geben kann, gleich unter der Überschrift. „Für unsere Moschee“
 * führt zur Bankverbindung oder, solange keine hinterlegt ist, mit vorbereitetem Brief zum Kontaktformular; die beiden anderen Wege stehen weiter
 * unten auf der Seite. Unter dem Zeiger und beim Fokus steht eine Münze im Schlitz, beim Drücken fällt sie hinein, und die
 * nächste rückt nach. Alles CSS (`spende.css`), der Sprung wartet nicht darauf.
 */
export async function Schlitze({ mitBank, mitZakat }: { mitBank: boolean; mitZakat: boolean }) {
  const [t, zurGemeinde] = await Promise.all([getTranslations('spenden.wege'), spendenbrief()]);
  return (
    <ul aria-label={t('label')} data-taglicht="" className="schlitz-stein mt-1 mb-4 w-full max-w-xl">
      <li>
        {mitBank ? (
          <a href="#spenden-bank" className={WEG}>
            <Zeile Pfeil={ArrowDown} text={t('moschee')} />
          </a>
        ) : (
          <BriefLink {...zurGemeinde} className={WEG}>
            <Zeile Pfeil={ArrowRight} text={t('moschee')} />
          </BriefLink>
        )}
      </li>
      <li>
        <a href="#spenden-hasene" className={WEG}>
          <Zeile Pfeil={ArrowDown} text={t('hasene')} />
        </a>
      </li>
      {mitZakat ? (
        <li>
          <a href="#spenden-zakat" className={WEG}>
            <Zeile Pfeil={ArrowDown} text={t('zakat')} />
          </a>
        </li>
      ) : null}
    </ul>
  );
}
