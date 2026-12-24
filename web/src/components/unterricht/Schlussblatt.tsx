import '@/app/gestaltung/stundenschluss.css';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import { waehle } from '@/lib/i18n/inhalt';
import { datumText, localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { tagPlus } from '@/lib/lernen/termine';
import type { Stundenstand, TerminZeile } from '@/server/queries/mein-bereich/unterricht';
import { Stundenschluss, type Schlusszeile } from './Stundenschluss';

/** „Samstag“, solange klar ist, welcher gemeint ist; nach einer langen Pause „10. Januar“ */
function kurzerTag(datum: string, heute: string, sprache: string) {
  const teile: Intl.DateTimeFormatOptions = datum <= tagPlus(heute, 7) ? { weekday: 'long' } : { day: 'numeric', month: 'long' };
  return new Intl.DateTimeFormat(localeFuer(sprache), { ...teile, timeZone: 'UTC' }).format(new Date(`${datum}T12:00:00Z`));
}

/** Texte, Wege und Stand für den Abschluss einer Stunde; was sich bewegt und was das Gerät weiß, steht in `Stundenschluss`. */
export async function Schlussblatt({
  gruppe,
  stunde,
  stand,
  mitAufgaben,
  naechste,
  aufgabeBis,
  heute,
  sprache,
  tagNennen,
  nonce,
}: {
  gruppe: string;
  stunde: TerminZeile;
  stand: Stundenstand;
  /** Schalter `lernapp_gruppen`: Ohne ihn lässt sich keine Aufgabe geben, also fragt auch niemand danach */
  mitAufgaben: boolean;
  /** Was hinter dem Tor steht */
  naechste?: TerminZeile;
  aufgabeBis?: string;
  heute: string;
  sprache: 'de' | 'tr' | 'en';
  /** Die Stunde ist nicht die des Blatts */
  tagNennen: boolean;
  nonce?: string;
}) {
  const t = await getTranslations('unterricht');
  const ts = (s: string, w?: Record<string, string | number>) => t(`gruppe.schluss.${s}`, w);
  const wann = { wann: stunde.datum === heute ? 'heute' : 'sonst' };
  const weg = (ziel: Ziel, titel: string, zahl?: string) => (
    <Link href={ziel} prefetch={false} className="schluss-weg text-tinte no-underline hover:text-tinte">
      <span className="text-18 leading-tight font-bold underline decoration-minze decoration-2 underline-offset-6">{titel}</span>
      {zahl ? <span className="text-18 leading-tight font-bold tabular-nums">{zahl}</span> : null}
    </Link>
  );
  const params = { gruppe };
  const zeilen: Schlusszeile[] = [
    {
      punkt: 'anwesenheit',
      da: stand.gesamt > 0 && stand.erfasst >= stand.gesamt,
      weg: weg(
        { pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]', params: { gruppe, termin: stunde.id } },
        t('gruppe.anwesenheit'),
        ts('anzahl', { erfasst: stand.erfasst, gesamt: stand.gesamt }),
      ),
    },
    {
      punkt: 'fortschritt',
      da: stand.fortschritt,
      weg: weg({ pathname: '/mein-bereich/unterricht/[gruppe]/fortschritt', params, query: { von: 'abschluss' } }, t('gruppe.fortschritt')),
      ohne: { wort: ts('nichts', wann), ganz: ts('nichtsAria', wann) },
    },
    ...(mitAufgaben
      ? [
          {
            punkt: 'aufgabe',
            da: stand.aufgabe,
            weg: weg(
              { pathname: '/mein-bereich/unterricht/[gruppe]/lern-app', params, query: { von: 'abschluss' }, hash: 'zuweisen' },
              aufgabeBis ? ts('aufgabeFuer', { tag: kurzerTag(aufgabeBis, heute, sprache) }) : ts('aufgabe'),
            ),
            ohne: { wort: ts('keine', wann), ganz: ts('keineAria', wann) },
          } satisfies Schlusszeile,
        ]
      : []),
  ];
  return (
    <Stundenschluss
      nonce={nonce}
      termin={stunde.id}
      vorbei={stunde.datum < heute}
      tag={tagNennen ? datumText(stunde.datum, sprache, 'tag') : undefined}
      zeilen={zeilen}
      titel={ts('titel')}
      fertig={ts('fertig')}
      zustand={{ da: ts('da'), offen: ts('offen') }}
      holz={<Gitter art="acht" groesse={72} winkel={67.5} strich={1.75} className="size-full" />}
      dahinter={
        naechste ? (
          <>
            <p className="text-16">{t('heute.naechster')}</p>
            <p className="font-display text-20 leading-tight font-bold text-balance">
              {/* Tag und Monat bleiben zusammen, umgebrochen wird nach dem Wochentag */}
              {datumText(naechste.datum, sprache, 'tag').replace(/(\d+\.?) /, '$1\u00a0')}
            </p>
            <p className="zeit text-30 leading-tight">{zeitspanne(naechste.beginn, naechste.ende)}</p>
            {naechste.stufen.map((s) => {
              const titel = waehle(s.titel, sprache);
              return (
                <p key={s.id} lang={titel.rueckfall ? 'de' : undefined} className="text-16 leading-snug text-balance">
                  {titel.text}
                </p>
              );
            })}
          </>
        ) : (
          <p className="text-16 leading-snug font-bold text-balance">{t('gruppe.termineLeer')}</p>
        )
      }
    />
  );
}
