'use client';

import '@/app/gestaltung/zeitzeile.css';
import { useTranslations } from 'next-intl';
import { useId, type ReactNode } from 'react';
import type { Gebet } from '@/lib/gebetszeiten/typen';
import { tagePlus, wochentagVon, type Frage, type Gebetstag, type Lesung, type Wahl } from '@/lib/termine/lesen';
import { tagTeil } from './Takvimblatt';

const plusMinuten = (uhr: string, n: number) => {
  const m = +uhr.slice(0, 2) * 60 + +uhr.slice(3, 5) + n;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** Vorschläge für die Uhrzeit, wenn nur der Tag dasteht: So verabredet man sich in der Gemeinde */
const NACH_GEBET = ['ogle', 'ikindi', 'aksam', 'yatsi'] as const satisfies Gebet[];

function Gruppe({ frage, hinweis, children }: { frage: string; hinweis?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="wz-frage">
      <p id={id} className="font-display text-24 leading-tight font-bold">
        {frage}
      </p>
      <div className="flex flex-wrap gap-2.5">{children}</div>
      {hinweis ? <p className="text-16 text-minze">{hinweis}</p> : null}
    </div>
  );
}

/** Ein Tag zum Antippen, als kleines Kalenderblatt */
function Tagantwort({ datum, waehle, jahr }: { datum: string; waehle: (w: Wahl) => void; jahr: boolean }) {
  return (
    <button
      type="button"
      data-antwort=""
      onClick={() => waehle({ datum })}
      aria-label={tagTeil(datum, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      className="wz-tag kalenderblatt druck bg-weiss text-tinte"
    >
      <span aria-hidden>{tagTeil(datum, { weekday: 'short' }).replace('.', '')}</span>
      <span aria-hidden className="zeit">
        {tagTeil(datum, { day: 'numeric' })}
      </span>
      <span aria-hidden>{jahr ? datum.slice(0, 4) : tagTeil(datum, { month: 'short' }).replace('.', '')}</span>
    </button>
  );
}

function Antwort({ gross, klein, onClick }: { gross: string; klein?: string; onClick: () => void }) {
  return (
    <button type="button" data-antwort="" onClick={onClick} className="wz-antwort druck bg-weiss text-tinte">
      <span className="font-bold">{gross}</span>
      {klein ? <span className="text-16 text-tinte-2">{klein}</span> : null}
    </button>
  );
}

/** Was der Satz offenlässt, als Knöpfe: Unklares wird gefragt, nie geraten */
export function Zeitfragen({
  lesung,
  heute,
  gebete,
  waehle,
}: {
  lesung: Lesung;
  heute: string;
  gebete: readonly Gebetstag[];
  waehle: (w: Wahl) => void;
}) {
  const t = useTranslations('verwaltung.zeitzeile');
  const tg = useTranslations('verwaltung.gebetszeiten.gebet');
  const tag = gebete.find((g) => g.datum === lesung.datum);
  const tageszeit = (uhr: string) =>
    t(`antwort.${uhr < '10:00' ? 'morgen' : uhr < '12:00' ? 'vormittag' : uhr < '18:00' ? 'nachmittag' : 'abend'}`);
  const uhr = (zeit: string) => t('uhr', { zeit });
  // Bis zum nächsten Freitag, Samstag, Sonntag: die Tage, an denen meistens etwas ist
  const naheTage = [0, 1, ...[5, 6, 0].map((w) => (w - wochentagVon(heute) + 7) % 7)].map((n) => tagePlus(heute, n));

  const eine = (f: Frage) => {
    switch (f.art) {
      case 'tag':
        return (
          <Gruppe key={f.art} frage={t(`frage.tag.${f.grund}`)}>
            {f.antworten.map((d) => (
              <Tagantwort key={d} datum={d} waehle={waehle} jahr={f.grund === 'jahr'} />
            ))}
          </Gruppe>
        );
      case 'zeit':
        return (
          <Gruppe key={f.art} frage={t(`frage.zeit.${f.grund}`)}>
            {f.antworten.map((z) => (
              <Antwort key={z} gross={uhr(z)} klein={tageszeit(z)} onClick={() => waehle({ beginn: z })} />
            ))}
          </Gruppe>
        );
      case 'gebet':
        return (
          <Gruppe key={f.art} frage={t('frage.gebet')}>
            {f.antworten.map((g) => (
              <Antwort key={g} gross={tg(g)} klein={tag?.[g]} onClick={() => waehle({ gebet: g })} />
            ))}
          </Gruppe>
        );
      case 'cuma':
        return (
          <Gruppe key={f.art} frage={t('frage.cuma')}>
            {f.antworten.map((n) => (
              <Antwort
                key={n}
                gross={tag ? uhr(plusMinuten(tag.ogle, n)) : t('antwort.minutenNach', { minuten: n })}
                klein={tag ? t('antwort.minutenNach', { minuten: n }) : undefined}
                onClick={() => waehle({ versatz: n })}
              />
            ))}
          </Gruppe>
        );
      case 'vor': {
        const g = lesung.gebet;
        return g ? (
          <Gruppe key={f.art} frage={t('frage.vor', { gebet: tg(g.name) })}>
            {f.antworten.map((n) => (
              <Antwort
                key={n}
                gross={g.uhr ? uhr(plusMinuten(g.uhr, n)) : t('antwort.minutenVor', { minuten: -n })}
                klein={g.uhr ? t('antwort.minutenVor', { minuten: -n }) : undefined}
                onClick={() => waehle({ versatz: n })}
              />
            ))}
          </Gruppe>
        ) : null;
      }
      case 'serie':
        return (
          <Gruppe key={f.art} frage={t('frage.serie')}>
            {f.antworten.map((s) => (
              <Antwort
                key={s}
                gross={t(`antwort.${s}`, { tag: lesung.datum ? tagTeil(lesung.datum, { weekday: 'long' }) : '' })}
                onClick={() => waehle({ serie: s })}
              />
            ))}
          </Gruppe>
        );
    }
  };

  if (lesung.fragen.length) return eine(lesung.fragen[0]!);
  if (lesung.fehlt.includes('tag'))
    return (
      <Gruppe frage={t('frage.fehltTag')}>
        {[...new Set(naheTage)].sort().map((d) => (
          <Tagantwort key={d} datum={d} waehle={waehle} jahr={false} />
        ))}
      </Gruppe>
    );
  if (lesung.fehlt.includes('zeit') && tag)
    return (
      <Gruppe frage={t('frage.fehltZeit')} hinweis={t('fehltZeitHinweis')}>
        {NACH_GEBET.map((g) => (
          <Antwort key={g} gross={t('antwort.nachGebet', { gebet: tg(g) })} klein={uhr(tag[g])} onClick={() => waehle({ gebet: g })} />
        ))}
      </Gruppe>
    );
  return null;
}

/** Der neue Tag passt nicht zur Wiederholung im Formular: verlegen oder nur einmal? Ohne Frage bliebe es beim alten Wochentag. */
export function Bestandsfrage({ tage, datum, waehle }: { tage: string; datum: string; waehle: (w: Wahl) => void }) {
  const t = useTranslations('verwaltung.zeitzeile');
  const tag = tagTeil(datum, { weekday: 'long' });
  return (
    <Gruppe frage={t('frage.bestand', { tage })}>
      <Antwort gross={t('antwort.verlegen', { tag })} onClick={() => waehle({ bestand: 'verlegen' })} />
      <Antwort gross={t('antwort.einmalig', { tag })} onClick={() => waehle({ bestand: 'einmalig' })} />
    </Gruppe>
  );
}

/** „nach Asr“ heißt selten auf die Minute: gleich, zehn oder zwanzig Minuten danach */
export function Versatzwahl({ lesung, waehle }: { lesung: Lesung; waehle: (w: Wahl) => void }) {
  const t = useTranslations('verwaltung.zeitzeile');
  const tg = useTranslations('verwaltung.gebetszeiten.gebet');
  const g = lesung.gebet;
  if (!g || g.genau || g.richtung === 'um' || !g.uhr || lesung.fragen.length) return null;
  const davor = g.richtung === 'vor';
  return (
    <Gruppe frage={t(davor ? 'frage.vor' : 'versatz.titel', { gebet: tg(g.name) })}>
      {(davor ? [-30, -20, -10] : [0, 10, 20]).map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={g.versatz === n}
          onClick={() => waehle({ versatz: n })}
          className="wz-antwort wz-versatz druck bg-weiss text-tinte"
        >
          <span className="font-bold tabular-nums">
            {davor ? t('antwort.minutenVor', { minuten: -n }) : t('versatz.plus', { minuten: n })}
          </span>
          <span className="text-16 text-tinte-2 tabular-nums">{plusMinuten(g.uhr!, n)}</span>
        </button>
      ))}
    </Gruppe>
  );
}
