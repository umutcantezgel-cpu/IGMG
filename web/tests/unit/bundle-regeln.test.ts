import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * K-12 (JS ≤ 180 kB): Regeln für Client-Code öffentlicher Seiten, die `pnpm messen` sonst erst spät zeigt
 * (FEHLERSTATISTIK A18, E-026, E-030).
 */
const WURZEL = join(import.meta.dirname, '..', '..', 'src');
function dateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((n) => {
    const p = join(ordner, n);
    return statSync(p).isDirectory() ? dateien(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}
const OEFFENTLICH = [
  join(WURZEL, 'components', 'website'),
  join(WURZEL, 'components', 'formular'),
  join(WURZEL, 'components', 'praesentation'),
  join(WURZEL, 'app', '[locale]', '(website)'),
];
const client = OEFFENTLICH.flatMap(dateien).filter((p) => readFileSync(p, 'utf8').startsWith("'use client'"));

describe('Client-Code öffentlicher Seiten', () => {
  it('es gibt Client-Komponenten (Prüfung greift)', () => {
    expect(client.length).toBeGreaterThan(10);
  });

  it.each(client.map((p) => [p.slice(WURZEL.length + 1), p]))(
    '%s: kein tailwind-merge (cn), kein next-intl, keine Pfadtabelle aus next-intl',
    (_n, p) => {
      // nur Laufzeit-Importe zählen (`import type` entfällt beim Kompilieren)
      const laufzeit = readFileSync(p, 'utf8')
        .split('\n')
        .filter((z) => z.startsWith('import ') && !z.startsWith('import type '));
      expect(laufzeit.filter((z) => /from '(@\/lib\/utils|next-intl[^']*|@\/i18n\/routing)'/.test(z))).toEqual([]);
    },
  );

  it.each(client.map((p) => [p.slice(WURZEL.length + 1), p]))(
    '%s: kein islamischer Kalender im Browser (H-L01: Datumszeilen kommen vom Server)',
    (_n, p) => {
      expect(readFileSync(p, 'utf8')).not.toMatch(/from '@\/lib\/gebetszeiten\/hijri'/);
    },
  );

  it('kein next/image-Element in öffentlichem Code: Bild (Server) bzw. fertige img-Attribute statt Client-Komponente (Z-08)', () => {
    const alle = OEFFENTLICH.flatMap(dateien);
    expect(
      alle.filter((p) => /import Image from 'next\/image'/.test(readFileSync(p, 'utf8'))).map((p) => p.slice(WURZEL.length + 1)),
    ).toEqual([]);
  });

  it('kompakte Leiste als eigenes Modul nur der Leseseiten, vom Server ohne Suspense; volle Leiste im Seitenrahmen (Z-08)', () => {
    // nur Laufzeit-Importe zählen (`import type` entfällt beim Kompilieren)
    const importe = (...teile: string[]) =>
      readFileSync(join(WURZEL, ...teile), 'utf8')
        .split('\n')
        .filter((z) => z.startsWith('import ') && !z.startsWith('import type '))
        .join('\n');
    // not-found zeigt die volle Leiste und jede Seite lädt dessen Client-Code: im Seitenrahmen jeder Seite derselbe Graph
    expect(importe('components', 'website', 'Seitenrahmen.tsx')).toMatch(/from '\.\/PrayerTimesBar'/);
    expect(importe('components', 'website', 'Seitenrahmen.tsx')).not.toMatch(/Kompakt|leiste\/Leiste/);
    expect(importe('components', 'website', 'PrayerTimesBar.tsx')).not.toMatch(/LeisteKompakt/);
    expect(importe('components', 'website', 'PrayerTimesBarKompakt.tsx')).not.toMatch(/LeisteLive/);
    expect(importe('components', 'website', 'leiste', 'leiste-daten.ts')).not.toMatch(/LeisteLive|LeisteKompakt/);
    // Kein lazy/Suspense um eine Leiste: React striche sie sonst ausgelagert (<template id="B:…">, $RC) – Sprung beim Aufdecken
    for (const p of dateien(join(WURZEL, 'components', 'website', 'leiste'))) expect(readFileSync(p, 'utf8')).not.toMatch(/\blazy\(/);
  });

  it('nur eine Fehlergrenze (global-error.tsx), sie importiert keine gemeinsamen Seitenbausteine', () => {
    expect(() => statSync(join(WURZEL, 'app', '[locale]', 'error.tsx'))).toThrow();
    const s = readFileSync(join(WURZEL, 'app', 'global-error.tsx'), 'utf8');
    expect(s).not.toMatch(/PageHeader|Seitenkopf|Statusblock|lucide-react|@\/i18n\//);
    // H-L01: die gestaltete Ansicht (mit Seitenkopf und Zustandsgrafik) nur dynamisch, nie statisch im Bundle jeder Route
    expect(s).not.toMatch(/^import .*fehler\/FehlerAnsicht/m);
    expect(s).toMatch(/import\('@\/components\/website\/fehler\/FehlerAnsicht'\)/);
  });
});
