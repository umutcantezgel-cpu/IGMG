// Bau auf Netlify (ADR 0057): die Vorführung mit Testzugang (ADR 0052), gebaut wie auf Vercel ohne DATABASE_URL. Netlify gibt den
// Funktionen nur Variablen aus seiner Oberfläche mit, nicht die aus `netlify.toml`. Was die Anwendung zur Laufzeit wissen muss,
// schreibt dieses Skript deshalb nach `.env.production`; Next.js nimmt die Datei in den Bau mit und liest sie beim Start.
// Aufruf: `netlify.toml` im Wurzelordner (Netlify ruft das Skript bei jedem Push auf den Hauptzweig und in jeder Vorschau auf).
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const wurzel = join(import.meta.dirname, '..');
const { NETLIFY, CONTEXT, URL: adresse, DEPLOY_PRIME_URL: vorschau, COMMIT_REF, DATABASE_URL } = process.env;

function fehler(text) {
  console.error(`[netlify] ${text}`);
  process.exit(1);
}
if (NETLIFY !== 'true') fehler('Dieses Skript läuft nur auf Netlify (es löscht Sprachdaten und schreibt .env.production).');
// Echte Daten gehören nicht hierher: Die Funktionen laufen im kostenlosen Tarif in den USA (ADR 0057)
if (DATABASE_URL) fehler('DATABASE_URL ist gesetzt. Netlify zeigt nur die Vorführung mit Beispieldaten; die Variable dort entfernen.');
const oeffentlich = CONTEXT === 'production' ? adresse : vorschau;
if (!oeffentlich) fehler('Netlify nennt keine öffentliche Adresse (URL, DEPLOY_PRIME_URL).');

// Wie in `.vercelignore`: nur für `lernapp:pruefen` und die lokale Erzeugung der Inhalte. Eine Funktion darf ausgepackt 250 MB haben
for (const ordner of ['tatoeba', 'kaikki', 'haeufigkeit']) rmSync(join(wurzel, 'daten', ordner), { recursive: true, force: true });

// `VERCEL=1` heißt in der Anwendung: auf einer Plattform mit Funktionen, ohne eigene Bildumrechnung, nicht für Suchmaschinen
const werte = {
  VERCEL: '1',
  VERCEL_ENV: 'production',
  VERCEL_GIT_COMMIT_SHA: COMMIT_REF ?? '',
  APP_URL: oeffentlich,
  BETTER_AUTH_URL: oeffentlich,
};
writeFileSync(
  join(wurzel, '.env.production'),
  Object.entries(werte)
    .map(([name, wert]) => `${name}=${wert}\n`)
    .join(''),
);
console.log(`[netlify] ${CONTEXT}: ${oeffentlich}`);
execFileSync('node', ['scripts/vercel-bau.mjs'], { cwd: wurzel, env: { ...process.env, ...werte }, stdio: 'inherit' });
