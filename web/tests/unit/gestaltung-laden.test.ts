import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Jede Seite lädt nur ihr eigenes Aussehen (ADR 0055 „Flüssig“ Nr. 34): `globals.css` trägt den Rahmen, alles Übrige hängt mit
 * `import '@/app/gestaltung/<name>.css'` an den Bausteinen, die seine Klassen benutzen. Fehlt so ein Import, sieht die Seite nur
 * dann richtig aus, wenn zufällig ein anderer Baustein die Datei mitbringt – das fällt im Browser oft erst nach einem Seitenwechsel auf.
 */
const SRC = join(__dirname, '../../src');
const GESTALTUNG = join(SRC, 'app/gestaltung');
const ohneKommentar = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("[^"]*"\)/g, '');
const css = new Map(
  readdirSync(GESTALTUNG)
    .filter((n) => n.endsWith('.css'))
    .map((n) => [n.slice(0, -4), ohneKommentar(readFileSync(join(GESTALTUNG, n), 'utf8'))]),
);
const GLOBAL = ohneKommentar(readFileSync(join(SRC, 'app/globals.css'), 'utf8'));
const rahmen = new Set([...GLOBAL.matchAll(/@import '\.\/gestaltung\/([\w-]+)\.css'/g)].map((m) => m[1]!));
const quellen = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((n) => /\.tsx?$/.test(n))
  .map((name) => ({ name, text: readFileSync(join(SRC, name), 'utf8') }));
/** Datei → Bausteine, die sie laden */
const laedt = new Map<string, string[]>();
for (const { name, text } of quellen)
  for (const [, d] of text.matchAll(/import '@\/app\/gestaltung\/([\w-]+)\.css'/g)) laedt.set(d!, [...(laedt.get(d!) ?? []), name]);
/** An Bausteinen hängende Dateien; die der Layouts (Verwaltung, Konto, Lern-App) gelten für alles darunter */
const jeBaustein = [...laedt].filter(([, wer]) => !wer.some((n) => n.endsWith('layout.tsx'))).map(([d]) => d);

/**
 * Klassen, die eine Datei selbst anlegt (`.name {`), nur solche mit Bindestrich: Ein Wort allein steht zu oft auch anderswo.
 * Farbklassen aus Tailwind (`fill-weiss`) werden nachts umgefärbt und gehören keiner Datei.
 */
function eigene(text: string): string[] {
  return [...text.matchAll(/([^{};]+)\{/g)]
    .flatMap((m) => m[1]!.split(','))
    .flatMap((teil) => /^\s*\.([a-z]\w*(?:-[\w-]+))\s*$/.exec(teil)?.[1] ?? [])
    .filter((k) => !/^(?:fill|stroke|bg|text)-/.test(k));
}

describe('Aussehen je Seite', () => {
  it('jede Datei wird geladen, und zwar entweder vom Rahmen oder von Bausteinen', () => {
    expect([...css.keys()].filter((d) => !rahmen.has(d) && !laedt.has(d))).toEqual([]);
    expect([...laedt.keys()].filter((d) => rahmen.has(d) || !css.has(d))).toEqual([]);
    expect(rahmen.size).toBeLessThan(15);
  });

  it('wer eine Klasse benutzt, lädt ihre Datei selbst', () => {
    const fehlt = jeBaustein.flatMap((d) => {
      const klassen = new RegExp(`(?<![\\w/.#-])(?:${[...new Set(eigene(css.get(d)!))].join('|') || '(?!)'})(?![\\w-])`);
      return quellen
        .filter(({ name }) => name.endsWith('.tsx') && !laedt.get(d)!.includes(name))
        .flatMap(({ name, text }) =>
          [...ohneKommentar(text).matchAll(/[cC]lassName(?:s)?=(?:"([^"]*)"|\{((?:[^{}]|\{[^{}]*\})*)\})/g)]
            .map((m) => klassen.exec(m[1] ?? m[2]!)?.[0])
            .filter(Boolean)
            .map((k) => `${name}: ${k} aus ${d}.css`),
        );
    });
    expect(fehlt).toEqual([]);
  });

  it('eine Bewegung oder Zahl aus einer anderen Datei kommt immer mit', () => {
    const fehlt: string[] = [];
    for (const [d, text] of css) {
      if (rahmen.has(d)) continue;
      const namen = [
        ...[...text.matchAll(/@keyframes ([\w-]+)/g)].map((m) => ({ name: m[1]!, muster: `animation[^;{}]*(?<![\\w-])${m[1]}(?![\\w-])` })),
        ...[...text.matchAll(/@property (--[\w-]+)/g)].map((m) => ({ name: m[1]!, muster: `${m[1]}(?![\\w-])` })),
      ];
      for (const { name, muster } of namen)
        for (const [andere, t] of [...css, ['globals', GLOBAL] as const])
          if (andere !== d && new RegExp(muster).test(t)) {
            const wer = laedt.get(andere) ?? ['globals.css'];
            for (const w of wer) if (!laedt.get(d)!.includes(w)) fehlt.push(`${w} lädt ${andere}.css, aber nicht ${name} aus ${d}.css`);
          }
    }
    expect(fehlt).toEqual([]);
  });

  it('außerhalb des Rahmens steht reines CSS: Tailwind liest diese Dateien nicht', () => {
    const fund = [...css].filter(
      ([d, t]) => !rahmen.has(d) && /--(?:alpha|spacing)\(|@(?:apply|utility|variant|theme|reference)\b/.test(t),
    );
    expect(fund.map(([d]) => d)).toEqual([]);
  });

  it('nutzt außerhalb des Rahmens keine Variable, die Tailwind nur einsetzt', () => {
    // `@theme inline` setzt den Wert in die Klasse ein; als Variable gibt es sie nur, wenn der Rahmen sie selbst nennt
    const inline = [...GLOBAL.matchAll(/@theme inline \{([\s\S]*?)\n\}/g)].flatMap((m) =>
      [...m[1]!.matchAll(/^\s*(--[\w-]+):/gm)].map((v) => v[1]!),
    );
    expect(inline.length).toBeGreaterThan(5);
    const imRahmen = GLOBAL + [...rahmen].map((d) => css.get(d)).join('');
    const nur = inline.filter((v) => !new RegExp(`var\\(${v}[,)]`).test(imRahmen));
    const fund = [...css]
      .filter(([d]) => !rahmen.has(d))
      .flatMap(([d, text]) => nur.filter((v) => new RegExp(`var\\(${v}[,)]`).test(text)).map((v) => `${d}.css: ${v}`));
    expect(fund).toEqual([]);
  });

  it('eine Route, die Bilder oder Mails rechnet, zieht kein CSS mit', () => {
    const auf = (von: string, ziel: string) => {
      const basis = ziel.startsWith('@/') ? join(SRC, ziel.slice(2)) : ziel.startsWith('.') ? resolve(dirname(von), ziel) : null;
      return basis && ['.tsx', '.ts', '/index.ts', '/index.tsx'].map((e) => basis + e).find((p) => existsSync(p));
    };
    const routen = quellen.filter(({ name }) => /route\.tsx$|opengraph-image\.tsx$/.test(name)).map(({ name }) => join(SRC, name));
    expect(routen.length).toBeGreaterThan(0);
    const gesehen = new Set<string>();
    const offen = [...routen];
    const fund: string[] = [];
    while (offen.length) {
      const p = offen.pop()!;
      if (gesehen.has(p)) continue;
      gesehen.add(p);
      const text = readFileSync(p, 'utf8');
      if (/import '[^']+\.css'/.test(text)) fund.push(relative(SRC, p));
      for (const [, z] of text.matchAll(/from '([^']+)'/g)) {
        const n = auf(p, z!);
        if (n) offen.push(n);
      }
    }
    expect(fund).toEqual([]);
  });
});
