'use client';

import '@/app/gestaltung/zeitzeile.css';
import { ArrowDown, Check, MessageSquareText, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useMemo, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { wenigBewegung } from '@/components/verwaltung/bewegung/useWandern';
import type { Formstand } from '@/components/verwaltung/formularstand/useFormstand';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import {
  KUERZEL,
  liesTermin,
  wochentagVon,
  type Gebetstag,
  type Kontext,
  type Lesung,
  type Serie,
  type Wahl,
  type Wochentagkuerzel,
} from '@/lib/termine/lesen';
import { liesNachricht } from '@/lib/termine/nachricht';
import { cn } from '@/lib/utils';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { Nachrichtzettel, texteAus, type Textfeld } from './Nachrichtzettel';
import { Pruefkarte, zumFeld, type Pruefpunkt } from './Pruefkarte';
import { Takvimblatt, tagTeil } from './Takvimblatt';
import { Bestandsfrage, Versatzwahl, Zeitfragen } from './Zeitfragen';

/** Was „Übernehmen“ ins Formular einträgt; `null` lässt das Feld, wie es ist */
export type Entwurf = {
  datum: string | null;
  beginn: string | null;
  ende: string | null;
  ganztaegig: boolean;
  serie: Serie | null;
  /** Antwort zur Wiederholung, die schon im Formular stand */
  bestand?: Wahl['bestand'];
  /** Nur aus einer Nachricht; diese Felder tragen danach „bitte prüfen“ */
  texte?: Partial<Record<Textfeld, string>>;
};

const BEISPIELE = ['gebet', 'spanne', 'tuerkisch'] as const;
const LEER: Lesung = {
  datum: null,
  beginn: null,
  ende: null,
  ganztaegig: false,
  gebet: null,
  serie: null,
  fragen: [],
  fehlt: [],
  hinweise: [],
  stellen: [],
};

/**
 * Ein Abbild gleitet von hier zum Feld und löst sich dort auf. Der Start wird vor dem Eintragen gemessen, das Ziel danach: Die Tafel wird
 * dabei kürzer. Bei reduzierter Bewegung leuchtet nur das Feld.
 */
function flug(von: Element | null) {
  if (!von || wenigBewegung()) return () => {};
  const a = von.getBoundingClientRect();
  const bild = von.cloneNode(true) as HTMLElement;
  bild.querySelector('.takvim-weg')?.remove();
  bild.classList.add('wz-flug');
  bild.inert = true;
  Object.assign(bild.style, { top: `${a.top}px`, left: `${a.left}px`, width: `${a.width}px`, height: `${a.height}px` });
  return (nach: Element | null) => {
    if (!nach) return;
    const b = nach.getBoundingClientRect();
    document.body.append(bild);
    // Liegt das Feld weiter unten, verlässt das Blatt den Schirm in seine Richtung
    const y = Math.min(Math.max(b.top, -a.height), window.innerHeight) - a.top;
    const s = Math.min(1, b.width / a.width);
    bild
      .animate(
        { translate: ['0 0', `${b.left - a.left}px ${y}px`], scale: ['1', `${s}`], opacity: [1, 1, 0] },
        { duration: 640, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      )
      .finished.catch(() => undefined)
      .finally(() => bild.remove());
  };
}
/** Die Tafel wächst oder schrumpft auf ihre neue Höhe, statt zu springen */
function passeAn(tafel: HTMLElement | null, wechsel: () => void) {
  const vorher = tafel?.offsetHeight ?? 0;
  wechsel();
  if (!tafel || wenigBewegung()) return;
  const h = { height: [`${vorher}px`, `${tafel.offsetHeight}px`], minHeight: ['0', '0'], overflow: ['clip', 'clip'] };
  tafel.animate(h, { duration: 480, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
}
/** Der Knopf klebt unten: Liegt der Kopf der Tafel schon über dem Schirm, rollt er wieder ins Bild */
function holeHer(tafel: HTMLElement | null) {
  if (tafel && tafel.getBoundingClientRect().top < 0)
    tafel.scrollIntoView({ block: 'start', behavior: wenigBewegung() ? 'auto' : 'smooth' });
}
const sichtbar = (e: Element | null | undefined) => (e?.getClientRects().length ? e : null);

/**
 * „Wann ist es?“ über dem Terminformular (Welle 19, D4, ADR 0055): ein Satz wie im Gespräch, daneben der Abreißkalender, der sich auf den
 * erkannten Tag dreht. Gelesen wird im Browser (`liesTermin`), nichts geht ins Netz. Die Eingabetaste übernimmt den Zeitpunkt und
 * sendet nie das Formular, denn die Zeile steht davor und nicht darin.
 */
export function Zeitzeile({
  gebete,
  referenz,
  datum,
  zeit,
  zielId,
  woechentlich,
  mitNachricht,
  vorlage,
  formRef,
  formstand,
  pruefliste,
  behalten,
  onUebernehmen,
  onAllesStimmt,
}: {
  gebete: Gebetstag[];
  /** „Heute“ laut Server; im Browser gilt dessen Uhr */
  referenz: string;
  /** Nächstes Vorkommen aus dem Formular: Darauf ruht das Blatt */
  datum: string;
  zeit: string | null;
  /** Kennung des Datumsfelds */
  zielId: string;
  /** Wöchentliche Wiederholung, die schon im Formular steht */
  woechentlich: { tage: Wochentagkuerzel[]; intervall: number } | null;
  /** Nur bei einem neuen Termin: Eine Nachricht überschreibt sonst einen fertigen Text */
  mitNachricht: boolean;
  /** Tag des früheren Termins, nach dem dieser entsteht: Dort liegt der Kalender aufgeschlagen, bis der neue Tag steht */
  vorlage?: string;
  formRef: RefObject<HTMLFormElement | null>;
  formstand: Formstand;
  pruefliste: Pruefpunkt[];
  behalten: string[];
  onUebernehmen: (e: Entwurf) => void;
  onAllesStimmt: () => void;
}) {
  const t = useTranslations('verwaltung.zeitzeile');
  const tg = useTranslations('verwaltung.gebetszeiten.gebet');
  const tv = useTranslations('verwaltung.veranstaltungen');
  const id = useId();
  const tafel = useRef<HTMLElement>(null);
  const blatt = useRef<HTMLDivElement>(null);
  const [zettel, setZettel] = useState(false);
  const [satz, setSatz] = useState('');
  const [text, setText] = useState('');
  const [wahl, setWahl] = useState<Wahl>({});
  const [eingetragen, setEingetragen] = useState(false);
  /** „Alles stimmt“ ist gedrückt: Die Tafel ist nur noch ein Band */
  const [zu, setZu] = useState(false);
  /** Die Wiederholung im Formular stammt aus einem Satz dieser Zeile: Der nächste Satz ersetzt sie ohne Frage */
  const [serieVonHier, setSerieVonHier] = useState(false);

  const jetzt = useJetzt();
  const heute = jetzt ? berlinerDatum(jetzt) : referenz;
  const uhrzeit = jetzt ? uhrzeitBerlin(jetzt) : undefined;
  const nachricht = useMemo(() => {
    const k: Kontext = { heute, jetzt: uhrzeit, gebete };
    return zettel && text.trim() ? liesNachricht(text, k, wahl) : null;
  }, [zettel, text, heute, uhrzeit, gebete, wahl]);
  const lesung = useMemo(() => {
    if (zettel) return nachricht?.zeit ?? LEER;
    return satz.trim() ? liesTermin(satz, { heute, jetzt: uhrzeit, gebete }, wahl) : LEER;
  }, [zettel, nachricht, satz, heute, uhrzeit, gebete, wahl]);
  const geschrieben = zettel ? text.trim() !== '' : satz.trim() !== '';

  // Beim Tippen fällt der Tag zwischendurch weg („Fr n…“): Das Blatt bleibt dann stehen und tritt nur zurück
  const [zuletzt, setZuletzt] = useState<string | null>(null);
  if (lesung.datum && lesung.datum !== zuletzt) setZuletzt(lesung.datum);
  if (!geschrieben && zuletzt) setZuletzt(null);
  const hatTag = /^\d{4}-\d{2}-\d{2}$/.test(datum);
  const ruhe = hatTag ? datum : (vorlage ?? heute);
  const letztesMal = Boolean(vorlage) && !hatTag && !geschrieben;
  const gezeigt = lesung.fragen.some((f) => f.art === 'tag') ? null : (lesung.datum ?? (geschrieben ? zuletzt : null) ?? ruhe);

  const hatZeit = lesung.ganztaegig || lesung.beginn !== null;
  const neuerTag = lesung.datum ? KUERZEL[wochentagVon(lesung.datum)]! : null;
  const passtNicht = Boolean(
    neuerTag &&
    woechentlich?.tage.length &&
    !woechentlich.tage.includes(neuerTag) &&
    !lesung.serie &&
    !lesung.fragen.length &&
    !serieVonHier,
  );
  const bestandOffen = passtNicht && !wahl.bestand && !eingetragen;
  const klar = lesung.datum !== null && hatZeit && lesung.fragen.length === 0 && !bestandOffen;
  /** Bei einer Vorlage genügt der Tag: Die Uhrzeit steht schon im Formular */
  const zeitWieVorher = vorlage && zeit && lesung.datum && !hatZeit && !lesung.fragen.length && !bestandOffen ? zeit : null;
  const uhrText = lesung.ganztaegig
    ? t('ganztaegig')
    : lesung.beginn
      ? lesung.ende
        ? t('vonBis', { von: lesung.beginn, bis: lesung.ende })
        : t('uhr', { zeit: lesung.beginn })
      : zeitWieVorher;
  const tagText = lesung.datum ? tagTeil(lesung.datum, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : null;
  const g = lesung.gebet;
  const gebetText = g
    ? g.versatz && g.richtung !== 'um'
      ? t(`gebet.${g.richtung}Mit`, { minuten: Math.abs(g.versatz), gebet: tg(g.name) })
      : t(`gebet.${g.richtung}`, { gebet: tg(g.name) })
    : null;
  const vorlaeufig = Boolean(g?.vorlaeufig && g.uhr && lesung.beginn);

  const serie = lesung.serie;
  const serienTage = serie ? new Intl.ListFormat('de').format(serie.tage.map((d) => tv(`wochentag.${d}`))) : '';
  const serienText =
    !serie || lesung.fragen.some((f) => f.art === 'serie')
      ? null
      : serie.art === 'taeglich'
        ? t('serie.taeglich')
        : serie.art === 'monatlich_wochentag'
          ? t(serie.position < 0 ? 'serie.monatlichLetzter' : 'serie.monatlich', {
              position: serie.position,
              tag: lesung.datum ? tagTeil(lesung.datum, { weekday: 'long' }) : '',
            })
          : t(serie.intervall === 2 ? 'serie.zweiwoechig' : serie.tage.length === 1 ? 'serie.jeden' : 'serie.woechentlich', {
              tage: serienTage,
            });
  const letzterTag = gebete.at(-1)?.datum ?? heute;

  /** Nach einer Antwort steht der Fokus auf dem Nächsten: der nächsten Frage oder „Übernehmen“ */
  const waehle = (neu: Wahl) => {
    flushSync(() => {
      setWahl((alt) => ({ ...alt, ...neu }));
      setEingetragen(false);
    });
    if (!tafel.current?.contains(document.activeElement))
      tafel.current?.querySelector<HTMLElement>('[data-antwort], [data-uebernehmen]')?.focus();
  };
  const schreibe = (setze: (s: string) => void) => (s: string) => {
    setze(s);
    setWahl({});
    setEingetragen(false);
  };
  const beispiel = (s: string) => {
    schreibe(setSatz)(s);
    document.getElementById(`${id}-satz`)?.focus();
  };

  const uebernimm = () => {
    const form = formRef.current;
    const feld = (name: string) => sichtbar(form?.querySelector(`[name="${name}"]`));
    // Bei einer Nachricht bleibt das Blatt neben der fertigen Karte hängen
    const blattflug = flug(lesung.datum && !nachricht ? blatt.current : null);
    const fundfluege = [...(tafel.current?.querySelectorAll<HTMLElement>('[data-fund]') ?? [])].map(
      (e) => [e.dataset.fund!, flug(e)] as const,
    );
    onUebernehmen({
      // Ein Tag ohne Uhrzeit und eine Uhrzeit ohne Tag gelten einzeln; die Wiederholung nur mit beidem
      datum: lesung.datum,
      beginn: lesung.beginn,
      ende: lesung.beginn ? lesung.ende : null,
      ganztaegig: lesung.ganztaegig,
      serie:
        passtNicht && wahl.bestand === 'verlegen'
          ? { art: 'woechentlich', intervall: woechentlich!.intervall, tage: [neuerTag!], position: 1 }
          : klar
            ? lesung.serie
            : null,
      bestand: passtNicht ? wahl.bestand : undefined,
      texte: nachricht ? texteAus(nachricht) : undefined,
    });
    flushSync(() => {
      setEingetragen(true);
      setZu(false);
      if (klar) setSerieVonHier(lesung.serie !== null);
    });
    if (!tafel.current?.contains(document.activeElement))
      tafel.current?.querySelector<HTMLElement>('[data-weiter]')?.focus({ preventScroll: true });
    if (nachricht) holeHer(tafel.current);
    blattflug(sichtbar(form?.querySelector('.vorschaublatt .kalenderblatt')) ?? feld('datum'));
    for (const [name, los] of fundfluege) los(tafel.current?.querySelector(`[data-angabe="${name}"] .wz-wert`) ?? feld(name));
  };
  /** Ein Blick, ein Tipp: Nur ein Titel, der noch auf Türkisch steht, bleibt offen und bekommt den Fokus */
  const allesStimmt = () => {
    const rest = pruefliste.find((p) => p.offen && p.tuerkisch);
    if (rest) {
      onAllesStimmt();
      zumFeld(rest.id);
      return;
    }
    passeAn(tafel.current, () =>
      flushSync(() => {
        onAllesStimmt();
        setZu(true);
      }),
    );
    tafel.current?.querySelector<HTMLElement>('[data-weiter]')?.focus({ preventScroll: true });
    holeHer(tafel.current);
  };
  const eingabetaste = () => {
    if (klar || zeitWieVorher) uebernimm();
    else tafel.current?.querySelector<HTMLElement>('[data-antwort]')?.focus();
  };

  const teilweise = zettel
    ? nachricht && !klar && !bestandOffen
      ? t(lesung.datum ? 'ohneZeit' : hatZeit ? 'ohneTag' : 'ohneZeitpunkt')
      : null
    : !klar && !bestandOffen && lesung.fragen.length === 0
      ? lesung.datum
        ? t('nurTag')
        : hatZeit
          ? t('nurZeit')
          : null
      : null;
  const karte = eingetragen && pruefliste.length > 0;

  if (karte && zu)
    return (
      <section ref={tafel} aria-labelledby={`${id}-titel`} className="wz-tafel bg-zypresse text-weiss" data-band="">
        <h2
          id={`${id}-titel`}
          tabIndex={-1}
          data-weiter=""
          className="flex items-center gap-3 font-display text-20 font-bold text-pretty outline-none md:text-24"
        >
          <span aria-hidden className="wz-haken">
            <Check className="size-5" />
          </span>
          {t('pruefen.fertig')}
        </h2>
        <button
          type="button"
          onClick={() => {
            passeAn(tafel.current, () => flushSync(() => setZu(false)));
            tafel.current?.querySelector<HTMLElement>('[data-weiter]')?.focus({ preventScroll: true });
          }}
          className="wz-leise"
        >
          {t('pruefen.ansehen')}
        </button>
      </section>
    );

  return (
    <section ref={tafel} aria-labelledby={`${id}-titel`} className="wz-tafel bg-zypresse text-weiss" data-karte={karte ? '' : undefined}>
      <div className="wz-schreiben">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2
            id={`${id}-titel`}
            tabIndex={karte ? -1 : undefined}
            data-weiter={karte ? '' : undefined}
            className={cn(
              'font-display leading-tight font-bold text-weiss outline-none',
              zettel && !karte ? 'text-30 md:text-36' : 'text-36 md:text-48',
            )}
          >
            {karte ? (
              t('pruefen.titel')
            ) : zettel ? (
              t('nachricht')
            ) : (
              <label htmlFor={`${id}-satz`}>{t(vorlage ? 'titelNochmal' : 'titel')}</label>
            )}
          </h2>
          {karte && zettel ? (
            <button
              type="button"
              onClick={() => {
                flushSync(() => setEingetragen(false));
                document.getElementById(`${id}-zettel`)?.focus();
              }}
              className="wz-umschalten druck"
            >
              <MessageSquareText aria-hidden className="size-5" />
              {t('nachrichtAnsehen')}
            </button>
          ) : mitNachricht ? (
            <button
              type="button"
              onClick={() => {
                flushSync(() => {
                  setZettel(!zettel);
                  setWahl({});
                  setEingetragen(false);
                });
                document.getElementById(zettel ? `${id}-satz` : `${id}-zettel`)?.focus();
              }}
              className="wz-umschalten druck"
            >
              {zettel ? <Undo2 aria-hidden className="size-5" /> : <MessageSquareText aria-hidden className="size-5" />}
              {zettel ? t('zurueckZurZeile') : t('nachricht')}
            </button>
          ) : null}
        </div>

        {zettel ? (
          eingetragen ? null : (
            <Nachrichtzettel id={`${id}-zettel`} wert={text} setze={schreibe(setText)} nachricht={nachricht} />
          )
        ) : (
          <div className="flex flex-col gap-3">
            <input
              id={`${id}-satz`}
              value={satz}
              onChange={(e) => schreibe(setSatz)(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                e.preventDefault();
                eingabetaste();
              }}
              placeholder={t('platzhalter')}
              aria-describedby={karte ? undefined : `${id}-hinweis`}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="done"
              maxLength={200}
              className="wz-satz"
            />
            {karte ? null : (
              <p id={`${id}-hinweis`} className="text-16 text-pretty text-minze">
                {t('hinweis')}
              </p>
            )}
          </div>
        )}

        {!geschrieben && !zettel ? (
          <div role="group" aria-label={t('beispiele')} className="flex flex-wrap gap-2.5">
            {BEISPIELE.map((b) => (
              <button
                key={b}
                type="button"
                lang={b === 'tuerkisch' ? 'tr' : undefined}
                onClick={() => beispiel(t(`beispiel.${b}`))}
                className="wz-beispiel druck"
              >
                {t(`beispiel.${b}`)}
              </button>
            ))}
          </div>
        ) : null}

        {geschrieben && !eingetragen ? (
          <div className="flex flex-col gap-5">
            {bestandOffen ? (
              <Bestandsfrage
                tage={new Intl.ListFormat('de').format(woechentlich!.tage.map((d) => tv(`wochentag.${d}`)))}
                datum={lesung.datum!}
                waehle={waehle}
              />
            ) : (
              <Zeitfragen lesung={lesung} heute={heute} gebete={gebete} waehle={waehle} />
            )}
            <Versatzwahl lesung={lesung} waehle={waehle} />
            {lesung.hinweise.map((h) => (
              <p key={h} className="wz-hinweis">
                {t(`hinweise.${h}`, { datum: tagTeil(letzterTag, { day: 'numeric', month: 'long' }) })}
              </p>
            ))}
            {serie && klar && g ? <p className="wz-hinweis">{t('serie.festeZeit', { zeit: lesung.beginn ?? '' })}</p> : null}
          </div>
        ) : null}

        {karte ? null : (
          <div
            className="wz-abschluss flex flex-wrap items-center gap-x-5 gap-y-3 empty:hidden"
            data-klebt={nachricht && !eingetragen ? '' : undefined}
          >
            {eingetragen || !geschrieben ? null : klar || zeitWieVorher ? (
              <Button
                type="button"
                variant="aufDunkel"
                size="lg"
                data-uebernehmen=""
                data-taglicht=""
                onClick={uebernimm}
                className="wz-los druck"
              >
                <ArrowDown aria-hidden />
                {t('uebernehmen')}
              </Button>
            ) : teilweise ? (
              <button type="button" data-uebernehmen="" onClick={uebernimm} className="wz-umschalten druck">
                {teilweise}
              </button>
            ) : null}
            <div aria-live="polite" className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 empty:hidden">
              {eingetragen ? (
                <p className="inline-flex items-center gap-2.5 font-display text-24 font-bold">
                  <span aria-hidden className="wz-haken">
                    <Check className="size-5" />
                  </span>
                  {t('eingetragen')}
                </p>
              ) : null}
              {tagText || uhrText ? (
                <p className="text-18 text-pretty">
                  <span className="font-bold">
                    {tagText && uhrText ? t('ergebnis', { tag: tagText, zeit: uhrText }) : (tagText ?? uhrText)}
                  </span>
                  {zeitWieVorher ? (
                    <span className="block text-16 text-minze">{t('zeitWieVorher')}</span>
                  ) : gebetText || serienText ? (
                    <span className="block text-16 text-minze">
                      {[gebetText, serienText, vorlaeufig ? t('zeitVorlaeufig') : null].filter(Boolean).join(' · ')}
                    </span>
                  ) : null}
                </p>
              ) : geschrieben && !zettel && !lesung.fragen.length && !lesung.hinweise.length ? (
                <p className="text-18 text-minze">{t('nichtErkannt')}</p>
              ) : null}
            </div>
            {eingetragen ? (
              <a href={`#${zielId}`} data-weiter="" className="wz-leise">
                {t('zumFeld')}
              </a>
            ) : null}
          </div>
        )}
        {Object.keys(wahl).some((k) => k !== 'versatz') && !eingetragen ? (
          <button type="button" onClick={() => waehleNeu(setWahl, id)} className="wz-leise">
            {t('antwort.zuruecknehmen')}
          </button>
        ) : null}

        {karte ? <Pruefkarte formstand={formstand} pruefliste={pruefliste} behalten={behalten} onAlles={allesStimmt} /> : null}
      </div>

      <Takvimblatt
        ref={blatt}
        datum={gezeigt}
        gebete={gebete}
        gebet={g?.uhr ? g.name : null}
        blass={letztesMal || (geschrieben && !lesung.datum && gezeigt !== null)}
      >
        {geschrieben ? (
          lesung.datum ? (
            <>
              {uhrText ?? t('zeitOffen')}
              {vorlaeufig ? <span className="takvim-notiz">{t('vorlaeufig')}</span> : null}
            </>
          ) : (
            t('tagOffen')
          )
        ) : letztesMal ? (
          t('letztesMal')
        ) : gezeigt === heute && !zeit ? (
          t('heute')
        ) : (
          zeit
        )}
      </Takvimblatt>
    </section>
  );
}

/** Antworten verwerfen und zurück zum Satz */
function waehleNeu(setze: (w: Wahl) => void, id: string) {
  setze({});
  (document.getElementById(`${id}-satz`) ?? document.getElementById(`${id}-zettel`))?.focus();
}
