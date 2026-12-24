import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Bewegungsregister B-01 (Kern K-007, Stufe C Z-05): Bei reduzierter Bewegung gibt es keine Größen- oder Lageänderung auf
 * Hover und Druck – die Rückmeldung bleibt allein die Farbe. Die Druck-Skalierung kommt nur aus der Utility `druck`
 * (globals.css, nur bei `prefers-reduced-motion: no-preference`); Skalieren über die active-Variante und Verschieben auf
 * Hover ohne `motion-safe:` sind im Quelltext verboten.
 */
const WURZEL = join(import.meta.dirname, '..', '..', 'src');
const CSS = readFileSync(join(WURZEL, 'app', 'globals.css'), 'utf8');

function dateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((n) => {
    const p = join(ordner, n);
    return statSync(p).isDirectory() ? dateien(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}
const quellen = dateien(WURZEL).map((p) => ({ name: p.slice(WURZEL.length + 1), text: readFileSync(p, 'utf8') }));

/** Klassen-Token (durch Leerraum, Anführungszeichen oder Backticks getrennt) mit Zustand und Bewegung. */
const BEWEGUNG_AUF_ZUSTAND = /(?:^|:)(?:group-|peer-)?(?:hover|active|focus|focus-visible|focus-within):-?(?:scale|translate|rotate)-/;

function funde(muster: (token: string) => boolean): string[] {
  return quellen.flatMap(({ name, text }) =>
    text.split('\n').flatMap((zeile, i) =>
      zeile
        .split(/[\s'"`{}()]+/)
        .filter(muster)
        .map((t) => `${name}:${i + 1} ${t}`),
    ),
  );
}

describe('B-01 Druck-Rückmeldung und reduzierte Bewegung', () => {
  it('die Prüfung greift (Quelltext gelesen, `druck` im Einsatz)', () => {
    expect(quellen.length).toBeGreaterThan(300);
    expect(funde((t) => t === 'druck').length).toBeGreaterThan(100);
  });

  it('keine Skalierung über die active-Variante im Quelltext – stattdessen die Utility `druck`', () => {
    expect(funde((t) => /(?:^|:)active:scale-/.test(t))).toEqual([]);
  });

  it('keine Größe oder Lage auf Hover, Fokus oder Druck ohne `motion-safe:`', () => {
    expect(funde((t) => BEWEGUNG_AUF_ZUSTAND.test(t) && !t.startsWith('motion-safe:'))).toEqual([]);
  });

  it('`druck` skaliert nur ohne Wunsch nach reduzierter Bewegung', () => {
    const block = /@utility druck \{([\s\S]*?)\n\}/.exec(CSS)?.[1] ?? '';
    expect(block).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*&:active \{\s*scale: 98%;\s*\}\s*\}/);
    // außerhalb der Medienabfrage keine Skalierung
    expect(block.replace(/@media[\s\S]*$/, '')).not.toMatch(/scale/);
  });
});

/**
 * Bewegungsregister der Lern-App (KERN 4.0 §10, B-28 … B-35; ADR 0043 Nr. 11): nur CSS, jede Bewegung mit reduzierter
 * Variante – entweder als `motion-reduce:`-Klasse an der Stelle oder über eine Klasse aus globals.css, die im Block
 * `prefers-reduced-motion: reduce` steht. Eigene `@keyframes` nur im Register (globals.css), keine Bewegung per Skript
 * (Web Animations API, Bibliotheken). B-35 (`sprechen/Pegel.tsx`) bringt L2-02 mit; die Prüfung greift nach der
 * Zusammenführung.
 */
const LERNAPP = join(WURZEL, 'components', 'lernapp');
const REDUZIERT = [...CSS.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '').join('\n');
/** Klasse bewegt sich in lernapp.css nur innerhalb von `prefers-reduced-motion: no-preference` (reduziert steht die Endlage). */
const LERNAPP_CSS = readFileSync(join(WURZEL, 'app', 'gestaltung', 'lernapp.css'), 'utf8');
const nurOhneWunsch = (klasse: string) => {
  const rest = LERNAPP_CSS.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
  return LERNAPP_CSS.includes(`.${klasse}`) && !rest.includes(`.${klasse}`);
};
/** Klasse aus globals.css hat eine reduzierte Variante (Animation aus bzw. nur Überblendung). */
const reduziertInCss = (klasse: string) => new RegExp(`\\.${klasse}(?![\\w-])`).test(REDUZIERT);

type Eintrag = { id: string; datei: string; bewegung: RegExp; reduziert: RegExp | { css: string } | { nur: string }; paket?: string };
const REGISTER: Eintrag[] = [
  { id: 'B-28', datei: 'Fortschrittsleiste.tsx', bewegung: /transition-transform/, reduziert: /motion-reduce:transition-none/ },
  { id: 'B-29', datei: 'Rueckmeldung.tsx', bewegung: /translate-y-6/, reduziert: /motion-reduce:translate-y-0/ },
  { id: 'B-29 (Stern)', datei: 'Rueckmeldung.tsx', bewegung: /stern-fuellt/, reduziert: { css: 'stern-fuellt' } },
  { id: 'B-30', datei: 'Abschluss.tsx', bewegung: /linie-zeichnet/, reduziert: { css: 'linie-zeichnet' } },
  { id: 'B-31', datei: join('aufgaben', 'Wortbank.tsx'), bewegung: /tritt-auf/, reduziert: { css: 'tritt-auf' } },
  { id: 'B-32', datei: join('aufgaben', 'Paare.tsx'), bewegung: /linie-zeichnet/, reduziert: { css: 'linie-zeichnet' } },
  { id: 'B-33', datei: 'Serie.tsx', bewegung: /stern-fuellt/, reduziert: { css: 'stern-fuellt' } },
  { id: 'B-34', datei: 'Abzeichen.tsx', bewegung: /siegel-neu/, reduziert: { nur: 'siegel-neu' } },
  { id: 'B-35', datei: join('sprechen', 'Pegel.tsx'), bewegung: /scale/, reduziert: /motion-reduce:/, paket: 'L2-02' },
];

describe('Lern-App: Bewegungsregister B-28 … B-35', () => {
  it('die Prüfung greift (reduzierter Block gelesen, Register vollständig)', () => {
    expect(REDUZIERT).toMatch(/animation: none/);
    expect(new Set(REGISTER.map((e) => e.id.slice(0, 4)))).toEqual(
      new Set(['B-28', 'B-29', 'B-30', 'B-31', 'B-32', 'B-33', 'B-34', 'B-35']),
    );
  });

  it.each(REGISTER.map((e) => [e.id, e] as const))('%s: Bewegung nur in CSS, mit reduzierter Variante', (_id, e) => {
    const pfad = join(LERNAPP, e.datei);
    if (e.paket && !existsSync(pfad)) return; // kommt mit e.paket
    const text = readFileSync(pfad, 'utf8');
    expect(text, `${e.id} in ${e.datei}`).toMatch(e.bewegung);
    if (e.reduziert instanceof RegExp) expect(text, `${e.id} reduziert`).toMatch(e.reduziert);
    else if ('nur' in e.reduziert)
      expect(nurOhneWunsch(e.reduziert.nur), `${e.id}: .${e.reduziert.nur} nur ohne reduzierte Bewegung`).toBe(true);
    else expect(reduziertInCss(e.reduziert.css), `${e.id}: .${e.reduziert.css} im reduzierten Block`).toBe(true);
  });

  it('keine eigenen @keyframes und keine Bewegung per Skript in components/lernapp', () => {
    const funde = dateien(LERNAPP).flatMap((p) => {
      const t = readFileSync(p, 'utf8');
      return [
        /@keyframes/.test(t) && `${p}: @keyframes`,
        /\.animate\(/.test(t) && `${p}: Web Animations API`,
        /from '(?:framer-motion|motion|motion\/react|react-spring|gsap)'/.test(t) && `${p}: Bewegungsbibliothek`,
      ].filter(Boolean);
    });
    expect(funde).toEqual([]);
  });

  it('@keyframes nur aus dem Register (neue Bewegung = neuer Registereintrag)', () => {
    const namen = [...CSS.matchAll(/@keyframes ([a-z-]+)/g)].map((m) => m[1]);
    expect(namen).toEqual([
      'tinte-fliesst',
      'fuge-waechst',
      'hereingleiten',
      'holztuer-auf',
      'teppich-rollt',
      'einblenden',
      'ausblenden',
      'drehen',
      'auftritt',
      'auftritt-mitte',
      'zeichnen',
      'enthuellen',
      'ausrollen',
      'klappe-wechselt',
      'schiebefenster',
      'schiebefenster-gegen',
      'wachsen',
      'hervortreten',
      'klappe-rollt',
      'kopf-geht',
      'kopf-kommt',
      'seite-fenster',
      'seite-steht',
      'seite-weicht',
      'seite-bleibt',
      'seite-fliesen',
      'blatt-fenster',
      'blatt-steht',
      'blatt-weicht',
      'schreiben',
    ]);
  });

  /** Bewegungen je Bereich (ADR 0055, Welle 6): eigene Dateien in `app/gestaltung/`, gleiche Regeln */
  const BEREICHE: Record<string, string[]> = {
    'abflug.css': ['abflug-zieht'],
    'astrolab.css': ['as-heben'],
    'aufgabe.css': [
      'tafel-rueckt',
      'platte-kommt',
      'blatt-geht',
      'loesung-setzt',
      'saite-klingt',
      'knoten-wandert',
      'paar-rueckt',
      'paar-rueckt-gerade',
      'naht-setzt',
    ],
    'bereich.css': ['haustuer-klopft', 'eintritt-fluegel', 'eintritt-schatten', 'eintritt-licht', 'eintritt-weg', 'wandfliese'],
    'einband.css': ['lage-weicht', 'stempel-verblasst', 'seite-erscheint'],
    'formular.css': ['haus-zettel', 'saf-rolle'],
    'heft.css': ['webreihe', 'siegel-druck'],
    'post.css': ['stempel-faellt', 'zettel-faellt'],
    'aufgabenregal.css': ['regalband-faellt'],
    'aushang.css': ['blatt-haengt'],
    'torerwacht.css': ['torwacht-stern', 'torwacht-fugen', 'torwacht-ring', 'torwacht-fluegel', 'torwacht-licht'],
    'raum.css': ['raum-springt', 'raum-fahrt'],
    'werte.css': ['werte-steigt', 'werte-setzt'],
    'anzeige.css': ['plakat-kommt', 'plakat-steht'],
    'lernapp.css': [
      'vorlage-kommt',
      'teppich-waechst',
      'lade-gleitet',
      'band-wird-gross',
      'kamm-schlaegt',
      'gewebe-gibt-nach',
      'tor-geht',
      'ladeglas-laeuft',
    ],
    'fertigband.css': [
      'band-wird-tuch',
      'band-wird-tuch-gegen',
      'kamm-faellt',
      'tuch-gibt-nach',
      'band-wird-streifen',
      'kamm-drueckt',
      'reihe-steigt',
      'reihe-steigt-gegen',
    ],
    'listen.css': ['leiste-weicht'],
    'gabe.css': ['ziel-oeffnet', 'ziel-schatten', 'kopf-sinkt'],
    'haus.css': ['haus-perle'],
    'schloss.css': ['schloss-rollt', 'schloss-klemmt'],
    'karalama.css': ['karalama-fliegt', 'karalama-da', 'karalama-landet', 'karalama-geht'],
    'start.css': ['licht-wandert', 'sonne-zieht', 'portal-auf'],
    'kandil.css': ['kandil-dreht', 'kandil-glimmt'],
    'klappe.css': ['mikleb-schlaegt', 'mikleb-rueckt', 'mikleb-hebt', 'mikleb-senkt'],
    'kompass.css': ['kompass-schwingt'],
    'tesbih.css': ['tesbih-schlag', 'tesbih-runde'],
    'tor.css': ['tor-naeher', 'tor-waechst', 'tor-kommt'],
    'werkstatt.css': ['lupe-wandert', 'kranz-steigt'],
    'torweg.css': [
      'torweg-text',
      'torweg-leiste',
      'torweg-fluegel',
      'torweg-fluegelschatten',
      'torweg-schein',
      'torweg-frei',
      'torweg-weg',
      'torweg-karte',
      'torweg-karte-da',
      'torweg-tor',
      'torweg-welt',
    ],
    'verwaltung.css': ['modul-kommt', 'dialog-oeffnet', 'blatt-gelesen'],
    'werkstueck.css': ['werk-kommt', 'werk-setzt', 'werk-breitet', 'werk-klappt'],
    'werkbuehne.css': ['buehnen-liegt', 'buehnen-schwingt', 'buehnen-schatten', 'buehnen-rollt', 'buehnen-wickelt', 'buehnen-hebt'],
    'ziegel.css': ['ziegel-setzt'],
    'wissen.css': ['aufschlag-blaettert', 'aufschlag-schatten', 'nische-kommt', 'nische-geht'],
    'vorstand.css': ['haus-medaillon', 'haus-linie-quer', 'amt-leuchtet', 'amt-jahre', 'amt-dreht', 'amt-strich'],
    'hinstellen.css': ['hinstellen-wackelt'],
    'koffer.css': ['koffer-heraus'],
    'klassentafel.css': ['kreide-zieht', 'tafel-klappt'],
    'dienstwand.css': ['dienst-pendelt'],
    'zettelbrett.css': ['brett-pendelt'],
    'jahresblick.css': [
      'jahr-stern-quert',
      'jahr-stern-sinkt',
      'jahr-stern-schrumpft',
      'jahr-woche-schrumpft',
      'jahr-tag-tritt-hervor',
      'jahr-woche-geht',
      'jahr-wort-kommt',
    ],
    'sprachwechsel.css': ['wort-geht', 'wort-kommt'],
    'verbinden.css': ['verbinden-weg', 'verbinden-wird', 'verbinden-war'],
    'zelt.css': ['zelt-oeffnet'],
    'ablegen.css': ['ablegen-steigt', 'ablegen-setzt'],
    'bau.css': ['haus-riss', 'haus-stein', 'haus-waechst'],
    'beitrag.css': ['siraze-webt'],
    'garten.css': ['garten-quer', 'garten-laengs'],
    'grund.css': ['haus-linie', 'haus-tuer', 'haus-schein', 'stein-setzt'],
    'handwerk.css': ['haus-fluegel', 'haus-bogen', 'haus-weben', 'haus-wasser'],
    'igmg.css': ['haus-spirale'],
    'jahr.css': ['glasur-brennt', 'mond-zieht'],
    'kacheln.css': ['klassenfluegel-zu', 'kachel-waechst'],
    'karte.css': ['haus-abriss', 'karte-schiebt'],
    'kontakt.css': ['haus-post', 'haus-klappe', 'haus-tasche'],
    'kursraum.css': ['haus-buch'],
    'lichtschrift.css': ['schale-dreht', 'schale-rollt'],
    'lot.css': ['lot-dreht'],
    'ramadan.css': ['haus-fastentag', 'haus-deckt'],
    'ranke.css': ['ranke-zieht', 'ranke-oeffnet', 'lernstern-punkt', 'lernstern-pfeiler'],
    'reise.css': [
      'reise-laeuft',
      'reise-spur',
      'haus-fern',
      'haus-ebene',
      'haus-arkade',
      'haus-himmel',
      'haus-himmel-aus',
      'haus-daemmert',
    ],
    'spende.css': ['haus-auf', 'haus-fuellt', 'haus-strom', 'gabe-faellt', 'gabe-dreht', 'gabe-schatten', 'gabe-muenze'],
    'tageslauf.css': ['schrift-kommt', 'schrift-kommt-neu', 'schrift-steht', 'schrift-steht-neu', 'himmel-zieht'],
    'umra.css': ['haus-strecke', 'haus-reise'],
  };

  it('@keyframes der Bereiche nur aus dem Register, jede Datei mit einer Regel für reduzierte Bewegung', () => {
    const ordner = join(WURZEL, 'app', 'gestaltung');
    for (const datei of readdirSync(ordner)) {
      const css = readFileSync(join(ordner, datei), 'utf8');
      const namen = [...css.matchAll(/@keyframes ([a-z-]+)/g)].map((m) => m[1]);
      expect(namen, datei).toEqual(BEREICHE[datei] ?? []);
      if (/\banimation(?:-name)?:/.test(css))
        expect(css, datei).toMatch(/@media [^{]*\(prefers-reduced-motion: (?:no-preference|reduce)\)/);
    }
  });
});

/**
 * Keine hochzählenden Zahlen (KERN 4.0 §1 und §10, ADR 0043 Nr. 1 und 9, Tor L7): XP, Tagesziel, Serie, Kennzahlen und
 * Abzeichen stehen sofort mit ihrem Endwert da. Die Bausteine der Spielelemente haben darum keine Zeitgeber und keine
 * Bildschleife; in der ganzen Lern-App gibt es keine Intervall-Uhr außerhalb der Aufnahme (B-35, funktional) und keine
 * CSS-Zähler. Animierbare Zahlen über `@property` (Typ `<integer>` oder `<number>`) gibt es in globals.css nicht.
 */
const SPIELELEMENTE = [
  'Abschluss.tsx',
  'AbschlussInhalt.tsx',
  'Serie.tsx',
  'Abzeichen.tsx',
  join('inseln', 'FortschrittInsel.tsx'),
  join('inseln', 'HeuteInsel.tsx'),
];

describe('Lern-App: keine hochzählenden Zahlen', () => {
  it.each(SPIELELEMENTE)('%s: ohne Zeitgeber und Bildschleife', (datei) => {
    const text = readFileSync(join(LERNAPP, datei), 'utf8');
    expect(text, datei).not.toMatch(/\b(?:setInterval|setTimeout|requestAnimationFrame|requestIdleCallback)\s*\(/);
    expect(text, datei).not.toMatch(/\b(?:counter-(?:reset|increment|set)|@property)\b/);
  });

  it('keine Intervall-Uhr in components/lernapp außer der Aufnahme (sprechen/)', () => {
    const funde = dateien(LERNAPP)
      .filter((p) => !p.includes(`${join('lernapp', 'sprechen')}`))
      .filter((p) => /\bsetInterval\s*\(/.test(readFileSync(p, 'utf8')));
    expect(funde).toEqual([]);
  });

  it('keine animierbaren Zahlen und keine CSS-Zähler im Designsystem', () => {
    expect(CSS).not.toMatch(/@property[^{]*\{[^}]*syntax:\s*['"]<(?:integer|number)>/);
    expect(CSS).not.toMatch(/counter-increment/);
  });

  it('die Prüfung greift (Gegenprobe)', () => {
    const zaehlt = 'useEffect(() => { const id = setInterval(() => setN((n) => n + 1), 16); }, []);';
    expect(/\b(?:setInterval|setTimeout|requestAnimationFrame|requestIdleCallback)\s*\(/.test(zaehlt)).toBe(true);
    expect(/@property[^{]*\{[^}]*syntax:\s*['"]<(?:integer|number)>/.test("@property --n { syntax: '<integer>'; }")).toBe(true);
  });
});

/**
 * ADR 0055 „Flüssig“: `:has()` nie am Wurzelelement und nie ohne eigenes Merkmal davor. Beim Rollen hängt Next.js ständig
 * `<link>` und `<script>` in den Kopf der Seite; mit `html:has(…)` rechnet der Browser danach jedes Mal alle Zeichnungen neu
 * (gemessen: 1.300 Elemente, 100 ms am gedrosselten Telefon). Im Druck darf es bleiben.
 */
describe('ADR 0055 „Flüssig“: teure Selektoren und Zuhörer', () => {
  const css = (ordner: string): string[] =>
    readdirSync(ordner).flatMap((n) => {
      const p = join(ordner, n);
      return statSync(p).isDirectory() ? css(p) : p.endsWith('.css') ? [p] : [];
    });
  /** Selektoren außerhalb von `@media print`, die das Wurzelelement oder jedes beliebige Element mit `:has()` befragen */
  function teuer(text: string): string[] {
    const stapel: string[] = [];
    const fund: string[] = [];
    let anfang = 0;
    const roh = text.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of roh.matchAll(/[{};]/g)) {
      const kopf = roh.slice(anfang, m.index).trim();
      anfang = m.index + 1;
      if (m[0] === '{') {
        if (
          !kopf.startsWith('@') &&
          !stapel.some((s) => s.startsWith('@media print')) &&
          /(?:html|:root)\S*:has\(|(?:^|[\s>+~,])\*?:has\(/.test(kopf)
        )
          fund.push(kopf);
        stapel.push(kopf);
      } else if (m[0] === '}') stapel.pop();
    }
    return fund;
  }

  it('kein `html:has(…)` und kein nacktes `:has(…)` außerhalb des Drucks', () => {
    expect(css(WURZEL).flatMap((p) => teuer(readFileSync(p, 'utf8')).map((s) => `${p.slice(WURZEL.length + 1)}: ${s}`))).toEqual([]);
    expect(teuer('html:has(.x) { a: b } *:has(> .y) { a: b } .z > :has(ol) { a: b } .gut:not(:has(.b)) { a: b }')).toHaveLength(3);
  });

  it('niemand hört am Fenster auf jedes Rollbild; Auskunft gibt `beobachteRollstand` (lib/rollstand.ts)', () => {
    // Wortkarte schließt beim Rollen; der Kopf liest den Stand höchstens alle 90 ms und nach dem Bild (`Kopfband.tsx`)
    const erlaubt = ['components/website/kopf/Kopfband.tsx', 'components/website/quran/Wortkarte.tsx'];
    const funde = quellen
      .filter(({ name, text }) => /(?:window|document)\.addEventListener\('scroll'/.test(text) && !erlaubt.includes(name))
      .map((q) => q.name);
    expect(funde).toEqual([]);
  });
});
