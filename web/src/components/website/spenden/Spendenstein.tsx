import type { CSSProperties, ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { kachel, stern } from '@/lib/ornament/geometrie';

/** Mitte und Halbmaß des achteckigen Schafts; `K` staucht die Oberseite, weil man von oben in die Mulde sieht */
const X = 200;
const R = 160;
const K = 0.3;
const OBEN = 120;
const UNTEN = 700;
/** Halbe Breite der Vorderseite (regelmäßiges Achteck) */
const V = R * Math.tan(Math.PI / 8);

/** Umriss der sichtbaren drei Seiten zwischen zwei Höhen, `f` = Ausladung (Kopf und Sockel stehen vor) */
function seiten(oben: number, unten: number, f = 1): string[] {
  const [r, v] = [R * f, V * f];
  const [vorn, seite] = [r * K, v * K];
  const flaeche = (x1: number, y1: number, x2: number, y2: number) =>
    `M${X + x1} ${oben + y1}L${X + x2} ${oben + y2}L${X + x2} ${unten + y2}L${X + x1} ${unten + y1}Z`;
  return [flaeche(-r, seite, -v, vorn), flaeche(-v, vorn, v, vorn), flaeche(v, vorn, r, seite)];
}
const deckel = (y: number, f: number) =>
  `M${[
    [-V, -R],
    [V, -R],
    [R, -V],
    [R, V],
    [V, R],
    [-V, R],
    [-R, V],
    [-R, -V],
  ]
    .map(([a, b]) => `${X + a * f} ${y + b * f * K}`)
    .join('L')}Z`;

/**
 * Der Stein: achteckiger Schaft mit eingelegtem Achtsternmuster und einer Mulde in Sternform. Beim Rollen fallen drei
 * Sterne hinein, dann läuft das Gold durch das Muster bis zum Fuß (`haus.css`); ohne Rollsteuerung ist alles schon Gold.
 */
function Stein() {
  const b = 2 * V;
  const k = kachel('acht', b);
  // Die Seitenflächen laufen schräg weg: gestaucht und in die Flucht geschert
  const steigung = ((R - V) * K) / (R - V);
  const lage = [
    `matrix(${(R - V) / b} ${((R - V) / b) * steigung} 0 1 ${X - R} ${V * K})`,
    `translate(${X - V} ${R * K})`,
    `matrix(${(R - V) / b} ${(-(R - V) / b) * steigung} 0 1 ${X + V} ${R * K})`,
  ];
  const muster = (gold: boolean) =>
    lage.map((l, i) => (
      <g key={i} transform={l}>
        <rect y={OBEN + 40} width={b} height={UNTEN - OBEN - 70} fill={`url(#stein-${gold ? 'gold' : 'relief'})`} />
      </g>
    ));
  return (
    <svg aria-hidden="true" viewBox="0 0 400 800" className="stein-bild block h-auto w-full overflow-visible">
      <defs>
        {(['relief', 'gold'] as const).map((art) => (
          <pattern
            key={art}
            id={`stein-${art}`}
            width={b}
            height={k.hoehe}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${b / 2} 40)`}
          >
            {k.flaechen.slice(0, 1).map((d) => (
              <path key={d} d={d} className={art === 'gold' ? 'fill-gold' : 'stein-tief'} />
            ))}
            <path
              d={k.linien}
              fill="none"
              strokeWidth={art === 'gold' ? 5 : 7}
              className={art === 'gold' ? 'stroke-gold-tief' : 'stein-rille'}
            />
          </pattern>
        ))}
        <clipPath id="stein-mulde">
          <path d={stern(8, 118, 86, 0)} transform={`translate(${X} ${OBEN - 44}) scale(1 ${K})`} />
        </clipPath>
      </defs>
      {/* Von unten nach oben gemalt: zwei Sockelstufen, Schaft, Muster, Gold */}
      {[
        [UNTEN + 6, UNTEN + 52, 1.24],
        [UNTEN - 26, UNTEN + 6, 1.11],
      ].map(([o, u, f]) => (
        <g key={o}>
          {seiten(o, u, f).map((d, i) => (
            <path key={d} d={d} data-seite={i} className="stein-seite" />
          ))}
          <path d={deckel(o, f)} className="stein-kante" />
        </g>
      ))}
      {seiten(OBEN, UNTEN - 26).map((d, i) => (
        <path key={d} d={d} data-seite={i} className="stein-seite" />
      ))}
      {muster(false)}
      <g className="stein-gold">{muster(true)}</g>
      {/* Kopf mit Mulde; darin liegt das Gegebene */}
      {seiten(OBEN - 44, OBEN + 4, 1.12).map((d, i) => (
        <path key={d} d={d} data-seite={i} className="stein-seite" />
      ))}
      <path d={deckel(OBEN - 44, 1.12)} className="stein-kante" />
      <g clipPath="url(#stein-mulde)">
        <rect y={0} width={400} height={OBEN} className="fill-gruen-950" />
        <g className="stein-licht">
          <path d={stern(8, 118, 86, 0)} transform={`translate(${X} ${OBEN - 30}) scale(1 ${K})`} className="fill-gold" />
          <path d={stern(8, 70, 50, 0)} transform={`translate(${X} ${OBEN - 32}) scale(1 ${K})`} className="fill-lampe" />
        </g>
      </g>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={stern(8, 17 - i * 3, 12 - i * 2, 0)}
          transform={`translate(${X + [0, -26, 22][i]} ${OBEN - 44})`}
          className="stein-gabe fill-gold"
          style={{ '--i': i } as CSSProperties}
        />
      ))}
    </svg>
  );
}

const ZIELE = ['moschee', 'unterricht', 'jugend', 'nachbarschaft'] as const;

/**
 * Bühne der Spendenseite (ADR 0055) nach dem Sadaka taşı, dem Spendenstein osmanischer Städte: Was man in die Mulde legt,
 * läuft durch den Stein in den Boden und speist wie Wasserrinnen im Hof die vier Aufgaben aus dem Seitenkopf. `children`
 * steht links an der Wand (Weg zur Bankverbindung); ohne sie trägt dort der Satz zum Stein.
 */
export async function Spendenstein({ children }: { children?: ReactNode }) {
  const t = await getTranslations('spenden.stein');
  const satz = (
    <>
      <h2 id="spenden-stein" className="text-display-1 font-bold text-balance">
        {t('titel')}
      </h2>
      <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{t('text')}</p>
    </>
  );
  return (
    <div className="stein overflow-clip text-weiss">
      <div className="bg-tuerkis">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 px-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-8 md:px-8 lg:gap-x-16">
          <div className="flex flex-col items-start justify-center gap-6 py-abschnitt">{children ?? satz}</div>
          {/* Nische im Hof; der Fuß des Steins steht schon auf dem Boden */}
          <div className="stein-nische relative z-10 mx-auto w-full max-w-md self-end md:mt-20 lg:mt-24 wand:max-w-xl">
            <span aria-hidden className="absolute inset-x-0 top-0 bottom-0 bg-tuerkis-hell tor-kiel" />
            <div className="relative mx-auto -mb-16 w-7/12 pt-28 lg:-mb-20 lg:pt-36">
              <Stein />
            </div>
          </div>
        </div>
      </div>
      <section aria-labelledby={children ? 'spenden-stein' : 'spenden-traegt'} className="stein-boden bg-gruen-950">
        <div className="relative mx-auto flex max-w-(--container-inhalt) flex-col gap-14 px-4 pt-32 pb-abschnitt md:px-8 lg:gap-20 lg:pt-28">
          {/* Vom Fuß des Steins hinab zur Rinne */}
          <span aria-hidden className="stein-lauf bg-gold max-lg:hidden" />
          {children ? <div className="flex flex-col gap-6 lg:max-w-7/12">{satz}</div> : null}
          <div className="flex flex-col gap-8">
            <p id="spenden-traegt" className="text-20 font-bold text-gold md:text-24">
              {t('traegt')}
            </p>
            <ul
              aria-labelledby="spenden-traegt"
              className="stein-rinne relative grid gap-y-8 max-lg:pl-10 lg:grid-cols-4 lg:gap-x-8 lg:pt-20"
            >
              {ZIELE.map((z, i) => (
                <li
                  key={z}
                  className="stein-ziel relative font-display text-36 leading-tight font-bold md:text-48 lg:text-30 xl:text-36"
                  style={{ '--i': i } as CSSProperties}
                >
                  {t(`ziele.${z}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
