'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { richtung, type KursSlug, type Sprache } from '@/lib/lernapp/kurse';
import { profilBereich } from '@/lib/lernapp/lokal/db';
import { ladePaket, ladeVerzeichnis } from '@/lib/lernapp/lokal/pakete';
import { speicher, vorhandenesProfil } from '@/lib/lernapp/oberflaeche/geraet';
import type { Paket } from '@/lib/lernapp/paket/typen';
import { LadeZeilen } from '../LadeTafel';
import { Leerfeld } from '../Leerfeld';

export type TippsTexte = { ohneEinheit: string; leer: string; laedt: string; nichtVerfuegbar: string; ueben: string };

/** Knoten eines Tiptap-Dokuments (ADR 0006), so weit Tipps ihn nutzen. */
type Knoten = { type?: string; text?: string; attrs?: { level?: number }; marks?: { type?: string }[]; content?: Knoten[] };

/** Kleiner Leser für Tipps im Tiptap-Format: Absatz, Überschrift, Listen, Fett, Kursiv, Zeilenumbruch. Unbekanntes als Text. */
function zeige(k: Knoten, schluessel: string): ReactNode {
  const kinder = (k.content ?? []).map((c, i) => zeige(c, `${schluessel}.${i}`));
  switch (k.type) {
    case 'text': {
      let t: ReactNode = k.text ?? '';
      for (const m of k.marks ?? []) t = m.type === 'bold' ? <strong>{t}</strong> : m.type === 'italic' ? <em>{t}</em> : t;
      return <Fragment key={schluessel}>{t}</Fragment>;
    }
    case 'paragraph':
      return (
        <p key={schluessel} className="text-18 text-pretty md:text-20">
          {kinder}
        </p>
      );
    case 'heading':
      return (
        <h3 key={schluessel} className="text-24">
          {kinder}
        </h3>
      );
    case 'bulletList':
      return (
        <ul key={schluessel} className="flex list-disc flex-col gap-1 ps-6 text-18">
          {kinder}
        </ul>
      );
    case 'orderedList':
      return (
        <ol key={schluessel} className="flex list-decimal flex-col gap-1 ps-6 text-18">
          {kinder}
        </ol>
      );
    case 'listItem':
      return <li key={schluessel}>{kinder}</li>;
    case 'hardBreak':
      return <br key={schluessel} />;
    default:
      return <Fragment key={schluessel}>{kinder}</Fragment>;
  }
}

/** Schritte eines Tipps: Erklärung und, wo Beispiele folgen (`blockquote`), ihre Tafel. */
function schritte(inhalt: Knoten): { erklaerung: Knoten[]; beispiele?: Knoten }[] {
  const s: { erklaerung: Knoten[]; beispiele?: Knoten }[] = [{ erklaerung: [] }];
  for (const k of inhalt.content ?? []) {
    if (s.at(-1)!.beispiele) s.push({ erklaerung: [] });
    if (k.type === 'blockquote') s.at(-1)!.beispiele = k;
    else s.at(-1)!.erklaerung.push(k);
  }
  return s;
}

/** Beispiele in der Zielsprache auf der Tafel der Übungen: je Satz eine Zeile, das geübte Wort (fett) in Gold. */
function Beispieltafel({ beispiele, sprache, schluessel }: { beispiele: Knoten; sprache: Sprache; schluessel: string }) {
  return (
    <blockquote
      lang={sprache}
      dir={richtung(sprache)}
      className={`lerntafel tipptafel ${sprache === 'ar' ? 'font-arabic text-arabisch-2 md:text-arabisch-1' : 'text-24 leading-snug md:text-30'}`}
    >
      {(beispiele.content ?? []).map((zeile, i) => (
        <p key={i}>{(zeile.content ?? []).map((k, n) => zeige(k, `${schluessel}.${i}.${n}`))}</p>
      ))}
    </blockquote>
  );
}

type Zustand = { art: 'laedt' } | { art: 'ohne' } | { art: 'fehlt' } | { art: 'bereit'; paket: Paket; lektion: string };

/** Lektion für „Jetzt üben“: die erste der Einheit, die auf diesem Gerät noch nicht geschafft ist, sonst ihre erste. */
async function naechsteLektion(paket: Paket): Promise<string> {
  const { profil } = await vorhandenesProfil();
  const geschafft = profil ? await (await speicher()).alle('lektionen', profilBereich(profil.id)) : [];
  const erledigt = new Set(geschafft.map((l) => l.lektion));
  return (paket.lektionen.find((l) => !erledigt.has(l.schluessel)) ?? paket.lektionen[0]!).schluessel;
}

/**
 * Grammatik-Tipps einer Einheit (PLAN §3.1, `…/tipps?e=<einheit>`): aus dem Einheitenpaket (Vorrat zuerst), in der
 * Ausgangssprache der Richtung (`lang`/`dir`); die Beispiele in der Zielsprache stehen auf einer Tafel daneben. Am Ende geht es
 * zum Üben in dieselbe Einheit. Statische Hülle, Wert erst im Browser (Suspense).
 */
export function TippsInsel({ kurs, texte, lernpfad }: { kurs: KursSlug; texte: TippsTexte; lernpfad: { adresse: string; text: string } }) {
  const e = useSearchParams().get('e');
  const [z, setZ] = useState<Zustand>({ art: 'laedt' });
  useEffect(() => {
    let aktiv = true;
    async function laden(): Promise<Zustand> {
      if (!e) return { art: 'ohne' };
      const v = await ladeVerzeichnis(kurs);
      const einheit = v?.kurs === kurs ? v.einheiten.find((x) => x.schluessel === e) : undefined;
      const paket = einheit ? await ladePaket(await speicher(), kurs, einheit) : null;
      if (!paket) return { art: 'fehlt' };
      return { art: 'bereit', paket, lektion: await naechsteLektion(paket).catch(() => paket.lektionen[0]!.schluessel) };
    }
    void laden()
      .catch((): Zustand => ({ art: 'fehlt' }))
      .then((neu) => aktiv && setZ(neu));
    return () => {
      aktiv = false;
    };
  }, [e, kurs]);

  if (z.art === 'laedt') return <LadeZeilen text={texte.laedt} />;
  if (z.art === 'fehlt') return <Leerfeld lage="lose" text={texte.nichtVerfuegbar} weg={lernpfad} />;
  if (z.art === 'ohne' || !z.paket.tipps.length)
    return <Leerfeld lage="offen" text={z.art === 'ohne' ? texte.ohneEinheit : texte.leer} weg={lernpfad} />;
  const { ausgangssprache: sprache, zielsprache } = z.paket;
  return (
    <div className="flex flex-col">
      {z.paket.tipps.map((tipp) => (
        <article key={tipp.schluessel} lang={sprache} dir={richtung(sprache)} className="tipp">
          {schritte(tipp.inhalt as Knoten).map((s, i) => (
            <div key={i} className="tipp-schritt">
              <div className="flex flex-col gap-4">
                {i === 0 && tipp.titel ? <h2 className="text-30 leading-ueberschrift text-balance md:text-36">{tipp.titel}</h2> : null}
                {s.erklaerung.map((k, n) => zeige(k, `${tipp.schluessel}.${i}.${n}`))}
              </div>
              {s.beispiele ? (
                <Beispieltafel beispiele={s.beispiele} sprache={zielsprache} schluessel={`${tipp.schluessel}.${i}.tafel`} />
              ) : null}
            </div>
          ))}
        </article>
      ))}
      <p className="flex flex-col items-center gap-x-10 gap-y-3 border-t-2 border-tinte pt-8 sm:flex-row">
        <a
          href={`${lernpfad.adresse}/ueben?l=${encodeURIComponent(z.lektion)}`}
          className="inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-gruen-700 px-10 text-20 font-bold text-weiss no-underline hover:bg-gruen-800 hover:text-weiss max-sm:w-full"
        >
          {texte.ueben}
          <ArrowRight aria-hidden className="size-6 shrink-0 rtl:rotate-180" />
        </a>
        <a href={lernpfad.adresse} className="inline-flex min-h-12 items-center gap-2 text-18 font-bold underline-offset-4 hover:underline">
          <ArrowLeft aria-hidden className="size-5 shrink-0 rtl:rotate-180" />
          {lernpfad.text}
        </a>
      </p>
    </div>
  );
}
