import { ArrowRight, ChevronDown } from 'lucide-react';
import NextLink from 'next/link';
import { RichText } from '@/components/website/RichText';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Trenner } from '@/components/website/Zustandsgrafik';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { BildKarte } from '@/lib/medien/bild';
import type { BlockVon } from '@/lib/validierung/bloecke';
import { cn } from '@/lib/utils';
import { Absaetze, BlockKopf, BlockRahmen, tx } from './hilfen';

/** Baustein „Text“: Rich-Text in der Lesespalte (ADR 0006); fehlt die Sprache, Deutsch mit lang="de". */
export function TextBlockAnsicht({ b, sprache, bilder }: { b: BlockVon<'text'>; sprache: Sprache; bilder: BildKarte }) {
  const eigen = sprache === 'de' ? b.inhalt.de : b.inhalt[sprache];
  const doc = eigen ?? b.inhalt.de;
  if (!doc) return null;
  return (
    <BlockRahmen>
      <RichText
        doc={doc}
        lang={!eigen && sprache !== 'de' ? 'de' : undefined}
        className="text-20 text-pretty"
        bilder={bilder}
        sprache={sprache}
      />
    </BlockRahmen>
  );
}

/**
 * Baustein „Hinweis mit Knopf“: tiefgrüne Platte mit goldenem Gitter (ADR 0055). Der Knopf
 * führt zu einer internen Seite; ist das Ziel (noch) nicht öffentlich oder fehlt die Beschriftung, steht nur der Text.
 */
export function AufrufAnsicht({ b, sprache, href }: { b: BlockVon<'aufruf'>; sprache: Sprache; href: string | null }) {
  const titel = tx(b.titel, sprache);
  const text = tx(b.text, sprache);
  const knopf = tx(b.knopf, sprache);
  const id = `b-${b.id}`;
  return (
    <BlockRahmen breit beschriftung={id}>
      <div className="relative isolate flex flex-wrap items-end justify-between gap-8 overflow-clip rounded-lg bg-gruen-950 p-6 text-weiss md:p-14">
        <Gitter
          art="acht"
          groesse={151}
          winkel={67.5}
          strich={1.4}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-70"
        />
        <div className="flex min-w-0 flex-1 basis-105 flex-col gap-4">
          <h2 id={id} lang={titel.lang} className="text-display-2 font-bold text-balance">
            {titel.text}
          </h2>
          {text.text ? <Absaetze text={text.text} lang={text.lang} className="max-w-text text-20" /> : null}
        </div>
        {href && knopf.text ? (
          <NextLink
            href={href}
            lang={knopf.lang}
            className="inline-flex min-h-14 w-full druck items-center justify-center gap-3 rounded-pill bg-weiss px-8 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-100 hover:text-tinte sm:w-auto"
          >
            {knopf.text}
            <ArrowRight aria-hidden className="size-6" />
          </NextLink>
        ) : null}
      </div>
    </BlockRahmen>
  );
}

/** Baustein „Fragen und Antworten“: native Aufklapper (ohne JavaScript) als große Zeilen zwischen kräftigen Linien. */
export function FaqAnsicht({ b, sprache, zweispaltig = false }: { b: BlockVon<'faq'>; sprache: Sprache; zweispaltig?: boolean }) {
  const titel = tx(b.titel, sprache);
  const id = `b-${b.id}`;
  return (
    <BlockRahmen
      breit={zweispaltig}
      beschriftung={titel.text ? id : undefined}
      className={zweispaltig ? 'lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-14' : undefined}
    >
      {titel.text ? <BlockKopf id={id} titel={titel.text} lang={titel.lang} /> : null}
      <div className="border-b-2 border-tinte">
        {b.eintraege.map((e, i) => {
          const frage = tx(e.frage, sprache);
          const antwort = tx(e.antwort, sprache);
          return (
            <details key={i} className="group border-t-2 border-tinte">
              <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-24 leading-tight font-bold text-balance transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss">
                <span lang={frage.lang}>{frage.text}</span>
                <ChevronDown
                  aria-hidden
                  className="size-7 shrink-0 transition-transform duration-(--dauer-wechsel) group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <Absaetze text={antwort.text} lang={antwort.lang} className="max-w-text pb-7 text-20" />
            </details>
          );
        })}
      </div>
    </BlockRahmen>
  );
}

/** Baustein „Spalten“: zwei oder drei Textspalten unter kräftigen Linien (Telefon untereinander). */
export function SpaltenAnsicht({ b, sprache }: { b: BlockVon<'spalten'>; sprache: Sprache }) {
  const titel = tx(b.titel, sprache);
  const id = `b-${b.id}`;
  const Stufe = titel.text ? 'h3' : 'h2';
  return (
    <BlockRahmen breit beschriftung={titel.text ? id : undefined}>
      {titel.text ? <BlockKopf id={id} titel={titel.text} lang={titel.lang} /> : null}
      <div className={cn('grid gap-x-10 gap-y-8 md:grid-cols-2', b.spalten.length === 3 && 'lg:grid-cols-3')}>
        {b.spalten.map((s, i) => {
          const st = tx(s.titel, sprache);
          const text = tx(s.text, sprache);
          return (
            <div key={i} className="flex min-w-0 flex-col gap-3 border-t-2 border-tinte pt-4">
              {st.text ? (
                <Stufe lang={st.lang} className="text-24 leading-tight font-bold text-balance md:text-30">
                  {st.text}
                </Stufe>
              ) : null}
              <Absaetze text={text.text} lang={text.lang} className="text-18 text-pretty" />
            </div>
          );
        })}
      </div>
    </BlockRahmen>
  );
}

/** Baustein „Trennlinie“: Linie – Achtstern – Linie (K-008). */
export function TrennerAnsicht() {
  return (
    <div className="mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8">
      <Trenner />
    </div>
  );
}
