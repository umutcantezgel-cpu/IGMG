import '@/app/gestaltung/dienstwand.css';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Geraetevorrat } from '@/components/ehrenamt/Geraetevorrat';
import { FachOeffner } from '@/components/mein-bereich/FachOeffner';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { gruppiere, wocheAb, wochenanfang } from '@/lib/ehrenamt/wochen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { zeitspanne } from '@/lib/i18n/format';
import { datumText, localeFuer } from '@/lib/lernen/ansicht';
import { tagPlus } from '@/lib/lernen/termine';
import type { WandDienst } from '@/server/queries/mein-bereich/ehrenamt';
import { Dienstplatz, type Platzworte } from './Dienstplatz';

const EIN_TAG = 86_400_000;
/** So viele Wochen hängen offen; die späteren klappt man auf, sonst wäre die Wand am Telefon sieben Schirme lang */
const OFFENE_WOCHEN = 2;

/**
 * Die Dienstwand in „Mein Bereich“: eine Lochwand mit durchgehenden Leisten, daran hängt je Platz ein Gerät. Wochen sind Schilder,
 * jeder Dienst hat sein Stück Leiste mit Tag, Titel und einem Knopf. Was zu tun ist, steht beim ersten Dienst einer Reihe und überall,
 * wo jemand zugesagt hat; sonst stünde dasselbe fünfmal da.
 */
export async function Dienstwand({ dienste, jetzt, sprache }: { dienste: readonly WandDienst[]; jetzt: Date; sprache: Locale }) {
  const t = await getTranslations('ehrenamt');
  if (!dienste.length)
    return (
      <section className="dienst-wand dienst-lochwand">
        <div aria-hidden className="dienst-leiste">
          <div className="dienst-reihe">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="dienst-platz" />
            ))}
          </div>
        </div>
        <p className="mt-4 max-w-text pb-12 text-24 leading-snug font-bold text-balance md:text-30">{t('leer')}</p>
      </section>
    );

  const gebiet = localeFuer(sprache);
  const heute = berlinerDatum(jetzt);
  const gross = (s: string) => s.charAt(0).toLocaleUpperCase(gebiet) + s.slice(1);
  const relativ = new Intl.RelativeTimeFormat(gebiet, { numeric: 'auto' });
  const spanne = new Intl.DateTimeFormat(gebiet, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const mittag = (d: string) => new Date(`${d}T12:00:00Z`);
  const woche = (montag: string) => {
    const n = Math.max(0, wocheAb(heute, montag));
    return n < 2 ? gross(relativ.format(n, 'week')) : spanne.formatRange(mittag(montag), mittag(tagPlus(montag, 6)));
  };
  /** „Morgen, 25. Dezember“ statt des Wochentags, wenn es so nah ist */
  const tag = (d: string) => {
    const nah = [heute, tagPlus(heute, 1)].indexOf(d);
    return nah < 0 ? datumText(d, sprache, 'tag') : `${gross(relativ.format(nah, 'day'))}, ${spanne.format(mittag(d))}`;
  };
  const worte: Platzworte = {
    zusagen: t('zusagen'),
    absagen: t('absagen'),
    voll: t('voll'),
    dabei: t('dabei'),
    sie: t('sie'),
    zurueck: t('zurueck'),
    faelltAus: t('faelltAus'),
    geradeVoll: t('geradeVoll'),
    vorbei: t('vorbei'),
    grenze: t('grenze'),
    kurzVorher: t('kurzVorher'),
    fehler: t('fehler'),
  };
  const kontakt = pfadFuer('/kontakt', sprache);
  const erste = new Set([...Map.groupBy(dienste, (d) => d.serie ?? d.id).values()].map(([d]) => d!.id));

  const stueck = (d: WandDienst) => {
    // Fehlt die Übersetzung, steht der deutsche Text da und ist als deutsch ausgezeichnet
    const titel = textMitSprache(d.titel, sprache);
    const am = tag(berlinerDatum(d.beginn));
    const zeit = zeitspanne(d.beginn, d.ende, sprache);
    const zuTun = d.beschreibung && (d.dabei || erste.has(d.id)) && !d.faelltAus ? textMitSprache(d.beschreibung, sprache) : null;
    const termin = d.termin ? textMitSprache(d.termin.titel, sprache) : null;
    return (
      <li key={d.id} id={`dienst-${d.id}`} className="dienst-stueck">
        <div className="flex flex-col">
          <p className="text-18 leading-snug">{am}</p>
          <h3 lang={titel.lang} className="text-24 leading-tight font-bold text-balance hyphens-auto md:text-30">
            {titel.text}
          </h3>
          <p className="text-20 leading-snug font-bold tabular-nums">{d.faelltAus ? <s>{zeit}</s> : zeit}</p>
          {zuTun?.text ? (
            <p lang={zuTun.lang} className="mt-1.5 max-w-text text-18 leading-snug text-pretty">
              {zuTun.text}
            </p>
          ) : null}
          {d.termin && termin ? (
            <Link
              href={{ pathname: '/veranstaltungen/[slug]', params: { slug: d.termin.slug } }}
              prefetch={false}
              className="inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-gruen-950 underline decoration-2 underline-offset-6 hover:text-gruen-950 hover:decoration-4"
            >
              <span lang={termin.lang}>{termin.text}</span>
              <ArrowRight aria-hidden className="size-5 shrink-0" />
            </Link>
          ) : null}
        </div>
        <Dienstplatz
          dienstId={d.id}
          symbol={d.symbol}
          plaetze={d.plaetze}
          andere={d.andere}
          dabei={d.dabei}
          lage={d.faelltAus ? 'faelltAus' : d.beginn <= jetzt ? 'laeuft' : 'offen'}
          bald={d.beginn.getTime() - jetzt.getTime() < EIN_TAG}
          frei={t('frei', { n: d.plaetze - d.andere })}
          wozu={`${titel.text}, ${am}`}
          kontakt={kontakt}
          worte={worte}
        />
      </li>
    );
  };
  const wochen = gruppiere(dienste, (d) => {
    const montag = wochenanfang(berlinerDatum(d.beginn));
    return montag < wochenanfang(heute) ? wochenanfang(heute) : montag;
  });

  return (
    <section className="dienst-wand dienst-lochwand">
      <Geraetevorrat symbole={dienste.map((d) => d.symbol)} />
      {/* „Was ansteht“ führt auch zu Diensten in einer zugeklappten Woche */}
      <FachOeffner />
      <p className="text-20 leading-snug font-bold md:text-24">{t('einleitung')}</p>
      {wochen.map(([montag, liste], i) => {
        const schild = (
          <h2 id={`woche-${montag}`} className="dienst-schild">
            {woche(montag)}
          </h2>
        );
        const regal = <ul className="dienst-regal">{liste.map(stueck)}</ul>;
        if (i < OFFENE_WOCHEN)
          return (
            <section key={montag} aria-labelledby={`woche-${montag}`} className="dienst-woche">
              {schild}
              {regal}
            </section>
          );
        const statt = liste.filter((d) => !d.faelltAus);
        const frei = statt.reduce((n, d) => n + (d.dabei ? 0 : d.plaetze - d.andere), 0);
        return (
          <details key={montag} className="dienst-woche">
            <summary className="flex min-h-14 cursor-pointer items-center gap-3 md:gap-4">
              {schild}
              <span className="text-18 leading-tight font-bold print:hidden">
                {statt.some((d) => d.dabei) ? t('dabei') : frei ? t('frei', { n: frei }) : t(statt.length ? 'voll' : 'faelltAus')}
              </span>
              <ChevronDown aria-hidden className="dienst-pfeil ms-auto size-6 shrink-0 print:hidden" />
            </summary>
            {regal}
          </details>
        );
      })}
    </section>
  );
}
