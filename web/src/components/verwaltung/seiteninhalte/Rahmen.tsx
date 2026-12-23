'use client';

import { Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Children, isValidElement, useActionState, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { SpeicherBalken } from '@/components/verwaltung/SpeicherBalken';
import { fokussiereSichtbar } from '@/components/verwaltung/speicherleiste';
import type { SpeicherZustand } from '@/server/actions/seiteninhalte';
import type { VerwaltungBereich } from './bereiche';
import { Abschnitt } from './Felder';
import { beschreibePfad, feldId, spracheAus, zaehlePlatzhalter, type Sprache } from './hilfen';
import { FehlerKontext, NurLesenKontext, OHNE_FEHLER, SprachKontext, SprungKontext, type Sprung } from './kontext';

/** Server Action des Formulars: nimmt Bereich und Inhalt (JSON) entgegen und liefert Fehler am Feld. */
export type Aktion = (vorher: SpeicherZustand, fd: FormData) => Promise<SpeicherZustand>;

/** Das Feld zu einem Fehlerpfad; hat er kein eigenes Feld, der Eintrag oder die Liste darüber. */
function findeFeld(pfad: string): HTMLElement | null {
  const teile = pfad.split('.');
  for (let n = teile.length; n > 0; n--) {
    const id = feldId(teile.slice(0, n).join('.'));
    const feld = document.getElementById(id) ?? document.getElementById(`${id}-kopf`);
    if (feld) return feld;
  }
  return null;
}

type AbschnittProps = ComponentProps<typeof Abschnitt>;

/** Sprungreihe: alle Abschnitte des Formulars mit der Zahl ihrer offenen Platzhalter (goldene Marke). */
function Sprungreihe({ abschnitte }: { abschnitte: readonly AbschnittProps[] }) {
  const t = useTranslations('verwaltung.seiteninhalte');
  return (
    <nav aria-label={t('abschnitteTitel')} className="abschnittsreihe">
      <ul>
        {abschnitte.map(({ id, titel, wert }) => {
          const offen = zaehlePlatzhalter(wert);
          return (
            <li key={id}>
              <a href={`#abschnitt-${id}`}>
                {titel}
                {offen > 0 ? (
                  <span className="platzhalterzahl">
                    <span aria-hidden>{offen}</span>
                    <span className="sr-only">{t('offenePlatzhalter', { anzahl: offen })}</span>
                  </span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Gemeinsamer Rahmen aller Bereiche: versteckte Felder `bereich` und `inhalt` (JSON des Zustands), Fehler-Zusammenfassung
 * mit Sprungverweisen und Fokus (K-07), Hinweis auf Platzhalter (G-05), Sprungreihe der Abschnitte und die klebende
 * Speicherleiste. Ein Fehler öffnet seinen Eintrag (`Liste.tsx`) und schaltet auf seine Sprache; der Verweis in der Fehlerliste
 * landet auf dem Feld. Ohne Bearbeitungsrecht nur lesen.
 */
export function FormularRahmen({
  bereich,
  wert,
  aktion,
  nurLesen,
  hinweis,
  children,
}: {
  bereich: VerwaltungBereich;
  wert: unknown;
  aktion: Aktion;
  nurLesen: boolean;
  hinweis?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations('verwaltung.seiteninhalte');
  const [ergebnis, absenden, laeuft] = useActionState(aktion, {});
  const zusammenfassung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ergebnis.fehler || ergebnis.gespeichert) zusammenfassung.current?.focus();
  }, [ergebnis]);

  const [sprache, setSprache] = useState<Sprache>('de');
  const [sprung, setSprung] = useState<Sprung | null>(null);
  const feldFehler = ergebnis.feldFehler ?? OHNE_FEHLER;
  const fehlerListe = Object.entries(feldFehler);
  const [letztes, setLetztes] = useState(ergebnis);
  if (letztes !== ergebnis) {
    setLetztes(ergebnis);
    const bemaengelt = fehlerListe.map(([pfad]) => spracheAus(pfad)).find(Boolean);
    if (bemaengelt) setSprache(bemaengelt);
  }
  // Ungespeicherte Änderungen: Vergleich mit dem Stand beim Öffnen oder beim letzten erfolgreichen Speichern
  const inhalt = JSON.stringify(wert);
  const [anfang] = useState(inhalt);
  const [gesendet, setGesendet] = useState(inhalt);
  const geaendert = inhalt !== (ergebnis.gespeichert ? gesendet : anfang);

  const springe = (pfad: string) => {
    flushSync(() => {
      const ziel = spracheAus(pfad);
      if (ziel) setSprache(ziel);
      setSprung({ pfad });
    });
    fokussiereSichtbar(findeFeld(pfad));
  };
  const abschnitte = Children.toArray(children).flatMap((kind) =>
    isValidElement<AbschnittProps>(kind) && kind.type === Abschnitt ? [kind.props] : [],
  );
  const anzahlPlatzhalter = zaehlePlatzhalter(wert);
  const beschreibe = (pfad: string) =>
    beschreibePfad(
      pfad,
      (s, werte) => t(s, werte),
      (s) => t.has(s),
    );

  return (
    <NurLesenKontext value={nurLesen}>
      <FehlerKontext value={feldFehler}>
        <SprungKontext value={sprung}>
          <SprachKontext value={{ sprache, setze: setSprache }}>
            <form action={absenden} onSubmit={() => setGesendet(inhalt)} className="flex flex-col gap-6" noValidate>
              <input type="hidden" name="bereich" value={bereich} />
              <input type="hidden" name="inhalt" value={inhalt} />
              <div ref={zusammenfassung} tabIndex={-1} className="outline-none empty:hidden">
                {ergebnis.fehler ? (
                  <Meldung art="fehler">
                    <p>{t(`fehler.${ergebnis.fehler}`)}</p>
                    {fehlerListe.length > 0 ? (
                      <ul className="mt-2 list-disc pl-5 font-normal">
                        {fehlerListe.map(([pfad, schluessel]) => (
                          <li key={pfad}>
                            <a
                              href={`#${feldId(pfad)}`}
                              onClick={(e) => {
                                e.preventDefault();
                                springe(pfad);
                              }}
                              className="inline-block py-1 text-fehler underline"
                            >
                              {beschreibe(pfad)}: {t(`fehler.${schluessel}`)}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </Meldung>
                ) : ergebnis.gespeichert ? (
                  <Meldung art="erfolg">{t('gespeichert')}</Meldung>
                ) : null}
              </div>
              {hinweis}
              {anzahlPlatzhalter > 0 ? <Meldung art="info">{t('platzhalterHinweis', { anzahl: anzahlPlatzhalter })}</Meldung> : null}
              {nurLesen ? <Meldung art="info">{t('nurLesen')}</Meldung> : null}
              {abschnitte.length > 1 ? <Sprungreihe abschnitte={abschnitte} /> : null}
              <div className="flex min-w-0 flex-col">{children}</div>
              {nurLesen ? null : (
                <SpeicherBalken>
                  <Button type="submit" size="lg" disabled={laeuft}>
                    <Save aria-hidden />
                    {laeuft ? t('speichert') : t('speichern')}
                  </Button>
                  {geaendert ? <p className="tritt-auf text-16 text-tinte-2">{t('ungespeichert')}</p> : null}
                </SpeicherBalken>
              )}
            </form>
          </SprachKontext>
        </SprungKontext>
      </FehlerKontext>
    </NurLesenKontext>
  );
}
