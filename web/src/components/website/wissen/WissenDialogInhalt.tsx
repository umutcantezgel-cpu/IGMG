import { Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { DIALOG_FELD, DIALOG_KOPF, VOLL } from './stil';
import type { Anzeige, ArtikelAnzeige, ExpertenAnzeige, VideoAnzeige, WissenTexte } from './typen';

/**
 * Inhalte des nativen Dialogs. Der Rahmen mit Schaltfläche „Schließen“ steht in der Insel; hier nur die drei Fassungen:
 * Kopf als Platte in Zypresse, darunter der Text. Videos bleiben ohne Einbettung (K-14): Es steht ein reiner Link „Auf
 * YouTube ansehen“ (keine Anfrage beim Aufruf), fertig vom Server (`VideoLink`). Angaben, die noch Platzhalter der
 * Gemeinde sind, kommen leer bzw. als `null` an und entfallen samt ihrer Zeile.
 */
function Kopf({ titelId, titel, vorher, children }: { titelId: string; titel: Anzeige; vorher?: ReactNode; children?: ReactNode }) {
  return (
    <div className={DIALOG_KOPF}>
      {vorher}
      <h2 id={titelId} lang={titel.lang} className="text-display-2 font-bold text-balance">
        {titel.text}
      </h2>
      {children}
    </div>
  );
}

export function ArtikelInhalt({
  artikel: x,
  thema,
  titelId,
  aehnlich,
  texte,
  onWechsel,
}: {
  artikel: ArtikelAnzeige;
  thema: Anzeige;
  titelId: string;
  aehnlich: ArtikelAnzeige[];
  texte: WissenTexte;
  onWechsel: (schluessel: string) => void;
}) {
  return (
    <>
      <Kopf
        titelId={titelId}
        titel={x.titel}
        vorher={
          <p className="text-18 font-bold">
            <span lang={thema.lang}>{thema.text}</span> · {x.lesezeit}
          </p>
        }
      >
        {x.autor || x.datum ? (
          <p className="text-18">
            {x.autor ? <span lang={x.autor.lang}>{x.autor.text}</span> : null}
            {x.autor && x.datum ? ' · ' : null}
            {x.datum}
          </p>
        ) : null}
      </Kopf>
      <div className={DIALOG_FELD}>
        <p lang={x.text?.lang} className="max-w-text text-pretty">
          {x.text ? x.text.text : texte.artikelBeispiel}
        </p>
        {/* Ohne ähnliche Artikel (Themenseite mit einem Artikel) entfällt der Abschnitt samt Überschrift */}
        {aehnlich.length ? (
          <div className="mt-3 flex flex-col">
            <h3 className="pb-3 text-24 font-bold">{texte.dialogAehnlich}</h3>
            <ul className="border-b-2 border-tinte">
              {aehnlich.map((s) => (
                <li key={s.schluessel}>
                  <button
                    type="button"
                    aria-label={`${texte.weiterlesen}: ${s.titel.text}`}
                    onClick={() => onWechsel(s.schluessel)}
                    className="flex w-full cursor-pointer flex-col gap-1 border-t-2 border-tinte py-4 text-left transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand"
                  >
                    <span lang={s.titel.lang} className="text-20 leading-tight font-bold">
                      {s.titel.text}
                    </span>
                    <span className="text-18 text-tinte-2">
                      {s.autor ? <span lang={s.autor.lang}>{s.autor.text}</span> : null}
                      {s.autor ? ' · ' : null}
                      {s.lesezeit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </>
  );
}

export function VideoInhalt({ video: v, titelId, texte }: { video: VideoAnzeige; titelId: string; texte: WissenTexte }) {
  return (
    <>
      <Kopf titelId={titelId} titel={v.titel} vorher={<Play aria-hidden className="size-10 text-gold" />}>
        {v.dauer ? <p className="text-18">{v.dauer}</p> : null}
      </Kopf>
      <div className={DIALOG_FELD}>
        {v.link}
        {v.beschreibung.text ? (
          <>
            <h3 className="text-24 font-bold">{texte.dialogBeschreibung}</h3>
            <p lang={v.beschreibung.lang} className="max-w-text text-pretty">
              {v.beschreibung.text}
            </p>
          </>
        ) : null}
      </div>
    </>
  );
}

export function ExpertenInhalt({
  experte: e,
  titelId,
  texte,
  onAlleArtikel,
}: {
  experte: ExpertenAnzeige;
  titelId: string;
  texte: WissenTexte;
  onAlleArtikel: () => void;
}) {
  return (
    <>
      <Kopf titelId={titelId} titel={e.name}>
        {e.fachgebiet.text ? (
          <p lang={e.fachgebiet.lang} className="text-20 font-bold">
            {e.fachgebiet.text}
          </p>
        ) : null}
        {e.institution.text ? (
          <p lang={e.institution.lang} className="text-18">
            {e.institution.text}
          </p>
        ) : null}
      </Kopf>
      <div className={DIALOG_FELD}>
        {e.bio.text ? (
          <>
            <h3 className="text-24 font-bold">{texte.dialogUeber}</h3>
            <p lang={e.bio.lang} className="max-w-text text-pretty">
              {e.bio.text}
            </p>
          </>
        ) : null}
        {e.anzahlArtikel.text ? (
          <p className="flex items-baseline gap-3">
            <strong lang={e.anzahlArtikel.lang} className="zeit text-ziffer">
              {e.anzahlArtikel.text}
            </strong>
            <span>{texte.zahlArtikel}</span>
          </p>
        ) : null}
        <button type="button" onClick={onAlleArtikel} className={VOLL}>
          {texte.dialogArtikelAnzeigen}
        </button>
      </div>
    </>
  );
}
