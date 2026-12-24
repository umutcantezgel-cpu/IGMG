'use client';

import '@/app/gestaltung/register.css';
import '@/app/gestaltung/themen.css';
import { ArrowRight, FileText, Info, Play, Search, Users, X } from 'lucide-react';
import NextLink from 'next/link';
import { type CSSProperties, type KeyboardEvent, type MouseEvent, useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { gleite, ladeBewegung, merkeFeld } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';
import { LeereWand } from '../LeereWand';
import { ReiterWort } from '../ReiterWort';
import { ArtikelInhalt, ExpertenInhalt, VideoInhalt } from './WissenDialogInhalt';
import { SUCHZEILE } from '../../formular/suchzeile';
import { ZEILE } from './stil';
import { ArtikelAufmacher, ArtikelKarte, ExpertenKarte, VideoKarte } from './WissenKarten';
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
  /** Namen der Themen (Angabe an den Artikeln und im Dialog); auf der Übersicht mit Adresse, dann findet sie die Suche. */
  themen: ThemaAnzeige[];
  /** Artikel und Videos: auf der Übersicht alle, auf der Themenseite die des Themas. */
  artikel: ArtikelAnzeige[];
  videos: VideoAnzeige[];
  /** Experten gelten für alle Themen. */
  experten: ExpertenAnzeige[];
  /** Übersicht: Darüber steht schon eine Überschrift (die Themenwand), die Suche steht ab lg links neben den Inhalten. */
  uebersicht?: boolean;
  /** Reiter beim Öffnen; Vorgabe Artikel. */
  start?: Reiter;
};

const REITER_ICON = { artikel: FileText, videos: Play, experten: Users } as const;

type Dialog = { art: 'artikel' | 'video' | 'experte'; schluessel: string };

/** Ab so vielen Artikeln und Videos lohnen Suche und Reiter; darunter steht alles untereinander auf einen Blick da. */
const SUCHE_AB = 5;

/**
 * Artikel, Videos und Experten mit Dialogen – für die Übersicht (`WissenInsel`) und für die Themenseite. Bei wenigen Einträgen liegt der
 * erste Artikel als offenes Buch da, darunter der Rest; ab `SUCHE_AB` kommen Suche und Reiter von selbst dazu (Welle 25). Alle Felder
 * stehen bereits im HTML; inaktive Reiter tragen nur `hidden`.
 * Tastatur nach WAI-ARIA: Pfeiltasten, Pos1 und Ende. Dialoge sind native `<dialog>`-Elemente mit Fokusrückgabe. Videos
 * werden nie eingebettet (K-14). Ohne Experten gibt es den Reiter nicht.
 */
export function WissenInhalte({ sprache, texte, themen, artikel, videos, experten, uebersicht, start }: WissenInhalteProps) {
  const id = useId();
  const [suche, setSuche] = useState('');
  // Nur was Einträge hat, bekommt einen Reiter; der erste davon steht am Anfang vorn
  const reiterListe = REITER.filter((r) => ({ artikel, videos, experten })[r].length);
  const [reiter, setReiter] = useState<Reiter>(start ?? reiterListe[0] ?? 'artikel');
  /** Seite, von der das neue Feld kommt (1 rechts, -1 links); 0 beim ersten Laden: Dann steht es sofort da. */
  const [seite, setSeite] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  /** Im Dialog zum ähnlichen Artikel gewechselt: Sein Inhalt kommt von rechts herein */
  const [gewechselt, setGewechselt] = useState(false);
  const huelle = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const suchfeld = useRef<HTMLInputElement>(null);
  const ausloeser = useRef<HTMLElement | null>(null);
  const reiterKnoepfe = useRef<Record<Reiter, HTMLButtonElement | null>>({ artikel: null, videos: null, experten: null });

  // Der native Dialog öffnet, sobald ein Eintrag gewählt ist, und schließt, sobald keiner mehr gewählt ist.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (dialog && !d.open) d.showModal();
    if (!dialog && d.open) d.close();
  }, [dialog]);

  useEffect(ladeBewegung, []);

  // Vor der Hydrierung getippt (langsames Netz): Der Browser behält den Text, das Ereignis kam nie an – einmal nachholen
  useEffect(() => {
    const bild = requestAnimationFrame(() => {
      if (suchfeld.current?.value) setSuche(suchfeld.current.value);
    });
    return () => cancelAnimationFrame(bild);
  }, []);

  const themaVon = (schluessel: string): Anzeige => themen.find((t) => t.schluessel === schluessel)?.label ?? { text: schluessel };
  const suchbegriff = suche.trim().toLocaleLowerCase(sprache);
  const passt = (titel: string, weiter = '') =>
    !suchbegriff || titel.toLocaleLowerCase(sprache).includes(suchbegriff) || weiter.toLocaleLowerCase(sprache).includes(suchbegriff);
  // Suche wirkt auf Themen, Artikel (Titel, Autor) und Videos (Titel); Experten bleiben unverändert (Blatt INTERAKTIONEN 1).
  const gefThemen = suchbegriff ? themen.filter((th) => th.href && passt(th.label.text)) : [];
  const gefArtikel = artikel.filter((a) => passt(a.titel.text, a.autor?.text));
  const gefVideos = videos.filter((v) => passt(v.titel.text));

  const artikelOffen = dialog?.art === 'artikel' ? artikel.find((a) => a.schluessel === dialog.schluessel) : undefined;
  const videoOffen = dialog?.art === 'video' ? videos.find((v) => v.schluessel === dialog.schluessel) : undefined;
  const expertOffen = dialog?.art === 'experte' ? experten.find((e) => e.schluessel === dialog.schluessel) : undefined;
  const aehnlich = artikelOffen
    ? gefArtikel.filter((a) => a.thema === artikelOffen.thema && a.schluessel !== artikelOffen.schluessel).slice(0, 2)
    : [];

  // Kein leeres Bedienelement: Was es nicht gibt, hat weder Reiter noch Feld (Experten, solange ihre Namen Platzhalter sind).
  const viele = artikel.length + videos.length >= SUCHE_AB;
  const mitReitern = viele && reiterListe.length > 1;
  // Auf der Übersicht steht die Themenwand mit ihrer Überschrift darüber, auf der Themenseite gleich der Seitentitel
  const Ebene = uebersicht ? 'h3' : 'h2';
  const reiterText: Record<Reiter, string> = {
    artikel: texte.reiterArtikel,
    videos: texte.reiterVideos,
    experten: texte.reiterExperten,
  };
  const titelId = `${id}-dialog-titel`;

  function zeige(ziel: Reiter) {
    if (ziel === reiter) return;
    const ruecke = merkeFeld(huelle.current);
    flushSync(() => {
      setSeite(REITER.indexOf(ziel) > REITER.indexOf(reiter) ? 1 : -1);
      setReiter(ziel);
    });
    ruecke?.();
  }

  const feld = (r: Reiter) => ({
    id: `${id}-feld-${r}`,
    ...(mitReitern ? { role: 'tabpanel', 'aria-labelledby': `${id}-reiter-${r}`, hidden: reiter !== r } : {}),
    className: reiter === r && seite ? 'reiterfeld' : undefined,
    style: { '--seite': seite || 1 } as CSSProperties,
  });

  function oeffne(d: Dialog, ausloesend: HTMLElement) {
    ausloeser.current = ausloesend;
    setGewechselt(false);
    setDialog(d);
  }

  /** Weiter zum ähnlichen Artikel: Der Dialog beginnt wieder oben, der Fokus steht auf der neuen Überschrift */
  function wechsleArtikel(schluessel: string) {
    flushSync(() => {
      setGewechselt(true);
      setDialog({ art: 'artikel', schluessel });
    });
    dialogRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById(titelId)?.focus({ preventScroll: true });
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
    // Ohne Reiter liegen die Artikel weiter oben: Der Fokus geht zum ersten
    ausloeser.current =
      reiterKnoepfe.current.artikel ?? document.getElementById(`${id}-feld-artikel`)?.querySelector<HTMLElement>('article button') ?? null;
    if (mitReitern) zeige('artikel');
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
    zeige(neu);
    reiterKnoepfe.current[neu]?.focus();
  }

  // Steht ein passendes Thema da, genügt für die leere Liste darunter eine Zeile
  const leer = (text: string) =>
    gefThemen.length ? (
      <p className="py-3 text-20 text-tinte-2">{text}</p>
    ) : (
      <LeereWand>
        <p className="max-w-text text-24 leading-snug font-bold md:text-30">{text}</p>
      </LeereWand>
    );

  return (
    <div className={uebersicht && viele ? 'themeninhalt' : 'flex min-w-0 flex-col gap-4 md:gap-8'}>
      {viele ? (
        <div className="relative self-start">
          <label htmlFor={`${id}-suche`} className="sr-only">
            {texte.suchLabel}
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-0 size-7 -translate-y-1/2 text-gruen-700" />
          <input
            ref={suchfeld}
            id={`${id}-suche`}
            type="search"
            value={suche}
            onChange={(e) => {
              const wert = e.target.value;
              gleite(huelle.current, () => flushSync(() => setSuche(wert)), { abbild: false });
            }}
            placeholder={texte.suchPlatzhalter}
            className={SUCHZEILE}
          />
        </div>
      ) : null}

      <div ref={huelle} className="-mx-1 flex min-w-0 flex-col overflow-x-clip px-1">
        {/* Angesagt vor „Keine Artikel gefunden“: Sonst hört man nur, dass nichts da ist */}
        <p role="status" className="sr-only">
          {gefThemen.length ? `${texte.suchThemen}: ${gefThemen.map((th) => th.label.text).join(', ')}` : null}
        </p>
        {gefThemen.length ? (
          <div className="pb-6 md:pb-8">
            <h3 id={`${id}-themen`} className="text-18 font-bold text-tinte-2 md:text-20">
              {texte.suchThemen}
            </h3>
            <ul aria-labelledby={`${id}-themen`}>
              {gefThemen.map((th) => (
                <li key={th.schluessel} data-gleitet={`thema-${th.schluessel}`} className={ZEILE}>
                  <NextLink
                    href={th.href ?? ''}
                    prefetch={false}
                    lang={th.label.lang}
                    className="text-20 leading-tight font-bold text-tinte no-underline after:absolute after:inset-0 hover:text-tinte md:text-30"
                  >
                    {th.label.text}
                    {th.marke ? <span className="ms-3 text-18 font-normal text-tinte-2">{th.marke}</span> : null}
                  </NextLink>
                  <ArrowRight aria-hidden className="size-6 text-gruen-700" />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {mitReitern ? (
          <div className="relative">
            <span aria-hidden className="absolute inset-x-0 bottom-3 h-0.5 bg-tinte" />
            <div
              role="tablist"
              aria-label={texte.reiterGruppe}
              className="relative -mx-1 flex max-w-full scrollbar-none gap-x-7 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-3 md:gap-x-10"
            >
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
                    onClick={() => zeige(r)}
                    onKeyDown={(e) => reiterTaste(e, i)}
                    className={klassen(
                      'reiter relative inline-flex min-h-14 shrink-0 druck cursor-pointer items-center gap-2.5 font-display text-24 leading-tight whitespace-nowrap -outline-offset-2 transition-colors duration-(--dauer-rueckmeldung) md:min-h-16 md:text-30',
                      ist ? 'font-bold text-tinte' : 'font-medium text-tinte-2 hover:text-tinte',
                    )}
                  >
                    <Icon aria-hidden className="size-6" />
                    <ReiterWort>{reiterText[r]}</ReiterWort>
                  </button>
                );
              })}
              <span aria-hidden className="reiter-strich" />
              <span aria-hidden className="reiter-stern" />
            </div>
          </div>
        ) : null}

        {artikel.length ? (
          <div {...feld('artikel')}>
            {/* Liegt nur ein Artikel da, ist das Buch selbst die Überschrift */}
            <Ebene
              className={
                artikel.length > 1 ? klassen('text-18 font-bold text-tinte-2 md:text-20', mitReitern && 'pt-4 md:pt-6') : 'sr-only'
              }
            >
              {texte.artikelTitel}
            </Ebene>
            <div role="status" data-gleitet={gefArtikel.length === 0 ? 'leer-artikel' : undefined}>
              {gefArtikel.length === 0 ? leer(texte.artikelLeer) : null}
            </div>
            <ul>
              {gefArtikel.map((a, i) => {
                const auf = (ausloesend: HTMLElement) => oeffne({ art: 'artikel', schluessel: a.schluessel }, ausloesend);
                return (
                  <li key={a.schluessel} data-gleitet={`artikel-${a.schluessel}`}>
                    {i === 0 && !(uebersicht && viele) ? (
                      <ArtikelAufmacher artikel={a} texte={texte} onOeffnen={auf} />
                    ) : (
                      <ArtikelKarte artikel={a} thema={themaVon(a.thema)} texte={texte} gross={i === 0} onOeffnen={auf} />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {videos.length ? (
          <div {...feld('videos')}>
            {mitReitern ? null : <Ebene className="text-24 leading-tight font-bold md:text-30">{texte.reiterVideos}</Ebene>}
            <div role="status" data-gleitet={gefVideos.length === 0 ? 'leer-videos' : undefined}>
              {gefVideos.length === 0 ? leer(texte.videosLeer) : null}
            </div>
            <ul className={mitReitern ? undefined : 'lg:grid lg:grid-cols-2 lg:gap-x-16'}>
              {gefVideos.map((v) => (
                <li key={v.schluessel} data-gleitet={`video-${v.schluessel}`}>
                  <VideoKarte
                    video={v}
                    texte={texte}
                    onOeffnen={(ausloesend) => oeffne({ art: 'video', schluessel: v.schluessel }, ausloesend)}
                  />
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {experten.length ? (
          <div {...feld('experten')}>
            <div className="flex flex-wrap items-center gap-3 pt-6">
              <Ebene className="text-20 font-bold text-tinte-2">{texte.expertenTitel}</Ebene>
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
          <div className="relative overflow-x-clip rounded-lg bg-papier">
            <button
              type="button"
              aria-label={texte.schliessen}
              onClick={schliesse}
              className="absolute top-4 right-4 inline-flex size-12 druck cursor-pointer items-center justify-center rounded-pill bg-weiss text-tinte outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gold"
            >
              <X aria-hidden className="size-6" />
            </button>
            {artikelOffen ? (
              <div
                key={artikelOffen.schluessel}
                className={gewechselt ? 'reiterfeld' : undefined}
                style={{ '--seite': 1 } as CSSProperties}
              >
                <ArtikelInhalt
                  artikel={artikelOffen}
                  thema={themaVon(artikelOffen.thema)}
                  titelId={titelId}
                  aehnlich={aehnlich}
                  texte={texte}
                  onWechsel={wechsleArtikel}
                />
              </div>
            ) : null}
            {videoOffen ? <VideoInhalt video={videoOffen} titelId={titelId} texte={texte} /> : null}
            {expertOffen ? <ExpertenInhalt experte={expertOffen} titelId={titelId} texte={texte} onAlleArtikel={alleArtikel} /> : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
