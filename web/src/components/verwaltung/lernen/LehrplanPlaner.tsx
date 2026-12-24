'use client';

import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Eraser,
  GripVertical,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Speichergriff } from '@/components/verwaltung/Speichergriff';
import { fokussiereSichtbar, useLeistenAbstand } from '@/components/verwaltung/speicherleiste';
import {
  aufAusgefallenen,
  ausplanen,
  darfHinein,
  einplanen,
  fortschritt,
  freieTermine,
  nachbarTermin,
  nachMonaten,
  PLAN_GRENZEN,
  planEingabe,
  stufenIn,
  termineJeStufe,
  verschiebe,
  verteileStufen,
  vorschlagFuer,
  type Belegung,
  type PlanEingabe,
  type Themen,
} from '@/lib/lernen/plan';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import type { PlanZustand } from '@/server/actions/lehrplan-planer';
import { blattTeile, Fassung, stufenGlasur } from './planerfliesen';
import { Schuljahresband } from './Schuljahresband';
import { feldKlein, pilleGut, pilleNeutral, pilleWarnung } from './stil';
import { useZiehen, type ZugQuelle } from './ziehen';

export type PlanerStufe = { id: string; nr: number; titel: string; titelTr: string | null };
export type PlanerTerminAnsicht = {
  id: string;
  datum: string;
  zeit: string | null;
  ausgefallen: boolean;
  /** „Sa., 10.01.“ (Ansagen, Auswahl) */
  kurz: string;
  /** „Samstag, 10. Januar“ (Kachel) */
  lang: string;
  thema: string;
  stufen: string[];
};
type Aktion = (vorher: PlanZustand, fd: FormData) => Promise<PlanZustand>;
/** `gesichert`: zuletzt gespeicherter Plan (JSON wie das Feld `plan`); `stand`: Stand der Datenbank, auf dem er beruht. */
type Zustand = Omit<PlanZustand, 'stand'> & { gesichert: string; stand: string };
type Markierung = { stufeId: string; terminId: string | null; n: number };

/** Vergangene Termine liegen in einem `details`: Was darin gebraucht wird, klappt es auf; `dann` läuft, sobald es sichtbar ist. */
function sichtbarDann(el: HTMLElement, dann: () => void) {
  const klappe = el.closest('details');
  if (!klappe || klappe.open) {
    dann();
    return;
  }
  klappe.open = true;
  requestAnimationFrame(() => requestAnimationFrame(dann));
}

/**
 * Lehrplan-Planer (ADR 0054): links die Stufen der Kursart als Karten, rechts die Unterrichtstermine der Gruppe nach
 * Monat und Kalenderwoche. Karte auf einen Termin ziehen = einplanen, Stufe von Termin zu Termin ziehen = verschieben,
 * zurück in die Liste oder auf „Herausnehmen“ = ausplanen (`ziehen.ts`, Pointer Events für Maus, Finger und Stift).
 *
 * Ohne Ziehen geht alles ebenso (WCAG 2.5.7, 2.1.1): je Karte „Einplanen in …“ (nächster freier Termin vorgewählt), je
 * eingeplanter Stufe ein Menü mit „Früher“, „Später“ (samt Datum, über ausgefallene Termine hinweg) und „Herausnehmen“; Alt + Pfeil
 * und Entf an der Stufe. Der Fokus bleibt bei der verschobenen Stufe, jede Änderung sagt eine Live-Region an. Spielerisch, ohne Druck
 * (ADR 0043): Fortschrittsbalken, kurzer Auftritt beim Ablegen (nur ohne reduzierte Bewegung, `tritt-auf`),
 * „Automatisch verteilen“ und „Alles leeren“ mit „Rückgängig“.
 *
 * Schuljahresband (ADR 0055): Alle Termine liegen als Sterne auf einem Band, das oben klebt; ein Stern holt sein Blatt heran und nimmt
 * eine gezogene Stufe an. Vergangene Termine liegen zugeklappt darunter. Am Telefon und Tablet liegen Stufen und Kalenderblätter als
 * Wischreihen.
 *
 * Gespeichert wird gesammelt über die klebende Leiste (`speicherleiste.ts`); beim Verlassen mit ungespeicherten Änderungen
 * fragt der Browser nach. Ohne `aktion` (kein Recht `lehrplan.bearbeiten`, archivierte Gruppe) nur lesen, ohne Ziehen.
 *
 * Gleichzeitiges Bearbeiten: Mit jedem Speichern geht der Stand mit, auf dem die Änderungen beruhen – zuerst der beim
 * Laden (`stand`), danach der, den das Speichern zurückgibt. Hat inzwischen jemand anderes gespeichert, lehnt der Server
 * ab („veraltet“) statt zu überschreiben. Ein neuer `stand` als Eigenschaft (Neurendern der Seite) gilt bewusst nicht:
 * Der Planer zeigt weiter die Belegung vom Laden, und genau auf ihr beruhen seine Änderungen.
 */
export function LehrplanPlaner({
  gruppeId,
  kursart,
  stufen,
  termine,
  monate,
  heute,
  stand: standBeimLaden,
  aktion,
}: {
  gruppeId: string;
  /** Bezeichnung der Kursart (null = Gruppe ohne Kursart) */
  kursart: string | null;
  stufen: PlanerStufe[];
  termine: PlanerTerminAnsicht[];
  /** „JJJJ-MM“ → „Januar 2027“ */
  monate: Record<string, string>;
  heute: string;
  /** Stand des Plans beim Laden (`planStand`, Server) */
  stand: string;
  aktion?: Aktion;
}) {
  const t = useTranslations('verwaltung.planer');
  const ts = useTranslations('verwaltung.editor.stand');
  const basis = useId();
  const bearbeiten = Boolean(aktion);

  const [belegung, setBelegung] = useState<Belegung>(() =>
    Object.fromEntries(termine.filter((x) => x.stufen.length).map((x) => [x.id, x.stufen])),
  );
  const [themen, setThemen] = useState<Themen>(() => Object.fromEntries(termine.filter((x) => x.thema).map((x) => [x.id, x.thema])));
  const [ursprung] = useState(() => JSON.stringify(planEingabe(gruppeId, termine, belegung, themen)));
  const [ansage, setAnsage] = useState({ text: '', n: 0 });
  const [zuletzt, setZuletzt] = useState<Markierung | null>(null);
  const [rueck, setRueck] = useState<{ belegung: Belegung; themen: Themen } | null>(null);
  const [wahl, setWahl] = useState<Record<string, string>>({});
  const [fokus, setFokus] = useState<{ ziele: string[]; n: number } | null>(null);
  const leisteRef = useRef<HTMLFormElement>(null);
  const bestaetigt = useRef<'leeren' | 'verwerfen' | null>(null);
  const gewandert = useRef(false);

  const [zustand, absenden, laeuft] = useActionState<Zustand, FormData>(
    async (vorher, fd) => {
      if (!aktion) return vorher;
      const gesendet = String(fd.get('plan') ?? '');
      let r: PlanZustand;
      try {
        r = await aktion({}, fd);
      } catch {
        // Netz weg oder Serverfehler: nicht in die Fehlerseite – Belegung, Themen und Stand bleiben, erneut speichern geht
        return { fehler: 'unbekannt', gesichert: vorher.gesichert, stand: vorher.stand };
      }
      return r.gespeichert
        ? { ...r, gesichert: gesendet, stand: r.stand ?? vorher.stand }
        : { ...r, gesichert: vorher.gesichert, stand: vorher.stand };
    },
    { gesichert: ursprung, stand: standBeimLaden },
  );

  const entwurf = useMemo(() => JSON.stringify(planEingabe(gruppeId, termine, belegung, themen)), [gruppeId, termine, belegung, themen]);
  const geaendert = bearbeiten && entwurf !== zustand.gesichert;
  const stufeNach = useMemo(() => new Map(stufen.map((s) => [s.id, s])), [stufen]);
  const terminNach = useMemo(() => new Map(termine.map((x) => [x.id, x])), [termine]);
  const monateListe = useMemo(() => nachMonaten(termine), [termine]);
  const vergangen = useMemo(() => nachMonaten(termine.filter((x) => x.datum < heute)), [termine, heute]);
  const kommend = useMemo(() => nachMonaten(termine.filter((x) => x.datum >= heute)), [termine, heute]);
  const stufenIds = useMemo(() => stufen.map((s) => s.id), [stufen]);
  const belegt = termineJeStufe(termine, belegung);
  const zaehler = fortschritt(stufenIds, termine, belegung);
  const offen = stufenIds.filter((s) => !belegt.has(s)).length;
  const frei = freieTermine(termine, belegung, themen, heute).length;
  const ausgefallenBelegt = aufAusgefallenen(termine, belegung);
  const leer = !Object.keys(belegung).length && !Object.values(themen).some((x) => x.trim());

  const id = {
    tile: (terminId: string) => `${basis}-t-${terminId}`,
    chip: (terminId: string, stufeId: string) => `${basis}-c-${terminId}-${stufeId}`,
    karte: (stufeId: string) => `${basis}-k-${stufeId}`,
    wahl: (stufeId: string) => `${basis}-w-${stufeId}`,
    verteilen: `${basis}-verteilen`,
    rueck: `${basis}-rueck`,
    leeren: `${basis}-leeren`,
    speichern: `${basis}-speichern`,
  };
  const nr = (stufeId: string) => stufeNach.get(stufeId)?.nr ?? 0;
  const kurz = (terminId: string) => terminNach.get(terminId)?.kurz ?? '';

  // Klebende Speicherleiste: fokussierte Elemente bleiben über ihr (WCAG 2.4.11)
  useLeistenAbstand(leisteRef);

  // Fokus nach einer Änderung: das erste vorhandene, nicht gesperrte Ziel, ganz ins Bild
  useEffect(() => {
    if (!fokus) return;
    for (const ziel of fokus.ziele) {
      const el = document.getElementById(ziel) as HTMLButtonElement | null;
      if (el && !el.disabled) {
        sichtbarDann(el, () => fokussiereSichtbar(el));
        return;
      }
    }
  }, [fokus]);

  // Ungespeicherte Änderungen: Nachfrage beim Verlassen (Neuladen, Schließen, Links innerhalb der Seite)
  useEffect(() => {
    if (!geaendert) return;
    const vorEntladen = (e: BeforeUnloadEvent) => e.preventDefault();
    const klick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const ziel = new URL(a.href, window.location.href);
      if (ziel.origin !== window.location.origin) return; // fremde Seite: fragt `beforeunload`
      if (ziel.pathname === window.location.pathname && ziel.search === window.location.search) return; // Sprungmarke
      if (!window.confirm(t('verlassen'))) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', vorEntladen);
    window.addEventListener('click', klick, true);
    return () => {
      window.removeEventListener('beforeunload', vorEntladen);
      window.removeEventListener('click', klick, true);
    };
  }, [geaendert, t]);

  const sage = (text: string) => setAnsage((a) => ({ text, n: a.n + 1 }));
  const fokussiere = (...ziele: string[]) => setFokus((f) => ({ ziele, n: (f?.n ?? 0) + 1 }));
  const markiere = (stufeId: string, terminId: string | null) => setZuletzt((m) => ({ stufeId, terminId, n: (m?.n ?? 0) + 1 }));

  /** Einzelne Änderung übernehmen (beendet ein mögliches „Rückgängig“). Nichts geändert → false. */
  const uebernimm = (neu: Belegung, text: string, markierung?: { stufeId: string; terminId: string | null }): boolean => {
    if (neu === belegung) return false;
    setBelegung(neu);
    setRueck(null);
    sage(text);
    if (markierung) markiere(markierung.stufeId, markierung.terminId);
    return true;
  };

  const planeEin = (stufeId: string, terminId: string) => {
    if (
      uebernimm(einplanen(termine, belegung, stufeId, terminId), t('ansage.eingeplant', { nr: nr(stufeId), termin: kurz(terminId) }), {
        stufeId,
        terminId,
      })
    )
      setWahl((w) => {
        const neu = { ...w };
        delete neu[stufeId];
        return neu;
      });
  };

  const verschiebeNach = (stufeId: string, von: string, nach: string) =>
    uebernimm(verschiebe(termine, belegung, stufeId, von, nach), t('ansage.verschoben', { nr: nr(stufeId), termin: kurz(nach) }), {
      stufeId,
      terminId: nach,
    });

  const bewege = (stufeId: string, von: string, richtung: -1 | 1) => {
    const nach = nachbarTermin(termine, belegung, stufeId, von, richtung);
    if (!nach) {
      sage(t(richtung < 0 ? 'ansage.keinFrueher' : 'ansage.keinSpaeter', { nr: nr(stufeId) }));
      return;
    }
    if (verschiebeNach(stufeId, von, nach)) fokussiere(id.chip(nach, stufeId));
  };

  const nimmHeraus = (stufeId: string, terminId: string, mitFokus: boolean) => {
    const liste = stufenIn(belegung, terminId);
    const i = liste.indexOf(stufeId);
    const nachbar = liste[i + 1] ?? liste[i - 1];
    if (
      uebernimm(ausplanen(belegung, stufeId, terminId), t('ansage.entfernt', { nr: nr(stufeId), termin: kurz(terminId) }), {
        stufeId,
        terminId: null,
      }) &&
      mitFokus
    )
      fokussiere(...(nachbar ? [id.chip(terminId, nachbar)] : []), id.tile(terminId));
  };

  const verteile = () => {
    const r = verteileStufen(stufenIds, termine, belegung, themen, heute);
    if (!r.verteilt) return;
    setRueck({ belegung, themen });
    setBelegung(r.belegung);
    setZuletzt(null);
    sage(t('ansage.verteilt', { anzahl: r.verteilt }));
    fokussiere(id.rueck, id.verteilen);
  };

  const leere = () => {
    setRueck({ belegung, themen });
    setBelegung({});
    setThemen({});
    setZuletzt(null);
    sage(t('ansage.geleert'));
  };

  const zurueck = () => {
    if (!rueck) return;
    setBelegung(rueck.belegung);
    setThemen(rueck.themen);
    setRueck(null);
    setZuletzt(null);
    sage(t('ansage.zurueck'));
    fokussiere(id.verteilen, id.leeren, id.speichern);
  };

  const verwirf = () => {
    const alt = JSON.parse(zustand.gesichert) as PlanEingabe;
    setBelegung(Object.fromEntries(alt.termine.filter((x) => x.stufen.length).map((x) => [x.id, x.stufen])));
    setThemen(Object.fromEntries(alt.termine.filter((x) => x.thema).map((x) => [x.id, x.thema])));
    setRueck(null);
    setZuletzt(null);
    sage(t('ansage.verworfen'));
  };

  /** Kalenderblatt ins Bild holen (und anwählen); liegt es bei den vergangenen Terminen, klappen sie auf */
  const zeigeBlatt = (terminId: string, anwaehlen: boolean) => {
    const blatt = document.getElementById(id.tile(terminId));
    if (!blatt) return;
    sichtbarDann(blatt, () => {
      const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (anwaehlen) blatt.focus({ preventScroll: true });
      blatt.scrollIntoView({ block: 'center', inline: 'start', behavior: ruhig ? 'auto' : 'smooth' });
    });
  };

  const { zug, geistRef, griff } = useZiehen({
    darfAblegen: (q, ziel) => {
      if (ziel === 'liste' || ziel === 'entfernen') return q.art === 'chip';
      if (!ziel.startsWith('termin:')) return false;
      const terminId = ziel.slice('termin:'.length);
      return terminId !== q.von && darfHinein(termine, belegung, q.stufeId, terminId);
    },
    ablegen: (q, ziel) => {
      if (ziel === 'liste' || ziel === 'entfernen') {
        if (q.von) nimmHeraus(q.stufeId, q.von, false);
        return;
      }
      const terminId = ziel.slice('termin:'.length);
      if (q.art === 'chip' && q.von) verschiebeNach(q.stufeId, q.von, terminId);
      else planeEin(q.stufeId, terminId);
      // Am Rechner stehen die Stufen fest daneben: Die Seite gleitet zum Blatt, in dem die Stufe jetzt liegt
      if (window.matchMedia('(width >= 80rem)').matches) zeigeBlatt(terminId, false);
    },
    abgebrochen: () => sage(t('ansage.abgebrochen')),
  });
  const griffFuer = (q: ZugQuelle) => (bearbeiten ? griff(q) : {});

  const tasteChip = (e: KeyboardEvent<HTMLLIElement>, stufeId: string, terminId: string) => {
    if (!bearbeiten || e.ctrlKey || e.metaKey) return;
    if (e.altKey && ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const richtung = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      bewege(stufeId, terminId, richtung);
    } else if (e.key === 'Delete' && !e.altKey) {
      e.preventDefault();
      nimmHeraus(stufeId, terminId, true);
    }
  };

  const status = (stufeId: string) => {
    const liste = belegt.get(stufeId) ?? [];
    if (!liste.length) return { text: t('stufen.offen'), liegt: false };
    if (liste.length === 1) return { text: t('stufen.eingeplantAm', { termin: kurz(liste[0]) }), liegt: true };
    return { text: t('stufen.eingeplantMehrfach', { anzahl: liste.length, termin: kurz(liste[0]) }), liegt: true };
  };

  const geist = zug ? stufeNach.get(zug.stufeId) : undefined;
  const bandTermine = termine.map((x) => ({
    id: x.id,
    datum: x.datum,
    lang: x.lang,
    ausgefallen: x.ausgefallen,
    stufen: stufenIn(belegung, x.id).map(nr),
  }));
  const naechster = termine.find((x) => !x.ausgefallen && x.datum >= heute);
  const naechsterId = naechster ? id.tile(naechster.id) : null;

  // In der Wischreihe des laufenden Monats liegt beim Öffnen gleich das nächste Blatt vorn, nicht ein vergangenes
  useEffect(() => {
    const blatt = naechsterId ? document.getElementById(naechsterId) : null;
    const reihe = blatt?.closest<HTMLElement>('[data-blattreihe]');
    if (blatt && reihe && reihe.scrollWidth > reihe.clientWidth)
      reihe.scrollLeft += blatt.getBoundingClientRect().left - reihe.getBoundingClientRect().left - 16;
  }, [naechsterId]);

  /** Menü einer eingeplanten Stufe: Es nennt die Tage, auf die „Früher“ und „Später“ führen. */
  const chipMenue = (stufeId: string, terminId: string) => {
    const name = { nr: nr(stufeId), titel: stufeNach.get(stufeId)?.titel ?? '' };
    const frueher = nachbarTermin(termine, belegung, stufeId, terminId, -1);
    const spaeter = nachbarTermin(termine, belegung, stufeId, terminId, 1);
    return (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            id={id.chip(terminId, stufeId)}
            type="button"
            aria-label={t('chip.menue', name)}
            className="grid size-12 shrink-0 cursor-pointer place-items-center outline-current transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte/15 aria-expanded:bg-tinte/15"
          >
            <Ellipsis aria-hidden className="size-6" />
          </button>
        </DropdownMenuTrigger>
        {/* Nach der Wahl liegt die Stufe woanders: Den Fokus setzt `fokussiere`, nicht das Menü */}
        <DropdownMenuContent
          align="end"
          className="min-w-64"
          onCloseAutoFocus={(e) => {
            if (gewandert.current) e.preventDefault();
            gewandert.current = false;
          }}
        >
          {(
            [
              ['frueher', -1, frueher, ChevronLeft],
              ['spaeter', 1, spaeter, ChevronRight],
            ] as const
          ).map(([k, richtung, nach, Zeichen]) => (
            <DropdownMenuItem
              key={k}
              disabled={!nach}
              className="min-h-12 cursor-pointer gap-3 text-18"
              onSelect={() => {
                gewandert.current = true;
                bewege(stufeId, terminId, richtung);
              }}
            >
              <Zeichen aria-hidden className="size-5" />
              <span className="font-bold">{t(`chip.${k}Kurz`)}</span>
              {nach ? <span className="ml-auto text-16 tabular-nums">{kurz(nach)}</span> : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem
            className="min-h-12 cursor-pointer gap-3 text-18 font-bold"
            onSelect={() => {
              gewandert.current = true;
              nimmHeraus(stufeId, terminId, true);
            }}
          >
            <X aria-hidden className="size-5" />
            {t('chip.entfernenKurz')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const monatsAbschnitt = (m: (typeof monateListe)[number], teil: 'alt' | 'neu') => (
    <section key={m.monat} data-planmonat={m.monat} aria-labelledby={`${basis}-m-${teil}-${m.monat}`} className="flex flex-col gap-4">
      <h3 id={`${basis}-m-${teil}-${m.monat}`} className="border-b-2 border-tinte pb-2 text-24 font-bold md:text-36">
        {monate[m.monat] ?? m.monat}
      </h3>
      <div
        data-blattreihe
        className="planer-wochen relative flex gap-4 max-xl:-mx-4 max-xl:snap-x max-xl:scroll-px-4 max-xl:gap-3 max-xl:overflow-x-auto max-xl:px-4 max-xl:pb-4 xl:flex-col"
      >
        {m.wochen.map((w) => (
          <div key={w.schluessel} className="flex flex-col gap-x-4 gap-y-2 max-xl:shrink-0 xl:grid xl:grid-cols-[4rem_minmax(0,1fr)]">
            <p className="self-start text-18 font-bold text-tinte-2 tabular-nums max-xl:sticky max-xl:left-0 xl:pt-7">
              {t('termine.kw', { woche: w.woche })}
            </p>
            <ul className="flex flex-1 gap-x-4 gap-y-5 max-xl:gap-x-3 xl:grid xl:grid-cols-2">
              {w.termine.map((tm) => {
                const chips = stufenIn(belegung, tm.id);
                const vorbei = tm.datum < heute;
                const istHeute = tm.datum === heute;
                const moeglich =
                  Boolean(zug) && !tm.ausgefallen && zug?.von !== tm.id && darfHinein(termine, belegung, zug?.stufeId ?? '', tm.id);
                const istZiel = zug?.ziel === `termin:${tm.id}`;
                const blatt = blattTeile(tm.lang, tm.datum);
                return (
                  <li
                    key={tm.id}
                    id={id.tile(tm.id)}
                    tabIndex={-1}
                    aria-labelledby={`${id.tile(tm.id)}-k`}
                    data-ablage={bearbeiten && !tm.ausgefallen ? `termin:${tm.id}` : undefined}
                    className={cn(
                      'kalenderblatt flex min-w-0 flex-col gap-2 p-4 pt-6 outline-offset-0 transition-colors max-xl:w-72 max-xl:snap-start md:gap-3 md:pt-7',
                      tm.ausgefallen || vorbei ? 'bg-sand' : 'bg-weiss shadow-s1',
                      moeglich && 'outline-2 outline-gruen-700 outline-dashed',
                      istZiel && 'bg-gruen-100 outline-4 outline-gruen-700',
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        aria-hidden
                        className={cn(
                          'zeit text-48 leading-none md:text-anzeige-64',
                          tm.ausgefallen || vorbei ? 'text-tinte-3' : istHeute ? 'text-koralle' : 'text-tinte',
                          tm.ausgefallen && 'line-through decoration-4',
                        )}
                      >
                        {blatt.tag}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <h4 id={`${id.tile(tm.id)}-k`} className="text-20 leading-tight font-bold">
                          <span className="sr-only">{tm.lang}</span>
                          <span aria-hidden>{blatt.wochentag}</span>
                        </h4>
                        <span className="text-16 text-tinte-2 tabular-nums">
                          <span aria-hidden>{blatt.monat}</span>
                          {tm.zeit ? <span className="block">{t('termine.uhr', { zeit: tm.zeit })}</span> : null}
                        </span>
                      </div>
                      {istHeute ? <span className={pilleGut}>{t('termine.heute')}</span> : null}
                      {vorbei ? <span className={pilleNeutral}>{t('termine.vorbei')}</span> : null}
                      {tm.ausgefallen ? <span className={pilleWarnung}>{t('termine.ausgefallen')}</span> : null}
                    </div>
                    {chips.length ? (
                      <ol aria-label={t('termine.stufenIm', { termin: tm.kurz })} className="flex flex-col gap-2">
                        {chips.map((sid) => {
                          const s = stufeNach.get(sid);
                          const name = { nr: s?.nr ?? 0, titel: s?.titel ?? '' };
                          return (
                            <li
                              key={sid}
                              onKeyDown={(e) => tasteChip(e, sid, tm.id)}
                              className={cn(
                                'flex flex-col gap-1',
                                zuletzt?.stufeId === sid && zuletzt.terminId === tm.id && 'plan-rastet',
                                zug?.art === 'chip' && zug.stufeId === sid && zug.von === tm.id && 'opacity-50',
                              )}
                            >
                              <div
                                className={cn(
                                  'flex min-w-0 items-center gap-2 p-2 pr-1',
                                  stufenGlasur(name.nr),
                                  bearbeiten && 'cursor-grab',
                                )}
                                {...griffFuer({ art: 'chip', stufeId: sid, von: tm.id })}
                              >
                                <span
                                  data-griff
                                  aria-hidden
                                  className={cn('flex min-h-12 shrink-0 items-center gap-0.5 select-none', bearbeiten && 'touch-none')}
                                >
                                  {bearbeiten ? <GripVertical className="size-5" /> : null}
                                  <span className="grid size-11 place-items-center bg-weiss font-display text-18 font-bold text-tinte sternform">
                                    {name.nr}
                                  </span>
                                </span>
                                <span className="min-w-0 flex-1 font-display text-18 leading-tight font-bold text-pretty">
                                  <span className="sr-only">{t('stufen.nummer', { nr: name.nr })}: </span>
                                  {name.titel}
                                </span>
                                {bearbeiten ? chipMenue(sid, tm.id) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="flex items-center gap-3 text-18 text-tinte-2">
                        {tm.ausgefallen ? null : <Fassung ziel={istZiel} bereit={moeglich} />}
                        {tm.ausgefallen ? t('termine.nichtBelegbar') : istZiel ? t('termine.hierAblegen') : t('termine.frei')}
                      </p>
                    )}
                    {bearbeiten ? (
                      <label className="flex flex-col gap-1 text-16 font-bold">
                        <span>
                          {t('termine.thema')}
                          <span className="sr-only">{t('termine.themaName', { termin: tm.lang })}</span>
                        </span>
                        <input
                          value={themen[tm.id] ?? ''}
                          maxLength={PLAN_GRENZEN.thema}
                          placeholder={t('termine.themaPlatzhalter')}
                          onChange={(e) => {
                            const wert = e.target.value;
                            setThemen((alt) => ({ ...alt, [tm.id]: wert }));
                            setRueck(null);
                          }}
                          className="min-h-12 w-full min-w-0 border-b-2 border-rand bg-transparent text-18 font-normal placeholder:text-tinte-3"
                        />
                      </label>
                    ) : themen[tm.id] ? (
                      <p className="text-16">
                        <span className="font-bold">{t('termine.thema')}:</span> {themen[tm.id]}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div data-planer className="flex flex-col gap-6">
      {/* Fortschritt und Werkzeuge */}
      <section
        aria-labelledby={`${basis}-stand`}
        className="relative isolate flex flex-wrap items-center justify-between gap-x-8 gap-y-4 overflow-clip bg-gruen-950 p-5 text-weiss max-md:-mx-4 md:px-6"
      >
        <Gitter
          art="quadrat10"
          groesse={210}
          winkel={54}
          strich={1.6}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-40"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={`${basis}-stand`} className="text-24 font-bold md:text-30">
            {stufen.length
              ? t('fortschritt.text', { eingeplant: zaehler.eingeplant, gesamt: zaehler.gesamt })
              : t('fortschritt.ohneStufen')}
          </h2>
          {stufen.length ? (
            <p id={`${basis}-verteilen-hinweis`} className="max-w-text text-16 text-gruen-100">
              {!offen
                ? t('fortschritt.alle')
                : !zaehler.eingeplant
                  ? t('fortschritt.keine')
                  : bearbeiten
                    ? !frei
                      ? t('werkzeug.keinFreierTermin')
                      : t('werkzeug.verteilenHinweis')
                    : null}
            </p>
          ) : null}
        </div>
        {bearbeiten ? (
          <div role="group" aria-label={t('werkzeug.titel')} className="flex flex-wrap gap-2">
            {stufen.length ? (
              <Button
                id={id.verteilen}
                type="button"
                variant="aufDunkel"
                onClick={verteile}
                disabled={!offen || !frei}
                aria-describedby={`${basis}-verteilen-hinweis`}
              >
                <Sparkles aria-hidden />
                {t('werkzeug.verteilen')}
              </Button>
            ) : null}
            {rueck ? (
              <Button id={id.rueck} type="button" variant="outline" onClick={zurueck}>
                <Undo2 aria-hidden />
                {t('werkzeug.rueckgaengig')}
              </Button>
            ) : null}
            <Dialog>
              <DialogTrigger asChild>
                <Button id={id.leeren} type="button" variant="outline" disabled={leer}>
                  <Eraser aria-hidden />
                  {t('werkzeug.leeren')}
                </Button>
              </DialogTrigger>
              <DialogContent
                showCloseButton={false}
                onCloseAutoFocus={(e) => {
                  if (bestaetigt.current !== 'leeren') return;
                  bestaetigt.current = null;
                  e.preventDefault();
                  document.getElementById(id.rueck)?.focus();
                }}
              >
                <DialogHeader>
                  <DialogTitle className="text-24">{t('werkzeug.leerenTitel')}</DialogTitle>
                  <DialogDescription className="text-18 text-tinte-2">{t('werkzeug.leerenText')}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t('werkzeug.abbrechen')}
                    </Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        bestaetigt.current = 'leeren';
                        leere();
                      }}
                    >
                      <Eraser aria-hidden />
                      {t('werkzeug.leerenJa')}
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        ) : null}
        {ausgefallenBelegt ? (
          <p className={cn(pilleWarnung, 'self-start text-pretty whitespace-normal')}>
            {t('hinweis.ausgefallen', { anzahl: ausgefallenBelegt })}
          </p>
        ) : null}
      </section>
      <Schuljahresband
        termine={bandTermine}
        monate={monate}
        heute={heute}
        naechster={naechster?.id ?? null}
        ablage={bearbeiten}
        ziel={zug?.ziel?.startsWith('termin:') ? zug.ziel.slice('termin:'.length) : null}
        zieht={Boolean(zug)}
        rastet={zuletzt?.terminId ? { terminId: zuletzt.terminId, n: zuletzt.n } : null}
        hole={(terminId) => zeigeBlatt(terminId, true)}
      />
      <p role="status" className="-mt-3 min-h-6 text-18 font-bold text-gruen-800">
        <span key={ansage.n}>{ansage.text}</span>
      </p>

      <div className="planer-spalten grid items-start gap-6 xl:grid-cols-3">
        {/* Stufen */}
        <section
          aria-labelledby={`${basis}-stufen`}
          data-ablage={bearbeiten ? 'liste' : undefined}
          className={cn(
            'flex min-w-0 flex-col gap-4',
            // Klebt neben den Terminen; endet über der Speicherleiste (`--leiste-hoehe`), damit nichts Fokussiertes darunter liegt
            'relative transition-colors xl:sticky xl:top-(--bandhoehe) xl:max-h-[calc(100svh-var(--bandhoehe)-var(--leiste-hoehe,0px))] xl:overflow-y-auto xl:pt-3',
            zug?.ziel === 'liste' && 'bg-fehler-toenung',
          )}
        >
          <h2 id={`${basis}-stufen`} className="text-30 font-bold">
            {kursart ? t('stufen.titelKursart', { kursart }) : t('stufen.titel')}
          </h2>
          {bearbeiten && stufen.length ? <p className="text-16 text-tinte-2">{t('stufen.hinweis')}</p> : null}
          {stufen.length ? (
            <ol className="relative flex gap-4 max-xl:-mx-4 max-xl:snap-x max-xl:scroll-px-4 max-xl:gap-1.5 max-xl:overflow-x-auto max-xl:px-4 max-xl:pb-4 xl:flex-col xl:pr-2 xl:pb-2">
              {stufen.map((s) => {
                const st = status(s.id);
                const gewuenscht = wahl[s.id];
                const gewaehlt =
                  gewuenscht && darfHinein(termine, belegung, s.id, gewuenscht)
                    ? gewuenscht
                    : vorschlagFuer(termine, belegung, themen, s.id, heute);
                return (
                  <li
                    key={s.id}
                    className={cn(
                      'flex min-w-0 flex-col bg-weiss shadow-s1 max-xl:w-[86%] max-xl:max-w-86 max-xl:shrink-0 max-xl:snap-start',
                      zug?.art === 'karte' && zug.stufeId === s.id && 'opacity-60',
                    )}
                  >
                    <div
                      className={cn(
                        'relative isolate flex flex-1 items-start gap-3 overflow-clip p-4',
                        stufenGlasur(s.nr),
                        bearbeiten && 'cursor-grab',
                      )}
                      {...griffFuer({ art: 'karte', stufeId: s.id, von: null })}
                    >
                      <Gitter
                        art="acht"
                        groesse={104}
                        winkel={67.5}
                        strich={1.6}
                        className="absolute inset-0 -z-10 size-full platte-auslauf opacity-40"
                      />
                      <span
                        data-griff
                        aria-hidden
                        className={cn('flex min-h-14 shrink-0 items-center gap-1 select-none', bearbeiten && 'touch-none')}
                      >
                        {bearbeiten ? <GripVertical className="size-6" /> : null}
                        <span className="grid size-14 place-items-center bg-weiss font-display text-24 font-bold text-tinte sternform">
                          {s.nr}
                        </span>
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <h3 className="text-20 leading-tight font-bold text-pretty">
                          <span className="sr-only">{t('stufen.nummer', { nr: s.nr })}: </span>
                          {s.titel}
                        </h3>
                        {s.titelTr ? (
                          <span lang="tr" className="text-16">
                            {s.titelTr}
                          </span>
                        ) : null}
                        <span
                          key={st.text}
                          className={cn(
                            'mt-1 inline-flex items-center gap-1.5 self-start text-16 text-pretty',
                            st.liegt && 'font-bold',
                            zuletzt?.stufeId === s.id && 'tritt-auf',
                          )}
                        >
                          {st.liegt ? <CalendarCheck aria-hidden className="size-4 shrink-0" /> : null}
                          {st.text}
                        </span>
                      </div>
                    </div>
                    {bearbeiten ? (
                      <div className="flex flex-wrap items-end gap-2 p-4">
                        <label className="flex min-w-0 flex-1 basis-40 flex-col gap-1 text-16 font-bold">
                          <span>
                            {t('stufen.einplanenIn')}
                            <span className="sr-only">: {t('stufen.nummer', { nr: s.nr })}</span>
                          </span>
                          <select
                            id={id.wahl(s.id)}
                            value={gewaehlt ?? ''}
                            onChange={(e) => setWahl((w) => ({ ...w, [s.id]: e.target.value }))}
                            disabled={!gewaehlt}
                            className={cn(feldKlein, 'text-16')}
                          >
                            {!gewaehlt ? <option value="">{t('stufen.keinTermin')}</option> : null}
                            {monateListe.map((m) => (
                              <optgroup key={m.monat} label={monate[m.monat] ?? m.monat}>
                                {m.wochen
                                  .flatMap((w) => w.termine)
                                  .filter((x) => !x.ausgefallen)
                                  .map((x) => {
                                    const dabei = stufenIn(belegung, x.id).includes(s.id);
                                    const voll = stufenIn(belegung, x.id).length >= PLAN_GRENZEN.stufenJeTermin;
                                    const zusatz = dabei
                                      ? t('stufen.schonDabei')
                                      : x.datum < heute
                                        ? t('stufen.vorbei')
                                        : stufenIn(belegung, x.id).length
                                          ? t('stufen.belegt')
                                          : null;
                                    return (
                                      <option key={x.id} value={x.id} disabled={dabei || voll}>
                                        {zusatz ? `${x.kurz} · ${zusatz}` : x.kurz}
                                      </option>
                                    );
                                  })}
                              </optgroup>
                            ))}
                          </select>
                        </label>
                        <Button
                          id={id.karte(s.id)}
                          type="button"
                          variant="secondary"
                          disabled={!gewaehlt}
                          aria-label={t('stufen.einplanenAria', { nr: s.nr, titel: s.titel })}
                          onClick={() => {
                            if (!gewaehlt) return;
                            planeEin(s.id, gewaehlt);
                            fokussiere(id.karte(s.id), id.wahl(s.id));
                          }}
                        >
                          <CalendarCheck aria-hidden />
                          {t('stufen.einplanen')}
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-16 text-tinte-2">{t('stufen.leer')}</p>
          )}
          {zug?.art === 'chip' ? (
            <p
              aria-hidden
              className={cn(
                'absolute inset-2 flex items-center justify-center rounded-md border-2 border-dashed p-4 text-center text-18 font-bold text-pretty',
                zug.ziel === 'liste' ? 'border-fehler bg-fehler-toenung text-fehler' : 'border-rand bg-weiss/90 text-tinte-2',
              )}
            >
              {t('stufen.ablegenEntfernen')}
            </p>
          ) : null}
        </section>

        {/* Termine */}
        <section aria-labelledby={`${basis}-termine`} className="flex min-w-0 flex-col gap-5 xl:col-span-2">
          <div className="flex flex-col gap-1">
            <h2 id={`${basis}-termine`} className="text-30 font-bold">
              {t('termine.titel')}
            </h2>
            {bearbeiten && stufen.length ? <p className="text-16 text-tinte-2 pointer-coarse:hidden">{t('termine.hinweis')}</p> : null}
          </div>
          {vergangen.length ? (
            <details open={!kommend.length} className="planer-vergangen">
              <summary>
                <ChevronDown aria-hidden className="size-5" />
                {t('termine.vergangene', { anzahl: termine.filter((x) => x.datum < heute).length })}
              </summary>
              <div className="flex flex-col gap-5 pt-5">{vergangen.map((m) => monatsAbschnitt(m, 'alt'))}</div>
            </details>
          ) : null}
          {kommend.map((m) => monatsAbschnitt(m, 'neu'))}
        </section>
      </div>

      {bearbeiten ? (
        <form
          ref={leisteRef}
          action={absenden}
          aria-label={t('leiste')}
          className="sticky bottom-0 z-(--ebene-kopf) -mx-4 flex flex-wrap items-center gap-3 border-t-2 border-tinte bg-papier px-4 py-3 md:mx-0 md:px-0"
        >
          <input type="hidden" name="plan" value={entwurf} />
          <input type="hidden" name="stand" value={zustand.stand} />
          <Speichergriff
            id={id.speichern}
            gross
            offen={geaendert}
            laeuft={laeuft}
            gespeichert={zustand.gespeichert}
            fertig={ts('fertig')}
            className="max-md:flex-1 max-md:px-4 max-md:text-18"
          >
            {t('speichern')}
          </Speichergriff>
          {zustand.gespeichert && !geaendert && !laeuft ? (
            <NextLink
              href={`/verwaltung/gruppen/${gruppeId}`}
              className="inline-flex min-h-12 items-center gap-2 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
            >
              {t('kopf.zurGruppe')}
              <ArrowRight aria-hidden className="size-5" />
            </NextLink>
          ) : null}
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" disabled={!geaendert || laeuft} className="disabled:hidden max-md:px-4">
                <Undo2 aria-hidden />
                <span className="max-md:sr-only">{t('verwerfen')}</span>
              </Button>
            </DialogTrigger>
            <DialogContent
              showCloseButton={false}
              onCloseAutoFocus={(e) => {
                if (bestaetigt.current !== 'verwerfen') return;
                bestaetigt.current = null;
                e.preventDefault();
                document.getElementById(id.speichern)?.focus();
              }}
            >
              <DialogHeader>
                <DialogTitle className="text-24">{t('verwerfenTitel')}</DialogTitle>
                <DialogDescription className="text-18 text-tinte-2">{t('verwerfenText')}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {t('werkzeug.abbrechen')}
                  </Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      bestaetigt.current = 'verwerfen';
                      verwirf();
                    }}
                  >
                    {t('verwerfenJa')}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {zustand.fehler && !laeuft ? (
            <p role="alert" className="text-16 font-bold text-pretty text-fehler">
              {t(`fehler.${zustand.fehler}`)}
            </p>
          ) : null}
          <p role="status" className="relative text-16 text-tinte-2 max-md:order-first max-md:basis-full max-md:empty:hidden">
            {laeuft ? (
              t('speichert')
            ) : geaendert ? (
              t('ungespeichert')
            ) : zustand.gespeichert ? (
              <span key={zustand.gespeichert} className="tritt-auf inline-block font-bold text-gruen-800">
                {t('gespeichert', { anzahl: zustand.anzahl ?? 0 })}
              </span>
            ) : (
              t('allesGespeichert')
            )}
          </p>
        </form>
      ) : null}

      {/* Geisterbild und Ablage „Herausnehmen“ – nur fürs Ziehen; Tastatur und Knöpfe brauchen sie nicht */}
      {zug && geist ? (
        <div
          ref={geistRef}
          aria-hidden
          className={cn(
            'pointer-events-none fixed top-0 left-0 z-(--ebene-overlay) flex max-w-80 items-center gap-3 p-3 pr-5 font-display text-20 font-bold shadow-s3 motion-safe:-rotate-3',
            stufenGlasur(geist.nr),
          )}
        >
          <span className="grid size-12 shrink-0 place-items-center bg-weiss text-tinte sternform">{geist.nr}</span>
          <span className="min-w-0 truncate">{geist.titel}</span>
        </div>
      ) : null}
      {zug?.art === 'chip' ? (
        <div
          aria-hidden
          data-ablage="entfernen"
          className={cn(
            'fixed bottom-28 left-1/2 z-(--ebene-overlay) flex min-h-14 -translate-x-1/2 items-center gap-2 rounded-pill border-2 border-dashed px-6 font-bold shadow-s2',
            zug.ziel === 'entfernen' ? 'border-fehler bg-fehler-toenung text-fehler' : 'border-rand bg-weiss text-tinte-2',
          )}
        >
          <Trash2 aria-hidden className="size-5" />
          {t('entfernenZone')}
        </div>
      ) : null}
    </div>
  );
}
