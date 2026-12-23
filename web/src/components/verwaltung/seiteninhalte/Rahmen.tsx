'use client';

import { useTranslations } from 'next-intl';
import { Children, isValidElement, useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import '@/app/gestaltung/kapitel.css';
import { useFormstand } from '@/components/verwaltung/formularstand/useFormstand';
import { Meldung } from '@/components/verwaltung/Meldung';
import { SpeicherBalken, Speicherknopf } from '@/components/verwaltung/SpeicherBalken';
import { cn } from '@/lib/utils';
import type { VerwaltungBereich } from './bereiche';
import { Abschnitt, pfadeVon, type AbschnittProps } from './Felder';
import { beschreibePfad, feldId, gehoertZu, spracheAus, sprachstand, zaehlePlatzhalter, type Sprache } from './hilfen';
import { Kapitelweiser } from './Kapitelweiser';
import {
  FehlerKontext,
  KapitelKontext,
  NurLesenKontext,
  OHNE_FEHLER,
  SprachKontext,
  SprungKontext,
  VorsatzKontext,
  type Sprung,
} from './kontext';
import { Sprachwahl } from './Sprachwahl';

type Ergebnis = { fehler?: string; feldFehler?: Record<string, string>; gespeichert?: number };
/**
 * Server Action des Formulars: nimmt den Inhalt (JSON) entgegen und liefert Fehler am Feld. Als Methode geschrieben, damit jede
 * Action mit ihren eigenen Fehlerschlüsseln passt.
 */
export type Aktion = { speichere(vorher: Ergebnis, fd: FormData): Promise<Ergebnis> }['speichere'];

/** Eigene Worte eines Formulars; ohne Angabe gelten die der Seiteninhalte. */
export type Formulartexte = {
  speichern: string;
  /** Ansage nach dem Speichern */
  gespeichert: string;
  fehler: (schluessel: string) => string;
  /** Feldpfad in Klartext für die Fehlerliste */
  pfad: (pfad: string) => string;
};

const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Das Feld zu einem Fehlerpfad; hat er kein eigenes Feld, der Eintrag oder die Liste darüber. */
function findeFeld(pfad: string, vorsatz: string): HTMLElement | null {
  const teile = pfad.split('.');
  for (let n = teile.length; n > 0; n--) {
    const id = feldId(teile.slice(0, n).join('.'), vorsatz);
    const feld = document.getElementById(id) ?? document.getElementById(`${id}-kopf`);
    if (feld) return feld;
  }
  return null;
}

/** Inhalt je Kapitel als Text: Was sich unterscheidet, ist noch nicht gespeichert. */
const inhalte = (abschnitte: readonly AbschnittProps[]): Readonly<Record<string, string>> =>
  Object.fromEntries(abschnitte.map(({ id, wert }) => [id, JSON.stringify(wert) ?? '']));

/** Der erste Fehler in der Reihenfolge der Kapitel. */
const ersterFehler = (abschnitte: readonly AbschnittProps[], pfade: readonly string[]): string | undefined =>
  abschnitte.flatMap((a) => pfade.filter((p) => gehoertZu(p, pfadeVon(a)))).concat(pfade)[0];

/**
 * Gemeinsamer Rahmen aller Bereiche: das versteckte Feld `inhalt` (JSON des Zustands), Fehlerliste mit Sprungverweisen (K-07),
 * Hinweis auf Platzhalter (G-05), Verzeichnis und Kapitel (`Kapitelweiser.tsx`) und die klebende Speicherleiste. Fehlt etwas,
 * öffnet sich das Kapitel mit dem ersten Fehler, der Eintrag darin (`Liste.tsx`) und die Sprache, und das Feld hat den Fokus.
 * Ohne Bearbeitungsrecht steht hier statt des Formulars ein Dokument zum Lesen.
 */
export function FormularRahmen({
  bereich,
  wert,
  aktion,
  nurLesen,
  hinweis,
  start = 'alle',
  texte,
  vorsatz = 'si',
  children,
}: {
  bereich?: VerwaltungBereich;
  wert: unknown;
  aktion: Aktion;
  nurLesen: boolean;
  hinweis?: ReactNode;
  /** Sehr lange Formulare zeigen am Anfang nur ihr erstes Kapitel offen */
  start?: 'alle' | 'erstes';
  texte?: Formulartexte;
  /** Vorsilbe der Feldkennungen */
  vorsatz?: string;
  children: ReactNode;
}) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const worte = texte ?? {
    speichern: t('speichern'),
    gespeichert: t('gespeichert'),
    fehler: (schluessel) => t(`fehler.${schluessel}`),
    pfad: (pfad) =>
      beschreibePfad(
        pfad,
        (s, werte) => t(s, werte),
        (s) => t.has(s),
      ),
  };
  const [ergebnis, absenden, laeuft] = useActionState(aktion, {});
  const formRef = useRef<HTMLFormElement>(null);
  const formstand = useFormstand(formRef, ergebnis.gespeichert);

  const abschnitte = Children.toArray(children).flatMap((kind) =>
    isValidElement<AbschnittProps>(kind) && kind.type === Abschnitt ? [kind.props] : [],
  );
  const jetzt = inhalte(abschnitte);
  /** Stand je Kapitel, wie er gespeichert ist, und wie er zuletzt abgeschickt wurde */
  const [gesichert, setGesichert] = useState(jetzt);
  const [gesendet, setGesendet] = useState(jetzt);
  const [offen, setOffen] = useState<ReadonlySet<string>>(
    () => new Set(abschnitte.filter((_, i) => start === 'alle' || i === 0).map((a) => a.id)),
  );
  const [sofort, setSofort] = useState<string | null>(null);
  const [sprache, setSprache] = useState<Sprache>('de');
  const [sprung, setSprung] = useState<Sprung | null>(null);
  const [fehler, setFehler] = useState(OHNE_FEHLER);

  /** Öffnet Kapitel, Eintrag und Sprache zu einem Feld; den Fokus holt der Effekt darunter, sobald alles offen ist */
  const springe = (pfad: string) => {
    const kapitel = abschnitte.find((a) => gehoertZu(pfad, pfadeVon(a)))?.id;
    if (kapitel) {
      setOffen((alt) => new Set(alt).add(kapitel));
      setSofort(kapitel);
    }
    const ziel = spracheAus(pfad);
    if (ziel) setSprache(ziel);
    setSprung({ pfad });
  };
  const [letztes, setLetztes] = useState(ergebnis);
  if (letztes !== ergebnis) {
    setLetztes(ergebnis);
    if (ergebnis.gespeichert) setGesichert(gesendet);
    const bemaengelt = Object.entries(ergebnis.feldFehler ?? {});
    setFehler(bemaengelt.length > 0 ? Object.fromEntries(bemaengelt.map(([p, s]) => [p, worte.fehler(s)])) : OHNE_FEHLER);
    const erster = ersterFehler(
      abschnitte,
      bemaengelt.map(([p]) => p),
    );
    if (erster) springe(erster);
  }
  useEffect(() => {
    if (!sprung) return;
    const feld = findeFeld(sprung.pfad, vorsatz);
    feld?.focus({ preventScroll: true });
    // In die Mitte, damit Beschriftung und Fehlersatz mit zu sehen sind
    feld?.scrollIntoView({ block: 'center', behavior: ruhig() ? 'auto' : 'smooth' });
  }, [sprung, vorsatz]);
  // Ein Fehler ohne Feld (kein Recht, unlesbar) steht nur oben in der Meldung
  const zusammenfassung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ergebnis.fehler && Object.keys(ergebnis.feldFehler ?? {}).length === 0) zusammenfassung.current?.focus();
  }, [ergebnis]);

  const anzahlPlatzhalter = zaehlePlatzhalter(wert);
  const mitKapiteln = abschnitte.length > 1;
  const geaendert = new Set(abschnitte.filter(({ id }) => jetzt[id] !== gesichert[id]).map((a) => a.id));
  const fehlerListe = Object.entries(fehler);
  const verzeichnis = mitKapiteln ? (
    <Kapitelweiser
      zeilen={abschnitte.map((a) => ({
        id: a.id,
        titel: a.titel,
        platzhalter: zaehlePlatzhalter(a.wert),
        bemaengelt: fehlerListe.some(([pfad]) => gehoertZu(pfad, pfadeVon(a))),
        geaendert: geaendert.has(a.id),
      }))}
      waehle={(id) => {
        flushSync(() => {
          setOffen((alt) => new Set(alt).add(id));
          setSofort(id);
        });
        const kapitel = document.getElementById(`abschnitt-${id}`);
        kapitel?.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
        kapitel?.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' });
      }}
    />
  ) : null;
  const spalte = (
    <div className="kapitelrahmen">
      <div className={cn(mitKapiteln && 'kapitelwerk')}>
        {verzeichnis}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );

  if (nurLesen) {
    const stand = sprachstand(wert);
    return (
      <NurLesenKontext value>
        <SprachKontext value={{ sprache, setze: setSprache }}>
          <div className="lesebogen flex flex-col gap-6">
            <p className="max-w-text text-16 text-tinte-2">{t('nurLesen')}</p>
            {stand ? <Sprachwahl stand={stand} pfade={[]} /> : null}
            {spalte}
          </div>
        </SprachKontext>
      </NurLesenKontext>
    );
  }
  return (
    <VorsatzKontext value={vorsatz}>
      <FehlerKontext value={fehler}>
        <SprungKontext value={sprung}>
          <SprachKontext value={{ sprache, setze: setSprache }}>
            <form ref={formRef} action={absenden} onSubmit={() => setGesendet(jetzt)} className="flex flex-col gap-6" noValidate>
              {bereich ? <input type="hidden" name="bereich" value={bereich} /> : null}
              <input type="hidden" name="inhalt" value={JSON.stringify(wert)} />
              <div ref={zusammenfassung} tabIndex={-1} className="outline-none empty:hidden">
                {ergebnis.fehler ? (
                  <Meldung art="fehler">
                    <p>{worte.fehler(ergebnis.fehler)}</p>
                    {fehlerListe.length > 0 ? (
                      <ul className="mt-2 list-disc pl-5 font-normal">
                        {fehlerListe.map(([pfad, satz]) => (
                          <li key={pfad}>
                            <a
                              href={`#${feldId(pfad, vorsatz)}`}
                              onClick={(e) => {
                                e.preventDefault();
                                springe(pfad);
                              }}
                              className="inline-block py-1 text-fehler underline"
                            >
                              {worte.pfad(pfad)}
                            </a>
                            : {satz}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </Meldung>
                ) : null}
              </div>
              {hinweis}
              {anzahlPlatzhalter > 0 ? <Meldung art="info">{t('platzhalterHinweis', { anzahl: anzahlPlatzhalter })}</Meldung> : null}
              <KapitelKontext
                value={
                  mitKapiteln
                    ? {
                        offen,
                        sofort,
                        geaendert,
                        klappe: (id, auf) => {
                          if (offen.has(id) === auf) return;
                          setOffen((alt) => new Set(auf ? [...alt, id] : [...alt].filter((x) => x !== id)));
                          setSofort(null);
                        },
                      }
                    : null
                }
              >
                {spalte}
              </KapitelKontext>
              <SpeicherBalken stand={{ formstand, laeuft, gespeichert: ergebnis.gespeichert, ansage: worte.gespeichert }}>
                <Speicherknopf laeuft={laeuft}>{worte.speichern}</Speicherknopf>
              </SpeicherBalken>
            </form>
          </SprachKontext>
        </SprungKontext>
      </FehlerKontext>
    </VorsatzKontext>
  );
}
