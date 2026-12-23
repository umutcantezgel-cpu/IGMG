import { ArrowLeft, ArrowRight, BookOpen, Volume2 } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import type { Ziel } from '@/components/website/navigation';
import { BuchstabenStern, SternInhalt } from '@/components/website/elifbe/Buchstabenraster';
import { Buehne } from '@/components/website/elifbe/Buehne';
import { Schreibweg } from '@/components/website/elifbe/Schreibweg';
import { SchreibwegSteuerung } from '@/components/website/elifbe/SchreibwegSteuerung';
import { morphStil } from '@/components/website/morph';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { BUCHSTABEN, type Buchstabe, buchstabeFuer, FORM_ARTEN, type FormArt, HARAKAT, hex, TATWEEL, zeichen } from '@/lib/elifbe/alphabet';
import { erlaubt, silbe } from '@/lib/elifbe/silben';
import { ladeBeispielwoerter, ladeElifbeAudio } from '@/server/queries/elifbe';

/**
 * Buchstabenseite: Der Buchstabe ist das Bild – riesiger Schreibweg auf Türkis (B-17, Morph-Ziel der Buchstabenkarte), Steckbrief, vier Formen, Lesezeichen,
 * leicht verwechselbare Buchstaben, Beispielwörter aus dem Koran (nur Verweise auf `quran_wort`, ohne Bedeutung) und
 * Blättern. Fachbegriffe und Platzhalter bis zur Prüfung durch die Hoca (MN-07).
 * Sichtabnahme E-1…E-3: die vier Formen groß mit Tatweel (U+0640) als heller Anschlusslinie, das Verwechslungsraster
 * ohne Lücke (so viele Spalten wie Karten, auf dem Telefon zentrierte Dreierreihen) und „Nächster Buchstabe“ mit dem
 * Pfeil immer rechts.
 */

/** Anschlusslinie (Tatweel, aus dem Codepunkt) in hellem Grau: zeigt, wo der Buchstabe an seine Nachbarn anschließt. */
const ANSCHLUSS = String.fromCodePoint(TATWEEL);

/** Form mit sichtbarem Anschluss: rechts (im Text davor) bei Mitte/Ende, links (danach) bei Anfang/Mitte. */
function formMitAnschluss(b: Buchstabe, f: FormArt): ReactNode {
  const rechts = b.verbindetRechts && (f === 'mitte' || f === 'ende');
  const links = b.verbindetLinks && (f === 'anfang' || f === 'mitte');
  const linie = <span className="text-rand">{ANSCHLUSS}</span>;
  return (
    <>
      {rechts ? linie : null}
      {zeichen(b)}
      {links ? linie : null}
    </>
  );
}
/**
 * Verwechslungsraster bis md: drei Karten je Reihe (sechs Spalten, je Karte zwei); eine unvollständige letzte Reihe steht
 * mittig – bei zwei Karten ab Spalte 2, bei einer ab Spalte 3. Ab md so viele Spalten wie Karten (E-2).
 */
function rasterzelle(i: number, anzahl: number): string {
  const start =
    anzahl % 3 === 2 && i === anzahl - 2 ? 'max-md:col-start-2' : anzahl % 3 === 1 && i === anzahl - 1 ? 'max-md:col-start-3' : '';
  return `col-span-2 md:col-span-1 ${start}`;
}

/** Vier Formen am Telefon: Name und Zeichen stehen je Feld übereinander, zwei Felder je Reihe. */
const ZELLE = [
  { kopf: 'max-md:order-1', zeichen: 'max-md:order-3' },
  { kopf: 'max-md:order-2', zeichen: 'max-md:order-4' },
  { kopf: 'max-md:order-5', zeichen: 'max-md:order-7' },
  { kopf: 'max-md:order-6', zeichen: 'max-md:order-8' },
] as const;

const INNEN = 'mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 md:px-8';

const BLAETTERN =
  'flex min-h-24 druck items-center gap-5 px-2 text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-tuerkis hover:text-weiss md:px-6';

export async function BuchstabenAnsicht({ b }: { b: Buchstabe }) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('elifbe');
  const [woerter, audio] = await Promise.all([ladeBeispielwoerter(b.codepunkt), ladeElifbeAudio()]);
  const aufnahme = audio[`buchstabe:${hex(b.codepunkt)}`];
  const name = b.elifbe;
  const nameLang = sprache === 'tr' ? undefined : 'tr';
  const arabischerName = b.name[sprache] !== b.elifbe ? b.name[sprache] : null;
  const sprachZiel: Ziel = { pathname: '/elifbe/buchstaben/[buchstabe]', params: { buchstabe: b.slug } };
  const vorher = BUCHSTABEN[b.nr - 2];
  const naechster = BUCHSTABEN[b.nr];
  const harakat = HARAKAT.filter((h) => erlaubt(b, h.schluessel)).map((h) => ({ h, s: silbe(b, h.schluessel) }));
  const aehnlich = b.aehnlich.map(buchstabeFuer).filter((x): x is Buchstabe => Boolean(x));
  const punkte =
    b.punkte.anzahl === 0 ? t('punkte.keine') : t(`punkte.${b.punkte.lage as 'oben' | 'unten' | 'innen'}`, { anzahl: b.punkte.anzahl });
  const verbindung = !b.verbindetRechts
    ? t('buchstabe.verbindetGar', { name })
    : b.verbindetLinks
      ? t('buchstabe.verbindetJa', { name })
      : t('buchstabe.verbindetNein', { name });

  return (
    <Seitenrahmen
      bereich="bildung"
      seite="elifbe"
      sprachZiel={sprachZiel}
      pfad={[
        { label: t('pfadLernen'), ziel: '/lernen' },
        { label: t('titel'), ziel: '/elifbe' },
        { label: t('pfadBuchstaben'), ziel: '/elifbe/buchstaben' },
        { label: name },
      ]}
    >
      <Buehne
        kennung={t('buchstabe.kennung', { nr: b.nr })}
        titel={name}
        titelLang={nameLang}
        text={arabischerName ? t('buchstabe.auchGenannt', { name: arabischerName }) : t('buchstabe.untertitel', { name })}
        gross
        bild={
          <div className="mx-auto w-full max-w-120 lg:max-w-none" style={morphStil(`b-${b.slug}-glyphe`)}>
            <Schreibweg
              buchstabe={b}
              id="schreibweg"
              bild={t('buchstabe.schreibwegBild', { name })}
              ton="dunkel"
              eng
              className="h-auto w-full"
            />
          </div>
        }
        unten={
          <section aria-labelledby="schreibweg-titel" className="flex flex-col gap-4">
            <div className="flex max-w-text flex-col gap-1">
              <h2 id="schreibweg-titel" className="text-24">
                {t('buchstabe.schreibwegTitel', { name })}
              </h2>
              <p className="text-18 text-pretty">{t('buchstabe.schreibwegText')}</p>
            </div>
            <SchreibwegSteuerung ziel="schreibweg" texte={{ nochmal: t('buchstabe.nochmal'), pfeile: t('buchstabe.pfeile') }} />
            <p className="text-16">{t('buchstabe.vorschlag')}</p>
          </section>
        }
      />

      {/* Steckbrief: vier Angaben auf einer Zeile */}
      <section aria-labelledby="steckbrief-titel" className={`${INNEN} pt-abschnitt-klein pb-abschnitt-klein`}>
        <h2 id="steckbrief-titel" className="text-display-2">
          {t('buchstabe.steckbrief')}
        </h2>
        <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <Angabe titel={t('buchstabe.punkte')}>{punkte}</Angabe>
          <Angabe titel={t('buchstabe.verbindung')}>{verbindung}</Angabe>
          <Angabe titel={t('buchstabe.mahrec')}>{t(`mahrec.${b.mahrec}`)}</Angabe>
          <Angabe titel={t('buchstabe.audio')}>
            {aufnahme ? (
              <span className="flex flex-col gap-2">
                <audio controls preload="none" src={aufnahme.url} className="w-full" />
                <span className="font-text text-16 font-normal text-tinte-2">
                  {t('buchstabe.audioSprecher', { name: aufnahme.sprecher })}
                </span>
              </span>
            ) : (
              <span className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-3">
                  <Volume2 aria-hidden className="size-6 shrink-0" />
                  {t('buchstabe.audioFolgt')}
                </span>
                <span className="font-text text-16 font-normal text-tinte-2">{t('buchstabe.audioText')}</span>
              </span>
            )}
          </Angabe>
        </dl>
      </section>

      {/*
        Vier Formen: so groß wie möglich, der Anschluss als helle Linie. Am Telefon zwei mal zwei Felder; die Rollen stehen
        ausdrücklich da, weil `display` sonst die Tabelle für Vorlesehilfen auflöst.
      */}
      <section aria-labelledby="formen-titel" className="bg-gruen-100">
        <div className={`${INNEN} py-abschnitt`}>
          <Einleitung id="formen-titel" titel={t('buchstabe.formenTitel')}>
            {!b.verbindetRechts
              ? t('buchstabe.formenGar')
              : b.verbindetLinks
                ? t('buchstabe.formenText')
                : t('buchstabe.formenNicht', { name })}
          </Einleitung>
          <div className="@container">
            <table role="table" className="w-full table-fixed border-collapse max-md:grid max-md:grid-cols-2 max-md:gap-x-4">
              <caption className="sr-only">{t('buchstabe.formenTabelle', { name })}</caption>
              <thead className="max-md:contents">
                <tr role="row" className="max-md:contents">
                  {FORM_ARTEN.map((f, i) => (
                    <th
                      key={f}
                      role="columnheader"
                      scope="col"
                      className={`border-t-2 border-tinte px-1 pt-3 text-center align-top text-18 leading-tight font-bold md:pt-4 md:text-20 ${ZELLE[i]?.kopf}`}
                    >
                      {t(`formen.${f}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="max-md:contents">
                <tr role="row" className="max-md:contents">
                  {FORM_ARTEN.map((f, i) => (
                    <td
                      key={f}
                      role="cell"
                      lang="ar"
                      dir="rtl"
                      className={`px-0.5 pb-8 text-center text-[length:31cqw] leading-[1.45] text-gruen-950 md:pb-0 md:text-[length:15cqw] md:leading-[1.5] ${ZELLE[i]?.zeichen}`}
                    >
                      {formMitAnschluss(b, f)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Mit Lesezeichen: eine Reihe Silben, ohne Kästen */}
      <section aria-labelledby="harakat-titel" className={`${INNEN} py-abschnitt`}>
        <Einleitung id="harakat-titel" titel={t('buchstabe.harakatTitel')}>
          {t('buchstabe.harakatText')}
        </Einleitung>
        <ul
          style={{ '--spalten': `repeat(${harakat.length}, minmax(0, 1fr))` } as CSSProperties}
          className="grid grid-cols-4 border-t-2 border-tinte lg:grid-cols-(--spalten)"
        >
          {harakat.map(({ h, s }) => (
            <li key={h.schluessel} className="flex flex-col items-center gap-1 px-1 pt-2 pb-4 text-center">
              <span lang="ar" dir="rtl" className="pb-5 buchstabe-form text-gruen-950 md:pb-9 md:buchstabe-gross md:leading-loose">
                {s.text}
              </span>
              <span className="font-display text-24 font-bold">{s.umschrift[sprache]}</span>
              <span className="text-16 text-tinte-2">{h.name[sprache]}</span>
            </li>
          ))}
        </ul>
        <p className="max-w-einleitung text-16 text-tinte-2">{t('buchstabe.umschriftHinweis')}</p>
      </section>

      {/* Leicht zu verwechseln: dieselben Sterne wie in der Buchstabenwand, dieser Buchstabe in Gold */}
      {aehnlich.length ? (
        <section aria-labelledby="aehnlich-titel" className="bg-kobalt text-weiss">
          <div className={`${INNEN} py-abschnitt`}>
            <Einleitung id="aehnlich-titel" titel={t('buchstabe.aehnlichTitel')} ton="dunkel">
              {t('buchstabe.aehnlichText')}
            </Einleitung>
            {/* Telefon: Dreierreihen, die letzte mittig; ab md so viele Spalten wie Buchstaben – keine leere Zelle (E-2) */}
            <ul
              dir="rtl"
              style={
                {
                  '--spalten': `repeat(${aehnlich.length + 1}, minmax(0, 1fr))`,
                  '--breite': `calc(${aehnlich.length + 1} * var(--stern))`,
                } as CSSProperties
              }
              className="grid grid-cols-6 font-text leading-normal [--stern:15rem] max-md:-mx-3 md:max-w-(--breite) md:grid-cols-(--spalten) wand:[--stern:24rem]"
            >
              <li dir="ltr" aria-hidden className={rasterzelle(0, aehnlich.length + 1)}>
                <span className="@container grid aspect-square place-items-center bg-gold text-tinte sternform">
                  <SternInhalt b={b} sprache={sprache} />
                </span>
              </li>
              {aehnlich.map((x, i) => (
                <li key={x.slug} dir="ltr" className={rasterzelle(i + 1, aehnlich.length + 1)}>
                  <BuchstabenStern b={x} sprache={sprache} label={t('raster.karte', { name: x.elifbe, nr: x.nr })} glasur="bg-papier" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Im Koran entdecken: nur Verweise auf quran_wort */}
      <section aria-labelledby="beispiele-titel" className={`${INNEN} py-abschnitt`}>
        <Einleitung id="beispiele-titel" titel={t('buchstabe.beispieleTitel')}>
          {woerter.length ? t('buchstabe.beispieleText', { name }) : t('buchstabe.beispieleKeine', { name })}
        </Einleitung>
        {woerter.length ? (
          <>
            <ul className="grid gap-x-8 md:grid-cols-3">
              {woerter.map((w) => (
                <li
                  key={`${w.sure}-${w.vers}-${w.pos}`}
                  className="flex flex-col items-center gap-1 border-t-2 border-tinte pt-2 pb-8 text-center"
                >
                  <span lang="ar" dir="rtl" className="font-quran buchstabe-riesig text-gruen-950">
                    {w.textAr}
                  </span>
                  <span className="text-16 text-tinte-2">{t('buchstabe.wort', { pos: w.pos })}</span>
                  <Link
                    href={{ pathname: '/quran/[sure]', params: { sure: String(w.sure) }, hash: `v-${w.vers}` }}
                    aria-label={t('buchstabe.fundstelleLink', { sure: w.sure, vers: w.vers })}
                    className="inline-flex min-h-12 items-center gap-2 text-18 font-bold"
                  >
                    <BookOpen aria-hidden className="size-5" />
                    {t('buchstabe.fundstelle', { sure: w.sure, vers: w.vers })}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-16 text-tinte-2">{t('buchstabe.beispieleQuelle')}</p>
          </>
        ) : null}
      </section>

      {/* Blättern: der vorige und der nächste Buchstabe, groß genug zum Erkennen */}
      <nav aria-label={t('pfadBuchstaben')} className={`${INNEN} pb-abschnitt`}>
        <div className={`grid border-y-2 border-tinte ${vorher && naechster ? 'sm:grid-cols-2' : ''}`}>
          {vorher ? (
            <Link
              href={{ pathname: '/elifbe/buchstaben/[buchstabe]', params: { buchstabe: vorher.slug } }}
              className={`${BLAETTERN} ${naechster ? 'max-sm:border-b max-sm:border-linie' : ''}`}
            >
              <ArrowLeft aria-hidden className="size-7 shrink-0" />
              <span className="flex flex-col gap-1">
                <span className="text-16">{t('buchstabe.zurueck')}</span>
                <span lang={nameLang} className="font-display text-30 leading-none font-bold md:text-48 md:leading-none">
                  {vorher.elifbe}
                </span>
              </span>
              {/* ml statt ms: das Zeichen hat dir="rtl", „start“ wäre dort rechts */}
              <span lang="ar" dir="rtl" aria-hidden className="ml-auto buchstabe-gross">
                {zeichen(vorher)}
              </span>
            </Link>
          ) : null}
          {naechster ? (
            <Link
              href={{ pathname: '/elifbe/buchstaben/[buchstabe]', params: { buchstabe: naechster.slug } }}
              className={`${BLAETTERN} ${vorher ? 'sm:border-l-2 sm:border-tinte' : ''}`}
            >
              {/* Spiegelbild von „Vorheriger Buchstabe“: Zeichen links, Text rechtsbündig, Pfeil immer rechts (E-3) */}
              <span lang="ar" dir="rtl" aria-hidden className="buchstabe-gross">
                {zeichen(naechster)}
              </span>
              <span className="ms-auto flex flex-col gap-1 text-right">
                <span className="text-16">{t('buchstabe.weiter')}</span>
                <span lang={nameLang} className="font-display text-30 leading-none font-bold md:text-48 md:leading-none">
                  {naechster.elifbe}
                </span>
              </span>
              <ArrowRight aria-hidden className="size-7 shrink-0" />
            </Link>
          ) : null}
        </div>
      </nav>
    </Seitenrahmen>
  );
}

/** Eine Angabe im Steckbrief: Linie, Name, Wert groß. */
function Angabe({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t-2 border-tinte pt-4 pb-8">
      <dt className="text-16 text-tinte-2">{titel}</dt>
      <dd className="font-display text-24 leading-snug font-bold text-pretty">{children}</dd>
    </div>
  );
}

/** Abschnittstitel mit einem erklärenden Satz. */
function Einleitung({ id, titel, ton = 'hell', children }: { id: string; titel: string; ton?: 'hell' | 'dunkel'; children: ReactNode }) {
  return (
    <div className="flex max-w-einleitung flex-col gap-3">
      <h2 id={id} className="text-display-2 text-balance">
        {titel}
      </h2>
      <p className={`text-20 leading-einleitung text-pretty ${ton === 'hell' ? 'text-tinte-2' : 'text-weiss'}`}>{children}</p>
    </div>
  );
}
