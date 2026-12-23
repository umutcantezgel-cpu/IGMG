import { ArrowRight, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { ZEILE, ZEILEN_KNOPF } from './stil';
import type { Anzeige, ArtikelAnzeige, ExpertenAnzeige, VideoAnzeige, WissenTexte } from './typen';

/**
 * Zeilen der drei Reiter (Artikel, Videos, Experten; ADR 0055 – vorher Karten). Ohne eigenen Zustand; die Insel öffnet den
 * Dialog über `onOeffnen` und gibt das auslösende Element mit, damit der Fokus nach dem Schließen zurückkehrt. Die ganze
 * Zeile ist die Klickfläche des Knopfs.
 */

function Titel({ titel, gross }: { titel: Anzeige; gross?: boolean }) {
  return (
    <h4
      lang={titel.lang}
      className={klassen(
        'leading-tight font-bold text-balance wrap-break-word hyphens-auto',
        gross ? 'text-30 md:text-display-2' : 'text-20 md:text-30',
      )}
    >
      {titel.text}
    </h4>
  );
}

function Angaben({ children }: { children: ReactNode }) {
  return <p className="flex flex-wrap gap-x-4 text-16 text-tinte-2 md:gap-x-5 md:text-18">{children}</p>;
}

export function ArtikelKarte({
  artikel: a,
  thema,
  texte,
  gross,
  onOeffnen,
}: {
  artikel: ArtikelAnzeige;
  thema: Anzeige;
  /** Der erste Artikel der Liste steht als Aufmacher groß */
  gross?: boolean;
  texte: WissenTexte;
  onOeffnen: (ausloesend: HTMLElement) => void;
}) {
  return (
    <article className={ZEILE}>
      <div className="flex min-w-0 flex-col gap-1 md:gap-2">
        <Titel titel={a.titel} gross={gross} />
        <Angaben>
          <span lang={thema.lang} className="font-bold text-gruen-700">
            {thema.text}
          </span>
          {a.autor ? <span lang={a.autor.lang}>{a.autor.text}</span> : null}
          <span>{a.lesezeit}</span>
          {a.datum ? <span>{a.datum}</span> : null}
        </Angaben>
      </div>
      <button
        type="button"
        aria-label={`${texte.weiterlesen}: ${a.titel.text}`}
        onClick={(e) => onOeffnen(e.currentTarget)}
        className={ZEILEN_KNOPF}
      >
        <ArrowRight aria-hidden className="size-6" />
      </button>
    </article>
  );
}

export function VideoKarte({
  video: v,
  texte,
  onOeffnen,
}: {
  video: VideoAnzeige;
  texte: WissenTexte;
  onOeffnen: (ausloesend: HTMLElement) => void;
}) {
  return (
    <article className={ZEILE}>
      <div className="flex min-w-0 flex-col gap-1 md:gap-2">
        <Titel titel={v.titel} />
        <Angaben>
          {v.dauer ? <span className="font-bold text-gruen-700">{v.dauer}</span> : null}
          <span>{texte.videoHinweis}</span>
        </Angaben>
      </div>
      <button
        type="button"
        aria-label={`${texte.videoAnsehen}: ${v.titel.text}`}
        onClick={(e) => onOeffnen(e.currentTarget)}
        className={ZEILEN_KNOPF}
      >
        <Play aria-hidden className="size-6" />
      </button>
    </article>
  );
}

export function ExpertenKarte({
  experte: e,
  texte,
  onOeffnen,
}: {
  experte: ExpertenAnzeige;
  texte: WissenTexte;
  onOeffnen: (ausloesend: HTMLElement) => void;
}) {
  return (
    <article className={ZEILE}>
      <div className="flex min-w-0 flex-col gap-1 md:gap-2">
        <Titel titel={e.name} />
        <Angaben>
          {e.fachgebiet.text ? (
            <span lang={e.fachgebiet.lang} className="font-bold text-gruen-700">
              {e.fachgebiet.text}
            </span>
          ) : null}
          {e.institution.text ? <span lang={e.institution.lang}>{e.institution.text}</span> : null}
          {e.anzahlArtikel.text ? (
            <span>
              <strong lang={e.anzahlArtikel.lang}>{e.anzahlArtikel.text}</strong> {texte.zahlArtikel}
            </span>
          ) : null}
        </Angaben>
      </div>
      <button
        type="button"
        aria-label={`${texte.mehrErfahren}: ${e.name.text}`}
        onClick={(ev) => onOeffnen(ev.currentTarget)}
        className={ZEILEN_KNOPF}
      >
        <ArrowRight aria-hidden className="size-6" />
      </button>
    </article>
  );
}
