'use client';

import '@/app/gestaltung/modell.css';
import { ArrowDown, Share2 } from 'lucide-react';
import { type CSSProperties, type ReactNode, useState, useSyncExternalStore } from 'react';
import { GEBETE, type Gebet } from '@/lib/gebetszeiten/typen';
import { adresse, alsAnker, ANFANG, ausAnker, EIGENER_TON, type Entwurf, NAME_LAENGE, tonName, type Ton } from '@/lib/ornament/entwurf';
import { flaeche, FLAECHEN, FORM, form, GLASUREN, mitte, musterAus, nummer, ring, WAND } from '@/lib/ornament/werkstatt';

export type ModellTexte = {
  name: string;
  platz: string;
  ersatz: string;
  farbe: string;
  toene: Record<Ton, string>;
  himmel: string;
  gebete: Record<Gebet, string>;
  anfragen: string;
  teilen: string;
  kopiert: string;
  fehler: string;
  unterschrift: string;
  notiz: string;
  willkommen: string;
  beitreten: string;
  punkte: string[];
};

const abonniere = (neu: () => void) => {
  window.addEventListener('hashchange', neu);
  return () => window.removeEventListener('hashchange', neu);
};
/** Der zuletzt geöffnete Entwurf bleibt, auch wenn „#anfrage“ ihn in der Adresse ablöst */
let gemerkt = '';
const lies = () => {
  if (ausAnker(window.location.hash)) gemerkt = window.location.hash;
  return gemerkt;
};
const fuelle = (text: string, werte: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => werte[k] ?? '');

/** Die drei Formen der Wand einmal, jede um ihre Mitte; die Wand setzt sie 162-mal ein */
const FORMEN = (['stern', 'kern', 'feld'] as const).map((art) => ({ art, d: form(nummer({ art, zeile: 0, spalte: 0 }), FORM.start).d }));
const ORTE = Array.from({ length: FLAECHEN }, (_, nr) => {
  const f = flaeche(nr);
  const [x, y] = mitte(f);
  return { art: f.art, x, y, ring: Math.round(ring(nr)) };
});

/** Trägt den Entwurf in die Anfrage weiter unten ein; alle Schritte des Formulars stehen schon im Dokument */
function insFormular(feld: string, wert: string) {
  const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#anfrage [name="${feld}"]`);
  if (!el || !wert) return;
  el.value = wert;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * Modellwerkstatt: Name, Farbton und Himmel, daneben steht die Startseite der eigenen Moschee im Browser und ihr Muster auf dem Telefon.
 * Der Farbton dreht nur Variablen (`modell.css`). Ein verschickter Entwurf steht im Teil der Adresse hinter `#`, den kein Server sieht.
 */
export function Modellwerkstatt({ kopf, tor, himmel, texte }: { kopf: ReactNode; tor: ReactNode; himmel: ReactNode; texte: ModellTexte }) {
  const anker = useSyncExternalStore(abonniere, lies, () => '');
  const [eigener, setEigener] = useState<Entwurf | null>(null);
  const [meldung, setMeldung] = useState('');
  const entwurf = eigener ?? ausAnker(anker) ?? ANFANG;
  const { name, ton, licht } = entwurf;
  const aendere = (neu: Partial<Entwurf>) => {
    setEigener({ ...entwurf, ...neu });
    setMeldung('');
  };

  const anzeige = name.trim() || texte.ersatz;
  const farbe = texte.toene[tonName(ton)];
  const werte = { name: anzeige, farbe, himmel: texte.gebete[licht] };
  const farben = musterAus(anzeige);
  const laengstes = Math.max(...anzeige.split(/[\s-]+/).map((w) => Array.from(w).length));
  const link = () => window.location.href.split('#')[0] + alsAnker(entwurf);

  async function teile() {
    const url = link();
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: anzeige, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMeldung(texte.kopiert);
    } catch {
      setMeldung(texte.fehler);
    }
  }

  return (
    <div className="modellraster">
      <div className="modellkopf">{kopf}</div>
      <div className="modellwahl">
        <label className="flex flex-col gap-2">
          <span className="font-display text-24 leading-tight font-bold">{texte.name}</span>
          <input
            type="text"
            value={name}
            maxLength={NAME_LAENGE}
            placeholder={texte.platz}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => aendere({ name: e.target.value })}
            className="modellname"
          />
        </label>
        <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-18 leading-snug font-bold">
              {texte.farbe}: <span className="font-normal">{farbe}</span>
            </span>
            <input
              type="range"
              min={0}
              max={359}
              step={1}
              value={ton}
              aria-valuetext={farbe}
              onChange={(e) => aendere({ ton: Number(e.target.value) })}
              className="modellton"
              style={{ '--ton': ton } as CSSProperties}
            />
          </label>
          <fieldset className="flex min-w-0 flex-col gap-1">
            <legend className="mb-1 text-18 leading-snug font-bold">
              {texte.himmel}: <span className="font-normal">{texte.gebete[licht]}</span>
            </legend>
            <div className="modellhimmel">
              {GEBETE.map((g) => (
                <label key={g} data-licht={g}>
                  <input type="radio" name="modellhimmel" value={g} checked={g === licht} onChange={() => aendere({ licht: g })} />
                  <span className="sr-only">{texte.gebete[g]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="#anfrage"
            onClick={() => {
              insFormular('mosqueName', name.trim());
              insFormular('additionalInfo', fuelle(texte.notiz, { ...werte, link: link() }));
            }}
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-(--tag-tinte) no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-lampe hover:text-(--tag-tinte) max-sm:w-full max-sm:justify-center"
          >
            {texte.anfragen}
            <ArrowDown aria-hidden className="size-5" />
          </a>
          <button
            type="button"
            onClick={teile}
            className="inline-flex min-h-14 druck cursor-pointer items-center gap-2.5 rounded-pill border-2 border-current px-6 text-18 font-bold transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss max-sm:w-full max-sm:justify-center"
          >
            <Share2 aria-hidden className="size-5" />
            {texte.teilen}
          </button>
          <span role="status" className="text-18 font-bold empty:hidden">
            {meldung}
          </span>
        </div>
      </div>
      <figure
        className="modell"
        data-licht={licht}
        data-ton={ton === EIGENER_TON ? undefined : ''}
        data-benannt={name.trim() ? '' : undefined}
      >
        <div aria-hidden className="modell-tisch" style={{ '--ton': ton } as CSSProperties}>
          <div className="modell-farben">
            <div className="modell-schirm">
              <div className="modell-zeile">
                <i />
                <i />
                <i />
                <span>{adresse(anzeige)}</span>
              </div>
              <div className="modell-seite">
                {himmel}
                <div className="modell-kopfzeile">
                  <svg viewBox={`0 0 ${WAND} ${WAND}`} className="modell-zeichen">
                    <use href="#modell-wand" />
                  </svg>
                  <b>{anzeige}</b>
                  {texte.punkte.map((p) => (
                    <span key={p}>{p}</span>
                  ))}
                </div>
                <div className="modell-gruss" style={{ '--laenge': laengstes, '--zeichen': Array.from(anzeige).length } as CSSProperties}>
                  <span>{texte.willkommen}</span>
                  <strong>{anzeige}</strong>
                  <em>{texte.beitreten}</em>
                </div>
                {tor}
                <div className="modell-zeiten">
                  {GEBETE.map((g) => (
                    <span key={g} data-jetzt={g === licht ? '' : undefined}>
                      {texte.gebete[g]}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="modell-telefon">
              <svg viewBox={`${WAND * 0.285} 0 ${WAND * 0.43} ${WAND}`} preserveAspectRatio="xMidYMid slice">
                <defs>
                  {FORMEN.map(({ art, d }) => (
                    <path key={art} id={`modell-${art}`} d={d} />
                  ))}
                </defs>
                <g id="modell-wand" className="modell-wand">
                  <rect width={WAND} height={WAND} />
                  {ORTE.map(({ art, x, y, ring: r }, nr) => (
                    <use
                      key={nr}
                      href={`#modell-${art}`}
                      x={x}
                      y={y}
                      style={{ fill: `var(--color-${GLASUREN[farben[nr] ?? 0] ?? 'papier'})`, '--r': r } as CSSProperties}
                    />
                  ))}
                </g>
              </svg>
              <span className="modell-app">
                <svg viewBox={`${WAND / 2 - 150} ${WAND / 2 - 150} 300 300`}>
                  <use href="#modell-wand" />
                </svg>
                <b>{anzeige}</b>
              </span>
            </div>
          </div>
        </div>
        <figcaption>
          <output>{fuelle(texte.unterschrift, werte)}</output>
        </figcaption>
      </figure>
    </div>
  );
}
