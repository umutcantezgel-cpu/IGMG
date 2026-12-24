'use client';

import '@/app/gestaltung/fuehrung.css';
import { type ReactNode, type SyntheticEvent, useState, useSyncExternalStore } from 'react';
import { GRUPPEN, vorschlaege, type Gruppe, type RuhigerTag, type Vorschlag } from '@/lib/besuch/ruhigeZeiten';
import { schickeZumFormular } from '@/lib/formulare/mitgebracht';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { Dingbild } from './Dingbild';
import { abonniereGlasur, liesGlasur } from './Glasurstand';
import { Heft, type Heftding, type Hefttexte } from './Heft';
import { STATIONEN, type Station } from './stationen';

const HOECHSTENS = 6;
/** Wer noch nichts besucht hat, sieht an diesen dreien, wie das Heft wächst */
const ZUERST: Station[] = ['leuchter', 'mihrab', 'minbar'];

export type Fuehrungstexte = Record<
  | 'was'
  | 'bis'
  | 'voll'
  | 'keins'
  | 'wer'
  | 'personen'
  | 'wann'
  | 'vorschlag'
  | 'uhr'
  | 'zusage'
  | 'wunschzeit'
  | 'anfrage'
  | 'blatt'
  | 'fehler',
  string
> & {
  gruppen: Record<Gruppe, string>;
  brief: Record<'betreff' | 'anfang' | 'wer' | 'person' | 'personen' | 'wann' | 'ohneZeit' | 'was' | 'schluss', string>;
  heft: Hefttexte;
};

/** Druckt das Heft; ohne das Merkmal am `body` druckt die Seite wie immer das Arbeitsblatt. */
function druckeHeft() {
  document.body.dataset.druckt = 'besuchsheft';
  window.addEventListener('afterprint', () => delete document.body.dataset.druckt, { once: true });
  window.print();
}
/** Nicht jeder Browser meldet das Ende des Druckens: Das Arbeitsblatt darf danach trotzdem kein Heft sein */
function druckeBlatt() {
  delete document.body.dataset.druckt;
  window.print();
}

/**
 * „Stellen Sie Ihre Führung zusammen“ (Welle 24): bis zu sechs Dinge aus dem Raum, wer kommt, eine von drei ruhigen Zeiten. Daraus
 * wird ein fertiger Brief im Kontaktformular und ein Heft zum Drucken. Vorgeschlagen sind die Dinge, die man oben im Raum schon
 * besucht hat. Nichts wird hier gesendet, und nichts steht in der Adresse.
 */
export function Zusammenstellen({
  dinge,
  tage,
  heute,
  daten,
  kontakt,
  texte: t,
  heftknopf,
}: {
  dinge: (Heftding & { kurz: string })[];
  tage: RuhigerTag[];
  /** Tag, an dem der Server gerechnet hat; der Browser nimmt seinen */
  heute: string;
  /** Datum in der Sprache der Seite, je Tag aus `tage` */
  daten: Record<string, string>;
  kontakt: string;
  texte: Fuehrungstexte;
  heftknopf: ReactNode;
}) {
  const besucht = useSyncExternalStore(abonniereGlasur, liesGlasur, () => null);
  const [eigene, setEigene] = useState<Station[] | null>(null);
  const [gruppe, setGruppe] = useState<Gruppe | null>(null);
  const [termin, setTermin] = useState<Vorschlag | null>(null);
  const [meldung, setMeldung] = useState<'voll' | 'keins' | 'fehler' | null>(null);
  const jetzt = useJetzt();
  const wahl = eigene ?? (besucht ? (besucht.split(' ').slice(0, HOECHSTENS) as Station[]) : ZUERST);
  const gewaehlt = dinge.filter((d) => wahl.includes(d.id));
  const vorgeschlagen = vorschlaege(tage, jetzt ? berlinerDatum(jetzt) : heute, gruppe);
  // Eine andere Gruppe bekommt andere Zeiten; die schon gewählte bleibt dabei stehen
  const zeiten = termin
    ? [termin, ...vorgeschlagen.filter((v) => v.datum !== termin.datum)].slice(0, 3).sort((a, b) => a.datum.localeCompare(b.datum))
    : vorgeschlagen;

  const tippe = (id: Station) => {
    const da = wahl.includes(id);
    setMeldung(!da && wahl.length >= HOECHSTENS ? 'voll' : null);
    if (da) setEigene(wahl.filter((w) => w !== id));
    else if (wahl.length < HOECHSTENS) setEigene([...wahl, id]);
  };

  /** Die Meldung steht bei den Dingen, am Telefon weit über dem Knopf: Das Blatt rollt dorthin zurück */
  const melde = (was: 'keins' | 'fehler', formular: HTMLFormElement | null) => {
    setMeldung(was);
    const erstes = formular?.querySelector<HTMLInputElement>('[name="ding"]');
    if (was === 'keins') erstes?.focus();
    erstes?.closest('fieldset')?.scrollIntoView({ block: 'center' });
  };

  const schreibe = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!gewaehlt.length) return melde('keins', e.currentTarget);
    const daten = new FormData(e.currentTarget);
    const [personen, zeit] = ['personen', 'zeit'].map((n) => String(daten.get(n) ?? '').trim());
    const wer = [gruppe && t.gruppen[gruppe], personen && t.brief[personen === '1' ? 'person' : 'personen'].replace('{zahl}', personen)];
    const zeilen = [
      wer.some(Boolean) && `${t.brief.wer}: ${wer.filter(Boolean).join(', ')}`,
      zeit ? `${t.brief.wann}: ${zeit}` : t.brief.ohneZeit,
      `${t.brief.was}: ${gewaehlt.map((d) => d.kurz).join(', ')}`,
    ];
    const text = [t.brief.anfang, zeilen.filter(Boolean).join('\n'), t.brief.schluss].join('\n\n');
    if (!schickeZumFormular({ betreff: t.brief.betreff, text }, kontakt)) melde('fehler', e.currentTarget);
  };

  return (
    <form onSubmit={schreibe} className="fuehrung-form">
      <div className="fuehrung-fragen">
        <fieldset className="min-w-0">
          <legend className="fuehrung-legende">
            {t.was} <span className="text-18 font-normal whitespace-nowrap">{t.bis}</span>
          </legend>
          <div className="fuehrung-dinge">
            {STATIONEN.map(({ id }) => (
              <label key={id} className="fuehrung-ding">
                <input type="checkbox" name="ding" value={id} checked={wahl.includes(id)} onChange={() => tippe(id)} className="sr-only" />
                <span aria-hidden className="fuehrung-stern">
                  <svg viewBox="0 0 16 16" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor">
                    <path d="M4 8.6 6.9 11.4 12 5.4" />
                  </svg>
                </span>
                <Dingbild id={id} />
                {dinge.find((d) => d.id === id)?.kurz}
              </label>
            ))}
          </div>
          <p role="status" className="mt-2 text-18 font-bold empty:hidden">
            {meldung ? t[meldung] : null}
          </p>
        </fieldset>
        <div className="fuehrung-wer">
          <fieldset className="min-w-0">
            <legend className="fuehrung-legende">{t.wer}</legend>
            <div className="fuehrung-gruppen">
              {GRUPPEN.map((g) => (
                <label key={g} className="fuehrung-feld">
                  <input type="radio" name="gruppe" value={g} checked={gruppe === g} onChange={() => setGruppe(g)} className="sr-only" />
                  {t.gruppen[g]}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="fuehrung-zahl">
            {t.personen}
            <input type="number" name="personen" min={1} max={200} inputMode="numeric" />
          </label>
        </div>
        <fieldset className="min-w-0">
          <legend className="fuehrung-legende">{t.wann}</legend>
          {zeiten.length ? (
            <div className="fuehrung-zeiten">
              {zeiten.map((v) => {
                const { datum, zeit } = v;
                const uhr = t.uhr.replace('{zeit}', zeit);
                return (
                  <label key={datum} className="fuehrung-feld fuehrung-zeit">
                    <input
                      type="radio"
                      name="zeit"
                      value={`${daten[datum]}, ${uhr}`}
                      checked={termin?.datum === datum}
                      onChange={() => setTermin(v)}
                      className="sr-only"
                    />
                    <span className="text-16 font-normal">{t.vorschlag}</span>
                    <span className="zeit">{daten[datum]}</span>
                    <span className="zeit">{uhr}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <input type="text" name="zeit" maxLength={100} aria-label={t.wunschzeit} className="fuehrung-frei" />
          )}
        </fieldset>
        {/* Am Rechner steht der Satz neben dem Knopf, am Telefon zwischen Zeiten und Knopf */}
        <div className="fuehrung-senden">
          <p className="text-16">{t.zusage}</p>
          <button
            type="submit"
            className="inline-flex min-h-14 druck cursor-pointer items-center justify-center rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800"
          >
            {t.anfrage}
          </button>
        </div>
      </div>
      <div className="fuehrung-heft">
        <Heft dinge={gewaehlt} texte={t.heft} />
        <div className="fuehrung-drucken">
          <button
            type="button"
            onClick={(e) => (gewaehlt.length ? druckeHeft() : melde('keins', e.currentTarget.form))}
            className="inline-flex min-h-12 druck cursor-pointer items-center justify-center gap-2 rounded-pill bg-weiss px-5 text-18 font-bold text-gruen-950 transition duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
          >
            {heftknopf}
          </button>
          <button
            type="button"
            onClick={druckeBlatt}
            className="min-h-12 cursor-pointer text-start text-16 font-bold underline decoration-current decoration-2 underline-offset-6"
          >
            {t.blatt}
          </button>
        </div>
      </div>
    </form>
  );
}
