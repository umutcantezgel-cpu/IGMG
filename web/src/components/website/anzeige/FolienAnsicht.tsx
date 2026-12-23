import { MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import { glasurFuer, textIn, type AnzeigeFolie, type AnzeigeSprache } from '@/lib/anzeige/folien';
import type { Folie, ProgrammTag, Termin, TerminTon } from '@/lib/anzeige/programm';
import { FELD, textfolie, titelGroesse } from '@/lib/anzeige/satz';
import { groesse, tagUndMonat } from '@/lib/aushang/angaben';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import type { BesondererSchluessel } from '@/lib/kalender/besondere-tage';
import { arabischeZahl, VERSENDE } from '@/lib/quran/satz';
import { surenName } from '@/lib/quran/surennamen';
import '@/app/gestaltung/anzeige.css';

export type FolienTexte = {
  /** „Sure {sure}, Vers {vers}“ */
  versQuelle: string;
  /** „Sahih al-Bukhari {nummer}“ */
  hadithQuelle: string;
  /** „Übersetzung: {quelle}“ */
  uebersetzung: string;
  jetzt: string;
  heute: string;
  tagMorgen: string;
  ganztaegig: string;
  heuteListe: string;
  woche: string;
  naechsteTage: string;
  /** „und {anzahl} weitere“ */
  weitere: string;
  /** steht neben der großen Zahl, der Name des Tages darunter: „12 – Tage bis – Miraç Kandili“ */
  tageBis: string;
  /** „{datum}, abends“ */
  abend: string;
  codeTitel: string;
  codeText: string;
  vorlaeufig: string;
  besondereTage: Record<BesondererSchluessel, string>;
};

const LOCALE: Record<AnzeigeSprache, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
const fuelle = (vorlage: string, werte: Record<string, string>) => vorlage.replace(/\{(\w+)\}/g, (_, k: string) => werte[k] ?? '');
const uhrzeit = (iso: string) =>
  new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    Date.parse(iso),
  );
const wochentag = (iso: string, sprache: AnzeigeSprache, weekday: 'short' | 'long') =>
  new Intl.DateTimeFormat(LOCALE[sprache], { timeZone: 'Europe/Berlin', weekday }).format(Date.parse(iso)).replace(/\.$/, '');

/** Schriftgröße in Entwurfseinheiten (`--p`, anzeige.css): Die Bühne misst 1259 × 661 davon, auf jedem Bildschirm. */
const mass = (n: number, weiteres?: CSSProperties) => ({ '--gr': n.toFixed(1), ...weiteres }) as CSSProperties;

/** Glasur je Farbfamilie: Eine Gruppe erkennt man am Bildschirm an derselben Farbe wie im Kalender der Website. */
const GRUND: Record<TerminTon, string> = { gruen: 'gruen', kt: 'kt', gt: 'gt', kgt: 'kgt', bunt: 'zypresse' };

/** Fertige Zeichnung vom Server; aus Kennungen gerechnet, ohne Text von außen (`lib/anzeige/kachelzeichnung.ts`) */
const Zeichnung = ({ svg, className }: { svg: string | undefined; className: string }) =>
  svg ? <div aria-hidden className={className} dangerouslySetInnerHTML={{ __html: svg }} /> : null;

/**
 * Eine Folie der Bildschirm-Anzeige als Plakat (AUFTRAG 3.10, B-25, ADR 0055) – ohne Zustand, ohne next-intl, für die Anzeige
 * (Client) und die Vorschau der Verwaltung (Server). Aus acht Metern lesbar: eine Zahl oder ein Wort vorn, darunter der
 * Titel, höchstens eine weitere Zeile. Alle Größen hängen am Rahmen (`.az-buehne`), darum sieht ein 4K-Schirm dasselbe Bild.
 * Koranvers und Hadith zeigen nur Datenbanktext auf leerem Papier; das Muster bleibt im Rahmen.
 */
export function FolienAnsicht({ folie, sprache, texte }: { folie: Folie; sprache: AnzeigeSprache; texte: FolienTexte }) {
  switch (folie.art) {
    case 'termin':
      return <TerminPlakat termin={folie.termin} fliese={folie.fliese} sprache={sprache} texte={texte} />;
    case 'termine':
      return <Terminliste folie={folie} sprache={sprache} texte={texte} />;
    case 'tag':
      return <TagPlakat tag={folie.tag} abstand={folie.abstand} netz={folie.fliese} sprache={sprache} texte={texte} />;
    case 'code':
      return (
        <article className="az-plakat az-salbei az-mit-tafel">
          <div className="az-text">
            <p className="az-titel" style={mass(titelGroesse(texte.codeTitel, 320, [108, 98, 88, 76, 64], 590))}>
              {texte.codeTitel}
            </p>
            <p className="az-zeile">{texte.codeText}</p>
            <p className="az-zeile az-akzent az-unten">{folie.code.adresse}</p>
          </div>
          <Zeichnung svg={folie.fliese} className="az-seite" />
          <svg
            role="img"
            aria-label={folie.code.adresse}
            viewBox={`-3 -3 ${folie.code.groesse + 6} ${folie.code.groesse + 6}`}
            className="az-code"
            shapeRendering="crispEdges"
          >
            <path d={folie.code.pfad} />
          </svg>
        </article>
      );
    case 'text': {
      const titel = textIn(folie.titel, sprache);
      const text = textIn(folie.text, sprache);
      const satz = textfolie(titel?.text ?? '', text?.text ?? null);
      return (
        <article className={`az-plakat az-${glasurFuer(folie.id)}`}>
          <div className="az-text az-mitte">
            {titel ? (
              <p lang={titel.sprache} className="az-titel" style={mass(satz.titel)}>
                {titel.text}
              </p>
            ) : null}
            {text ? (
              <p lang={text.sprache} className="az-fliesstext" style={mass(satz.text)}>
                {text.text}
              </p>
            ) : null}
          </div>
          <Zeichnung svg={folie.fliese} className="az-seite" />
        </article>
      );
    }
    case 'bild': {
      const alt = textIn(folie.bild.alt, sprache);
      const titel = textIn(folie.titel, sprache);
      const hochformat = folie.bild.hoehe > folie.bild.breite;
      return (
        <figure className={`az-plakat az-nacht ${titel && hochformat ? 'az-bild-hoch' : 'az-bild'}`}>
          {/* Anzeige: Originaldatei aus der Mediathek, ohne Bildoptimierung (Kiosk, Vorrat im Browser); nie beschnitten */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={folie.bild.url} alt={alt?.text ?? ''} lang={alt?.sprache} width={folie.bild.breite} height={folie.bild.hoehe} />
          {titel ? (
            <figcaption
              lang={titel.sprache}
              className="az-titel"
              style={mass(
                hochformat ? groesse(titel.text, 600, 4, [104, 92, 80, 70, 60, 50]) : groesse(titel.text, 1080, 1, [64, 56, 48, 40]),
              )}
            >
              {titel.text}
            </figcaption>
          ) : null}
        </figure>
      );
    }
    default:
      return <Schrifttafel folie={folie} sprache={sprache} texte={texte} />;
  }
}

/** Der nächste Termin: heute zählt die Uhrzeit, sonst der Tag */
function TerminPlakat({
  termin: v,
  fliese,
  sprache,
  texte,
}: {
  termin: Termin;
  fliese: string;
  sprache: AnzeigeSprache;
  texte: FolienTexte;
}) {
  const titel = textIn(v.titel, sprache);
  const ort = textIn(v.ort, sprache);
  const tag = tagUndMonat(berlinerDatum(new Date(v.beginn)), sprache);
  const zeit = v.ganztaegig ? texte.ganztaegig : uhrzeit(v.beginn);
  const bis = v.ende && !v.ganztaegig ? uhrzeit(v.ende) : null;
  const heute = v.abstand === 0;
  return (
    <article className={`az-plakat az-${GRUND[v.ton]}`}>
      <div className="az-text">
        <div className="az-kopf">
          <p className="az-zahl" style={mass(heute ? (v.ganztaegig ? 128 : 200) : 214)}>
            {heute ? (v.ganztaegig ? texte.heute : zeit) : tag?.tag}
          </p>
          <p className="az-daneben">
            {heute ? (
              <>
                <strong>{v.laeuft ? texte.jetzt : v.ganztaegig ? texte.ganztaegig : texte.heute}</strong>
                {bis ? <span className="tabular-nums">– {bis}</span> : null}
              </>
            ) : (
              <>
                <strong>{tag?.monat}</strong>
                <span>{v.abstand === 1 ? texte.tagMorgen : tag?.wochentag}</span>
                <span className="zeit">{zeit}</span>
              </>
            )}
          </p>
        </div>
        {titel ? (
          <p
            lang={titel.sprache}
            className="az-titel"
            style={mass(titelGroesse(titel.text, FELD.hoehe - (heute ? 180 : 224) - (ort ? 77 : 0), [112, 100, 90, 80, 72, 64, 56, 50]))}
          >
            {titel.text}
          </p>
        ) : null}
        {ort ? (
          <p lang={ort.sprache} className="az-zeile az-unten">
            <MapPin aria-hidden />
            {ort.text}
          </p>
        ) : null}
      </div>
      {v.bild ? (
        // Foto des Termins an der Stelle der Fliese; schmückend, der Titel steht daneben
        <div className="az-seite">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.bild.url} alt="" width={v.bild.breite} height={v.bild.hoehe} />
        </div>
      ) : (
        <Zeichnung svg={fliese} className="az-seite" />
      )}
    </article>
  );
}

function Terminliste({
  folie,
  sprache,
  texte,
}: {
  folie: Extract<Folie, { art: 'termine' }>;
  sprache: AnzeigeSprache;
  texte: FolienTexte;
}) {
  const heute = folie.spanne === 'heute';
  const gross = folie.termine.length <= 3;
  const ueberschrift = { heute: texte.heuteListe, woche: texte.woche, tage: texte.naechsteTage }[folie.spanne];
  return (
    <article className="az-plakat az-papier">
      <div className="az-liste">
        <p className="az-titel" style={mass(groesse(ueberschrift, 1000, 1, [84, 74, 64]))}>
          {ueberschrift}
        </p>
        <ol data-gross={gross || undefined} style={{ '--zeilen': folie.termine.length } as CSSProperties}>
          {folie.termine.map((v) => {
            const titel = textIn(v.titel, sprache);
            const ort = textIn(v.ort, sprache);
            const tag = tagUndMonat(berlinerDatum(new Date(v.beginn)), sprache);
            return (
              <li key={`${v.kennung}-${v.beginn}`} className={`az-${GRUND[v.ton]}`}>
                {heute ? <span aria-hidden className="az-stern" /> : <span className="az-stern zeit">{tag?.tag}</span>}
                {heute ? null : <span className="az-wochentag">{wochentag(v.beginn, sprache, 'short')}</span>}
                <span className="az-uhrzeit zeit">{v.ganztaegig ? texte.ganztaegig : uhrzeit(v.beginn)}</span>
                <span
                  className="az-was"
                  style={mass(
                    groesse(titel?.text ?? '', heute ? 780 : gross ? 660 : 720, gross ? 2 : 1, gross ? [60, 54, 48] : [54, 48, 42, 38]),
                  )}
                >
                  <span lang={titel?.sprache}>{titel?.text}</span>
                  {gross && ort ? <small lang={ort.sprache}>{ort.text}</small> : null}
                </span>
              </li>
            );
          })}
        </ol>
        {folie.weitere ? <p className="az-weitere">{fuelle(texte.weitere, { anzahl: String(folie.weitere) })}</p> : null}
      </div>
    </article>
  );
}

/** Der nächste besondere Tag. In den letzten dreißig Tagen füllt sich eine Sternwand: jeden Tag ein Stern mehr. */
const WAND = 30;
function TagPlakat({
  tag,
  abstand,
  netz,
  sprache,
  texte,
}: {
  tag: ProgrammTag;
  abstand: number;
  netz: string;
  sprache: AnzeigeSprache;
  texte: FolienTexte;
}) {
  const eigen = textIn(tag.titel, sprache);
  const [name = '', zusatz] = (tag.schluessel ? texte.besondereTage[tag.schluessel] : (eigen?.text ?? '')).split(/ \(|\)/);
  const d = tagUndMonat(tag.datum, sprache);
  const datum = d
    ? sprache === 'tr'
      ? `${d.tag} ${d.monat} ${d.wochentag}`
      : `${d.wochentag}, ${d.tag}${sprache === 'de' ? '.' : ''} ${d.monat}`
    : '';
  const wort = abstand === 0 ? texte.heute : abstand === 1 ? texte.tagMorgen : null;
  return (
    <article className="az-plakat az-zypresse az-tag">
      {abstand > WAND ? <Zeichnung svg={netz} className="az-netz" /> : null}
      <div className="az-text">
        <div className="az-kopf">
          <p className="az-zahl" style={mass(wort ? 200 : 300)}>
            {wort ?? abstand}
          </p>
          {wort ? null : (
            <p className="az-daneben">
              <strong>{texte.tageBis}</strong>
            </p>
          )}
        </div>
        <p
          lang={tag.schluessel ? undefined : eigen?.sprache}
          className="az-titel"
          style={mass(titelGroesse(name, zusatz ? 120 : 170, [112, 100, 90, 80, 72, 64, 56]))}
        >
          {name}
        </p>
        {zusatz ? <p className="az-zeile">{zusatz}</p> : null}
        <p className="az-zeile az-unten">
          <span>
            {tag.abend ? fuelle(texte.abend, { datum }) : datum}
            {tag.vorlaeufig ? <small> ({texte.vorlaeufig})</small> : null}
          </span>
        </p>
      </div>
      {abstand <= WAND ? (
        <div aria-hidden className="az-sternwand">
          {Array.from({ length: WAND }, (_, i) => (
            <span key={i} data-voll={i < WAND - abstand || undefined} />
          ))}
        </div>
      ) : null}
    </article>
  );
}

/** Schrifttafel (Serlevha): leeres Papier im gemusterten Rahmen. Lange Texte stehen kleiner, gekürzt wird nie. */
function Schrifttafel({
  folie,
  sprache,
  texte,
}: {
  folie: Extract<AnzeigeFolie, { art: 'vers' | 'hadith' }>;
  sprache: AnzeigeSprache;
  texte: FolienTexte;
}) {
  const uebersetzung = folie.uebersetzung[sprache] ?? null;
  const vers = folie.art === 'vers';
  const arabisch = vers ? folie.verse.reduce((n, v) => n + v.textAr.length + 5, 0) : folie.textAr.length;
  // Fläche des Papierfelds 1010 × 430; ein arabisches Zeichen (Vokalzeichen mitgezählt) braucht im Mittel 0,42 em² mit
  // Zeilenabstand, ein lateinisches 0,62 em² – daraus die größte Schrift, die sicher in das Feld passt
  const anteil = uebersetzung ? 0.56 : 1;
  const ar = Math.min(uebersetzung ? 76 : 108, Math.sqrt((1010 * 430 * anteil) / (arabisch * 0.42 + 24)));
  const ueb = uebersetzung ? Math.min(40, Math.sqrt((1010 * 430 * (1 - anteil - 0.06)) / (uebersetzung.text.length * 0.62 + 20))) : 0;
  const quelle = vers
    ? fuelle(texte.versQuelle, {
        sure: surenName(folie.sure, folie.sureName, sprache),
        vers: folie.verse.length > 1 ? `${folie.verse[0]?.nr}–${folie.verse.at(-1)?.nr}` : String(folie.verse[0]?.nr ?? ''),
      })
    : fuelle(texte.hadithQuelle, { nummer: folie.nummer });
  return (
    <figure className="az-plakat az-tafel">
      <div className="az-papierfeld">
        <blockquote lang="ar" dir="rtl" className={vers ? 'font-quran' : 'font-arabic'} style={mass(ar)}>
          {vers
            ? folie.verse.map((v) => (
                <span key={v.nr}>
                  {v.textAr} {VERSENDE}
                  {arabischeZahl(v.nr)}{' '}
                </span>
              ))
            : folie.textAr}
        </blockquote>
        {uebersetzung ? (
          <p lang={sprache} style={mass(ueb)}>
            {uebersetzung.text}
          </p>
        ) : null}
        <figcaption>
          <cite>{quelle}</cite>
          {uebersetzung ? <span>{fuelle(texte.uebersetzung, { quelle: uebersetzung.quelle })}</span> : null}
        </figcaption>
      </div>
    </figure>
  );
}

/** Ruhe zum Gebet und Freitagsgebet: ein Fenster im Licht dieser Gebetszeit, wenige Worte, keine Bewegung */
export function StilleTafel({
  licht,
  wort,
  titel,
  arabisch,
  iqama,
  text,
}: {
  licht: string;
  wort: string;
  titel: string;
  /** Name der Gebetszeit wie in der Fensterreihe; beim Freitagsgebet bleibt das Fenster leer */
  arabisch: string | null;
  iqama: string | null;
  text: string;
}) {
  return (
    <article className="az-plakat az-nacht az-still">
      <div className="az-text az-mitte">
        {wort ? <p className="az-zeile az-akzent">{wort}</p> : null}
        <p
          className="az-titel"
          style={mass(titelGroesse(titel, FELD.hoehe - 130 - (wort ? 55 : 0) - (iqama ? 124 : 0), [190, 168, 148, 128, 112, 96, 84], 720))}
        >
          {titel}
        </p>
        {iqama ? <p className="az-iqama zeit">{iqama}</p> : null}
        <p className="az-zeile">{text}</p>
      </div>
      <div aria-hidden data-licht={licht} className="az-nische">
        <span className="bogenform" />
        <span className="bogenform buehne-himmel" />
        {arabisch ? (
          <b dir="rtl" lang="ar">
            {arabisch}
          </b>
        ) : null}
      </div>
    </article>
  );
}
