'use client';

import { ArrowDown, ArrowUp, ChevronDown, ChevronsDownUp, ChevronsUpDown, Plus, Trash2, Undo2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useReihenzug, Zuggeist, Zuggriff } from '@/components/verwaltung/bewegung/Reihenzug';
import { useWandern } from '@/components/verwaltung/bewegung/useWandern';
import type { BildAuswahl } from '@/components/verwaltung/richtext/typen';
import { Klappe } from '@/components/verwaltung/Klappe';
import { fokussiereSichtbar } from '@/components/verwaltung/speicherleiste';
import { BLOCK_TYPEN, neuerBlock, uebersetzungsstand, type Block, type BlockTyp } from '@/lib/validierung/bloecke';
import { cn } from '@/lib/utils';
import { BausteinFelder, hatUebersetzbareTexte } from './BausteinFelder';
import { Bausteinbild } from './Bausteinbild';
import type { EditorOptionen } from './typen';

/**
 * Bausteinliste des Seiten-Editors (ADR 0032): Hinzufügen über eine Auswahl großer Kacheln, Aufklappen über den Kopf,
 * Verschieben mit den Knöpfen ↑ ↓ (Tastatur) oder am Griff, Bausteine und Bauplan wandern dabei mit (`useWandern`), Entfernen mit „Rückgängig“. Nach jeder Aktion bleibt der
 * Fokus an einer sinnvollen Stelle und eine Live-Region sagt, was passiert ist (K-11). Jeder Baustein trägt sein Schema
 * (`Bausteinbild`, ADR 0055); auf großen Bildschirmen steht daneben der Bauplan: die ganze Seite im Kleinen.
 */

/** Reiner Text eines Tiptap-Dokuments (für die einzeilige Vorschau), höchstens `max` Zeichen. */
function textAus(knoten: unknown, max = 160): string {
  const teile: string[] = [];
  let laenge = 0;
  const besuche = (k: unknown) => {
    if (laenge >= max || !k || typeof k !== 'object') return;
    const { text, content } = k as { text?: unknown; content?: unknown };
    if (typeof text === 'string') {
      teile.push(text);
      laenge += text.length;
    }
    if (Array.isArray(content)) {
      for (const c of content) {
        besuche(c);
        // Absätze und Listenpunkte durch Leerzeichen trennen
        if (teile.length && !teile[teile.length - 1].endsWith(' ')) teile.push(' ');
      }
    }
  };
  besuche(knoten);
  return teile.join('').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Einzeilige Vorschau eines Bausteins für den Kopf der Karte (Titel, Anfang des Textes oder die Stelle). */
function zusammenfassung(b: Block): string {
  switch (b.typ) {
    case 'text':
      return textAus(b.inhalt.de);
    case 'aufruf':
      return b.titel.de;
    case 'bild':
      return b.unterschrift.de || b.alt.de;
    case 'download':
      return b.titel.de;
    case 'vers':
      return `${b.sure}:${b.von}${b.bis !== b.von ? `–${b.bis}` : ''}`;
    case 'hadith':
      return b.nummer;
    case 'faq':
      return (
        b.titel.de ||
        b.eintraege
          .map((e) => e.frage.de)
          .filter(Boolean)
          .join(' · ')
      );
    case 'spalten':
      return (
        b.titel.de ||
        b.spalten
          .map((x) => x.titel.de)
          .filter(Boolean)
          .join(' · ')
      );
    case 'galerie':
    case 'termine':
    case 'nachrichten':
    case 'kontakt':
    case 'gebetszeiten':
      return b.titel.de;
    default:
      return '';
  }
}

/**
 * Wie viele der beiden Übersetzungen (Türkisch, Englisch) sind für den Baustein vollständig? Ohne deutschen Text gibt
 * es noch nichts zu übersetzen: dann 0 (`uebersetzungsstand` meldet für „keine Texte“ 100 %, ein deutscher Probetitel
 * ohne Übersetzung macht diesen Fall erkennbar).
 */
function fertigeUebersetzungen(b: Block): number {
  const nurBaustein = uebersetzungsstand({ de: '' }, null, [b]);
  const mitProbe = uebersetzungsstand({ de: '-' }, null, [b]);
  if (nurBaustein.tr === 100 && mitProbe.tr === 0) return 0;
  return (['tr', 'en'] as const).filter((s) => nurBaustein[s] === 100).length;
}

/** Symbolknöpfe im Kopf eines Bausteins (Name über aria-label, Tooltip über title): 48 px, ab 1024 px 44 px (K-11). */
const KNOPF = 'size-12 min-h-12 lg:size-11 lg:min-h-11';

type Fokus = { id: string; ziel: 'oben' | 'unten' | 'kopf' } | { id: 'rueckgaengig'; ziel: 'knopf' } | null;

export function BausteinListe({
  bloecke,
  setzeBloecke,
  optionen,
  bildAuswahl,
  feldId,
  fehlerText,
  hatFehler,
  startZu = false,
  seitentitel,
}: {
  bloecke: Block[];
  setzeBloecke: (f: (alt: Block[]) => Block[]) => void;
  optionen: EditorOptionen;
  bildAuswahl: BildAuswahl;
  /** Element-ID eines Bausteinfelds („block:<id>:<pfad>“). */
  feldId: (schluessel: string) => string;
  /** Übersetzter Fehlertext zu „block:<id>:<pfad>“. */
  fehlerText: (schluessel: string) => string | undefined;
  /** Hat der Baustein (ID) Fehler? Optional nur in Türkisch/Englisch. */
  hatFehler: (id: string, nurUebersetzung?: boolean) => boolean;
  /** Bestehende Seiten öffnen mit zugeklappten Bausteinen (SB-1); neu hinzugefügte stehen offen. */
  startZu?: boolean;
  /** Titel der Seite, oben auf dem Bauplan */
  seitentitel: string;
}) {
  const t = useTranslations('verwaltung.seiten.baustein');
  const basis = useId();
  const [auswahlOffen, setAuswahlOffen] = useState(false);
  const [zu, setZu] = useState<ReadonlySet<string>>(() => new Set(startZu ? bloecke.map((b) => b.id) : []));
  const [ansage, setAnsage] = useState('');
  const [entfernt, setEntfernt] = useState<{ block: Block; index: number } | null>(null);
  // Fokusziel nach dem nächsten Zeichnen (Element-ID); in Ereignissen gesetzt, im Effekt gelesen
  const fokusZiel = useRef<string | null>(null);
  const [uebersetzungen, setUebersetzungen] = useState<ReadonlySet<string>>(new Set());
  const uebersetzungZeigen = (id: string) => uebersetzungen.has(id) || hatFehler(id, true);
  const hinzufuegenRef = useRef<HTMLButtonElement>(null);
  const anzahl = bloecke.length;
  /** Element-ID eines Knopfs oder Kopfs („oben“, „unten“, „kopf“) bzw. des Rückgängig-Knopfs. */
  const eid = (blockId: string, ziel: string) => `${basis}-${blockId}-${ziel}`;
  const setFokus = (f: Fokus) => {
    fokusZiel.current = f ? (f.id === 'rueckgaengig' ? eid('rueckgaengig', 'knopf') : eid(f.id, f.ziel)) : null;
  };

  // Fokus nach dem Neuzeichnen setzen (das Element existiert erst dann an der neuen Stelle) und ganz ins Bild holen,
  // über der Speicherleiste des Formulars (WCAG 2.4.11, `speicherleiste.ts`). Ist der Knopf jetzt gesperrt (oben/unten
  // am Rand), bekommt der Kopf des Bausteins den Fokus.
  useLayoutEffect(() => {
    const ziel = fokusZiel.current;
    if (!ziel) return;
    fokusZiel.current = null;
    const el = document.getElementById(ziel) as HTMLButtonElement | null;
    fokussiereSichtbar(el && !el.disabled ? el : document.getElementById(ziel.replace(/-(oben|unten)$/, '-kopf')));
  }, [bloecke, entfernt]);

  const listeRef = useRef<HTMLOListElement>(null);
  const planRef = useRef<HTMLOListElement>(null);
  const merkeListe = useWandern(listeRef);
  const merkePlan = useWandern(planRef);
  /** Zuletzt abgelegter Baustein: Sein Griff rastet ein; `nr` spielt das bei jedem Ablegen neu */
  const [abgelegt, setAbgelegt] = useState<{ id: string; nr: number }>();

  const name = (b: Block, i: number) => t('bausteinName', { nr: i + 1, typ: t(`typ.${b.typ}.name`) });

  function setzeAn(i: number, ziel: number, geist: Element | null = null) {
    if (i < 0 || ziel < 0 || ziel >= anzahl) return;
    const b = bloecke[i];
    merkeListe(b.id, { ab: geist });
    merkePlan(b.id);
    setzeBloecke((alt) => {
      const neu = alt.filter((x) => x.id !== b.id);
      neu.splice(ziel, 0, alt[i]);
      return neu;
    });
    setAnsage(t('verschoben', { typ: t(`typ.${b.typ}.name`), nr: ziel + 1, anzahl }));
    return b;
  }

  function verschieben(i: number, richtung: -1 | 1) {
    const b = setzeAn(i, i + richtung);
    if (b) setFokus({ id: b.id, ziel: richtung === -1 ? 'oben' : 'unten' });
  }

  const { gezogen, geistRef, griff, reihe } = useReihenzug(
    bloecke.map((b) => b.id),
    (von, nach, geist) => {
      const b = setzeAn(von, nach, geist);
      if (b) setAbgelegt((alt) => ({ id: b.id, nr: (alt?.nr ?? 0) + 1 }));
    },
  );
  const gezogener = bloecke[gezogen];

  function entfernen(i: number) {
    const b = bloecke[i];
    merkeListe();
    merkePlan();
    setzeBloecke((alt) => alt.filter((x) => x.id !== b.id));
    setEntfernt({ block: b, index: i });
    setAnsage(t('entferntAnsage', { typ: t(`typ.${b.typ}.name`) }));
    setFokus({ id: 'rueckgaengig', ziel: 'knopf' });
  }

  function rueckgaengig() {
    if (!entfernt) return;
    const { block, index } = entfernt;
    merkeListe();
    merkePlan();
    setzeBloecke((alt) => [...alt.slice(0, index), block, ...alt.slice(index)]);
    setEntfernt(null);
    setAnsage(t('zurueckAnsage', { typ: t(`typ.${block.typ}.name`) }));
    setFokus({ id: block.id, ziel: 'kopf' });
  }

  function hinzufuegen(typ: BlockTyp) {
    const b = neuerBlock(typ);
    setzeBloecke((alt) => [...alt, b]);
    setAuswahlOffen(false);
    setEntfernt(null);
    setAnsage(t('hinzugefuegt', { typ: t(`typ.${typ}.name`), nr: anzahl + 1 }));
    setFokus({ id: b.id, ziel: 'kopf' });
  }

  const alleZu = anzahl > 0 && bloecke.every((b) => zu.has(b.id));
  function alleUmschalten() {
    setZu(alleZu ? new Set() : new Set(bloecke.map((b) => b.id)));
    setAnsage(t(alleZu ? 'alleAufgeklappt' : 'alleZugeklappt'));
  }

  function umschalten(id: string) {
    setZu((alt) => {
      const neu = new Set(alt);
      if (neu.has(id)) neu.delete(id);
      else neu.add(id);
      return neu;
    });
  }

  /** Vom Plan zum Baustein: aufklappen und den Kopf in den Blick holen */
  function zeigen(id: string) {
    setZu((alt) => new Set([...alt].filter((x) => x !== id)));
    requestAnimationFrame(() => fokussiereSichtbar(document.getElementById(eid(id, 'kopf'))));
  }

  return (
    <div className={cn('grid gap-x-10', anzahl > 0 && 'menu:grid-cols-[minmax(0,1fr)_13rem]')}>
      <div className="flex min-w-0 flex-col gap-4">
        <p role="status" aria-live="polite" className="sr-only">
          {ansage}
        </p>
        {anzahl > 1 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-12 self-end px-3"
            aria-expanded={!alleZu}
            onClick={alleUmschalten}
          >
            {alleZu ? <ChevronsUpDown aria-hidden /> : <ChevronsDownUp aria-hidden />}
            {t(alleZu ? 'alleAufklappen' : 'alleZuklappen')}
          </Button>
        ) : null}
        {anzahl === 0 ? (
          <p className="max-w-einleitung text-18 text-tinte-2">{t('keine')}</p>
        ) : (
          <ol ref={listeRef} className="flex flex-col border-b-2 border-tinte max-md:-mx-4 max-md:px-4">
            {bloecke.map((b, i) => {
              const fehler = hatFehler(b.id);
              // Ein Baustein mit Fehlern bleibt offen, damit die Sprungverweise der Fehlerliste ihr Ziel finden
              const offen = !zu.has(b.id) || fehler;
              const kurz = zusammenfassung(b);
              const fid = (pfad: string) => feldId(`block:${b.id}:${pfad}`);
              const fe = (pfad: string) => fehlerText(`block:${b.id}:${pfad}`);
              const koerperId = `${basis}-${b.id}-koerper`;
              return (
                <li
                  key={b.id}
                  {...reihe(b.id)}
                  className={cn(
                    'zugreihe border-t-2 max-md:-mx-4',
                    fehler ? 'border-fehler' : 'border-tinte',
                    offen ? 'bg-weiss shadow-s2' : 'bg-papier',
                  )}
                  aria-labelledby={eid(b.id, 'kopf')}
                >
                  {/* Kopf (SE-5, SB-3, SB-6): Der Titel selbst klappt auf und zu (Akkordeon, Chevron rechts); daneben nur
                    noch ↑ ↓ als Symbolpaar und abgesetzt der Papierkorb – ruhig wie die Pfeile, Erdrot erst bei Zeiger
                    oder Tastaturfokus. Auf dem Telefon stehen die drei Knöpfe in eigener Zeile rechts unter dem Titel. */}
                  <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-2', offen && 'border-b border-rand')}>
                    <h3 className="flex min-w-0 flex-1 basis-60 font-text text-18 leading-tight font-bold tracking-normal">
                      <button
                        id={eid(b.id, 'kopf')}
                        type="button"
                        aria-expanded={offen}
                        aria-controls={koerperId}
                        onClick={() => umschalten(b.id)}
                        className="flex min-h-16 w-full min-w-0 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-50 motion-reduce:transition-none md:gap-5"
                      >
                        <Bausteinbild typ={b.typ} className="h-12 w-24 shrink-0 shadow-s1 md:h-16 md:w-32" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="font-display text-20">
                            <span className="text-tinte-2">{t('nummer', { nr: i + 1 })} · </span>
                            {t(`typ.${b.typ}.name`)}
                          </span>
                          {kurz ? <span className="truncate text-16 font-normal text-tinte-2">{kurz}</span> : null}
                        </span>
                        {fehler ? (
                          <span className="shrink-0 rounded-pill bg-fehler-toenung px-3 py-0.5 text-16 font-bold text-fehler">
                            {t('fehlerMarke')}
                          </span>
                        ) : null}
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            'size-6 shrink-0 text-gruen-700 transition-transform duration-(--dauer-wechsel) motion-reduce:transition-none',
                            offen && 'rotate-180',
                          )}
                        />
                      </button>
                    </h3>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      <Zuggriff
                        key={abgelegt?.id === b.id ? abgelegt.nr : 0}
                        {...griff(b.id)}
                        className={cn(abgelegt?.id === b.id && 'plan-rastet')}
                      />
                      <Button
                        id={eid(b.id, 'oben')}
                        type="button"
                        variant="outline"
                        size="icon"
                        className={KNOPF}
                        disabled={i === 0}
                        onClick={() => verschieben(i, -1)}
                        title={t('nachOben')}
                        aria-label={t('nachObenName', { name: name(b, i) })}
                      >
                        <ArrowUp aria-hidden />
                      </Button>
                      <Button
                        id={eid(b.id, 'unten')}
                        type="button"
                        variant="outline"
                        size="icon"
                        className={KNOPF}
                        disabled={i === anzahl - 1}
                        onClick={() => verschieben(i, 1)}
                        title={t('nachUnten')}
                        aria-label={t('nachUntenName', { name: name(b, i) })}
                      >
                        <ArrowDown aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className={cn(
                          KNOPF,
                          'ml-4 border-rand text-tinte-2 hover:border-fehler hover:bg-fehler-toenung hover:text-fehler focus-visible:border-fehler focus-visible:bg-fehler-toenung focus-visible:text-fehler',
                        )}
                        onClick={() => entfernen(i)}
                        title={t('entfernen')}
                        aria-label={t('entfernenName', { name: name(b, i) })}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </div>
                  <div id={koerperId} hidden={!offen} className="flex flex-col gap-4 p-4 md:p-6">
                    <BausteinFelder
                      block={b}
                      sprache="de"
                      aendern={aendernFuer(b.id, setzeBloecke)}
                      optionen={optionen}
                      bildAuswahl={bildAuswahl}
                      fid={fid}
                      fehler={fe}
                    />
                    {hatUebersetzbareTexte(b) ? (
                      <Klappe
                        titel={t('uebersetzungen')}
                        stand={t('uebersetzungStand', { anzahl: fertigeUebersetzungen(b) })}
                        className="border-t border-rand py-1"
                        open={uebersetzungZeigen(b.id)}
                        onToggle={(e) => {
                          const auf = e.currentTarget.open;
                          setUebersetzungen((alt) => {
                            const neu = new Set(alt);
                            if (auf) neu.add(b.id);
                            else neu.delete(b.id);
                            return neu;
                          });
                        }}
                      >
                        <p className="text-16 text-tinte-2">{t('uebersetzungenHinweis')}</p>
                        {/* Erst beim Öffnen zeichnen: spart zwei Texteditoren je Baustein */}
                        {uebersetzungZeigen(b.id) ? (
                          <div className="mt-4 mb-3 grid gap-6 lg:grid-cols-2">
                            {(['tr', 'en'] as const).map((s) => (
                              <fieldset key={s} className="flex min-w-0 flex-col gap-4">
                                <legend className="mb-2 font-bold">{t(`sprache.${s}`)}</legend>
                                <BausteinFelder
                                  block={b}
                                  sprache={s}
                                  aendern={aendernFuer(b.id, setzeBloecke)}
                                  optionen={optionen}
                                  bildAuswahl={bildAuswahl}
                                  fid={fid}
                                  fehler={fe}
                                />
                              </fieldset>
                            ))}
                          </div>
                        ) : null}
                      </Klappe>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {entfernt ? (
          <div className="flex flex-wrap items-center gap-3 rounded-md bg-sand px-4 py-2 text-tinte">
            <span className="font-bold">{t('entfernt', { typ: t(`typ.${entfernt.block.typ}.name`) })}</span>
            <Button id={eid('rueckgaengig', 'knopf')} type="button" variant="outline" size="sm" className="min-h-12" onClick={rueckgaengig}>
              <Undo2 aria-hidden />
              {t('rueckgaengig')}
            </Button>
          </div>
        ) : null}

        <div className="flex flex-col gap-3">
          <Button
            ref={hinzufuegenRef}
            type="button"
            variant="secondary"
            size="lg"
            className="self-start"
            aria-expanded={auswahlOffen}
            aria-controls={`${basis}-auswahl`}
            onClick={() => setAuswahlOffen((o) => !o)}
          >
            {auswahlOffen ? <X aria-hidden /> : <Plus aria-hidden />}
            {auswahlOffen ? t('auswahlSchliessen') : t('hinzufuegen')}
          </Button>
          <div
            id={`${basis}-auswahl`}
            hidden={!auswahlOffen}
            role="group"
            aria-label={t('auswahlTitel')}
            className="tritt-auf bg-gruen-950 px-4 py-6 text-weiss max-md:-mx-4 md:p-8"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setAuswahlOffen(false);
                hinzufuegenRef.current?.focus();
              }
            }}
          >
            <p className="mb-5 font-display text-24 leading-tight font-bold md:text-30">{t('auswahlTitel')}</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
              {BLOCK_TYPEN.map((typ) => {
                return (
                  <li key={typ}>
                    <button
                      type="button"
                      onClick={() => hinzufuegen(typ)}
                      className="group flex h-full w-full druck cursor-pointer flex-col gap-2 text-left focus-visible:outline-gold"
                    >
                      <Bausteinbild typ={typ} className="aspect-2/1 w-full outline-0 outline-offset-4 outline-gold group-hover:outline-3" />
                      <span className="font-display text-18 leading-tight font-bold decoration-gold decoration-2 underline-offset-4 group-hover:underline md:text-20">
                        {t(`typ.${typ}.name`)}
                      </span>
                      <span className="text-16 leading-snug text-gruen-100">{t(`typ.${typ}.beschreibung`)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      {anzahl > 0 ? (
        <nav aria-label={t('plan')} className="max-menu:hidden">
          <div className="sticky top-6 flex max-h-[calc(100svh-9rem)] flex-col overflow-y-auto bg-weiss p-3 shadow-s2">
            <p className="mb-2 border-t-6 border-gruen-950 pt-2 font-display text-18 leading-tight font-bold text-balance">
              {seitentitel || t('plan')}
            </p>
            <ol ref={planRef} className="flex flex-col gap-1.5">
              {bloecke.map((b, i) => (
                <li key={b.id} data-wandert={b.id}>
                  <a
                    href={`#${eid(b.id, 'kopf')}`}
                    aria-label={t('planZu', { name: name(b, i) })}
                    onClick={(e) => {
                      e.preventDefault();
                      zeigen(b.id);
                    }}
                    className={cn(
                      'block outline-offset-2 outline-gruen-700 hover:outline-3',
                      hatFehler(b.id) && 'outline-3 outline-fehler',
                    )}
                  >
                    <Bausteinbild typ={b.typ} className={cn('w-full', b.typ === 'trenner' ? 'h-6' : 'aspect-2/1')} />
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>
      ) : null}
      {gezogener ? (
        <Zuggeist geistRef={geistRef}>
          <Bausteinbild typ={gezogener.typ} className="h-12 w-24 shrink-0" />
          {t(`typ.${gezogener.typ}.name`)}
        </Zuggeist>
      ) : null}
    </div>
  );
}

/** Änderungsfunktion für einen Baustein über seine ID (stabil gegenüber Verschieben). */
function aendernFuer(id: string, setzeBloecke: (f: (alt: Block[]) => Block[]) => void) {
  return (neu: (b: Block) => Block) => setzeBloecke((alt) => alt.map((x) => (x.id === id ? neu(x) : x)));
}
