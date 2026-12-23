'use client';

import { ArrowRight } from 'lucide-react';
import { type CSSProperties, useEffect, useState } from 'react';
import { formatiere, type Ziffern } from '@/lib/lernapp/format';
import type { KursSlug, Oberflaeche, Stufe } from '@/lib/lernapp/kurse';
import { ladeVerzeichnis } from '@/lib/lernapp/lokal/vorrat';
import { abschnitte, aufgeklappteStufe, type Abschnitt } from '@/lib/lernapp/oberflaeche/kursverzeichnis';
import { arbeitskante, breiteVon, Teppich } from './Knuepfbild';

/** Ein Kurs, in dem schon etwas geschafft ist */
export type WerkschauKurs = { titel: string; untertitel: string; adresse: string };
export type WerkschauTexte = { fortschritt: string; stufe: Record<Stufe, string> };
export type WerkschauProps = {
  /** Kurse mit geschafften Lektionen, der Reihe nach, und die Schlüssel dieser Lektionen */
  stuecke: readonly { kurs: KursSlug; lektionen: readonly string[] }[];
  kurse: Partial<Record<KursSlug, WerkschauKurs>>;
  texte: WerkschauTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
};

/**
 * Was bisher entstanden ist (ADR 0055): je Kurs der Teppich seiner laufenden Stufe, geknüpft bis zur Arbeitskante, vom
 * Satzspiegel bis zum Fensterrand; ein Klick führt an die Arbeit zurück. Eigener Chunk der Seite „Fortschritt“, der Platz je
 * Stück steht im CSS fest (`.werkstueck`). Der Stand steht als Text daneben, das Bild ist Schmuck.
 */
export default function Werkschau({ stuecke, ...rest }: WerkschauProps) {
  return stuecke.map((s) => <Werkstueck key={s.kurs} {...s} {...rest} />);
}

function Werkstueck({
  kurs,
  lektionen,
  kurse,
  texte,
  ui,
  ziffern,
}: { kurs: KursSlug; lektionen: readonly string[] } & Omit<WerkschauProps, 'stuecke'>) {
  const [stufe, setStufe] = useState<Abschnitt | null>(null);
  useEffect(() => {
    let aktiv = true;
    void ladeVerzeichnis(kurs)
      .then((v) => {
        if (!aktiv || v?.kurs !== kurs) return;
        const liste = abschnitte(v, new Set(lektionen), new Map());
        const hier = aufgeklappteStufe(liste);
        setStufe(liste.find((a) => a.stufe === hier) ?? null);
      })
      .catch(() => undefined);
    return () => {
      aktiv = false;
    };
  }, [kurs, lektionen]);

  const k = kurse[kurs];
  if (!k) return null;
  const baender = stufe?.stationen.map((s) => ({ nr: s.nummer, gesamt: s.einheit.lektionen, fertig: s.erledigt })) ?? [];
  const summe = (feld: 'gesamt' | 'fertig') => baender.reduce((n, b) => n + b[feld], 0);
  return (
    <a href={k.adresse} className="werkstueck group text-weiss no-underline hover:text-weiss" data-werkstueck={kurs}>
      <span className="werkstueck-kopf">
        <span className="text-display-1 leading-none font-bold group-hover:underline">
          {k.titel}
          {stufe ? <span className="text-gold"> {texte.stufe[stufe.stufe]}</span> : null}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-18">
          <span className="text-gruen-100 max-md:basis-full">{k.untertitel}</span>
          {stufe ? (
            <span className="font-bold">
              {formatiere(texte.fortschritt, { erledigt: summe('fertig'), gesamt: summe('gesamt') }, ui, ziffern)}
            </span>
          ) : null}
          <ArrowRight aria-hidden className="size-6 text-gold rtl:rotate-180" />
        </span>
      </span>
      <span
        aria-hidden
        className="werkstueck-bahn"
        style={{ '--b': breiteVon(baender.length, true), '--ab': arbeitskante(baender, true) } as CSSProperties}
      >
        {baender.length ? <Teppich baender={baender} rand waechst /> : null}
      </span>
    </a>
  );
}
