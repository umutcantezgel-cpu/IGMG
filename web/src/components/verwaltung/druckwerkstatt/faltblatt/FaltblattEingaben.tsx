import type { ReactNode } from 'react';
import {
  FALT_SPRACHEN,
  FALT_ZIELE,
  type FaltblattAngaben,
  type Falttexte,
  type Mittevorschlag,
  type Zunge,
  zungen,
} from '@/lib/druckwerkstatt/faltblatt';
import { Farbe, Gruppe, Textfeld, Vorschlaege, Wahl } from '../Felder';
import type { Texte } from '../texte';
import { FALT_SEITEN, type FaltSeite } from './Faltvorschau';

/** Eingaben des Faltblatts: immer nur eine Seite; die Vorschau klappt dabei an die richtige Stelle */
export function FaltblattEingaben({
  a,
  setze,
  seite,
  setSeite,
  vorschlaege,
  t: alle,
}: {
  a: FaltblattAngaben;
  setze: (neu: Partial<FaltblattAngaben>) => void;
  seite: FaltSeite;
  setSeite: (s: FaltSeite) => void;
  vorschlaege: readonly Mittevorschlag[];
  t: Texte;
}) {
  const t = alle.faltblatt;
  const sprachen = zungen(a.sprache);
  const aendere = (z: Zunge, neu: Partial<Falttexte>) => setze(z === 'de' ? { de: { ...a.de, ...neu } } : { tr: { ...a.tr, ...neu } });
  /** Ein Feld je gewählter Sprache */
  const feld = (name: keyof Falttexte, label: string, zeilen?: number, max = 80, hinweis?: string): ReactNode =>
    sprachen.map((z, i) => (
      <Textfeld
        key={`${name}-${z}`}
        label={sprachen.length > 1 ? `${label} (${t.zunge[z]})` : label}
        wert={a[z][name]}
        setze={(w) => aendere(z, { [name]: w })}
        mehrzeilig={zeilen}
        maxLength={max}
        lang={z}
        hinweis={i === sprachen.length - 1 ? hinweis : undefined}
      />
    ));
  const seiten: Record<FaltSeite, ReactNode> = {
    titel: (
      <>
        {feld('titel', t.felder.titel, undefined, 60)}
        <Textfeld label={t.felder.name} wert={a.name} setze={(name) => setze({ name })} maxLength={40} />
        {feld('haus', t.felder.haus, undefined, 40)}
        <Wahl label={t.tor} werte={['zu', 'offen'] as const} namen={t.tore} aktuell={a.tor} waehle={(tor) => setze({ tor })} />
      </>
    ),
    klappe: (
      <>
        <p className="text-16 text-pretty text-tinte-2">{t.klappeHinweis}</p>
        {feld('erstTitel', t.felder.ueberschrift)}
        {feld('erst', t.felder.bilder, 5, 300)}
        {feld('schluss', t.felder.schluss, 3, 180)}
      </>
    ),
    links: (
      <>
        {feld('gruss', t.felder.gruss, undefined, 40)}
        {feld('text', t.felder.text, 4, 360)}
        {feld('hinweis', t.felder.hinweis, 3, 180)}
      </>
    ),
    mitte: (
      <>
        <Vorschlaege
          label={t.quelle}
          texte={vorschlaege.map((v) => v.name)}
          waehle={(i) => setze({ de: { ...a.de, ...vorschlaege[i]!.de }, tr: { ...a.tr, ...vorschlaege[i]!.tr } })}
        />
        {feld('mitteTitel', t.felder.ueberschrift, undefined, 50)}
        {feld('mitte', t.felder.punkte, 6, 600, t.punkteHinweis)}
      </>
    ),
    rechts: (
      <>
        {feld('wegTitel', t.felder.ueberschrift, undefined, 50)}
        <Textfeld
          label={t.felder.adresse}
          wert={a.adresse}
          setze={(adresse) => setze({ adresse })}
          mehrzeilig={2}
          maxLength={160}
          placeholder={t.fehlt.adresse}
          hinweis={t.fehltHinweis}
        />
        {feld('zeiten', t.felder.zeiten, 3, 300, t.zeitenHinweis)}
        <div className="grid gap-5 sm:grid-cols-2">
          <Textfeld
            label={t.felder.telefon}
            wert={a.telefon}
            setze={(telefon) => setze({ telefon })}
            maxLength={40}
            placeholder={t.fehlt.telefon}
            inputMode="tel"
          />
          <Textfeld label={t.felder.email} wert={a.email} setze={(email) => setze({ email })} maxLength={80} inputMode="email" />
        </div>
      </>
    ),
    ruecken: (
      <>
        <Wahl label={t.qr} werte={FALT_ZIELE} namen={alle.qrschild.ziele} aktuell={a.qr} waehle={(qr) => setze({ qr })} />
        <Textfeld label={t.felder.name} wert={a.name} setze={(name) => setze({ name })} maxLength={40} />
        {feld('haus', t.felder.haus, undefined, 40)}
      </>
    ),
  };
  return (
    <>
      <Gruppe titel={alle.aussehen}>
        <Wahl label={t.sprache} werte={FALT_SPRACHEN} namen={t.sprachen} aktuell={a.sprache} waehle={(sprache) => setze({ sprache })} />
        <Farbe label={alle.farbe} namen={alle.glasuren} aktuell={a.glasur} waehle={(glasur) => setze({ glasur })} />
      </Gruppe>
      <Gruppe titel={alle.text}>
        <Wahl label={t.seite} werte={FALT_SEITEN} namen={t.seiten} aktuell={seite} waehle={setSeite} raster="grid-cols-3" />
        {seiten[seite]}
      </Gruppe>
      <Gruppe titel={t.falten}>
        <Wahl
          label={t.papier}
          werte={['a4', 'druckerei'] as const}
          namen={t.papiere}
          aktuell={a.papier}
          waehle={(papier) => setze({ papier })}
        />
        <p className="text-16 text-pretty text-tinte-2">{t.papierHinweis[a.papier]}</p>
        <Falzanleitung t={t} />
      </Gruppe>
    </>
  );
}

const BILD = {
  tuch: 'fill-gruen-100 stroke-tinte',
  ruecken: 'fill-koralle stroke-tinte',
  titel: 'fill-kobalt stroke-tinte',
};
/** Drei Bilder zum Falten: wenden, Klappe nach innen, Titel darüber */
function Falzanleitung({ t }: { t: Texte['faltblatt'] }) {
  const bilder = [
    <g key="0">
      <path d="M8 22H94V70H8Z" className={BILD.tuch} />
      <path d="M36 22V70M65 22V70" strokeDasharray="4 3" className="stroke-tinte" />
      <path d="M28 13C42 3 60 3 74 13M65 14 75 14 73 4" className="fill-none stroke-koralle" strokeWidth="3.5" />
    </g>,
    <g key="1">
      <path d="M8 22H72V70H8Z" className={BILD.tuch} />
      <path d="M40 22V70" strokeDasharray="4 3" className="stroke-tinte" />
      <path d="M72 22 54 12V60L72 70Z" className={BILD.ruecken} />
      <path d="M96 40C92 20 82 10 68 8M75 3 67 8 73 15" className="fill-none stroke-koralle" strokeWidth="3.5" />
    </g>,
    <g key="2">
      <path d="M40 22H72V70H40Z" className={BILD.ruecken} />
      <path d="M40 22 58 12V60L40 70Z" className={BILD.titel} />
      <path d="M14 40C18 20 28 10 42 8M35 3 43 8 37 15" className="fill-none stroke-koralle" strokeWidth="3.5" />
    </g>,
  ];
  return (
    <>
      <ol className="grid gap-x-5 gap-y-6 sm:grid-cols-3">
        {t.schritte.map((s, i) => (
          <li key={s} className="flex items-start gap-4 sm:flex-col sm:gap-2">
            <svg viewBox="0 0 104 78" aria-hidden="true" strokeWidth="2" strokeLinejoin="round" className="w-26 shrink-0">
              {bilder[i]}
            </svg>
            <p className="text-16 text-pretty">
              <strong className="font-display text-20">{i + 1}. </strong>
              {s}
            </p>
          </li>
        ))}
      </ol>
      <p className="text-16 text-pretty text-tinte-2">{t.schrittHinweis}</p>
    </>
  );
}
