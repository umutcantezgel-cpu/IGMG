import { getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { stern, sternvieleck } from '@/lib/ornament/geometrie';

const SCHRITTE = ['kreis', 'teile', 'quadrate', 'sterne', 'wand'] as const;
const INNEN = 0.7654;

/** Punkte auf dem Kreis, oben beginnend */
const punkt = (i: number, r: number) => {
  const w = ((i * 45 - 90) * Math.PI) / 180;
  return [Math.round(r * Math.cos(w) * 10) / 10, Math.round(r * Math.sin(w) * 10) / 10] as const;
};

function Zeichnung({ schritt }: { schritt: (typeof SCHRITTE)[number] }) {
  const hilfe = 'stroke-gruen-100/40';
  const linie = 'stroke-gold';
  const achsen = [0, 1, 2, 3].map((i) => `M${punkt(i, 80).join(' ')}L${punkt(i + 4, 80).join(' ')}`).join('');
  const nachbarn = [-50, 50].flatMap((x) => [-50, 50].map((y) => [x, y] as const));
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" fill="none" strokeWidth={2} strokeLinejoin="round" className="w-full overflow-clip">
      {schritt === 'kreis' ? (
        <>
          <circle r="80" className={linie} />
          <circle r="3" className="fill-gold" />
          <path d="M0 0L56.6 -56.6" className={hilfe} strokeDasharray="5 5" />
        </>
      ) : null}
      {schritt === 'teile' ? (
        <>
          <circle r="80" className={hilfe} />
          <path d={achsen} className={linie} />
          {Array.from({ length: 8 }, (_, i) => punkt(i, 80)).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" className="fill-gold" />
          ))}
        </>
      ) : null}
      {schritt === 'quadrate' ? (
        <>
          <circle r="80" className={hilfe} />
          <path d={sternvieleck(8, 2, 80)} className={linie} />
          <path d={stern(8, 80, 80 * INNEN)} className="fill-gold/20" />
        </>
      ) : null}
      {schritt === 'sterne'
        ? nachbarn.map(([x, y]) => (
            <path key={`${x}${y}`} d={stern(8, 50, 50 * INNEN)} transform={`translate(${x} ${y})`} className={linie} />
          ))
        : null}
      {schritt === 'wand' ? (
        <>
          <rect x="-100" y="-100" width="200" height="200" className="fill-kobalt" />
          {nachbarn.map(([x, y]) => (
            <g key={`${x}${y}`} transform={`translate(${x} ${y})`} className="stroke-gruen-950">
              <path d={stern(8, 50, 50 * INNEN)} className="fill-tuerkis-hell" />
              <path d={stern(8, 28, 28 * INNEN, -67.5)} className="fill-gold" />
            </g>
          ))}
        </>
      ) : null}
    </svg>
  );
}

/** „Wie das Muster entsteht“: vom Kreis zur Wand in fünf Zeichnungen, Zirkel und Lineal genügen. */
export async function Entstehung() {
  const t = await getTranslations('werkstatt.entstehung');
  return (
    <section aria-labelledby="werkstatt-entstehung" className="bg-gruen-950 text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-6 px-4 py-abschnitt md:gap-12 md:px-8">
        <Abschnittskopf id="werkstatt-entstehung" titel={t('titel')} text={t('text')} ton="dunkel" />
        <ol
          tabIndex={0}
          aria-labelledby="werkstatt-entstehung"
          className="wischreihe gap-x-5 outline-weiss [--wischbreite:62vw] md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-5"
        >
          {SCHRITTE.map((s, i) => (
            <li key={s} className="flex flex-col items-start gap-5 border-t-2 border-gruen-100/50 pt-5">
              <Zeichnung schritt={s} />
              <div className="flex flex-col gap-2">
                <h3 className="flex items-baseline gap-3 text-24 leading-tight font-bold">
                  <span aria-hidden className="zeit text-36 leading-none text-gruen-100">
                    {i + 1}
                  </span>
                  {t(`${s}.titel`)}
                </h3>
                <p className="text-18 leading-snug text-pretty">{t(`${s}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
