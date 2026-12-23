'use client';

import { lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
import { ABZEICHEN } from '@/lib/lernapp/ereignisse/abzeichen';
import { formatiere, type Ziffern, zahl } from '@/lib/lernapp/format';
import { KURS_SLUGS, type Oberflaeche } from '@/lib/lernapp/kurse';
import { profilBereich } from '@/lib/lernapp/lokal/db';
import { EINSTELLUNGEN_SCHLUESSEL, einstellungsSpeicher } from '@/lib/lernapp/oberflaeche/einstellungen';
import { LEERER_FORTSCHRITT, ladeFortschritt, type FortschrittStand } from '@/lib/lernapp/oberflaeche/fortschritt';
import { STAND_GEAENDERT, vorhandenesProfil } from '@/lib/lernapp/oberflaeche/geraet';
import type de from '../../../../messages/lernapp/de.json';
import { AbgeschlosseneStufen, type AbgeschlosseneStufenTexte } from '../AbgeschlosseneStufen';
import { Abzeichen, abzeichenText, type AbzeichenTexte } from '../Abzeichen';
import { Serie, type SerieTexte } from '../Serie';
import type { WerkschauProps } from '../teppich/Werkschau';

/** Teppiche der Kurse erst, wenn es welche gibt: eigener Chunk */
const Werkschau = lazy(() => import('../teppich/Werkschau'));

export type FortschrittTexte = {
  fortschritt: (typeof de)['fortschritt'];
  serie: SerieTexte;
  abzeichen: AbzeichenTexte;
  stufen: AbgeschlosseneStufenTexte;
};

type Stuecke = WerkschauProps['stuecke'];

/** Geschaffte Lektionen nach Kursen, der Kurs mit den meisten zuerst (ohne Koran-Arabisch: Er hat keinen Teppich) */
async function ladeStuecke(): Promise<Stuecke> {
  const { sp, profil } = await vorhandenesProfil();
  const lektionen = profil ? await sp.alle('lektionen', profilBereich(profil.id)) : [];
  return KURS_SLUGS.filter((kurs) => kurs !== 'koran')
    .map((kurs) => ({ kurs, lektionen: lektionen.filter((l) => l.kurs === kurs).map((l) => l.lektion) }))
    .filter((s) => s.lektionen.length)
    .sort((a, b) => b.lektionen.length - a.lektionen.length);
}

/** Satzspiegel innerhalb der vollen Breite (wie im Lernpfad) */
const BREIT = 'mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8';

/**
 * Insel „Fortschritt“ (PLAN §3.1, ADR 0043): zuerst, was entstanden ist (die Teppiche der Kurse, `Werkschau`),
 * dann Kennzahlen (Lerntage gesamt, XP, Lektionen, geübte Wörter und Sätze) als vier Fliesen, die Serie als Wochenband und die
 * Abzeichen in ihren Nischen – alles aus den abgeleiteten Speichern der lokalen Datenbank (`ladeFortschritt`,
 * ADR 0038), ohne Konto voll nutzbar. Der Server rendert den Zustand eines neuen Geräts. Nur für die Person auf diesem
 * Gerät, ohne Vergleich mit anderen; alle Zahlen stehen statisch. Noch offene Abzeichen stehen zugeklappt darunter, mit
 * ihrer Bedingung und ohne Druck; das Gruppenziel erscheint nur, wenn es erreicht ist (Gruppen: L7-02). Darunter die
 * abgeschlossenen Stufen je Sprachkurs (L4-03), sobald es eine gibt.
 */
export function FortschrittInsel({
  ui,
  texte,
  woche,
  leer,
  werkschau,
}: {
  ui: Oberflaeche;
  texte: FortschrittTexte;
  /** Kurse mit Titel und Adresse, für ihre Teppiche */
  werkschau?: Pick<WerkschauProps, 'kurse' | 'texte'>;
  /** die sieben Ampeln ohne Licht (LeereWoche.tsx, vom Server) */
  woche?: ReactNode;
  leer?: ReactNode;
}) {
  const [stand, setStand] = useState<FortschrittStand>(LEERER_FORTSCHRITT);
  const [stuecke, setStuecke] = useState<Stuecke>([]);
  // Einladung mit den Kursen erst, wenn feststeht, dass es noch nichts gibt (sonst blitzt sie bei Wiederkehrenden auf)
  const [geladen, setGeladen] = useState(false);
  const [ziffern, setZiffern] = useState<Ziffern>('oestlich');

  useEffect(() => {
    let aktiv = true;
    const laden = () =>
      void Promise.all([einstellungsSpeicher(ui).laden(), ladeFortschritt().then(async (s) => [s, await ladeStuecke()] as const)])
        .then(([e, [s, neu]]) => {
          if (!aktiv) return;
          setStuecke(neu);
          setZiffern(e.ziffern);
          setStand(s);
          setGeladen(true);
        })
        .catch(() => aktiv && setGeladen(true));
    laden();
    window.addEventListener(STAND_GEAENDERT, laden);
    window.addEventListener(EINSTELLUNGEN_SCHLUESSEL, laden);
    return () => {
      aktiv = false;
      window.removeEventListener(STAND_GEAENDERT, laden);
      window.removeEventListener(EINSTELLUNGEN_SCHLUESSEL, laden);
    };
  }, [ui]);

  const t = texte.fortschritt;
  if (!stand.begonnen)
    return (
      <>
        <div className="bg-gruen-950 pt-2 text-weiss md:pt-0">
          <div className={`${BREIT} flex flex-col gap-8 max-md:px-0 md:gap-12`}>
            {woche}
            <p
              data-noch-offen={geladen ? undefined : ''}
              className="max-w-[26em] px-4 pb-8 font-display text-24 leading-snug font-bold text-pretty md:px-0 md:pb-14 md:text-36"
            >
              {t.leer}
            </p>
          </div>
        </div>
        <div className={`${BREIT} pt-10 md:pt-16`}>{geladen ? leer : null}</div>
      </>
    );

  const erhalten = new Set(stand.abzeichen.map((a) => a.id));
  const mitText = (art: (typeof ABZEICHEN)[number]) => ({ art, ...abzeichenText(art, texte.abzeichen, ui, ziffern) });
  const da = ABZEICHEN.filter((a) => erhalten.has(a.id)).map(mitText);
  const offen = ABZEICHEN.filter((a) => !erhalten.has(a.id) && a.gruppe !== 'gruppe').map(mitText);
  const kennzahlen = [
    [t.lerntage, stand.lerntage],
    [t.xp, stand.xp],
    [t.lektionen, stand.lektionen],
    [t.karten, stand.karten],
  ] as const;

  // Plätze an der Wand: Die letzte Reihe ist immer voll (2, 3 oder 6 nebeneinander), leere Nischen warten auf das nächste Abzeichen
  const frei = Math.max(0, Math.ceil(Math.max(1, da.length) / 6) * 6 - da.length);

  return (
    <>
      <div className="bg-gruen-950 pb-10 text-weiss md:pb-16">
        {werkschau && stuecke.length ? (
          <div className="werkschau">
            <Suspense
              fallback={stuecke.map((s) => (
                <span key={s.kurs} className="werkstueck" />
              ))}
            >
              <Werkschau stuecke={stuecke} {...werkschau} ui={ui} ziffern={ziffern} />
            </Suspense>
          </div>
        ) : null}
        <div className={`${BREIT} grid gap-10 pt-6 md:pt-10 ${stand.serie ? 'lg:grid-cols-2 lg:gap-16' : ''}`}>
          <section aria-labelledby="fortschritt-bisher" className="flex flex-col gap-4 md:gap-6">
            <h2 id="fortschritt-bisher" className="text-display-2 font-bold">
              {t.bisher}
            </h2>
            <dl className="kennfeld">
              {kennzahlen.map(([name, wert], i) => (
                <div key={name} className={`fliese fliese-gesetzt glasur-feld-${i}`}>
                  <dt className="text-18 leading-tight">{name}</dt>
                  <dd className="zeit text-display-1 leading-none md:text-ziffer">{zahl(wert, ui, ziffern)}</dd>
                </div>
              ))}
            </dl>
          </section>

          {stand.serie ? (
            <Serie
              laenge={stand.serie.laenge}
              woche={stand.serie.woche}
              heute={stand.serie.heute}
              texte={texte.serie}
              ui={ui}
              ziffern={ziffern}
              wiedereinstieg={stand.serie.wiedereinstieg}
              pausetage={stand.serie.pausetage}
            />
          ) : null}
        </div>
      </div>

      <div className={`${BREIT} flex flex-col gap-abschnitt-klein pt-abschnitt-klein`}>
        <section aria-labelledby="fortschritt-abzeichen" className="flex flex-col gap-3">
          <h2 id="fortschritt-abzeichen" className="text-display-2 font-bold">
            {texte.abzeichen.titel}
          </h2>
          <p className="text-18 text-tinte-2">{texte.abzeichen.hinweis}</p>
          {da.length ? null : <p className="text-18">{texte.abzeichen.keine}</p>}
          <ul className="nischen pt-3 md:pt-6">
            {da.map((a) => (
              <li key={a.art.id}>
                <span aria-hidden className="wandnische bogenform" />
                <Abzeichen art={a.art} name={a.name} text={a.text} />
              </li>
            ))}
            {Array.from({ length: frei }, (_, i) => (
              <li key={i} aria-hidden className={i >= (da.length ? da.length % 2 : 2) ? 'wandnische-breit' : undefined}>
                <span className="wandnische wandnische-frei bogenform" />
              </li>
            ))}
          </ul>
          {offen.length ? (
            <details className="mt-6 border-y-2 border-tinte">
              <summary className="flex min-h-14 cursor-pointer items-center text-20 font-bold">
                {formatiere(texte.abzeichen.weitere, { n: offen.length }, ui, ziffern)}
              </summary>
              <div className="flex flex-col gap-6 pt-2 pb-6">
                <p className="text-16 text-tinte-2">{texte.abzeichen.weitereText}</p>
                <ul className="nischen">
                  {offen.map((a) => (
                    <li key={a.art.id}>
                      <span aria-hidden className="wandnische wandnische-frei bogenform" />
                      <Abzeichen art={a.art} name={a.name} text={a.text} offen />
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          ) : null}
        </section>

        <AbgeschlosseneStufen stufen={stand.stufen} texte={texte.stufen} ui={ui} ziffern={ziffern} />
      </div>
    </>
  );
}
