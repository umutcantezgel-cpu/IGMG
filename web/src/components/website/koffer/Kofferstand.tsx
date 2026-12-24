'use client';

import '@/app/gestaltung/koffer.css';
import { lazy, type ReactNode, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { FrageId } from './fragen';
import type { Gabetexte } from './Gabe';
import { abonniereKoffer, kofferstand, leereKoffer, leseKoffer, merkeNotiz, zeitUndOrt } from './speicher';

const Gabe = lazy(() => import('./Gabe'));

const FELDER = ['jahr', 'ort', 'text'] as const;
const feld = (dialog: Element, name: string) =>
  dialog.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${(dialog as HTMLElement).dataset.frage}-${name}"]`);

/** Trägt den gemerkten Stand ein: Farbe der Dinge, Text der Felder, Zeilen des Hefts. Alles davon hat der Server gerendert. */
function zeige(tisch: Element) {
  const inhalt = leseKoffer();
  const koffer = tisch.querySelector<HTMLElement>('.koffer');
  if (koffer) koffer.dataset.da = Object.keys(inhalt).join(' ');
  tisch.querySelectorAll<HTMLDialogElement>('[data-frage]').forEach((d) => {
    const n = inhalt[d.dataset.frage as FrageId];
    for (const f of FELDER) {
      const el = feld(d, f);
      if (el && el !== document.activeElement) el.value = n?.[f] ?? '';
    }
  });
  tisch.querySelectorAll<HTMLElement>('[data-heft]').forEach((h) => {
    const n = inhalt[h.dataset.heft as FrageId];
    // Lange Antworten stehen im Heft kleiner und ohne Umbrüche, damit nichts abgeschnitten wird
    const lang = (n?.text?.length ?? 0) > 220 || (n?.text?.split('\n').length ?? 0) > 4;
    if (n?.text) h.dataset.voll = lang ? 'lang' : '';
    else delete h.dataset.voll;
    const [zeit, notiz] = [h.querySelector('.fragenheft-zeit'), h.querySelector('.fragenheft-notiz')];
    zeit?.setAttribute('data-wert', n ? zeitUndOrt(n) : '');
    if (notiz) notiz.textContent = (lang ? n?.text?.split(/\n+/).join(' · ') : n?.text) ?? '';
  });
}

/** Das Ding springt aus dem Koffer auf die Bühne seiner Frage: Es beginnt dort und so groß, wie es im Koffer liegt. */
function hebeHeraus(aus: Element | null, dialog: Element) {
  const ziel = dialog.querySelector<SVGElement>('.kofferfrage-ding');
  if (!aus || !ziel) return;
  const [a, b] = [aus.getBoundingClientRect(), ziel.getBoundingClientRect()];
  ziel.style.setProperty('--flug-x', `${a.x + a.width / 2 - b.x - b.width / 2}px`);
  ziel.style.setProperty('--flug-y', `${a.y + a.height / 2 - b.y - b.height / 2}px`);
  ziel.style.setProperty('--flug-g', String(a.width / b.width));
}

export type Kofferfrage = { id: FrageId; name: string; frage: string };

/**
 * Das Gedächtnis des Koffers und seine Tasche: Als Heft drucken geht immer, „Der Gemeinde geben“ und „Alles löschen“ kommen dazu,
 * sobald etwas erzählt ist. Gemerkt wird bei jedem Tippen, nur in diesem Browser. Farbe bekommt ein Ding erst, wenn seine Frage
 * zugeht: So sieht man, wie es eingepackt wird.
 */
export function Kofferstand({
  kontakt,
  fragen,
  texte,
  drucken,
  geben,
  loeschen,
}: {
  kontakt: string;
  fragen: Kofferfrage[];
  texte: {
    hinweis: string;
    geraet: string;
    loeschenFrage: string;
    loeschenJa: string;
    loeschenNein: string;
    geloescht: string;
    schliessen: string;
    gabe: Gabetexte;
    brief: { betreff: string; anfang: string };
  };
  drucken: ReactNode;
  geben: ReactNode;
  loeschen: ReactNode;
}) {
  const da = useSyncExternalStore(abonniereKoffer, kofferstand, () => '') !== '';
  const [loescht, setLoescht] = useState(false);
  const [gibt, setGibt] = useState(false);
  const [leer, setLeer] = useState(false);
  const tasche = useRef<HTMLDivElement>(null);
  const druckknopf = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const tisch = tasche.current?.closest('.koffer-tisch');
    if (!tisch) return;
    zeige(tisch);
    const tippt = (e: Event) => {
      const dialog = (e.target as Element).closest<HTMLElement>('[data-frage]');
      if (!dialog) return;
      merkeNotiz(dialog.dataset.frage as FrageId, Object.fromEntries(FELDER.map((f) => [f, feld(dialog, f)?.value ?? ''])));
    };
    const oeffnet = (e: Event) => {
      const knopf = (e.target as Element).closest<HTMLElement>('[data-ding]');
      const dialog = tisch.querySelector<HTMLDialogElement>(`[data-frage="${knopf?.dataset.ding}"]`);
      if (!knopf || !dialog || dialog.open) return;
      // Der Browser öffnete die Frage auch selbst (`commandfor`), ältere aber nicht, und keiner ließe das Ding fliegen
      e.preventDefault();
      dialog.showModal();
      hebeHeraus(knopf.querySelector('svg'), dialog);
    };
    // `close` steigt nicht auf, deshalb beim Hinabsteigen
    const zu = (e: Event) => {
      const id = (e.target as HTMLElement).dataset.frage;
      if (!id) return;
      zeige(tisch);
      tisch.querySelector<HTMLElement>(`[data-ding="${id}"]`)?.focus({ preventScroll: true });
    };
    const anderswo = () => zeige(tisch);
    tisch.addEventListener('input', tippt);
    tisch.addEventListener('click', oeffnet);
    tisch.addEventListener('close', zu, true);
    window.addEventListener('storage', anderswo);
    return () => {
      tisch.removeEventListener('input', tippt);
      tisch.removeEventListener('click', oeffnet);
      tisch.removeEventListener('close', zu, true);
      window.removeEventListener('storage', anderswo);
    };
  }, []);

  const raeumeAus = () => {
    leereKoffer();
    const tisch = tasche.current?.closest('.koffer-tisch');
    if (tisch) zeige(tisch);
    setLoescht(false);
    setLeer(true);
    druckknopf.current?.focus({ preventScroll: true });
  };

  const verweis =
    'inline-flex min-h-12 cursor-pointer items-center gap-2 text-18 font-bold text-weiss underline decoration-minze decoration-2 underline-offset-6 outline-weiss hover:decoration-weiss';
  return (
    <div ref={tasche} className="koffer-tasche text-weiss">
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
        <button
          ref={druckknopf}
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-14 druck cursor-pointer items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-lampe"
        >
          {drucken}
        </button>
        {da ? (
          <button type="button" onClick={() => setGibt(true)} className={verweis}>
            {geben}
          </button>
        ) : null}
      </div>
      <p className="max-w-text text-16 leading-snug text-gruen-100">{texte.hinweis}</p>
      <div className="flex min-h-12 flex-wrap items-center gap-x-6">
        {da && loescht ? (
          <>
            <p role="alert" className="text-18 font-bold">
              {texte.loeschenFrage}
            </p>
            {/* „Behalten“ zuerst: Es ist derselbe Knopf wie eben „Alles löschen“, trägt also den Fokus, und ein doppelter Tipp löscht nichts */}
            <button type="button" onClick={() => setLoescht(false)} className={verweis}>
              {texte.loeschenNein}
            </button>
            <button type="button" onClick={(e) => e.detail < 2 && raeumeAus()} className={verweis}>
              {texte.loeschenJa}
            </button>
          </>
        ) : (
          <>
            <p role="status" className="text-16">
              {leer && !da ? texte.geloescht : texte.geraet}
            </p>
            {da ? (
              <button type="button" onClick={() => setLoescht(true)} className={verweis}>
                {loeschen}
              </button>
            ) : null}
          </>
        )}
      </div>
      {gibt ? (
        <Suspense fallback={null}>
          <Gabe
            kontakt={kontakt}
            fragen={fragen}
            texte={texte.gabe}
            brief={texte.brief}
            schliessen={texte.schliessen}
            onZu={() => setGibt(false)}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
