'use client';

import { useTranslations } from 'next-intl';
import { startTransition, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Seitenkopf } from '@/components/website/Seitenkopf';
import type { Block } from '@/lib/validierung/bloecke';
import { zeigeBausteine } from '@/server/actions/seiten-vorschau';
import { Bausteinbild } from './Bausteinbild';
import { Blickfenster } from './Blickfenster';
import type { Sprache } from './typen';
import '@/app/gestaltung/blickfenster.css';

const SPRACHEN = ['de', 'tr', 'en'] as const satisfies readonly Sprache[];
/** So lange ruht die Tastatur, bis ein Baustein neu gezeichnet wird */
const ATEMPAUSE_MS = 450;

type Bild = { fassung: string; blick: ReactNode };
const fassungVon = (b: Block, sprache: Sprache) => `${sprache}:${JSON.stringify(b)}`;

/**
 * Gezeichnete Bausteine nach Kennung. Zum Server geht nur, was sich geändert hat; Reihenfolge und Entfernen brauchen ihn nicht.
 * Bis die neue Fassung da ist, bleibt die alte stehen. Kommt keine Antwort, bleibt der Baustein offen: Er geht beim nächsten
 * Tippen wieder mit und sobald das Netz zurück ist.
 */
function useBausteinbilder(bloecke: readonly Block[], sprache: Sprache) {
  const [bilder, setBilder] = useState<Readonly<Record<string, Bild>>>({});
  const [gestoert, setGestoert] = useState(false);
  const [versuch, setVersuch] = useState(0);
  const begonnen = useRef(false);
  useEffect(() => {
    const offen = bloecke
      .map((b) => ({ b, fassung: fassungVon(b, sprache) }))
      .filter(({ b, fassung }) => bilder[b.id]?.fassung !== fassung);
    if (!offen.length) return;
    let gilt = true;
    const uhr = setTimeout(
      async () => {
        begonnen.current = true;
        const antwort = await zeigeBausteine(
          offen.map(({ b }) => b),
          sprache,
        ).catch(() => null);
        if (!gilt) return;
        if (!antwort) return setGestoert(true);
        startTransition(() => {
          setGestoert(false);
          setBilder((alt) => ({
            ...alt,
            ...Object.fromEntries(
              offen.map(({ b, fassung }) => [b.id, { fassung, blick: antwort.find((x) => x.id === b.id)?.blick ?? null }]),
            ),
          }));
        });
      },
      begonnen.current ? ATEMPAUSE_MS : 0,
    );
    return () => {
      gilt = false;
      clearTimeout(uhr);
    };
  }, [bloecke, sprache, bilder, versuch]);
  useEffect(() => {
    if (!gestoert) return;
    const nochmal = () => setVersuch((v) => v + 1);
    window.addEventListener('online', nochmal);
    return () => window.removeEventListener('online', nochmal);
  }, [gestoert]);
  // Zurück in einer schon gezeichneten Sprache fehlt nichts mehr, auch wenn der letzte Abruf scheiterte
  return { bilder, gestoert: gestoert && bloecke.some((b) => bilder[b.id]?.fassung !== fassungVon(b, sprache)) };
}

/** Rollt nur das Fenster, nie die Seite darum herum; ist der Baustein schon ganz zu sehen, bleibt es stehen */
function rolleZu(rumpf: HTMLElement | null, aktiv: string | null, sofort = false) {
  const fenster = rumpf?.ownerDocument.defaultView;
  // Im geschlossenen Vorschaublatt hat das Fenster keine Höhe
  if (!fenster?.innerHeight || !aktiv) return;
  const ruhig = fenster.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior = sofort ? 'instant' : ruhig ? 'auto' : 'smooth';
  const ziel = aktiv === 'kopf' ? null : rumpf?.querySelector(`[data-blickteil="${CSS.escape(aktiv)}"]`);
  if (!ziel) {
    if (aktiv === 'kopf') fenster.scrollTo({ top: 0, behavior });
    return;
  }
  const { top, bottom, height } = ziel.getBoundingClientRect();
  const hoch = fenster.innerHeight;
  if (top >= 0 && (bottom <= hoch || (height > hoch && top < hoch / 3))) return;
  fenster.scrollBy({ top: top - Math.max(24, (hoch - height) / 3), behavior });
}

/**
 * Vorschau einer freien Seite beim Schreiben: dieselbe Ausgabe wie auf der Website, so breit wie auf einem Telefon. Sie rollt zu dem
 * Baustein, der gerade bearbeitet wird (`aktiv`); ein Tipp auf einen Baustein öffnet ihn im Formular (`zeige`).
 */
export function SeitenVorschau({
  bloecke,
  titel,
  beschreibung,
  kennung,
  adresse,
  aktiv,
  zeige,
}: {
  bloecke: readonly Block[];
  titel: Readonly<Record<Sprache, string>>;
  beschreibung: Readonly<Record<Sprache, string>>;
  /** Organisation der Seite; ohne Angabe die Website */
  kennung?: string;
  adresse: Readonly<Record<Sprache, string>>;
  /** Kennung des Bausteins, in dem gerade geschrieben wird; `kopf` für Titel und Beschreibung */
  aktiv: string | null;
  zeige: (id: string) => void;
}) {
  const t = useTranslations('verwaltung.seiten.blick');
  const tb = useTranslations('verwaltung.seiten.baustein');
  const ts = useTranslations('verwaltung.editor.stand');
  const tf = useTranslations('verwaltung.seiten.formular.sprache');
  const [sprache, setSprache] = useState<Sprache>('de');
  const { bilder, gestoert } = useBausteinbilder(bloecke, sprache);
  const huelle = useRef<HTMLDivElement>(null);
  const rumpf = useRef<HTMLElement>(null);
  const aktivBild = aktiv ? bilder[aktiv]?.fassung : undefined;

  useEffect(() => rolleZu(rumpf.current, aktiv), [aktiv, aktivBild]);
  // Auf dem Telefon ist die Vorschau ein Popover (`Vorschaublatt`): beim Öffnen gleich zum Baustein, an dem geschrieben wird
  useEffect(() => {
    const blatt = huelle.current?.closest('[popover]');
    const auf = (e: Event) => {
      if ((e as ToggleEvent).newState === 'open') rolleZu(rumpf.current, aktiv, true);
    };
    blatt?.addEventListener('toggle', auf);
    return () => blatt?.removeEventListener('toggle', auf);
  }, [aktiv]);

  const wort = (w: Readonly<Record<Sprache, string>>) => {
    const eigen = w[sprache].trim();
    return { text: eigen || w.de.trim(), lang: eigen || sprache === 'de' ? undefined : 'de' };
  };
  const kopf = wort(titel);
  const einleitung = wort(beschreibung);

  return (
    <div ref={huelle} className="flex flex-col gap-3">
      <div role="group" aria-label={t('sprache')} className="sprachwahl" style={{ '--stelle': SPRACHEN.indexOf(sprache) } as CSSProperties}>
        {SPRACHEN.map((s) => (
          <button key={s} type="button" aria-pressed={s === sprache} onClick={() => setSprache(s)}>
            {s.toUpperCase()}
            <span className="sr-only"> – {tf(s)}</span>
          </button>
        ))}
      </div>
      <div className="blickfenster">
        <p className="blickfenster-adresse">{adresse[sprache]}</p>
        <div className="blickfenster-glas">
          <Blickfenster titel={t('rahmen')} rumpfRef={rumpf}>
            <div lang={sprache}>
              <Seitenkopf
                kennung={kennung ?? t('kennung')}
                titel={kopf.text || ts('titelFehlt')}
                titelLang={kopf.lang}
                untertitel={einleitung.text || undefined}
                untertitelLang={einleitung.lang}
              />
              <div className="blickteile">
                {bloecke.map((b, i) => {
                  const bild = bilder[b.id];
                  const name = tb('bausteinName', { nr: i + 1, typ: tb(`typ.${b.typ}.name`) });
                  return (
                    <div key={b.id} data-blickteil={b.id} data-aktiv={b.id === aktiv || undefined} className="blickteil">
                      <div inert>
                        <Suspense>
                          {bild?.blick ?? (
                            <div lang="de" className="blickteil-leer">
                              <Bausteinbild typ={b.typ} className="aspect-2/1 w-40" />
                              <p className="text-16 font-bold">{tb(`typ.${b.typ}.name`)}</p>
                              {bild ? <p className="text-16 text-tinte-2">{t('leer')}</p> : null}
                            </div>
                          )}
                        </Suspense>
                      </div>
                      <button type="button" lang="de" aria-label={t('zuBaustein', { name })} onClick={() => zeige(b.id)} />
                    </div>
                  );
                })}
              </div>
            </div>
          </Blickfenster>
        </div>
      </div>
      <p className="text-16 text-tinte-2">{gestoert ? t('fehler') : t('hinweis')}</p>
    </div>
  );
}
