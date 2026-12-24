'use client';

import '@/app/gestaltung/hifzband.css';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Hifzfaden } from '@/components/mein-bereich/Hifzfaden';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { ruhig } from '@/lib/gestaltung/takt';
import { fuelle } from '@/lib/lernen/ansicht';
import {
  eingetragen,
  type Hifzstand,
  type Hifzstueck,
  istGanz,
  legeAuf,
  nachbarsuren,
  naechstesStueck,
  type Versspanne,
} from '@/lib/lernen/hifz';
import { loescheHifz, speichereHifz } from '@/server/actions/unterricht';
import { HifzSuren, type Sure } from './HifzSuren';
import { HifzVerse, type Kante } from './HifzVerse';

export type HifzTexte = Record<
  | 'lernende'
  | 'heute'
  | 'schon'
  | 'sure'
  | 'sureWaehlen'
  | 'sureSuchen'
  | 'sureKeine'
  | 'schliessen'
  /** „{anzahl} Verse“ */
  | 'verse'
  /** „zuletzt Vers {verse}, {datum}“ */
  | 'zuletztVers'
  | 'nochNichts'
  /** „Eingetragen: Vers {verse}“ */
  | 'eingetragenVers'
  | 'griffVon'
  | 'griffBis'
  /** „Vers {nr}“ */
  | 'vers'
  | 'vonVers'
  | 'bisVers'
  | 'bewertung'
  | 'ohne'
  /** „Bewertung {wert} von 5“ */
  | 'bewertet'
  | 'speichern'
  | 'sendet'
  | 'fehler'
  /** „Nicht eingetragen: {name}“ */
  | 'fehlt'
  /** „Weiter mit {name}“ */
  | 'weiterMit'
  | 'nochEins'
  | 'zurueck'
  /** „Vers {verse} zurücknehmen“ */
  | 'zurueckVers'
  /** „Zurückgenommen: Vers {verse}“ */
  | 'zurueckgenommen'
  | 'zurueckFehler'
  | 'ganz'
  | 'weiterMitSure'
  | 'wiederholen',
  string
>;

export type HifzKind = { id: string; name: string; stand: Hifzstand; heute: boolean };
type Neu = Hifzstueck & { sure: number; id: string };
type Wahl = { kind: string; sure: number; stueck: Versspanne | null; bewertung: number | null };

const spanne = (s: Versspanne) => (s.von === s.bis ? `${s.von}` : `${s.von}–${s.bis}`);

/**
 * Hifz eintragen (Welle 28): Ein Tipp auf den Stern des Kindes, und die Sure liegt da, an der es zuletzt war. Das nächste Stück ist
 * schon markiert; die Lehrkraft zieht nach, was heute vorgetragen wurde, und trägt es ein. Dann steht auf demselben Knopf das nächste
 * Kind, gewechselt wird erst mit dem Tipp. Das Band zeigt nur, was eingetragen ist. Der Server prüft Sure, Verse und Mitgliedschaft
 * (`trageHifzEin`). Was in diesem Besuch eingetragen wurde, lässt sich zurücknehmen; das Stück liegt danach wieder markiert da. Ohne Browser-Programm steht hier das gewöhnliche Formular (`aktion`).
 */
export function HifzBand({
  gruppeId,
  kinder,
  suren,
  heute,
  tage,
  aktion,
  felder,
  texte,
}: {
  gruppeId: string;
  kinder: readonly HifzKind[];
  suren: readonly Sure[];
  /** „JJJJ-MM-TT“ */
  heute: string;
  /** Kalendertage als Text, vom Server in der Sprache der Seite */
  tage: Readonly<Record<string, string>>;
  aktion: (fd: FormData) => Promise<void>;
  /** Versteckte Felder für den Weg ohne Browser-Programm */
  felder: Readonly<Record<string, string>>;
  texte: HifzTexte;
}) {
  const id = useId();
  const router = useRouter();
  const verseVon = (nr: number) => suren.find((s) => s.nr === nr)?.verse ?? 1;

  /** In diesem Besuch Eingetragenes: Es gilt sofort, der Server schickt es gleich noch einmal */
  const [neue, setNeue] = useState<Readonly<Record<string, readonly Neu[]>>>({});
  const stueckeVon = (k: HifzKind, sure: number, dazu = neue[k.id]) =>
    (dazu ?? []).filter((n) => n.sure === sure).reduce<Hifzstueck[]>(legeAuf, k.stand.suren.find((s) => s.nr === sure)?.stuecke ?? []);
  const verlauf = (k: HifzKind) => [...new Set([...(neue[k.id] ?? []).map((n) => n.sure).reverse(), ...k.stand.suren.map((s) => s.nr)])];
  const letztesVon = (k: HifzKind) => neue[k.id]?.at(-1) ?? k.stand.letzte;

  const beginne = (k: HifzKind, sure = letztesVon(k)?.sure ?? suren[0]!.nr): Wahl => {
    const l = letztesVon(k);
    // In einer anderen Sure beginnt das Stück vorn, bleibt aber so lang wie gewohnt
    const letztes = l && (l.sure === sure ? l : { von: l.von - l.bis, bis: 0 });
    return { kind: k.id, sure, stueck: naechstesStueck(stueckeVon(k, sure), verseVon(sure), letztes), bewertung: null };
  };
  const [wahl, setWahl] = useState<Wahl>(() => beginne(kinder.find((k) => !k.heute) ?? kinder[0]!));
  /** Unterwegs zum Server. Wer schon beim nächsten Kind ist, trägt dort weiter ein und wartet nicht auf das vorige */
  const [laufend, setLaufend] = useState<readonly Wahl[]>([]);
  /** Nicht angekommen: Der Eintrag bleibt mit seinen Versen liegen, auch wenn inzwischen ein anderes Kind dran ist */
  const [gescheitert, setGescheitert] = useState<readonly Wahl[]>([]);
  /** Antwort auf genau diese Wahl: Wer inzwischen etwas geändert hat, bekommt sie nicht an der falschen Stelle */
  const [antwort, setAntwort] = useState<{ wahl: Wahl; eingetragen: string } | null>(null);
  const fertig = antwort?.wahl === wahl ? antwort.eingetragen : null;
  const [genommen, setGenommen] = useState<{ wahl: Wahl; text: string } | null>(null);
  const zurueck = genommen?.wahl === wahl ? genommen : null;
  const nimmt = useRef(false);
  const sendet = laufend.includes(wahl);
  const fehler = gescheitert.includes(wahl);
  const reihe = useRef<HTMLFieldSetElement>(null);
  const tafel = useRef<HTMLDivElement>(null);

  // Derselbe Knopf heißt nacheinander „Eintragen“ und „Weiter mit …“. Kurz nach dem Wechsel gilt kein Tipp: Ein doppelter trüge sonst für
  // das nächste Kind etwas ein, das niemand vorgetragen hat
  const ruhtBis = useRef(0);
  useEffect(() => {
    ruhtBis.current = performance.now() + 500;
  }, [fertig]);

  const kind = kinder.find((k) => k.id === wahl.kind) ?? kinder[0]!;
  const sure = suren.find((s) => s.nr === wahl.sure) ?? suren[0]!;
  const stuecke = stueckeVon(kind, sure.nr);
  const teile = eingetragen(stuecke);
  const letzter = stuecke.toSorted((a, b) => b.datum.localeCompare(a.datum) || b.bis - a.bis)[0];
  const hatHeute = (k: HifzKind) => k.heute || !!neue[k.id]?.length;
  const fehltBei = (k: HifzKind) => gescheitert.some((w) => w.kind === k.id);
  const platz = kinder.indexOf(kind);
  const naechstes = [...kinder.slice(platz + 1), ...kinder.slice(0, platz)].find((k) => !hatHeute(k));
  const ganze = new Set(suren.filter((s) => istGanz(stueckeVon(kind, s.nr), s.verse)).map((s) => s.nr));
  const folgende = nachbarsuren(sure.nr, verlauf(kind), suren, ganze).flatMap((nr) => suren.find((s) => s.nr === nr) ?? []);

  /** Jede Änderung beginnt einen neuen Eintrag; ein gescheiterter ist damit wieder in Arbeit */
  const aendere = (neu: Partial<Wahl>) => {
    setGescheitert((alt) => alt.filter((w) => w !== wahl));
    setWahl((alt) => ({ ...alt, ...neu }));
  };
  /** Zu einem Kind: Was noch unterwegs ist oder nicht ankam, liegt dort so, wie es war */
  const gehZu = (k: HifzKind) => setWahl([...laufend, ...gescheitert].find((w) => w.kind === k.id) ?? beginne(k));
  const setzeKante = (kante: Kante, v: number) => {
    const s = wahl.stueck ?? { von: v, bis: v };
    aendere({ stueck: kante === 'von' ? { von: v, bis: Math.max(v, s.bis) } : { von: Math.min(v, s.von), bis: v } });
  };

  async function eintragen() {
    const { stueck, bewertung } = wahl;
    if (!stueck) return;
    const ohneDiese = (alt: readonly Wahl[]) => alt.filter((w) => w !== wahl);
    setLaufend((alt) => [...alt, wahl]);
    setGescheitert(ohneDiese);
    const r = await speichereHifz({
      gruppeId,
      lernendeId: kind.id,
      sure: sure.nr,
      vonVers: stueck.von,
      bisVers: stueck.bis,
      bewertung,
    }).catch(() => null);
    setLaufend(ohneDiese);
    if (!r?.ok || !r.wert) return setGescheitert((alt) => [...alt, wahl]);
    setNeue((alt) => ({
      ...alt,
      [kind.id]: [...(alt[kind.id] ?? []), { id: String(r.wert), sure: sure.nr, ...stueck, bewertung, datum: heute }],
    }));
    setAntwort({ wahl, eingetragen: fuelle(texte.eingetragenVers, { verse: spanne(stueck) }) });
    router.refresh();
  }

  /** Der jüngste Eintrag dieses Besuchs, solange seine Sure aufgeschlagen ist */
  const juengster = neue[kind.id]?.at(-1);
  const zuruecknehmbar = juengster?.sure === sure.nr && !sendet ? juengster : null;
  async function nimmZurueck(e: Neu) {
    if (nimmt.current) return;
    nimmt.current = true;
    const r = await loescheHifz({ gruppeId, id: e.id }).catch(() => null);
    nimmt.current = false;
    if (!r?.ok || !r.wert) return setGenommen({ wahl, text: texte.zurueckFehler });
    const wieder: Wahl = { kind: kind.id, sure: e.sure, stueck: { von: e.von, bis: e.bis }, bewertung: e.bewertung };
    setNeue((alt) => ({ ...alt, [kind.id]: (alt[kind.id] ?? []).filter((n) => n.id !== e.id) }));
    setWahl(wieder);
    // Der getippte Knopf verschwindet gleich; die Tastatur steht dann auf „Eintragen“
    tafel.current?.querySelector<HTMLElement>('.hifz-knopf')?.focus({ preventScroll: true });
    setGenommen({ wahl: wieder, text: fuelle(texte.zurueckgenommen, { verse: spanne(e) }) });
    router.refresh();
  }

  const nachholen = gescheitert.some((w) => w !== wahl) ? (
    <div role="alert">
      {gescheitert.map((w) =>
        w === wahl ? null : (
          <button key={`${w.kind}-${w.sure}-${w.stueck?.von}`} type="button" onClick={() => setWahl(w)} className="hifz-textlink">
            {fuelle(texte.fehlt, { name: kinder.find((k) => k.id === w.kind)?.name ?? '' })}
          </button>
        ),
      )}
    </div>
  ) : null;

  return (
    <div className="hifz">
      <form
        action={aktion}
        onKeyDown={(e) => {
          // Die Eingabetaste auf einem Stern oder einer Stütze wählt höchstens; eingetragen wird mit dem Knopf
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type !== 'number') e.preventDefault();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (sendet) return;
          if (!fertig) return void eintragen();
          if (naechstes) gehZu(naechstes);
          else aendere(beginne(kind));
          if (naechstes) reihe.current?.querySelector<HTMLInputElement>(`[value="${naechstes.id}"]`)?.focus({ preventScroll: true });
        }}
        className="hifz-bogen"
      >
        {Object.entries({ ...felder, gruppeId }).map(([name, wert]) => (
          <input key={name} type="hidden" name={name} value={wert} />
        ))}
        <fieldset ref={reihe} className="hifz-kinder">
          <legend className="sr-only">{texte.lernende}</legend>
          {kinder.map((k) => (
            <label key={k.id} className="hifz-kind">
              <input
                type="radio"
                name="lernendeId"
                value={k.id}
                required
                checked={k.id === kind.id}
                onChange={() => {
                  gehZu(k);
                  // In einer großen Klasse liegt das Band am Telefon unter den Sternen: Es rollt gerade so weit herauf, dass alles zu sehen ist
                  if (matchMedia('(pointer: coarse)').matches)
                    requestAnimationFrame(() =>
                      tafel.current?.scrollIntoView({ block: 'nearest', behavior: ruhig() ? 'instant' : 'smooth' }),
                    );
                }}
                className="sr-only"
              />
              <span className="hifz-kind-stern">
                <Sternmarke name={k.name} className="size-14 text-24" />
                {fehltBei(k) ? (
                  <span key="fehlt" aria-hidden data-da="" data-fehlt="" className="hifz-haken">
                    !
                  </span>
                ) : (
                  <span key="da" aria-hidden data-da={hatHeute(k) ? '' : undefined} className="hifz-haken">
                    <Check className="size-4" strokeWidth={3.5} />
                  </span>
                )}
              </span>
              <span>
                {k.name}
                {hatHeute(k) ? <span className="sr-only">, {texte.heute}</span> : null}
                {fehltBei(k) ? <span className="sr-only">, {texte.fehler}</span> : null}
              </span>
            </label>
          ))}
        </fieldset>

        <div
          ref={tafel}
          data-taglicht=""
          onClickCapture={(e) => {
            if (e.timeStamp >= ruhtBis.current || !(e.target as Element).closest('button')) return;
            e.preventDefault();
            e.stopPropagation();
          }}
          className="hifz-tafel"
        >
          <div className="hifz-kopf">
            <p className="text-18 font-bold text-minze">{kind.name}</p>
            <button type="button" popoverTarget={`${id}-suren`} aria-label={`${sure.name}. ${texte.sureWaehlen}`} className="hifz-sure">
              <span key={sure.nr} className="hifz-kommt">
                {sure.name}
              </span>
              <ChevronDown aria-hidden className="size-7 shrink-0" />
            </button>
            {/* Eine Zeile für den Stand und die Antwort: Nach dem Eintragen steht hier, was dazugekommen ist, und nichts rückt */}
            <p role="status" data-antwort={fehler || fertig || zurueck ? '' : undefined} className="hifz-stand">
              {fehler ? (
                texte.fehler
              ) : zurueck ? (
                <span className="hifz-kommt">{zurueck.text}</span>
              ) : fertig ? (
                <span className="hifz-kommt flex items-center gap-2">
                  <Check aria-hidden className="size-5 shrink-0" strokeWidth={3} />
                  <span>
                    <span className="sr-only">
                      {kind.name}, {sure.name}.{' '}
                    </span>
                    {fertig}
                  </span>
                </span>
              ) : (
                <>
                  {fuelle(texte.verse, { anzahl: sure.verse })}
                  {' · '}
                  {letzter
                    ? fuelle(texte.zuletztVers, { verse: spanne(letzter), datum: tage[letzter.datum] ?? letzter.datum })
                    : texte.nochNichts}
                  {teile.length ? (
                    <span className="sr-only">; {fuelle(texte.eingetragenVers, { verse: teile.map(spanne).join(', ') })}</span>
                  ) : null}
                </>
              )}
            </p>
          </div>
          <label className="hifz-ohne">
            <span className="font-bold">{texte.sure}</span>
            <select name="sure" value={sure.nr} onChange={(e) => aendere(beginne(kind, Number(e.target.value)))} className="hifz-feld">
              {suren.map((s) => (
                <option key={s.nr} value={s.nr}>
                  {s.nr} · {s.name} ({s.verse})
                </option>
              ))}
            </select>
          </label>

          {sure.verse > 30 ? <Hifzfaden verse={sure.verse} stuecke={teile} heute={wahl.stueck} className="hifz-ueberblick" /> : null}
          <HifzVerse
            key={sure.nr}
            schluessel={`${kind.id}-${sure.nr}`}
            verse={sure.verse}
            stuecke={stuecke}
            stueck={wahl.stueck}
            texte={{ griffe: { von: texte.griffVon, bis: texte.griffBis }, vers: texte.vers }}
            onKante={setzeKante}
            onVers={(v) => setzeKante(wahl.stueck && v < wahl.stueck.von ? 'von' : 'bis', v)}
          />

          {wahl.stueck ? null : (
            <div className="hifz-weiter">
              <p className="text-18 font-bold">{texte.ganz}</p>
              <p id={`${id}-weiter`} className="text-16 text-minze">
                {texte.weiterMitSure}
              </p>
              <div role="group" aria-labelledby={`${id}-weiter`} className="flex flex-wrap gap-3">
                {folgende.map((s) => (
                  <button key={s.nr} type="button" onClick={() => aendere(beginne(kind, s.nr))} className="hifz-tafelknopf">
                    <span className="font-bold">{s.name}</span>
                    <span className="text-16">{fuelle(texte.verse, { anzahl: s.verse })}</span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => aendere({ stueck: { von: 1, bis: sure.verse } })} className="hifz-textlink">
                {texte.wiederholen}
              </button>
              {nachholen}
            </div>
          )}

          <div data-ruht={wahl.stueck ? undefined : ''} className="hifz-eingabe">
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              <Versfeld
                name="vonVers"
                label={texte.vonVers}
                wert={wahl.stueck?.von ?? 1}
                max={sure.verse}
                onWert={(v) => setzeKante('von', v)}
              />
              <Versfeld
                name="bisVers"
                label={texte.bisVers}
                wert={wahl.stueck?.bis ?? 1}
                max={sure.verse}
                onWert={(v) => setzeKante('bis', v)}
              />
            </div>
            <fieldset>
              <legend className="text-16 text-minze">{texte.bewertung}</legend>
              <div className="-ml-2 flex items-center gross:flex-wrap">
                {[1, 2, 3, 4, 5].map((w) => (
                  <label key={w} data-voll={wahl.bewertung !== null && w <= wahl.bewertung ? '' : undefined} className="hifz-note">
                    <input
                      type="radio"
                      name="bewertung"
                      value={w}
                      checked={wahl.bewertung === w}
                      onChange={() => aendere({ bewertung: w })}
                      onClick={() => {
                        if (wahl.bewertung === w) aendere({ bewertung: null });
                      }}
                      className="sr-only"
                    />
                    <span aria-hidden className="hifz-stern" />
                    <span className="sr-only">{fuelle(texte.bewertet, { wert: w })}</span>
                  </label>
                ))}
                <label className="hifz-note hifz-note-ohne">
                  <input
                    type="radio"
                    name="bewertung"
                    value=""
                    checked={wahl.bewertung === null}
                    onChange={() => aendere({ bewertung: null })}
                    className="sr-only"
                  />
                  <span>{texte.ohne}</span>
                </label>
              </div>
            </fieldset>
            <div className="hifz-schluss">
              <button type="submit" aria-disabled={sendet || undefined} className="hifz-knopf druck">
                {fertig ? (
                  <span key="weiter" className="hifz-kommt">
                    {naechstes ? fuelle(texte.weiterMit, { name: naechstes.name }) : texte.nochEins}
                    <ArrowRight aria-hidden className="size-5 shrink-0" />
                  </span>
                ) : (
                  <span key="eintragen" className="hifz-eintragen">
                    <span>{texte.speichern}</span>
                    {sendet ? <span className="hifz-sendet">{texte.sendet}</span> : null}
                  </span>
                )}
              </button>
              {(fertig && naechstes) || zuruecknehmbar ? (
                <div className="flex flex-wrap justify-center gap-x-6">
                  {fertig && naechstes ? (
                    <button type="button" onClick={() => aendere(beginne(kind))} className="hifz-textlink">
                      {texte.nochEins}
                    </button>
                  ) : null}
                  {zuruecknehmbar ? (
                    <button type="button" onClick={() => void nimmZurueck(zuruecknehmbar)} className="hifz-textlink">
                      {fertig ? texte.zurueck : fuelle(texte.zurueckVers, { verse: spanne(zuruecknehmbar) })}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {wahl.stueck ? nachholen : null}
            </div>
          </div>
        </div>
      </form>
      <HifzSuren
        id={`${id}-suren`}
        suren={suren}
        aktuell={sure.nr}
        mitEintrag={new Set(verlauf(kind))}
        texte={{
          titel: texte.sureWaehlen,
          suche: texte.sureSuchen,
          leer: texte.sureKeine,
          schliessen: texte.schliessen,
          verse: texte.verse,
          eingetragen: texte.schon,
        }}
        onWahl={(nr) => aendere(beginne(kind, nr))}
      />
    </div>
  );
}

/** Zahlenfeld für den genauen Weg: Getipptes gilt erst beim Verlassen, sonst risse die „1“ von „12“ das Stück an den Anfang */
function Versfeld({
  name,
  label,
  wert,
  max,
  onWert,
}: {
  name: string;
  label: string;
  wert: number;
  max: number;
  onWert: (v: number) => void;
}) {
  const [entwurf, setEntwurf] = useState<string | null>(null);
  const nimm = (roh: string) => {
    const n = Number(roh);
    setEntwurf(null);
    if (roh && Number.isInteger(n) && n !== wert) onWert(Math.min(max, Math.max(1, n)));
  };
  return (
    <label className="flex items-center gap-2.5">
      <span className="text-16 text-minze">{label}</span>
      <input
        name={name}
        type="number"
        inputMode="numeric"
        min={1}
        max={286}
        required
        value={entwurf ?? wert}
        onChange={(e) => ((e.nativeEvent as InputEvent).inputType ? setEntwurf(e.target.value) : nimm(e.target.value))}
        onFocus={(e) => e.target.select()}
        onBlur={() => entwurf !== null && nimm(entwurf)}
        onKeyDown={(e) => {
          // Die erste Eingabetaste übernimmt die Zahl, erst die zweite trägt ein
          if (e.key !== 'Enter' || entwurf === null) return;
          e.preventDefault();
          nimm(entwurf);
        }}
        className="hifz-feld w-19 text-center"
      />
    </label>
  );
}
