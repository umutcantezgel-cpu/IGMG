'use client';

import { FileText, Info, Play, Search, Users, X } from 'lucide-react';
import { type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { ArtikelInhalt, ExpertenInhalt, VideoInhalt } from './WissenDialogInhalt';
import { ArtikelKarte, ExpertenKarte, VideoKarte } from './WissenKarten';
import {
  type Anzeige,
  type ArtikelAnzeige,
  type ExpertenAnzeige,
  REITER,
  type Reiter,
  type ThemaAnzeige,
  type VideoAnzeige,
  type WissenTexte,
} from './typen';

export type WissenInhalteProps = {
  /** BCP-47-Kennung der Sprache, für Groß- und Kleinschreibung beim Suchen (Türkisch: İ und ı). */
  sprache: string;
  texte: WissenTexte;
  /** Namen der Themen (Angabe an den Artikeln und im Dialog). */
  themen: ThemaAnzeige[];
  /** Artikel und Videos, bereits nach Thema gefiltert. */
  artikel: ArtikelAnzeige[];
  videos: VideoAnzeige[];
  /** Experten gelten für alle Themen: Der Filter wirkt nur auf Artikel und Videos. */
  experten: ExpertenAnzeige[];
  /**
   * Zustandsgrafik „leer“ für „keine Treffer“, vom Server fertig gerendert: Die Grafik (Achtstern mit Lucide-Pfaden) bleibt so
   * aus dem Client-Bundle (K-12, Welle 3 – JS-Grenze der Wissensseiten).
   */
  leerGrafik?: ReactNode;
  /** Suchfeld auch bei wenigen Einträgen (Übersicht: Der Filter ändert die Zahl laufend). */
  mitSuche?: boolean;
  /** Reiter beim Öffnen; Vorgabe Artikel. */
  start?: Reiter;
  /** Zeile über den Reitern, z. B. das gewählte Thema. */
  kopf?: ReactNode;
};

const REITER_ICON = { artikel: FileText, videos: Play, experten: Users } as const;

type Dialog = { art: 'artikel' | 'video' | 'experte'; schluessel: string };

/** Ab so vielen Artikeln und Videos lohnt die Suche; darunter steht alles auf einen Blick da. */
const SUCHE_AB = 5;

/**
 * Suche und Reiter Artikel, Videos und Experten mit Dialogen – für die Übersicht (`WissenInsel` gibt die nach Thema
 * gefilterten Listen) und für die Themenseite. Alle Felder stehen bereits im HTML; inaktive Reiter tragen nur `hidden`.
 * Tastatur nach WAI-ARIA: Pfeiltasten, Pos1 und Ende. Dialoge sind native `<dialog>`-Elemente mit Fokusrückgabe. Videos
 * werden nie eingebettet (K-14). Ohne Experten gibt es den Reiter nicht.
 */
export function WissenInhalte({
  sprache,
  texte,
  themen,
  artikel,
  videos,
  experten,
  leerGrafik,
  mitSuche,
  start,
  kopf,
}: WissenInhalteProps) {
  const id = useId();
  const [suche, setSuche] = useState('');
  const [reiter, setReiter] = useState<Reiter>(start ?? 'artikel');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ausloeser = useRef<HTMLElement | null>(null);
  const reiterKnoepfe = useRef<Record<Reiter, HTMLButtonElement | null>>({ artikel: null, videos: null, experten: null });

  // Der native Dialog öffnet, sobald ein Eintrag gewählt ist, und schließt, sobald keiner mehr gewählt ist.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (dialog && !d.open) d.showModal();
    if (!dialog && d.open) d.close();
  }, [dialog]);

  const themaVon = (schluessel: string): Anzeige => themen.find((t) => t.schluessel === schluessel)?.label ?? { text: schluessel };
  const suchbegriff = suche.trim().toLocaleLowerCase(sprache);
  const passt = (titel: string, weiter = '') =>
    !suchbegriff || titel.toLocaleLowerCase(sprache).includes(suchbegriff) || weiter.toLocaleLowerCase(sprache).includes(suchbegriff);
  // Suche wirkt auf Artikel (Titel, Autor) und Videos (Titel); Experten bleiben unverändert (Blatt INTERAKTIONEN 1).
  const gefArtikel = artikel.filter((a) => passt(a.titel.text, a.autor?.text));
  const gefVideos = videos.filter((v) => passt(v.titel.text));

  const artikelOffen = dialog?.art === 'artikel' ? artikel.find((a) => a.schluessel === dialog.schluessel) : undefined;
  const videoOffen = dialog?.art === 'video' ? videos.find((v) => v.schluessel === dialog.schluessel) : undefined;
  const expertOffen = dialog?.art === 'experte' ? experten.find((e) => e.schluessel === dialog.schluessel) : undefined;
  const aehnlich = artikelOffen
    ? gefArtikel.filter((a) => a.thema === artikelOffen.thema && a.schluessel !== artikelOffen.schluessel).slice(0, 2)
    : [];

  // Ohne Experten (solange ihre Namen Platzhalter der Gemeinde sind) entfällt der Reiter samt Feld
  const reiterListe = experten.length ? REITER : REITER.filter((r) => r !== 'experten');
  const reiterText: Record<Reiter, string> = {
    artikel: texte.reiterArtikel,
    videos: texte.reiterVideos,
    experten: texte.reiterExperten,
  };
  const titelId = `${id}-dialog-titel`;

  function oeffne(d: Dialog, ausloesend: HTMLElement) {
    ausloeser.current = ausloesend;
    setDialog(d);
  }

  function schliesse() {
    dialogRef.current?.close();
  }

  // Nach dem Schließen (Schaltfläche, Escape oder Klick auf den Hintergrund) den Fokus zum auslösenden Element setzen.
  // Ist es verborgen, geht der Fokus auf den aktuellen Reiter (WCAG 2.4.3).
  function nachSchliessen() {
    setDialog(null);
    const ziel = ausloeser.current;
    ausloeser.current = null;
    if (ziel && ziel.isConnected && !ziel.closest('[hidden]')) ziel.focus();
    else reiterKnoepfe.current[reiter]?.focus();
  }

  function hintergrundKlick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) schliesse();
  }

  function alleArtikel() {
    ausloeser.current = reiterKnoepfe.current.artikel;
    setReiter('artikel');
    schliesse();
  }

  function reiterTaste(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const letzte = reiterListe.length - 1;
    let ziel: number;
    switch (e.key) {
      case 'ArrowRight':
        ziel = index >= letzte ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        ziel = index <= 0 ? letzte : index - 1;
        break;
      case 'Home':
        ziel = 0;
        break;
      case 'End':
        ziel = letzte;
        break;
      default:
        return;
    }
    e.preventDefault();
    const neu = reiterListe[ziel];
    setReiter(neu);
    reiterKnoepfe.current[neu]?.focus();
  }

  const leer = (text: string) => (
    <div className="flex flex-col items-start gap-5 py-10">
      {leerGrafik}
      <p className="max-w-text text-24 leading-snug font-bold">{text}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      {mitSuche || artikel.length + videos.length > SUCHE_AB ? (
        <div className="relative">
          <label htmlFor={`${id}-suche`} className="sr-only">
            {texte.suchLabel}
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-kobalt" />
          <input
            id={`${id}-suche`}
            type="search"
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            placeholder={texte.suchPlatzhalter}
            className="min-h-14 w-full rounded-pill border-2 border-tinte bg-weiss py-2 pr-6 pl-14 text-20 text-ellipsis placeholder:text-tinte-3 md:min-h-16"
          />
        </div>
      ) : null}

      {kopf}

      <div className="flex flex-col">
        <div role="tablist" aria-label={texte.reiterGruppe} className="flex max-w-full flex-wrap gap-x-8 border-b-2 border-tinte">
          {reiterListe.map((r, i) => {
            const ist = reiter === r;
            const Icon = REITER_ICON[r];
            return (
              <button
                key={r}
                ref={(el) => {
                  reiterKnoepfe.current[r] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-reiter-${r}`}
                aria-selected={ist}
                aria-controls={`${id}-feld-${r}`}
                tabIndex={ist ? 0 : -1}
                onClick={() => setReiter(r)}
                onKeyDown={(e) => reiterTaste(e, i)}
                className={klassen(
                  'relative inline-flex min-h-14 cursor-pointer items-center gap-2.5 text-24 font-bold transition-colors duration-(--dauer-rueckmeldung)',
                  ist ? 'text-kobalt' : 'text-tinte-2 hover:text-kobalt',
                )}
              >
                <Icon aria-hidden className="size-6" />
                {reiterText[r]}
                {ist ? <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-kobalt" /> : null}
              </button>
            );
          })}
        </div>

        <div id={`${id}-feld-artikel`} role="tabpanel" aria-labelledby={`${id}-reiter-artikel`} hidden={reiter !== 'artikel'}>
          <h3 className="pt-4 text-18 font-bold text-tinte-2 md:pt-6 md:text-20">{texte.artikelTitel}</h3>
          <div role="status">{gefArtikel.length === 0 ? leer(texte.artikelLeer) : null}</div>
          <ul>
            {gefArtikel.map((a, i) => (
              <li key={a.schluessel}>
                <ArtikelKarte
                  artikel={a}
                  thema={themaVon(a.thema)}
                  texte={texte}
                  gross={i === 0}
                  onOeffnen={(ausloesend) => oeffne({ art: 'artikel', schluessel: a.schluessel }, ausloesend)}
                />
              </li>
            ))}
          </ul>
        </div>

        <div id={`${id}-feld-videos`} role="tabpanel" aria-labelledby={`${id}-reiter-videos`} hidden={reiter !== 'videos'}>
          <div role="status">{gefVideos.length === 0 ? leer(texte.videosLeer) : null}</div>
          <ul>
            {gefVideos.map((v) => (
              <li key={v.schluessel}>
                <VideoKarte
                  video={v}
                  texte={texte}
                  onOeffnen={(ausloesend) => oeffne({ art: 'video', schluessel: v.schluessel }, ausloesend)}
                />
              </li>
            ))}
          </ul>
        </div>

        {experten.length ? (
          <div id={`${id}-feld-experten`} role="tabpanel" aria-labelledby={`${id}-reiter-experten`} hidden={reiter !== 'experten'}>
            <div className="flex flex-wrap items-center gap-3 pt-6">
              <h3 className="text-20 font-bold text-tinte-2">{texte.expertenTitel}</h3>
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-warnung-toenung px-3 py-1 text-16 font-bold text-warnung">
                <Info aria-hidden className="size-4" />
                {texte.expertenBadge}
              </span>
            </div>
            <ul>
              {experten.map((e) => (
                <li key={e.schluessel}>
                  <ExpertenKarte
                    experte={e}
                    texte={texte}
                    onOeffnen={(ausloesend) => oeffne({ art: 'experte', schluessel: e.schluessel }, ausloesend)}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={titelId}
        onClose={nachSchliessen}
        onClick={hintergrundKlick}
        className="m-auto max-h-full w-full max-w-188 overflow-y-auto bg-transparent p-4 text-tinte backdrop:bg-tinte/70"
      >
        {dialog ? (
          <div className="relative rounded-lg bg-papier">
            <button
              type="button"
              aria-label={texte.schliessen}
              onClick={schliesse}
              className="absolute top-4 right-4 inline-flex size-12 druck cursor-pointer items-center justify-center rounded-pill bg-weiss text-tinte outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gold"
            >
              <X aria-hidden className="size-6" />
            </button>
            {artikelOffen ? (
              <ArtikelInhalt
                artikel={artikelOffen}
                thema={themaVon(artikelOffen.thema)}
                titelId={titelId}
                aehnlich={aehnlich}
                texte={texte}
                onWechsel={(schluessel) => setDialog({ art: 'artikel', schluessel })}
              />
            ) : null}
            {videoOffen ? <VideoInhalt video={videoOffen} titelId={titelId} texte={texte} /> : null}
            {expertOffen ? <ExpertenInhalt experte={expertOffen} titelId={titelId} texte={texte} onAlleArtikel={alleArtikel} /> : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
