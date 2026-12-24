import '@/app/gestaltung/handbuch.css';
import { ExternalLink, Info, Maximize2 } from 'lucide-react';
import NextLink from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { Abschnitt, Aufnahmen, Bildstelle, Block, Kapitel as KapitelInhalt, Liste, Tabelle, Wege, Zeile } from '@/lib/handbuch/typen';
import { type Kapiteltexte, setze } from './texte';

/** Was ein Kapitel zum Zeichnen braucht, außer seinem Inhalt */
export type Rahmen = {
  aufnahmen: Aufnahmen;
  texte: Kapiteltexte;
  wege: Wege;
  /** Deutscher Text in einer fremden Sprache der Oberfläche (`ui`): Nur der Text heißt dann `lang="de"`, nicht unsere Knöpfe */
  nurDeutsch?: { ui: string };
  /** Adresse des Bands: Im Blatt führen Sprünge (`#anker`) dorthin, im Band selbst bleiben sie auf der Seite */
  bandpfad?: string;
  /** Im Blatt: was unter einem Schritt mit Ziffer noch steht („Zur Stelle springen“) */
  zumSchritt?: (nr: number, bild: string) => ReactNode;
  /** Im Blatt stehen die Anker nicht als `id` da, sonst gäbe es sie auf der Seite zweimal */
  ohneAnker?: boolean;
};

function Text({ zeile, r }: { zeile: Zeile; r: Rahmen }): ReactNode {
  return zeile.map((s, i) => {
    if (typeof s === 'string') return s;
    if ('fett' in s)
      return (
        <strong key={i}>
          <Text zeile={s.fett} r={r} />
        </strong>
      );
    if ('taste' in s) {
      if (!s.taste.startsWith('/')) return <kbd key={i}>{s.taste}</kbd>;
      return r.wege[s.taste] ? (
        <NextLink key={i} href={r.wege[s.taste]!} prefetch={false}>
          {r.wege[s.taste]}
        </NextLink>
      ) : (
        <span key={i} className="hb-adresse">
          {s.taste}
        </span>
      );
    }
    const text = <Text zeile={s.text} r={r} />;
    if (s.ziel.startsWith('#'))
      return r.bandpfad ? (
        <NextLink key={i} href={r.bandpfad + s.ziel} prefetch={false} data-kapitelsprung={s.ziel.slice(1)}>
          {text}
        </NextLink>
      ) : (
        <a key={i} href={s.ziel}>
          {text}
        </a>
      );
    if (s.ziel.startsWith('/'))
      return r.wege[s.ziel] ? (
        <NextLink key={i} href={r.wege[s.ziel]!} prefetch={false}>
          {text}
        </NextLink>
      ) : (
        <span key={i}>{text}</span>
      );
    return (
      <a key={i} href={s.ziel} {...(s.ziel.startsWith('https:') ? { target: '_blank', rel: 'noopener' } : {})}>
        {text}
        {s.ziel.startsWith('https:') ? <ExternalLink aria-hidden className="ml-1 inline size-4 align-baseline" /> : null}
      </a>
    );
  });
}

/**
 * Schritte: große Nummer im Achtstern. Hat das Bild darunter für den Schritt eine Ziffer, ist der Stern golden wie sie und ein Knopf
 * (`Kapitelhand` verbindet beide). Listen ohne Nummern bleiben kleine Punkte.
 */
export function Schritte({ liste, bild, r }: { liste: Liste; bild?: string; r: Rahmen }) {
  const marken = bild ? (r.aufnahmen[bild]?.marken.length ?? 0) : 0;
  const erste = liste.beginn ?? 1;
  if (!liste.nummern)
    return (
      <ul className="hb-punkte">
        {liste.punkte.map((p, i) => (
          <li key={i}>
            <Text zeile={p.text} r={r} />
            {p.unter ? <Schritte liste={p.unter} r={r} /> : null}
          </li>
        ))}
      </ul>
    );
  return (
    <ol className="hb-schritte" data-fuer={marken ? bild : undefined} start={erste > 1 ? erste : undefined}>
      {liste.punkte.map((p, i) => {
        const nr = erste + i;
        const mitMarke = nr <= marken;
        return (
          <li key={i} data-schritt={mitMarke ? nr : undefined}>
            {mitMarke ? (
              <button type="button" lang={r.nurDeutsch?.ui} className="hb-nummer" data-gold="" aria-label={setze(r.texte.imBild, nr)}>
                <span aria-hidden className="sternform">
                  {nr}
                </span>
              </button>
            ) : (
              <span className="hb-nummer">
                <span className="sternform">{nr}</span>
              </span>
            )}
            <div>
              <p>
                <Text zeile={p.text} r={r} />
              </p>
              {p.unter ? <Schritte liste={p.unter} r={r} /> : null}
              {mitMarke && bild ? r.zumSchritt?.(nr, bild) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Eine Aufnahme, eingeklebt wie in ein Heft, darüber die Ziffern. Man kann sie antippen, sie sind aber keine eigenen Knöpfe: Am Telefon
 * lägen sie zu dicht, und die Nummer am Schritt tut dasselbe. Gibt es die Aufnahme noch nicht, steht hier nichts.
 */
export function Handbild({ stelle, r }: { stelle: Bildstelle; r: Rahmen }) {
  const a = r.aufnahmen[stelle.bild];
  if (!a) return null;
  return (
    <figure className="hb-bild" data-bild={stelle.bild} data-telefon={a.telefon ? '' : undefined}>
      <div className="hb-blattrand">
        <div className="hb-aufnahme">
          {/* Die Aufnahme ist fertig verkleinert (höchstens 90 kB, WebP); next/image brächte hier nichts */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/handbuch/${stelle.bild}.webp`} width={a.breite} height={a.hoehe} alt={stelle.alt} loading="lazy" decoding="async" />
          {a.marken.map(([x, y], i) => (
            <span key={i} aria-hidden className="hb-ziffer" data-ziffer={i + 1} style={{ '--x': `${x}%`, '--y': `${y}%` } as CSSProperties}>
              <span className="sternform">{i + 1}</span>
            </span>
          ))}
        </div>
        <button type="button" className="hb-lupe druck" data-lupe="" aria-haspopup="dialog">
          <Maximize2 aria-hidden className="size-5" />
          <span className="sr-only">
            <span lang={r.nurDeutsch?.ui}>{r.texte.vergroessern}:</span> {stelle.alt}
          </span>
        </button>
      </div>
      <figcaption>
        <span aria-hidden>{stelle.alt}</span>
        {r.texte.bildDeutsch ? <span lang={r.nurDeutsch?.ui}> {r.texte.bildDeutsch}</span> : null}
      </figcaption>
    </figure>
  );
}

/** Tabelle; am Telefon steht jede Zeile als Stapel aus Überschrift und Angabe */
function Tafel({ tabelle, r }: { tabelle: Tabelle; r: Rahmen }) {
  return (
    <table className="hb-tabelle" role="table">
      <thead>
        <tr role="row">
          {tabelle.kopf.map((z, i) => (
            <th key={i} scope="col" role="columnheader">
              <Text zeile={z} r={r} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {tabelle.zeilen.map((zeile, i) => (
          <tr key={i} role="row">
            {zeile.map((z, j) => (
              <td key={j} role="cell">
                {tabelle.kopf[j]?.length ? (
                  <span aria-hidden className="hb-spalte">
                    <Text zeile={tabelle.kopf[j]} r={{ ...r, wege: {} }} />
                  </span>
                ) : null}
                <span>
                  <Text zeile={z} r={r} />
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Zu welchem Bild gehört die Liste? Die Ziffern meinen die letzte nummerierte Liste über dem Bild. */
function bildZu(bloecke: readonly Block[], i: number): string | undefined {
  for (const b of bloecke.slice(i + 1)) {
    if (b.art === 'bild') return b.bild;
    if (b.art === 'liste' && b.nummern) return undefined;
  }
  return undefined;
}

export function Bloecke({ bloecke, r }: { bloecke: readonly Block[]; r: Rahmen }) {
  return bloecke.map((b, i) => {
    if (b.art === 'liste') return <Schritte key={i} liste={b} bild={b.nummern ? bildZu(bloecke, i) : undefined} r={r} />;
    if (b.art === 'bild') return <Handbild key={i} stelle={b} r={r} />;
    if (b.art === 'tabelle') return <Tafel key={i} tabelle={b} r={r} />;
    if (b.art === 'hinweis')
      return (
        <div key={i} role="note" aria-label={r.texte.hinweis} className="hb-hinweis">
          <Info aria-hidden className="size-6" />
          <p>
            <Text zeile={b.text} r={r} />
          </p>
        </div>
      );
    return (
      <p key={i}>
        <Text zeile={b.text} r={r} />
      </p>
    );
  });
}

/**
 * Ein Kapitel des Handbuchs. Steht so im Band (auf dem Server gezeichnet) und im Blatt „So geht das“ (im Browser); die Antwort auf
 * Tipper kommt von `Kapitelhand`, die es umschließt. `fuss` steht nach dem letzten Abschnitt.
 */
export function Kapitel({ kapitel, r, titel = true, fuss }: { kapitel: KapitelInhalt; r: Rahmen; titel?: boolean; fuss?: ReactNode }) {
  const id = (a: Abschnitt) => (r.ohneAnker ? undefined : a.anker);
  return (
    <article
      className="hb-kapitel"
      lang={r.nurDeutsch && 'de'}
      data-kapitel={kapitel.anker}
      aria-labelledby={titel ? id(kapitel) : undefined}
    >
      {titel ? <h2 id={id(kapitel)}>{kapitel.titel}</h2> : null}
      <Bloecke bloecke={kapitel.bloecke} r={r} />
      {kapitel.abschnitte.map((a) => (
        <section key={a.anker} aria-labelledby={id(a)}>
          <h3 id={id(a)}>{a.titel}</h3>
          <Bloecke bloecke={a.bloecke} r={r} />
        </section>
      ))}
      {fuss}
    </article>
  );
}
