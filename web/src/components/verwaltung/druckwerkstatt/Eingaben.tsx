import { Minus, Plus } from 'lucide-react';
import {
  ERSTE_SPALTE,
  HOECHSTENS,
  personen,
  PFEILE,
  type Pfeil,
  QR_ZIELE,
  type QrZiel,
  type RegalMass,
  type Schild,
  type Vorlage,
  type Zustand,
} from '@/lib/druckwerkstatt/angaben';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { cn } from '@/lib/utils';
import { Farbe, FELD, Gruppe, KNOPF_LINIE, Schalter, Textfeld, Vorschlaege, Wahl } from './Felder';
import type { Texte } from './texte';

type Teil<V extends Vorlage> = { a: Zustand[V]; setze: (neu: Partial<Zustand[V]>) => void; t: Texte };

export function TuerschildEingaben({ a, setze, t, nr, setNr }: Teil<'tuerschild'> & { nr: number; setNr: (n: number) => void }) {
  const tt = t.tuerschild;
  const s = a.schilder[nr] ?? a.schilder[0]!;
  const aendere = (neu: Partial<Schild>) => setze({ schilder: a.schilder.map((x, i) => (i === nr ? { ...x, ...neu } : x)) });
  return (
    <>
      <Gruppe titel={t.text}>
        {a.schilder.length > 1 ? (
          <Wahl
            label={tt.schilder}
            werte={a.schilder.map((_, i) => String(i))}
            namen={Object.fromEntries(a.schilder.map((x, i) => [i, x.titel.trim() || tt.schildNr.replace('{nr}', String(i + 1))]))}
            aktuell={String(nr)}
            waehle={(i) => setNr(Number(i))}
          />
        ) : null}
        <Vorschlaege
          label={t.vorschlaege}
          texte={tt.raeume.map((r) => r.titel)}
          waehle={(i) => aendere({ titel: tt.raeume[i]!.titel, zweit: tt.raeume[i]!.zweit, arabisch: tt.raeume[i]!.arabisch })}
        />
        <Textfeld label={tt.raum} wert={s.titel} setze={(titel) => aendere({ titel })} maxLength={60} />
        <div className="grid items-end gap-5 sm:grid-cols-2">
          <Textfeld label={tt.zweit} wert={s.zweit} setze={(zweit) => aendere({ zweit })} maxLength={60} />
          <Textfeld label={tt.arabisch} wert={s.arabisch} setze={(arabisch) => aendere({ arabisch })} maxLength={40} lang="ar" dir="rtl" />
        </div>
        <Wahl<Pfeil> label={tt.pfeil} werte={PFEILE} namen={tt.pfeile} aktuell={s.pfeil} waehle={(pfeil) => aendere({ pfeil })} />
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={a.schilder.length >= HOECHSTENS.schilder}
            onClick={() => {
              setze({ schilder: [...a.schilder, { titel: '', zweit: '', arabisch: '', pfeil: 'keiner' }] });
              setNr(a.schilder.length);
            }}
            className={KNOPF_LINIE}
          >
            <Plus aria-hidden className="size-5" />
            {tt.noch}
          </button>
          {a.schilder.length > 1 ? (
            <button
              type="button"
              onClick={() => {
                setze({ schilder: a.schilder.filter((_, i) => i !== nr) });
                setNr(Math.max(0, nr - 1));
              }}
              className={KNOPF_LINIE}
            >
              <Minus aria-hidden className="size-5" />
              {tt.weg}
            </button>
          ) : null}
        </div>
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Wahl label={t.format} werte={['a4', 'a5'] as const} namen={tt.formate} aktuell={a.format} waehle={(format) => setze({ format })} />
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
        <Schalter label={t.linien} an={a.linien} setze={(linien) => setze({ linien })} />
      </Gruppe>
    </>
  );
}

export function NamensschildEingaben({ a, setze, t, anzahlText }: Teil<'namensschild'> & { anzahlText: (n: number) => string }) {
  const tt = t.namensschild;
  return (
    <>
      <Gruppe titel={t.text}>
        <Textfeld
          label={tt.namen}
          wert={a.namen}
          setze={(namen) => setze({ namen })}
          mehrzeilig={8}
          placeholder={`${tt.beispiel}\n${tt.beispiel}`}
          hinweis={tt.hinweis}
        />
        <p role="status" className="font-display text-20 font-bold">
          {anzahlText(personen(a.namen).length)}
        </p>
        <Schalter label={tt.auffuellen} an={a.auffuellen} setze={(auffuellen) => setze({ auffuellen })} />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Farbe bunt label={t.farbe} namen={t.glasuren} aktuell={a.farbe} waehle={(farbe) => setze({ farbe })} />
      </Gruppe>
    </>
  );
}

export function RegalnummerEingaben({ a, setze, t }: Teil<'regalnummer'>) {
  const tt = t.regalnummer;
  return (
    <>
      <Gruppe titel={t.text}>
        <div className="grid max-w-sm grid-cols-2 gap-5">
          <Textfeld label={tt.von} type="number" inputMode="numeric" min={0} max={9999} wert={a.von} setze={(von) => setze({ von })} />
          <Textfeld label={tt.bis} type="number" inputMode="numeric" min={0} max={9999} wert={a.bis} setze={(bis) => setze({ bis })} />
        </div>
        <Textfeld label={tt.wort} wert={a.wort} setze={(wort) => setze({ wort })} maxLength={14} className="max-w-sm" />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Wahl<RegalMass>
          label={tt.groesse}
          werte={['s', 'm', 'l', 'xl']}
          namen={tt.groessen}
          aktuell={a.mass}
          waehle={(mass) => setze({ mass })}
          raster="grid-cols-4 max-w-md"
          zeichen={(m) => (
            <span aria-hidden className="grid h-14 place-items-end justify-center">
              <span
                className={cn(
                  'block bg-gruen-100 transition-colors group-has-checked/wahl:bg-gold',
                  { s: 'size-4', m: 'size-6', l: 'size-9', xl: 'size-14' }[m],
                )}
              />
            </span>
          )}
        />
        <Farbe bunt label={t.farbe} namen={t.glasuren} aktuell={a.farbe} waehle={(farbe) => setze({ farbe })} />
        {a.farbe === 'bunt' ? <p className="-mt-2 text-16 text-tinte-2">{tt.bunt}</p> : null}
      </Gruppe>
    </>
  );
}

export function TischkarteEingaben({ a, setze, t }: Teil<'tischkarte'>) {
  const tt = t.tischkarte;
  return (
    <>
      <Gruppe titel={t.text}>
        <Wahl label={tt.art} werte={['nummern', 'namen'] as const} namen={tt.arten} aktuell={a.art} waehle={(art) => setze({ art })} />
        {a.art === 'nummern' ? (
          <Textfeld
            label={tt.anzahl}
            type="number"
            inputMode="numeric"
            min={1}
            max={HOECHSTENS.karten}
            wert={a.anzahl}
            setze={(anzahl) => setze({ anzahl })}
            className="max-w-40"
          />
        ) : (
          <Textfeld label={tt.namen} wert={a.namen} setze={(namen) => setze({ namen })} mehrzeilig={6} />
        )}
        <Vorschlaege label={t.vorschlaege} texte={tt.gruesse} waehle={(i) => setze({ gruss: tt.gruesse[i]! })} />
        <Textfeld label={tt.gruss} wert={a.gruss} setze={(gruss) => setze({ gruss })} maxLength={60} />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Wahl
          label={t.format}
          werte={['klein', 'gross'] as const}
          namen={tt.formate}
          aktuell={a.format}
          waehle={(format) => setze({ format })}
        />
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      </Gruppe>
    </>
  );
}

export function BriefbogenEingaben({ a, setze, t, zuLang }: Teil<'briefbogen'> & { zuLang: boolean }) {
  const tt = t.briefbogen;
  return (
    <>
      <Gruppe titel={t.text}>
        <Wahl
          label={tt.art}
          werte={['leer', 'text'] as const}
          namen={tt.arten}
          aktuell={a.mitText ? 'text' : 'leer'}
          waehle={(w) =>
            setze({
              mitText: w === 'text',
              // Das heutige Datum erst beim Schreiben eines Briefs, nie im HTML vom Server
              datum: a.datum || berlinerDatum(new Date()),
            })
          }
        />
        {a.mitText ? (
          <>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Textfeld
                label={tt.empfaenger}
                wert={a.empfaenger}
                setze={(empfaenger) => setze({ empfaenger })}
                mehrzeilig={4}
                maxLength={300}
              />
              <Textfeld label={tt.datum} type="date" wert={a.datum} setze={(datum) => setze({ datum })} />
            </div>
            <Textfeld label={tt.betreff} wert={a.betreff} setze={(betreff) => setze({ betreff })} maxLength={140} />
            <Textfeld label={tt.brief} wert={a.text} setze={(text) => setze({ text })} mehrzeilig={12} />
            {zuLang ? (
              <p role="alert" className="font-bold text-fehler">
                {tt.zuLang}
              </p>
            ) : null}
          </>
        ) : null}
        <p className="text-16 text-pretty text-tinte-2">{tt.herkunft}</p>
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
        <Schalter label={tt.marken} an={a.marken} setze={(marken) => setze({ marken })} />
      </Gruppe>
    </>
  );
}

export function ListeEingaben({ a, setze, t }: Teil<'liste'>) {
  const tt = t.liste;
  const spalte = (i: number, w: string) => setze({ spalten: a.spalten.map((s, j) => (j === i ? w : s)) });
  return (
    <>
      <Gruppe titel={t.text}>
        <Vorschlaege
          label={t.vorschlaege}
          texte={tt.muster.map((m) => m.titel)}
          waehle={(i) => setze({ ...tt.muster[i]!, erste: ERSTE_SPALTE.find((e) => e === tt.muster[i]!.erste) ?? 'leer' })}
        />
        <Textfeld label={tt.titel} wert={a.titel} setze={(titel) => setze({ titel })} maxLength={60} />
        <Textfeld label={tt.hinweis} wert={a.hinweis} setze={(hinweis) => setze({ hinweis })} maxLength={90} />
        <div role="group" aria-label={tt.spalten} className="flex flex-col gap-2">
          <span className="font-bold">{tt.spalten}</span>
          <ul className="grid gap-2 sm:grid-cols-2">
            {a.spalten.map((s, i) => (
              <li key={i} className="flex min-w-0 gap-1">
                <input
                  type="text"
                  value={s}
                  maxLength={30}
                  autoComplete="off"
                  aria-label={tt.spalte.replace('{nr}', String(i + 1))}
                  onChange={(e) => spalte(i, e.target.value)}
                  className={FELD}
                />
                {a.spalten.length > 1 ? (
                  <button
                    type="button"
                    aria-label={tt.spalteWeg.replace('{nr}', String(i + 1))}
                    onClick={() => setze({ spalten: a.spalten.filter((_, j) => j !== i) })}
                    className="grid size-12 shrink-0 druck cursor-pointer place-items-center rounded-pill hover:bg-tinte hover:text-weiss"
                  >
                    <Minus aria-hidden className="size-5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {a.spalten.length < HOECHSTENS.spalten ? (
            <button type="button" onClick={() => setze({ spalten: [...a.spalten, ''] })} className={cn(KNOPF_LINIE, 'self-start')}>
              <Plus aria-hidden className="size-5" />
              {tt.spalteNoch}
            </button>
          ) : null}
          <p className="text-16 text-tinte-2">{tt.datenschutz}</p>
        </div>
        <Wahl label={tt.erste} werte={ERSTE_SPALTE} namen={tt.ersten} aktuell={a.erste} waehle={(erste) => setze({ erste })} />
        <div className="grid max-w-md grid-cols-2 gap-5">
          <Textfeld
            label={tt.zeilen}
            type="number"
            inputMode="numeric"
            min={1}
            max={HOECHSTENS.zeilen}
            wert={a.zeilen}
            setze={(zeilen) => setze({ zeilen })}
          />
          {a.erste === 'wochen' ? <Textfeld label={tt.ab} type="date" wert={a.ab} setze={(ab) => setze({ ab })} /> : null}
        </div>
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Wahl label={t.format} werte={['hoch', 'quer'] as const} namen={tt.lagen} aktuell={a.lage} waehle={(lage) => setze({ lage })} />
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      </Gruppe>
    </>
  );
}

export function GirlandeEingaben({ a, setze, t }: Teil<'girlande'>) {
  const tt = t.girlande;
  return (
    <>
      <Gruppe titel={t.text}>
        <Vorschlaege label={t.vorschlaege} texte={tt.worte} waehle={(i) => setze({ text: tt.worte[i]! })} />
        <Textfeld label={tt.text} wert={a.text} setze={(text) => setze({ text })} maxLength={HOECHSTENS.zeichen} hinweis={tt.hinweis} />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Wahl
          label={t.format}
          werte={['klein', 'gross'] as const}
          namen={tt.formate}
          aktuell={a.format}
          waehle={(format) => setze({ format })}
        />
        <Farbe bunt label={t.farbe} namen={t.glasuren} aktuell={a.farbe} waehle={(farbe) => setze({ farbe })} />
        <Schalter label={tt.linien} an={a.linien} setze={(linien) => setze({ linien })} />
      </Gruppe>
    </>
  );
}

export function QrschildEingaben({ a, setze, t }: Teil<'qrschild'>) {
  const tt = t.qrschild;
  return (
    <>
      <Gruppe titel={t.text}>
        <Wahl<QrZiel> label={tt.ziel} werte={QR_ZIELE} namen={tt.ziele} aktuell={a.ziel} waehle={(ziel) => setze({ ziel })} />
        {a.ziel === 'eigen' ? (
          <Textfeld label={tt.adresse} wert={a.adresse} setze={(adresse) => setze({ adresse })} maxLength={300} inputMode="url" />
        ) : null}
        {a.ziel === 'wlan' ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Textfeld label={tt.netz} wert={a.netz} setze={(netz) => setze({ netz })} maxLength={32} />
            <Textfeld
              label={tt.passwort}
              wert={a.passwort}
              setze={(passwort) => setze({ passwort })}
              maxLength={63}
              hinweis={tt.passwortHinweis}
            />
          </div>
        ) : null}
        <Textfeld label={tt.titel} wert={a.titel} setze={(titel) => setze({ titel })} maxLength={50} placeholder={tt.titelLeer[a.ziel]} />
        <Textfeld label={tt.zusatz} wert={a.zusatz} setze={(zusatz) => setze({ zusatz })} maxLength={90} placeholder={tt.hinweis} />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Wahl label={t.format} werte={['a4', 'a5'] as const} namen={tt.formate} aktuell={a.format} waehle={(format) => setze({ format })} />
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      </Gruppe>
    </>
  );
}

export function UrkundeEingaben({ a, setze, t }: Teil<'urkunde'>) {
  const tt = t.urkunde;
  return (
    <>
      <Gruppe titel={t.text}>
        <Vorschlaege
          label={tt.anlass}
          texte={tt.anlaesse.map((x) => x.name)}
          waehle={(i) => {
            const { titel, zweit, text, textZweit, zeichen } = tt.anlaesse[i]!;
            setze({ titel, zweit, text, textZweit, zeichen });
          }}
        />
        <Textfeld label={tt.namen} hinweis={tt.namenHinweis} wert={a.namen} setze={(namen) => setze({ namen })} mehrzeilig={6} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Textfeld label={tt.titel} wert={a.titel} setze={(titel) => setze({ titel })} maxLength={40} />
          <Textfeld label={tt.zweit} wert={a.zweit} setze={(zweit) => setze({ zweit })} maxLength={50} lang="tr" />
        </div>
        <Textfeld label={tt.text} wert={a.text} setze={(text) => setze({ text })} maxLength={180} mehrzeilig={2} />
        <Textfeld
          label={tt.textZweit}
          wert={a.textZweit}
          setze={(textZweit) => setze({ textZweit })}
          maxLength={180}
          mehrzeilig={2}
          lang="tr"
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Textfeld label={tt.ort} wert={a.ort} setze={(ort) => setze({ ort })} maxLength={40} />
          <Textfeld label={tt.datum} type="date" wert={a.datum} setze={(datum) => setze({ datum })} />
          <Textfeld label={tt.feld1} wert={a.felder[0]} setze={(w) => setze({ felder: [w, a.felder[1]] })} maxLength={40} />
          <Textfeld label={tt.feld2} wert={a.felder[1]} setze={(w) => setze({ felder: [a.felder[0], w] })} maxLength={40} />
        </div>
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Textfeld label={tt.zeichen} hinweis={tt.zeichenHinweis} wert={a.zeichen} setze={(zeichen) => setze({ zeichen })} maxLength={3} />
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      </Gruppe>
    </>
  );
}

export function LesezeichenEingaben({ a, setze, t }: Teil<'lesezeichen'>) {
  const tt = t.lesezeichen;
  return (
    <>
      <Gruppe titel={t.text}>
        <Vorschlaege label={t.vorschlaege} texte={tt.sprueche} waehle={(i) => setze({ spruch: tt.sprueche[i]! })} />
        <Textfeld label={tt.spruch} wert={a.spruch} setze={(spruch) => setze({ spruch })} maxLength={50} />
        <Textfeld label={tt.namen} hinweis={tt.namenHinweis} wert={a.namen} setze={(namen) => setze({ namen })} mehrzeilig={6} />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Farbe label={t.farbe} bunt namen={t.glasuren} aktuell={a.farbe} waehle={(farbe) => setze({ farbe })} />
      </Gruppe>
    </>
  );
}

export function UmschlagEingaben({ a, setze, t }: Teil<'umschlag'>) {
  const tt = t.umschlag;
  return (
    <>
      <Gruppe titel={t.text}>
        <Vorschlaege label={t.vorschlaege} texte={tt.gruesse} waehle={(i) => setze({ gruss: tt.gruesse[i]! })} />
        <Textfeld label={tt.gruss} wert={a.gruss} setze={(gruss) => setze({ gruss })} maxLength={60} />
        <Textfeld label={tt.namen} hinweis={tt.namenHinweis} wert={a.namen} setze={(namen) => setze({ namen })} mehrzeilig={5} />
        <Textfeld label={tt.von} wert={a.von} setze={(von) => setze({ von })} maxLength={50} />
      </Gruppe>
      <Gruppe titel={t.aussehen}>
        <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      </Gruppe>
    </>
  );
}

export function LaterneEingaben({ a, setze, t }: Teil<'laterne'>) {
  return (
    <Gruppe titel={t.aussehen}>
      <Farbe label={t.farbe} namen={t.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      <Schalter label={t.linien} an={a.linien} setze={(linien) => setze({ linien })} />
      <p className="max-w-text text-18 text-pretty">{t.laterne.hinweis}</p>
    </Gruppe>
  );
}
