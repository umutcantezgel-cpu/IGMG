import { ArrowRight, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { VOLL, ZEILE, ZEILEN_KNOPF } from './stil';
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

/** Voller Punkt: Der Text ist da. Hohler Punkt: Er folgt noch. Der Satz dazu steht einmal über der Liste (`ArtikelLegende`) */
function Textpunkt({ da }: { da: boolean }) {
  return <span aria-hidden className={klassen('textpunkt', !da && 'textpunkt-leer')} />;
}

export function ArtikelLegende({ texte }: { texte: WissenTexte }) {
  return (
    <ul aria-hidden className="flex flex-wrap gap-x-6 gap-y-1 text-16 text-tinte-2 md:text-18">
      <li className="flex items-center gap-2.5">
        <Textpunkt da />
        {texte.artikelDa}
      </li>
      <li className="flex items-center gap-2.5">
        <Textpunkt da={false} />
        {texte.artikelBeispiel}
      </li>
    </ul>
  );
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
          <span className="flex items-center gap-2.5">
            <Textpunkt da={Boolean(a.text)} />
            <span lang={thema.lang} className="font-bold text-gruen-700">
              {thema.text}
            </span>
          </span>
          {a.autor ? <span lang={a.autor.lang}>{a.autor.text}</span> : null}
          {a.text ? <span>{a.lesezeit}</span> : null}
          {a.datum ? <span>{a.datum}</span> : null}
          <span className="sr-only">{a.text ? texte.artikelDa : texte.artikelBeispiel}</span>
        </Angaben>
      </div>
      {a.text ? (
        <button
          type="button"
          aria-label={`${texte.weiterlesen}: ${a.titel.text}`}
          onClick={(e) => onOeffnen(e.currentTarget)}
          className={ZEILEN_KNOPF}
        >
          <ArrowRight aria-hidden className="size-6" />
        </button>
      ) : null}
    </article>
  );
}

/**
 * Aufmacher der Themenseite (ADR 0055, Welle 16): der erste Artikel als aufgeschlagenes Buch. Links Titel und Weg hinein, rechts die
 * Lesezeit und der Anfang des Texts. Beim Heranrollen schlägt sich die Seite auf.
 */
export function ArtikelAufmacher({
  artikel: a,
  texte,
  onOeffnen,
}: {
  artikel: ArtikelAnzeige;
  texte: WissenTexte;
  onOeffnen: (ausloesend: HTMLElement) => void;
}) {
  const minuten = Number.parseInt(a.lesezeit, 10) || 0;
  return (
    <article className="aufschlag group">
      <div className="aufschlag-seite">
        <h3 lang={a.titel.lang} className="aufschlag-titel">
          {a.titel.text}
        </h3>
        {a.autor || a.datum ? (
          <Angaben>
            {a.autor ? <span lang={a.autor.lang}>{a.autor.text}</span> : null}
            {a.datum ? <span>{a.datum}</span> : null}
          </Angaben>
        ) : null}
        {a.text ? (
          <button
            type="button"
            aria-label={`${texte.weiterlesen}: ${a.titel.text}`}
            onClick={(e) => onOeffnen(e.currentTarget)}
            className={klassen(VOLL, 'mt-auto after:absolute after:inset-0 max-md:w-full max-md:justify-center')}
          >
            {texte.weiterlesen}
            <ArrowRight aria-hidden className="size-6" />
          </button>
        ) : null}
      </div>
      {a.text ? (
        <div className="aufschlag-seite aufschlag-rechts">
          {a.lesezeit ? (
            <p className="aufschlag-zeit">
              {minuten ? <span className="zeit text-ziffer leading-none!">{minuten}</span> : null} {a.lesezeit.replace(/^\d+\s*/u, '')}
            </p>
          ) : null}
          <p lang={a.text.lang} className="aufschlag-anfang">
            {a.text.text}
          </p>
        </div>
      ) : (
        // Noch kein Text: leere, linierte Seite mit dem Satz darauf, kein Knopf ins Leere und keine Lesezeit
        <div className="aufschlag-seite aufschlag-rechts" data-leer="">
          <p className="aufschlag-folgt">{texte.artikelBeispiel}</p>
          <span aria-hidden className="aufschlag-zeilen">
            {Array.from({ length: 7 }, (_, k) => (
              <i key={k} />
            ))}
          </span>
        </div>
      )}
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
