// Handbuch bauen (Welle 29): `docs/handbuch/*.md` → `src/lib/handbuch/buecher.generated.json`.
// Aufruf: node scripts/handbuch/bauen.mjs [--pruefen] [band …]   (--pruefen schreibt nichts; ein Band genügt zum Schreiben am Text)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { leseBand, NICHT_IM_REGAL } from './lesen.mjs';

const wurzel = join(import.meta.dirname, '../..');
const QUELLEN = join(wurzel, 'docs/handbuch');
export const ZIEL = join(wurzel, 'src/lib/handbuch/buecher.generated.json');

/** Alle Bilderlisten: Kennung → Beschreibung der Aufnahme */
export async function ladeBilder() {
  const ordner = join(import.meta.dirname, 'bilder');
  const alle = new Map();
  for (const datei of existsSync(ordner)
    ? readdirSync(ordner)
        .filter((d) => d.endsWith('.mjs'))
        .sort()
    : []) {
    const { default: liste } = await import(pathToFileURL(join(ordner, datei)).href);
    for (const [kennung, bild] of Object.entries(liste)) {
      if (alle.has(kennung)) throw new Error(`Bild „${kennung}“ steht zweimal in den Bilderlisten (${datei})`);
      alle.set(kennung, { ...bild, band: datei.slice(0, -4) });
    }
  }
  return alle;
}

/** Bände in fester Reihenfolge der Dateinamen; noch nicht umgestellte Dateien (ohne Kopf) fehlen und werden genannt. */
export async function baueBuecher(nur = []) {
  const bilder = await ladeBilder();
  const fehler = [];
  const offen = [];
  const baende = [];
  const dateien = readdirSync(QUELLEN)
    .filter((d) => d.endsWith('.md') && !NICHT_IM_REGAL.includes(d.slice(0, -3)))
    .filter((d) => !nur.length || nur.includes(d.slice(0, -3)))
    .sort();
  for (const datei of dateien) {
    const band = leseBand(readFileSync(join(QUELLEN, datei), 'utf8'), datei, fehler, bilder);
    if (!band) offen.push(datei);
    else {
      if (band.band !== datei.replace(/\.md$/, '')) fehler.push(`${datei} Kopf: band heißt wie die Datei`);
      baende.push(band);
    }
  }
  return { baende, fehler, offen };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pruefen = process.argv.includes('--pruefen');
  const nur = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const { baende, fehler, offen } = await baueBuecher(nur);
  if (offen.length) console.log(`Noch ohne Kopf: ${offen.join(', ')}`);
  for (const f of fehler) console.error(f);
  if (fehler.length) process.exit(1);
  for (const b of baende)
    console.log(`${b.band}: ${b.kapitel.length} Kapitel, ${b.kapitel.reduce((n, k) => n + k.abschnitte.length, 0)} Abschnitte`);
  if (!pruefen && !nur.length) {
    writeFileSync(ZIEL, `${JSON.stringify(baende, null, 1)}\n`);
    console.log(`geschrieben: ${ZIEL.slice(wurzel.length + 1)}`);
  }
}
