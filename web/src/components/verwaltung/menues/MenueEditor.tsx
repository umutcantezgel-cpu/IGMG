'use client';

import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { useReihenzug, Zuggeist, Zuggriff } from '@/components/verwaltung/bewegung/Reihenzug';
import { useWandern } from '@/components/verwaltung/bewegung/useWandern';
import { useFormstand, useUngespeichert } from '@/components/verwaltung/formularstand/useFormstand';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Speichergriff } from '@/components/verwaltung/Speichergriff';
import { fokussiereSichtbar, useLeistenAbstand } from '@/components/verwaltung/speicherleiste';
import { AuswahlFeld, TextFeld } from '@/components/verwaltung/seiten/felder';
import type { ZielGruppen } from '@/components/verwaltung/seiten/typen';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { neueBlockId, type MehrsprachigText } from '@/lib/validierung/bloecke';
import type { MenueZustand } from '@/server/actions/menues';

type Aktion = (vorher: MenueZustand, fd: FormData) => Promise<MenueZustand>;
/** `uid` nur im Editor (stabile Schlüssel beim Verschieben); das Schema der Action streift es ab. */
export type MenuePunktWerte = { titel: MehrsprachigText; beschreibung: MehrsprachigText; ziel: string; uid?: string };
export type MenueGruppeWerte = { titel: MehrsprachigText; kinder: MenuePunktWerte[]; uid?: string };

type Sprache = 'de' | 'tr' | 'en';

function verschiebe<T>(liste: readonly T[], von: number, nach: number): T[] {
  const neu = [...liste];
  const [x] = neu.splice(von, 1);
  neu.splice(nach, 0, x);
  return neu;
}

function mitText(w: MehrsprachigText, sprache: Sprache, wert: string): MehrsprachigText {
  if (sprache === 'de') return { ...w, de: wert };
  const neu = { ...w, [sprache]: wert };
  if (!wert) delete neu[sprache];
  return neu;
}

const leererPunkt = (): MenuePunktWerte => ({ titel: { de: '' }, beschreibung: { de: '' }, ziel: '/', uid: neueBlockId() });
/** Startwerte: feste Schlüssel aus der Position (gleich auf Server und Browser, keine Abweichung beim Hydrieren). */
const mitUid = (p: MenuePunktWerte, k: number, g = 0): MenuePunktWerte => ({ ...p, uid: p.uid ?? `s${g}x${k}` });

/**
 * Menü-Editor (ADR 0032): Kopfmenü mit Gruppen und Einträgen, Fußmenü als Liste. Reihenfolge mit „Nach oben“ und
 * „Nach unten“ (Tastatur), Fokus bleibt am verschobenen Knopf und über der klebenden Speicherleiste im Bild
 * (`speicherleiste.ts`, WCAG 2.4.11), eine Live-Region sagt die neue Position an. Einträge und Gruppen wandern an ihren neuen
 * Platz (`useWandern`), Einträge lassen sich am Griff auch ziehen.
 * Bearbeitet wird am Menü selbst (ADR 0055): Die Gruppen stehen als Leiste da, eine ist aufgeklappt; der Fuß erscheint im
 * Kleinen und ändert sich mit. Die Einträge gehen als JSON an die Action, die mit demselben Schema prüft (`pruefeMenue`).
 * `eigen`: Es gibt ein gespeichertes Menü.
 */
export function MenueEditor({ eigen, ...editor }: ComponentProps<typeof Editor> & { eigen: boolean }) {
  // Neu beginnt der Editor nur nach „Standardmenü wiederherstellen“, nicht beim ersten Speichern: Der Fokus bleibt am Knopf
  const [stand, setStand] = useState({ eigen, nr: 0 });
  if (stand.eigen !== eigen) setStand({ eigen, nr: eigen ? stand.nr : stand.nr + 1 });
  return <Editor key={stand.nr} {...editor} />;
}

function Editor({
  aktion,
  schluessel,
  start,
  ziele,
}: {
  aktion: Aktion;
  schluessel: 'kopf' | 'fuss';
  start: MenueGruppeWerte[] | MenuePunktWerte[];
  ziele: ZielGruppen;
}) {
  const t = useTranslations('verwaltung.menues');
  const tv = useTranslations('verwaltung');
  const [zustand, absenden, laeuft] = useActionState(aktion, {});
  const [gruppen, setGruppen] = useState<MenueGruppeWerte[]>(() =>
    schluessel === 'kopf'
      ? (start as MenueGruppeWerte[]).map((g, i) => ({ ...g, uid: `g${i}`, kinder: g.kinder.map((p, k) => mitUid(p, k, i)) }))
      : [{ titel: { de: '' }, kinder: (start as MenuePunktWerte[]).map((p, k) => mitUid(p, k)) }],
  );
  const [ansage, setAnsage] = useState('');
  // Offene Gruppe des Kopfmenüs; nach dem Speichern mit Fehlern die erste Gruppe, in der etwas fehlt
  const [gruppe, setGruppe] = useState(0);
  const [gesehen, setGesehen] = useState(zustand);
  if (gesehen !== zustand) {
    setGesehen(zustand);
    const erste = Number.parseInt(Object.keys(zustand.feldFehler ?? {})[0] ?? '', 10);
    if (schluessel === 'kopf' && erste >= 0) setGruppe(erste);
  }
  // Aufgeklappte Einträge (uid); neue Einträge und Einträge mit Fehlern sind offen
  const [offen, setOffen] = useState<ReadonlySet<string>>(new Set());
  const umschalten = (uid: string) =>
    setOffen((alt) => {
      const neu = new Set(alt);
      if (neu.has(uid)) neu.delete(uid);
      else neu.add(uid);
      return neu;
    });
  const alleZiele = [...ziele.seiten, ...ziele.bereiche];
  // Fokusziel nach dem nächsten Zeichnen (Element-ID); in Ereignissen gesetzt, im Effekt gelesen
  const fokusZiel = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const geaendert = useUngespeichert(useFormstand(formRef, zustand.gespeichert));
  const meldungRef = useRef<HTMLDivElement>(null);
  const leisteRef = useRef<HTMLDivElement>(null);
  const gruppenRef = useRef<HTMLUListElement>(null);
  const punkteRef = useRef<HTMLOListElement>(null);
  /** Zuletzt abgelegter Eintrag (uid): Er rastet ein; `nr` spielt das bei jedem Ablegen neu */
  const [abgelegt, setAbgelegt] = useState<{ uid: string; nr: number }>();
  const basis = useId();
  const kopf = schluessel === 'kopf';
  const fehler = zustand.feldFehler ?? {};

  useEffect(() => {
    if (zustand.fehler) meldungRef.current?.focus();
  }, [zustand]);
  // Klebende Speicherleiste (WCAG 2.4.11): `scroll-padding-bottom` hält fokussierte Elemente über der Leiste
  useLeistenAbstand(leisteRef);
  // Nach dem Verschieben: Fokus am Knopf (am Rand auf dem Gegenknopf) und Knopf ganz ins Bild, über der Leiste
  useLayoutEffect(() => {
    const ziel = fokusZiel.current;
    if (!ziel) return;
    fokusZiel.current = null;
    const el = document.getElementById(ziel) as HTMLButtonElement | null;
    fokussiereSichtbar(
      el && !el.disabled
        ? el
        : document.getElementById(ziel.endsWith('-oben') ? ziel.replace(/-oben$/, '-unten') : ziel.replace(/-unten$/, '-oben')),
    );
  }, [gruppen]);
  const merkeGruppen = useWandern(gruppenRef);
  const merkePunkte = useWandern(punkteRef);

  /** Element-ID eines Reihenknopfs („g:1:oben“, „p:0:2:unten“). */
  const kid = (k: string) => `${basis}-${k.replace(/:/g, '-')}`;
  const setFokus = (k: string) => {
    fokusZiel.current = kid(k);
  };
  /** Fehlerpfad im gespeicherten Format: Kopf „g.kinder.k.feld“, Fuß „k.feld“. */
  const pfad = (g: number, k: number | null, feld: string) =>
    kopf ? (k === null ? `${g}.${feld}` : `${g}.kinder.${k}.${feld}`) : `${k}.${feld}`;
  const fe = (p: string) => (fehler[p] ? t(`fehler.${fehler[p]}`) : undefined);
  const fid = (p: string) => `${basis}-${p.replace(/\./g, '-')}`;
  const daten = kopf ? gruppen : (gruppen[0]?.kinder ?? []);
  const setzePunkte = (g: number, f: (l: MenuePunktWerte[]) => MenuePunktWerte[]) =>
    setGruppen((alt) => alt.map((x, i) => (i === g ? { ...x, kinder: f(x.kinder) } : x)));

  // Es ist immer nur eine Liste zu sehen: die der offenen Gruppe oder das Fußmenü
  const sichtbareGruppe = kopf ? gruppe : 0;
  const sichtbare = gruppen[sichtbareGruppe]?.kinder ?? [];
  const eintragName = (p: MenuePunktWerte, k: number) => t('eintragName', { nr: k + 1, titel: p.titel.de || t('ohneName') });
  const { gezogen, geistRef, griff, reihe } = useReihenzug(
    sichtbare.map((p, k) => p.uid ?? `${sichtbareGruppe}-${k}`),
    (von, nach, geist) => {
      const p = sichtbare[von];
      if (!p?.uid) return;
      const { uid } = p;
      merkePunkte(uid, { ab: geist });
      setzePunkte(sichtbareGruppe, (l) => verschiebe(l, von, nach));
      setAbgelegt((alt) => ({ uid, nr: (alt?.nr ?? 0) + 1 }));
      setAnsage(t('verschoben', { name: eintragName(p, von), nr: nach + 1 }));
    },
  );
  const gezogener = sichtbare[gezogen];

  const sp = (feld: string, s: Sprache) => (s === 'de' ? feld : t('feldSprache', { feld, sprache: t(`sprache.${s}`) }));

  const reihenKnoepfe = (
    schl: string,
    name: string,
    index: number,
    anzahl: number,
    bewegen: (von: number, nach: number) => void,
    entfernen: () => void,
  ) => (
    <div className="flex gap-2">
      <Button
        id={kid(`${schl}:oben`)}
        type="button"
        variant="outline"
        size="icon"
        disabled={index === 0}
        aria-label={t('nachOben', { name })}
        onClick={() => {
          bewegen(index, index - 1);
          setAnsage(t('verschoben', { name, nr: index }));
          setFokus(`${schl.replace(/:\d+$/, '')}:${index - 1}:oben`);
        }}
      >
        <ArrowUp aria-hidden />
      </Button>
      <Button
        id={kid(`${schl}:unten`)}
        type="button"
        variant="outline"
        size="icon"
        disabled={index === anzahl - 1}
        aria-label={t('nachUnten', { name })}
        onClick={() => {
          bewegen(index, index + 1);
          setAnsage(t('verschoben', { name, nr: index + 2 }));
          setFokus(`${schl.replace(/:\d+$/, '')}:${index + 1}:unten`);
        }}
      >
        <ArrowDown aria-hidden />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="hover:border-fehler hover:bg-fehler-toenung hover:text-fehler"
        aria-label={t('entfernen', { name })}
        onClick={() => {
          entfernen();
          setAnsage(t('entferntAnsage', { name }));
        }}
      >
        <Trash2 aria-hidden />
      </Button>
    </div>
  );

  const textFelder = (
    p: (s: Sprache) => string,
    w: MehrsprachigText,
    setze: (w: MehrsprachigText) => void,
    label: string,
    s: Sprache,
    opt: { pflicht?: boolean; hinweis?: string; max: number },
  ) => (
    <TextFeld
      id={fid(p(s))}
      label={sp(label, s)}
      hinweis={s === 'de' ? opt.hinweis : undefined}
      fehler={fe(p(s))}
      pflicht={opt.pflicht && s === 'de' ? tv('pflichtfeld') : undefined}
      lang={s === 'de' ? undefined : s}
      max={opt.max}
      wert={s === 'de' ? w.de : (w[s] ?? '')}
      aendern={(v) => setze(mitText(w, s, v))}
    />
  );

  const uebersetzungen = (inhalt: (s: Sprache) => ReactNode, offen: boolean) => (
    <details className="border-y border-rand py-1" open={offen || undefined}>
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 font-bold">
        {t('uebersetzungen')}
        <ChevronDown aria-hidden className="size-5 shrink-0 in-open:rotate-180" />
      </summary>
      <p className="mt-1 text-16 text-tinte-2">{t('uebersetzungenHinweis')}</p>
      <div className="mt-4 mb-3 grid gap-6 lg:grid-cols-2">
        {(['tr', 'en'] as const).map((s) => (
          <fieldset key={s} className="flex min-w-0 flex-col gap-4">
            <legend className="mb-2 font-bold">{t(`sprache.${s}`)}</legend>
            {inhalt(s)}
          </fieldset>
        ))}
      </div>
    </details>
  );

  const punkte = (g: number, liste: MenuePunktWerte[]) => (
    <ol ref={punkteRef} className="flex flex-col border-b-2 border-tinte">
      {liste.map((p, k) => {
        const name = eintragName(p, k);
        const schl = `p:${g}:${k}`;
        const setze = (f: (x: MenuePunktWerte) => MenuePunktWerte) => setzePunkte(g, (l) => l.map((x, i) => (i === k ? f(x) : x)));
        const fehlerHier = Object.keys(fehler).some((x) => x.startsWith(pfad(g, k, '')) && /\.(tr|en)$/.test(x));
        const uid = p.uid ?? `${g}-${k}`;
        const mitFehler = Object.keys(fehler).some((x) => x.startsWith(pfad(g, k, '')));
        const aufgeklappt = offen.has(uid) || mitFehler;
        const koerper = `${basis}-eintrag-${uid}`;
        const ziel = alleZiele.find((z) => z.wert === p.ziel)?.label ?? p.ziel;
        return (
          <li key={uid} {...reihe(uid)} className="zugreihe flex flex-col gap-4 border-t-2 border-tinte bg-weiss py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="flex min-w-0 flex-1 basis-60 items-center gap-1">
                <Zuggriff
                  key={abgelegt?.uid === uid ? abgelegt.nr : 0}
                  {...griff(uid)}
                  className={cn('-ml-3', abgelegt?.uid === uid && 'plan-rastet')}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-20 leading-tight font-bold break-words md:text-24">
                    <span className="sr-only">{t('eintrag', { nr: k + 1 })}: </span>
                    {p.titel.de || t('ohneName')}
                  </h3>
                  {p.beschreibung.de ? <p className="text-16 leading-snug">{p.beschreibung.de}</p> : null}
                  <p className="flex items-center gap-1.5 text-16 text-tinte-2">
                    <ArrowRight aria-hidden className="size-4 shrink-0 text-gruen-700" />
                    <span className="truncate">{ziel}</span>
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-12"
                aria-expanded={aufgeklappt}
                aria-controls={koerper}
                aria-label={t(aufgeklappt ? 'zuklappenName' : 'bearbeitenName', { name })}
                onClick={() => umschalten(uid)}
              >
                {aufgeklappt ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
                {aufgeklappt ? t('zuklappen') : t('bearbeiten')}
              </Button>
              {reihenKnoepfe(
                schl,
                name,
                k,
                liste.length,
                (von, nach) => {
                  merkePunkte(uid);
                  setzePunkte(g, (l) => verschiebe(l, von, nach));
                },
                () => {
                  merkePunkte();
                  setzePunkte(g, (l) => l.filter((_, i) => i !== k));
                },
              )}
            </div>
            {aufgeklappt ? (
              <div id={koerper} className="mb-3 flex flex-col gap-4 bg-gruen-50 p-4 md:p-6">
                <div className="grid gap-4 md:grid-cols-2">
                  {textFelder(
                    (s) => pfad(g, k, `titel.${s}`),
                    p.titel,
                    (w) => setze((x) => ({ ...x, titel: w })),
                    t('titelFeld'),
                    'de',
                    { pflicht: true, max: 60 },
                  )}
                  <AuswahlFeld
                    id={fid(pfad(g, k, 'ziel'))}
                    label={t('zielFeld')}
                    fehler={fe(pfad(g, k, 'ziel'))}
                    pflicht={tv('pflichtfeld')}
                    wert={p.ziel}
                    aendern={(v) => setze((x) => ({ ...x, ziel: v }))}
                    gruppen={[
                      { label: t('zielSeiten'), optionen: ziele.seiten },
                      { label: t('zielBereiche'), optionen: ziele.bereiche },
                    ]}
                  />
                  {kopf ? (
                    <div className="md:col-span-2">
                      {textFelder(
                        (s) => pfad(g, k, `beschreibung.${s}`),
                        p.beschreibung,
                        (w) => setze((x) => ({ ...x, beschreibung: w })),
                        t('beschreibungFeld'),
                        'de',
                        {
                          max: 160,
                          hinweis: t('beschreibungHinweis'),
                        },
                      )}
                    </div>
                  ) : null}
                </div>
                {uebersetzungen(
                  (s) => (
                    <>
                      {textFelder(
                        (x) => pfad(g, k, `titel.${x}`),
                        p.titel,
                        (w) => setze((x) => ({ ...x, titel: w })),
                        t('titelFeld'),
                        s,
                        { max: 60 },
                      )}
                      {kopf
                        ? textFelder(
                            (x) => pfad(g, k, `beschreibung.${x}`),
                            p.beschreibung,
                            (w) => setze((x) => ({ ...x, beschreibung: w })),
                            t('beschreibungFeld'),
                            s,
                            {
                              max: 160,
                            },
                          )
                        : null}
                    </>
                  ),
                  fehlerHier,
                )}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );

  const eintragHinzufuegen = (g: number) => (
    <Button
      type="button"
      variant="secondary"
      className="self-start"
      disabled={(gruppen[g]?.kinder.length ?? 0) >= 12}
      onClick={() => {
        const neu = leererPunkt();
        setzePunkte(g, (l) => [...l, neu]);
        setOffen((alt) => new Set(alt).add(neu.uid!));
        setAnsage(t('hinzugefuegt', { name: t('eintrag', { nr: (gruppen[g]?.kinder.length ?? 0) + 1 }) }));
      }}
    >
      <Plus aria-hidden />
      {t('eintragHinzufuegen')}
    </Button>
  );

  const fehlerListe = Object.keys(fehler);
  return (
    <form ref={formRef} action={absenden} className="flex flex-col gap-6" noValidate>
      <p role="status" aria-live="polite" className="sr-only">
        {ansage}
      </p>
      <div ref={meldungRef} tabIndex={-1} className="outline-none">
        {zustand.fehler ? (
          <Meldung art="fehler">
            <p>{t(`fehler.${zustand.fehler}`)}</p>
            {fehlerListe.length ? (
              <ul className="mt-2 list-disc pl-5 font-normal">
                {fehlerListe.map((k) => (
                  <li key={k}>
                    <a
                      href={`#${fid(k)}`}
                      onClick={() => {
                        if (kopf) flushSync(() => setGruppe(Number.parseInt(k, 10) || 0));
                      }}
                      className="text-fehler underline"
                    >
                      {t(`fehler.${fehler[k]}`)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </Meldung>
        ) : null}
      </div>
      <input type="hidden" name="schluessel" value={schluessel} />
      <input type="hidden" name="eintraege" value={JSON.stringify(daten)} />

      {kopf ? (
        <div className="shadow-s2 max-md:-mx-4">
          {/* Die Leiste ist das Menü: Ein Tipp auf den Namen klappt die Gruppe auf, wie auf der Website */}
          <div className="relative isolate overflow-clip bg-gruen-950 text-weiss">
            <Gitter
              art="acht"
              groesse={96}
              winkel={67.5}
              strich={1.6}
              className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
            />
            <ul
              ref={gruppenRef}
              aria-label={t('leiste')}
              className="relative flex items-end gap-1 px-3 pt-4 max-md:overflow-x-auto md:flex-wrap md:px-6 md:pt-8"
            >
              {gruppen.map((g, i) => (
                <li key={g.uid ?? i} data-wandert={g.uid} className="shrink-0">
                  <button
                    type="button"
                    aria-expanded={i === gruppe}
                    aria-controls={`${basis}-gruppe`}
                    onClick={() => setGruppe(i)}
                    className={cn(
                      'flex min-h-14 druck cursor-pointer items-center gap-2 px-4 font-display text-20 font-bold -outline-offset-4 transition-colors duration-(--dauer-rueckmeldung) md:px-5',
                      i === gruppe ? 'bg-weiss text-tinte outline-tinte' : 'text-weiss outline-weiss hover:bg-gruen-800',
                      fehlerListe.some((x) => x.startsWith(`${i}.`)) && 'underline decoration-koralle decoration-4 underline-offset-8',
                    )}
                  >
                    {g.titel.de || t('ohneName')}
                    <ChevronDown aria-hidden className={cn('size-5 shrink-0', i === gruppe && 'rotate-180')} />
                  </button>
                </li>
              ))}
              <li className="shrink-0">
                <button
                  type="button"
                  disabled={gruppen.length >= 6}
                  onClick={() => {
                    const neu = leererPunkt();
                    setGruppen((alt) => [...alt, { titel: { de: '' }, kinder: [neu], uid: neueBlockId() }]);
                    setGruppe(gruppen.length);
                    setOffen((alt) => new Set(alt).add(neu.uid!));
                    setAnsage(t('hinzugefuegt', { name: t('gruppe', { nr: gruppen.length + 1 }) }));
                  }}
                  className="flex min-h-14 druck cursor-pointer items-center gap-2 px-4 font-bold text-lampe -outline-offset-4 outline-weiss transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus aria-hidden className="size-5" />
                  {t('gruppeHinzufuegen')}
                </button>
              </li>
            </ul>
          </div>
          {gruppen.map((g, i) => {
            if (i !== gruppe) return null;
            const name = t('gruppeName', { nr: i + 1, titel: g.titel.de || t('ohneName') });
            const setzeTitel = (w: MehrsprachigText) => setGruppen((alt) => alt.map((x, k) => (k === i ? { ...x, titel: w } : x)));
            return (
              <section
                key={g.uid ?? i}
                id={`${basis}-gruppe`}
                aria-labelledby={fid(`${i}`)}
                className="flex flex-col gap-5 bg-weiss p-4 pb-6 md:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id={fid(`${i}`)} tabIndex={-1} className="text-30 font-bold outline-none">
                    <span className="sr-only">{t('gruppe', { nr: i + 1 })}: </span>
                    {g.titel.de || t('ohneName')}
                  </h2>
                  {reihenKnoepfe(
                    `g:${i}`,
                    name,
                    i,
                    gruppen.length,
                    (von, nach) => {
                      merkeGruppen(g.uid);
                      setGruppen((alt) => verschiebe(alt, von, nach));
                      setGruppe(nach);
                    },
                    () => {
                      merkeGruppen();
                      setGruppen((alt) => alt.filter((_, k) => k !== i));
                      setGruppe(Math.max(0, i - 1));
                    },
                  )}
                </div>
                <div className="grid items-start gap-x-8 gap-y-4 lg:grid-cols-2">
                  {textFelder((s) => `${i}.titel.${s}`, g.titel, setzeTitel, t('gruppeTitel'), 'de', { pflicht: true, max: 40 })}
                  {uebersetzungen(
                    (s) => textFelder((x) => `${i}.titel.${x}`, g.titel, setzeTitel, t('gruppeTitel'), s, { max: 40 }),
                    fehlerListe.some((x) => x === `${i}.titel.tr` || x === `${i}.titel.en`),
                  )}
                </div>
                {fe(`${i}.kinder`) ? <p className="font-bold text-fehler">{fe(`${i}.kinder`)}</p> : null}
                {punkte(i, g.kinder)}
                {eintragHinzufuegen(i)}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="shadow-s2 max-md:-mx-4">
          {/* Der Fuß im Kleinen, ändert sich beim Schreiben und Verschieben mit */}
          <div aria-hidden className="relative isolate overflow-clip bg-gruen-950 p-5 text-weiss md:p-8">
            <Gitter
              art="acht"
              groesse={131}
              winkel={67.5}
              strich={1.6}
              className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
            />
            <p className="text-16 text-gruen-100">{t('fussVorschau')}</p>
            <ul className="mt-3 grid max-w-160 grid-cols-2 gap-x-8 gap-y-2 text-18">
              {(gruppen[0]?.kinder ?? []).map((p, k) => (
                <li key={p.uid ?? k} className="border-b border-gold pb-2 leading-snug font-bold break-words hyphens-auto">
                  {p.titel.de || t('ohneName')}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-5 bg-weiss p-4 pb-6 md:p-8">
            {punkte(0, gruppen[0]?.kinder ?? [])}
            {eintragHinzufuegen(0)}
          </div>
        </div>
      )}
      <div
        ref={leisteRef}
        className="sticky bottom-0 z-(--ebene-kopf) -mx-4 flex flex-wrap items-center gap-3 border-t border-linie bg-papier px-4 py-3 shadow-s2 md:mx-0 md:rounded-lg md:border"
      >
        <Speichergriff
          gross
          offen={geaendert}
          laeuft={laeuft}
          gespeichert={zustand.gespeichert}
          fertig={tv('editor.stand.fertig')}
          className="max-md:w-full"
        >
          {t('speichern')}
        </Speichergriff>
        <p className="text-16 text-tinte-2">
          {laeuft ? t('speichert') : geaendert ? tv('editor.stand.offen') : zustand.gespeichert ? t('gespeichert') : t('entwurfHinweis')}
        </p>
        <span role="status" className="sr-only">
          {zustand.gespeichert && !laeuft ? <span key={zustand.gespeichert}>{t('gespeichert')}</span> : null}
        </span>
      </div>
      {gezogener ? <Zuggeist geistRef={geistRef}>{gezogener.titel.de || t('ohneName')}</Zuggeist> : null}
    </form>
  );
}
