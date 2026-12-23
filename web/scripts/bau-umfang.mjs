// Umfang der Serverfunktionen nach dem Bau: Liest Code eine Datei unter einem erst zur Laufzeit bekannten Namen, verfolgt
// Turbopack das ganze Projekt in jede Seite, die ihn einbindet – samt 95 MB Sprachmodellen der Lern-App. Lokal fällt das
// nicht auf, auf Vercel scheitert die Auslieferung. Abhilfe: `/*turbopackIgnore: true*/` am Pfad und die Dateien in
// `outputFileTracingIncludes` (next.config.ts) nennen.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Steht nur dann in der Dateiliste einer Funktion, wenn das ganze Projekt verfolgt wurde. */
const ZEICHEN = 'public/lern-app/modelle/';
const server = join(import.meta.dirname, '..', '.next', 'server');
const funde = readdirSync(server, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.nft.json'))
  .map((e) => join(e.parentPath, e.name))
  .filter((p) => readFileSync(p, 'utf8').includes(ZEICHEN))
  .map((p) => relative(server, p).replace('.nft.json', ''));
if (funde.length) {
  console.error(`[bau] FEHLER: ${funde.length} Funktionen nehmen das ganze Projekt mit, z. B. ${funde.slice(0, 3).join(', ')}.`);
  console.error('[bau] Ursache steht oben im Bauprotokoll unter „Dynamic filesystem access causes tracing of the whole project“.');
  process.exit(1);
}
console.log('[bau] Umfang der Serverfunktionen geprüft.');
