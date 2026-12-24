import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { BEREICHE } from '../../messages/bereiche';
import de from '../../messages/de.json';
import { VERWALTUNG } from '../../messages/verwaltung';

/**
 * Auf keiner Seite der Verwaltung steht ein Schlüsselname (Welle 21): Bei den Lernenden war „verwaltung.lernende.spalte.status“
 * zu lesen, weil es den Text nicht gab. Typen und `pnpm sprachen:pruefen` sehen das nicht. Geprüft wird jeder feste Schlüssel in
 * `t('…')`, `t.rich('…')` und `t(bedingung ? '…' : '…')`; bei `t(`status.${s}`)` muss es die Gruppe `status` geben. Welches `t`
 * gemeint ist, sagt der Quelltextbaum: die nächste Vereinbarung nach außen. Ein `t` aus den Eigenschaften bleibt außen vor.
 */
const wurzel = join(import.meta.dirname, '../..');
const ORDNER = ['src/app/[[]locale[]]/verwaltung/**/*.tsx', 'src/components/verwaltung/**/*.{ts,tsx}'];

// Zusammengesetzt wie in `src/i18n/request.ts` (Deutsch)
const texte: Record<string, unknown> = { ...de };
for (const datei of Object.values(BEREICHE)) Object.assign(texte, datei.de);
texte.verwaltung = Object.assign({}, de.verwaltung, ...Object.values(VERWALTUNG));

/** `text`, `gruppe` oder nichts */
function art(pfad: string): 'text' | 'gruppe' | null {
  let hier: unknown = texte;
  for (const teil of pfad.split('.').filter(Boolean)) {
    if (typeof hier !== 'object' || hier === null || !(teil in hier)) return null;
    hier = (hier as Record<string, unknown>)[teil];
  }
  return typeof hier === 'string' ? 'text' : 'gruppe';
}

/** Namensraum aus `useTranslations('…')` oder `await getTranslations('…')`; ohne Angabe die Wurzel */
function namensraum(knoten: ts.Expression | undefined): string | undefined {
  if (!knoten) return undefined;
  const ruf = ts.isAwaitExpression(knoten) ? knoten.expression : knoten;
  if (!ts.isCallExpression(ruf) || !/^(use|get)Translations$/.test(ruf.expression.getText())) return undefined;
  const [wo] = ruf.arguments;
  if (!wo) return '';
  if (ts.isStringLiteral(wo)) return wo.text;
  if (!ts.isObjectLiteralExpression(wo)) return undefined;
  const feld = wo.properties.find((p) => p.name?.getText() === 'namespace');
  return feld && ts.isPropertyAssignment(feld) && ts.isStringLiteral(feld.initializer) ? feld.initializer.text : undefined;
}

type Raum = Map<string, string | null>;
/** `t.raw('…')` holt einen Text oder eine ganze Gruppe */
type Erwartet = 'text' | 'gruppe' | 'beides';
type Fund = { datei: string; zeile: number; schluessel: string; erwartet: Erwartet };

function funde(datei: string, inhalt: string): Fund[] {
  const quelle = ts.createSourceFile(
    datei,
    inhalt,
    ts.ScriptTarget.Latest,
    true,
    datei.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const liste: Fund[] = [];

  /** Namen, die in diesem Block selbst vereinbart sind; `null` = heißt so, ist aber kein (bekannter) Namensraum */
  const vereinbart = (block: ts.Node): Raum => {
    const raum: Raum = new Map();
    const nimm = (name: ts.BindingName, wert?: ts.Expression) => {
      if (ts.isIdentifier(name)) return void raum.set(name.text, namensraum(wert) ?? null);
      // const [t, u] = await Promise.all([getTranslations('a'), getTranslations('b')])
      const ruf = wert && ts.isAwaitExpression(wert) ? wert.expression : wert;
      const reihe =
        ruf && ts.isCallExpression(ruf) && ruf.expression.getText() === 'Promise.all' && ts.isArrayLiteralExpression(ruf.arguments[0])
          ? ruf.arguments[0].elements
          : undefined;
      name.elements.forEach((e, i) => {
        if (ts.isBindingElement(e)) nimm(e.name, ts.isArrayBindingPattern(name) ? reihe?.[i] : undefined);
      });
    };
    if (ts.isFunctionLike(block)) for (const p of block.parameters) nimm(p.name);
    const anweisungen = ts.isSourceFile(block) || ts.isBlock(block) ? block.statements : [];
    for (const a of anweisungen) if (ts.isVariableStatement(a)) for (const v of a.declarationList.declarations) nimm(v.name, v.initializer);
    return raum;
  };

  const gehe = (knoten: ts.Node, raeume: Raum[]) => {
    const hier = ts.isSourceFile(knoten) || ts.isBlock(knoten) || ts.isFunctionLike(knoten) ? [vereinbart(knoten), ...raeume] : raeume;
    if (ts.isCallExpression(knoten) && knoten.arguments.length) {
      const ziel = knoten.expression;
      const name = ts.isIdentifier(ziel)
        ? ziel
        : ts.isPropertyAccessExpression(ziel) && ts.isIdentifier(ziel.expression) && /^(rich|markup|raw)$/.test(ziel.name.text)
          ? ziel.expression
          : null;
      const wo = name && hier.find((r) => r.has(name.text))?.get(name.text);
      if (typeof wo === 'string') {
        const roh = ts.isPropertyAccessExpression(ziel) && ziel.name.text === 'raw';
        const melde = (schluessel: string, erwartet: Erwartet) =>
          liste.push({
            datei,
            zeile: quelle.getLineAndCharacterOfPosition(knoten.getStart()).line + 1,
            schluessel: [wo, schluessel].filter(Boolean).join('.'),
            erwartet,
          });
        const lies = (e: ts.Expression): void => {
          if (ts.isAsExpression(e) || ts.isParenthesizedExpression(e)) lies(e.expression);
          else if (ts.isConditionalExpression(e)) [e.whenTrue, e.whenFalse].forEach(lies);
          else if (ts.isStringLiteralLike(e)) melde(e.text, roh ? 'beides' : 'text');
          else if (ts.isTemplateExpression(e) && e.head.text.includes('.'))
            melde(e.head.text.slice(0, e.head.text.lastIndexOf('.')), 'gruppe');
        };
        lies(knoten.arguments[0]);
      }
    }
    ts.forEachChild(knoten, (k) => gehe(k, hier));
  };
  gehe(quelle, []);
  return liste;
}

const fehlt = (f: Fund) => (f.erwartet === 'beides' ? art(f.schluessel) === null : art(f.schluessel) !== f.erwartet);

describe('Feste Textschlüssel der Verwaltung', () => {
  it('der Prüfer findet den alten Fehler und folgt der nächsten Vereinbarung', () => {
    const alt = `
      export default async function Seite() {
        const [t, ts] = await Promise.all([getTranslations('verwaltung.lernende'), getTranslations('verwaltung.schuelertabelle')]);
        return <label>{t('spalte.status')}{ts('detail.iban')}{t(\`status.\${s}\`)}{t(offen ? 'detail.status' : 'gibt.es.nicht')}</label>;
      }
      function Teil({ t }) { return t('nicht.gemeint'); }`;
    const liste = funde('alt.tsx', alt);
    expect(liste).toHaveLength(5);
    expect(liste.filter(fehlt).map((f) => f.schluessel)).toEqual([
      'verwaltung.lernende.spalte.status',
      'verwaltung.lernende.gibt.es.nicht',
    ]);
  });

  it('jeder feste Schlüssel hat einen Text', () => {
    const dateien = ORDNER.flatMap((o) => globSync(o, { cwd: wurzel }));
    const alle = dateien.flatMap((d) => funde(d, readFileSync(join(wurzel, d), 'utf8')));
    // Gegenprobe: Die Verwaltung hat weit über hundert Dateien und tausend feste Schlüssel
    expect(dateien.length).toBeGreaterThan(200);
    expect(alle.length).toBeGreaterThan(1500);
    expect(alle.filter(fehlt).map((f) => `${f.datei}:${f.zeile} ${f.schluessel}`)).toEqual([]);
  });
});
