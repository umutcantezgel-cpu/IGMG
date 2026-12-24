import type { ReactNode } from 'react';
import '@/app/gestaltung/bausteine.css';
import { ArrowRight, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { RichText } from '@/components/website/RichText';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Zieltuer } from '@/components/website/weiter/Zieltuer';
import { OHNE_ZEICHNUNG, TUERZIELE } from '@/components/website/weiter/ziele';
import { Trenner } from '@/components/website/Zustandsgrafik';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { BildKarte } from '@/lib/medien/bild';
import type { BlockVon } from '@/lib/validierung/bloecke';
import { cn } from '@/lib/utils';
import { Absaetze, BANDMASS, BlockBand, BlockKopf, BlockRahmen, tx } from './hilfen';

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
 * Baustein „Hinweis mit Knopf“: tiefgrünes Band, daneben die Tür zum Ziel in ihrer Fliesenwand (ADR 0055, wie „Weiter mit“). Der
 * Knopf führt zu einer internen Seite; ist das Ziel (noch) nicht öffentlich oder fehlt die Beschriftung, steht nur der Text auf
 * goldenem Gitter.
 */
export function AufrufAnsicht({ b, sprache, href }: { b: BlockVon<'aufruf'>; sprache: Sprache; href: string | null }) {
  const titel = tx(b.titel, sprache);
  const text = tx(b.text, sprache);
  const knopf = tx(b.knopf, sprache);
  const id = `b-${b.id}`;
  const weg = href && knopf.text ? href : null;
  const tuer = TUERZIELE[b.ziel.split('/').at(-1) ?? ''] ?? OHNE_ZEICHNUNG;
  return (
    <BlockBand beschriftung={id} className="group bg-gruen-950 text-weiss">
      <div className={cn(BANDMASS, 'grid', weg && 'md:min-h-104 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]')}>
        <div className="flex min-w-0 flex-col items-start justify-center gap-5 py-12 max-md:order-2 md:py-20 md:pr-12">
          <h2 id={id} lang={titel.lang} className="text-display-1 font-bold text-balance">
            {titel.text}
          </h2>
          {text.text ? <Absaetze text={text.text} lang={text.lang} className="max-w-text text-20 leading-einleitung" /> : null}
          {weg ? (
            <NextLink
              href={weg}
              lang={knopf.lang}
              className="mt-2 inline-flex min-h-14 druck items-center justify-center gap-3 rounded-pill bg-gold px-8 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte max-sm:w-full"
            >
              {knopf.text}
              <ArrowRight aria-hidden className="size-6" />
            </NextLink>
          ) : null}
        </div>
        {weg ? (
          <div aria-hidden className="ziel-wand relative max-md:-mx-4 max-md:h-80 max-md:overflow-clip">
            <div className="absolute inset-0 max-md:-inset-x-1/4 max-md:-inset-y-1/5 md:-right-[50vw]">
              <Fliese kennung={b.ziel} ton={tuer.wand ?? 'gruen'} className="size-full" />
            </div>
            <Zieltuer ziel={tuer} />
          </div>
        ) : (
          <Gitter
            art="acht"
            groesse={151}
            winkel={67.5}
            strich={1.4}
            className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-70"
          />
        )}
      </div>
    </BlockBand>
  );
}

/** Baustein „Fragen und Antworten“: native Aufklapper (ohne JavaScript) als große Zeilen zwischen kräftigen Linien. */
export function FaqAnsicht({
  b,
  sprache,
  zweispaltig = false,
  zuerst,
}: {
  b: BlockVon<'faq'>;
  sprache: Sprache;
  zweispaltig?: boolean;
  /** Eigene Frage vor den Einträgen (`Frage`) */
  zuerst?: ReactNode;
}) {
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
        {zuerst}
        {b.eintraege.map((e, i) => {
          const frage = tx(e.frage, sprache);
          const antwort = tx(e.antwort, sprache);
          return (
            <Frage key={i} frage={frage.text} lang={frage.lang}>
              <Absaetze text={antwort.text} lang={antwort.lang} className="max-w-text pb-7 text-20" />
            </Frage>
          );
        })}
      </div>
    </BlockRahmen>
  );
}

/** Eine Frage zum Aufklappen (nativ, ohne JavaScript) */
export function Frage({ frage, lang, children }: { frage: string; lang?: string; children: ReactNode }) {
  return (
    <details className="group border-t-2 border-tinte">
      <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-6 py-4 font-display text-24 leading-tight font-bold text-balance transition-colors duration-(--dauer-rueckmeldung) hover:text-gruen-700">
        <span lang={lang}>{frage}</span>
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-current ease-eintritt group-open:bg-zypresse group-open:text-weiss motion-safe:transition-transform motion-safe:duration-(--dauer-wechsel) motion-safe:group-open:rotate-45"
        >
          <Plus className="size-6" />
        </span>
      </summary>
      {children}
    </details>
  );
}

/** Sternborte über den Spalten: Grund und Linie wie die Felder der Türen */
const BORTE = ['bg-zypresse text-gold', 'bg-salbei text-lampe', 'bg-gruen-950 text-gold'] as const;

/** Baustein „Spalten“: zwei oder drei Textspalten, jede unter einer Sternborte (Telefon untereinander). */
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
            <div key={i} className="flex min-w-0 flex-col gap-3">
              <span aria-hidden className={cn('baustein-borte mb-2', BORTE[i])}>
                <Gitter art="acht" groesse={56} winkel={67.5} strich={2} className="size-full" />
              </span>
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
