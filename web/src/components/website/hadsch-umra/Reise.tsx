import '@/app/gestaltung/umra.css';
import { ArrowDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { stern } from '@/lib/ornament/stern';
import type { Locale } from '@/i18n/routing';
import { flughaefen, kommendeAbfluege } from '@/lib/hadsch-umra/auswahl';
import { cn } from '@/lib/utils';
import type { HadschUmraInhalt } from '@/lib/validierung/seiteninhalte/hadsch-umra';
import { KARTE, lage, luftlinie, type Ort } from './route';
import seekarte from './seekarte.svg';

const STATIONEN = ['wetzlar', 'frankfurt', 'medina', 'mekka'] as const;
/** Beschriftung je Ort: rechts vom Stern, Dschidda links (Mekka liegt dicht daneben) */
const SCHILDER: Record<Ort, { dx: number; dy: number; links?: true }> = {
  wetzlar: { dx: 17, dy: -4 },
  frankfurt: { dx: 17, dy: 14 },
  medina: { dx: 17, dy: 4 },
  dschidda: { dx: -13, dy: 5, links: true },
  mekka: { dx: 17, dy: 7 },
};
const strecke = (...orte: Ort[]) =>
  orte
    .map(lage)
    .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join('');

/**
 * Die Reise von Wetzlar nach Mekka (ADR 0055): eine Seekarte im Stil der Portolane von Piri Reis (1513) mit Windrosen und
 * Kurslinien; beim Rollen zieht die Karte unter einem festen Punkt hindurch, Station für Station. Nur Wege, Orte und Zahlen –
 * heilige Stätten sind nicht dargestellt. Kilometer sind gerechnete Luftlinien, Flughäfen stammen aus den kommenden Abflügen
 * der Seite. Ohne Rollsteuerung oder mit reduzierter Bewegung: die ganze Karte, darunter die Stationen (`umra.css`).
 */
export async function Reise({
  abfluege,
  heute,
  sprache,
  ziele,
}: {
  abfluege: HadschUmraInhalt['abfluege'];
  heute: string;
  sprache: Locale;
  /** Sprungziele der Stationen auf der Seite, mit Titel des Abschnitts */
  ziele: Partial<Record<(typeof STATIONEN)[number], { id: string; titel: string }>>;
}) {
  const [t, ta] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'hadschUmra.weg' }),
    getTranslations({ locale: sprache, namespace: 'hadschUmra.abfluege' }),
  ]);
  const kommend = kommendeAbfluege(abfluege.eintraege, heute);
  const liste = (codes: string[]) =>
    new Intl.ListFormat(sprache, { type: 'disjunction' }).format(
      [...new Set(codes)].map((c) => (ta.has(`flughaefen.${c}`) ? ta(`flughaefen.${c}`) : c)),
    );
  const ab = kommend.flatMap((a) => flughaefen(a.abflughafen));
  const an = kommend.flatMap((a) => flughaefen(a.zielflughafen));
  const text: Record<(typeof STATIONEN)[number], string | null> = {
    wetzlar: t('wetzlar'),
    frankfurt: ab.length ? t('abflug', { orte: liste(ab) }) : t('frankfurt'),
    medina: an.length ? t('landung', { orte: liste(an) }) : t('medina'),
    mekka: t('mekka'),
  };
  const zahl = new Intl.NumberFormat(sprache);
  const wege = Object.fromEntries(
    STATIONEN.flatMap((ort, i) => {
      const p = lage(ort);
      return [
        [`--x${i}`, (p.x / KARTE.breite).toFixed(4)],
        [`--y${i}`, (p.y / KARTE.hoehe).toFixed(4)],
      ];
    }),
  ) as CSSProperties;
  return (
    <section aria-labelledby="hu-weg" className="reise relative bg-zypresse text-weiss" style={wege}>
      <div aria-hidden className="reise-buehne overflow-clip">
        <div className="reise-karte bg-size-[100%_100%]" style={{ backgroundImage: `url(${seekarte.src})` }}>
          <svg viewBox={`0 0 ${KARTE.breite} ${KARTE.hoehe}`} className="size-full overflow-visible">
            <g
              className="reise-meer fill-weiss stroke-zypresse font-feder italic"
              textAnchor="middle"
              strokeWidth={6}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              <text x="880" y="792">
                {t('meere.mittelmeer')}
              </text>
              <text x="1062" y="566">
                {t('meere.schwarzes')}
              </text>
              <text transform="translate(1166 1112) rotate(60)">{t('meere.rotes')}</text>
            </g>
            {/* Zweiter Weg über Dschidda, dann die gefahrene Strecke in drei Teilen */}
            <path
              d={strecke('frankfurt', 'dschidda', 'mekka')}
              fill="none"
              strokeWidth="2"
              strokeDasharray="7 6"
              className="stroke-koralle"
            />
            {(['stroke-gruen-950', 'stroke-gold'] as const).map((farbe, k) => (
              <g key={farbe} fill="none" strokeWidth={k ? 3.5 : 8} strokeLinecap="round" className={farbe}>
                <path d={strecke('wetzlar', 'frankfurt')} pathLength={1} className="reise-strecke" data-teil="1" />
                <path d={strecke('frankfurt', 'medina')} pathLength={1} className="reise-strecke" data-teil="2" />
                <path d={strecke('medina', 'mekka')} pathLength={1} className="reise-strecke" data-teil="3" />
              </g>
            ))}
            {(Object.keys(SCHILDER) as Ort[]).map((ort) => {
              const p = lage(ort);
              const s = SCHILDER[ort];
              return (
                <g key={ort} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
                  <g className="reise-ort">
                    <path d={stern(8, 9, 6.2, 0)} className="fill-gruen-950" />
                    <path d={stern(8, 6, 4.1, 0)} className={ort === 'dschidda' ? 'fill-papier' : 'fill-gold'} />
                    <text
                      x={s.dx}
                      y={s.dy}
                      textAnchor={s.links ? 'end' : 'start'}
                      paintOrder="stroke"
                      strokeWidth="4"
                      strokeLinejoin="round"
                      className="fill-gruen-950 stroke-lampe font-display font-bold"
                    >
                      {t(`orte.${ort}`)}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
        <span className="reise-hier absolute size-12 -translate-1/2 rounded-pill border-4 border-koralle md:size-16" />
      </div>
      <div className="reise-text relative mx-auto max-w-(--container-inhalt) px-4 md:px-8">
        <ol className="reise-stationen">
          {STATIONEN.map((ort, i) => {
            const km = luftlinie('wetzlar', ort);
            const ziel = ziele[ort];
            return (
              <li key={ort} className="reise-station">
                <div className="flex w-full flex-col gap-3 border-2 border-gold bg-gruen-950 p-5 outline-8 outline-gruen-950 md:gap-5 md:p-8">
                  {i === 0 ? (
                    <h2
                      id="hu-weg"
                      className="border-b-2 border-gold pb-3 text-24 leading-tight font-bold text-balance text-gold md:pb-5 md:text-30"
                    >
                      {t('titel')}
                    </h2>
                  ) : null}
                  <h3 className={cn('text-36 leading-none font-bold md:text-display-1', i === 3 && 'text-gold')}>{t(`orte.${ort}`)}</h3>
                  {km ? (
                    <p className="flex flex-wrap items-baseline gap-x-3">
                      <span className="zeit text-48 leading-none font-bold md:text-anzeige-96">{zahl.format(km)}</span>
                      <span className="text-18 leading-snug font-bold">{t('luftlinie')}</span>
                    </p>
                  ) : null}
                  <p className="text-18 leading-normal text-pretty md:text-20">{text[ort]}</p>
                  {ziel ? (
                    <a
                      href={`#${ziel.id}`}
                      className="inline-flex min-h-12 items-center gap-2 self-start text-18 leading-tight font-bold text-weiss underline decoration-2 underline-offset-6 outline-weiss hover:text-weiss hover:decoration-4"
                    >
                      {ziel.titel}
                      <ArrowDown aria-hidden className="size-5 shrink-0" />
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
