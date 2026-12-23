# Leitfaden für den Umbau der Unterseiten (ADR 0055)

Ziel: Jede Seite soll wirken wie eine preisgekrönte Seite, die nur diese Gemeinde haben kann. Aufgebaut wird auf dem Bestand:
Inhalte, Daten, Funktionen, Adressen und Verhalten bleiben; Aufbau, Größenverhältnisse, Schrift, Farbe und Schmuck werden neu
gesetzt. Rapid Prototyping: bauen, ansehen, nachschärfen. Keine Prüf-Rituale.

Zuerst lesen: `web/docs/adr/0055-gestaltung-licht-und-fliesen.md`, `_lauf/redesign/MUSTERKATALOG.md` (Muster mit Maßen, Aufbau je
Seitentyp in Abschnitt 3, was wir lassen in Abschnitt 5). Danach der eigene Bestand. Vorbild für Ton und Dichte: die Startseite
(`web/src/components/website/start/`).

## Baukasten (nutzen, nicht nachbauen)

| Baustein | Wofür |
|---|---|
| `PageHeader` / `Seitenkopf` | Seitenkopf im Licht der Tageszeit; `bild`, `zierde`, `kinder`, `kennung` |
| `Abschnittskopf` (`laut`/`mittel`/`leise`, `ton`) | jeder Abschnitt; Nachbarn nie gleich laut, `laut` höchstens einmal je Seite |
| `Leitsatz` | ein Satz je Seite in der Federschrift (nie ein Koranvers), höchstens einer |
| `Register` + `Registerzeile` | Listen als kräftige Zeilen statt gleicher Karten |
| `Tafel` | Levha: Zitat, Hadith, Freitagspredigt |
| `ornament/Fliese` (`kennung`, `ton`) | Inhalt ohne Foto; Ton nach Rubrik: Gemeinde `gruen`, Religiöses `zypresse`, Bildung `salbei`, Soziales `koralle`, Organisationen `kt`/`gt`/`kgt` |
| `ornament/Dinge` (`Ding`, `Dingnische`, `Dingbild`) | Gegenstand statt Zufallsstern: Themen, Leerstände, Nachrichten ohne Foto; Türen am Seitenende über `weiter/ziele.ts` |
| `ornament/Gitter` (`art`, `groesse`, `winkel`) | feines Liniengitter auf farbiger Platte; Arten in `VORLAGEN` |
| `ornament/Himmel`, `ornament/Rosette` | nur für große Bühnen |
| Klassen `zeit`, `uhr-mass`, `leitsatz`, `fuge`, `sternform`, `buehne-himmel`, `druck`, `tritt-auf` | siehe `web/src/app/globals.css` |
| Größen `text-buehne`, `text-ziffer`, `text-display-1`, `text-display-2`, `font-kufi` (arabische Wörter als Schriftbild), `font-feder` | – |

„Weiter mit“ am Seitenende setzt `Seitenrahmen` von selbst (nächste Seite des Bereichs) – kein eigener Verweisblock ganz unten.

## Regeln

- Eine Seite hat **eine** große Geste. Danach Ruhe, dann ein Bruch (vollbreite farbige Fläche), dann Ruhe.
- Je Seite höchstens **ein** Bogen als Behälter. Ist der Inhalt selbst schon das Bild (Kalender, Kasten, Bücherwand), entfällt der Bogen
  im Seitenkopf.
- **Grün trägt, Blau zeichnet** (ADR 0055, Fortschreibung 23.12.2026): Kräftige Flächen sind `gruen-950`, `gruen-800`, `zypresse`,
  `salbei` (Weiß darauf), `minze` und `sand` (Tinte darauf), sparsam `gold`. `kobalt`, `tuerkis` nur in kleinen Zeichen (Sternkern,
  Fliesenstück, Symbol), `koralle` nur auf Karten, Schildern, Stücken – nie über die ganze Breite. Kontrast 4,5:1.
  Weiße Karten mit feinem Rand auf hellem Grund sind genau das, was wir ablösen.
  Gold oder Minze über die ganze Breite nie als `bg-gold`/`bg-minze`, sondern als `goldbuehne`/`minzbuehne` (nachts Messing und tiefes Grün).
- Antwort auf das Antippen: `hover:` gilt auch, solange der Verweis unterwegs ist; eigene Regeln in CSS als `:is(:hover, [data-geht-hin])`.
- Größe vor Rahmen: Zahlen, Uhrzeiten, Namen groß setzen; Linien 2 px in Tinte; Radius nur an Bildern, Platten und Knöpfen.
- Telefon zuerst mitdenken (390 px): nichts schrumpft nur, die Anordnung ändert sich. Trefferflächen ≥ 48 px.
- Texte nur aus den Sprachdateien (de/tr/en). Neue Schlüssel sparsam, in `web/messages/bereiche/<bereich>.json`. Keine erfundenen
  Angaben über die Gemeinde, keine Zahlen ohne Quelle im Bestand, keine Werbesprache, keine KI-Floskeln.
- Kein Koranvers und kein Gottesname als Schmuck, kein Muster hinter Korantext, Korantext immer `font-quran`. Keine Figuren,
  Kuppeln, Halbmonde, Minarette, Sechssterne, Kreuze.
- Bewegung nur `transform`/`opacity`/`translate`/`scale` und die registrierten Keyframes in `globals.css`, immer hinter
  `motion-safe:`; Endzustand steht in der Grundregel.
- Nur Token-Klassen, keine Hex-Werte und keine Pixelschriften in Klassen. Server-Komponenten bevorzugen; öffentliche
  Client-Komponenten importieren weder `next-intl` noch `@/lib/utils`, `@/i18n/routing`, `zod`. Seiten bleiben statisch (keine
  `cookies()`/`headers()`). Vor Next-spezifischem Code: `web/node_modules/next/dist/docs/`.
- Ankernamen, `id`, `data-*`, `aria-*`, Rollen, Formularfelder und Überschriftentexte bleiben (Selbstpräsentation und E2E hängen
  daran). Wer eine `id` verschieben muss, nimmt sie mit.
- Kommentare kurz und auf Deutsch, wie im Bestand.

## Arbeiten im gemeinsamen Baum

Mehrere bauen gleichzeitig im selben Verzeichnis. Nur die eigenen Dateien ändern (Liste im Auftrag). **Nicht** anfassen:
`globals.css`, Tests anderer, `messages/*.json` (Hauptdateien), `neu-uebersetzt.json`, gemeinsame Bausteine oben – was dort
fehlt, im Bericht nennen; bis dahin mit vorhandenen Klassen lösen. Kein `git commit`, `git stash`, `git checkout`, kein Bau, kein
eigener Server.

Werkzeug (`W=/tmp/claude-0/s/725061688166/scratchpad/werkzeug`), Entwicklungsserver läuft auf Port 3300:

- `node $W/sicht.cjs <name> <licht> <breite> <hoehe|voll> pfad…` → Bilder `$W/<name>-<n>.jpg` und Übersicht `$W/<name>.jpg`
  (Licht: imsak gunes ogle ikindi aksam yatsi; Breiten 1440 und 390).
- `node $W/axe.cjs <licht> <breite> pfad…` → Verstöße, Querlauf, Konsolenfehler.
- `$W/typen.sh` → TypeScript (mit Sperre, wartet auf andere); Fehler in fremden Dateien ignorieren.
- `$W/unit.sh <muster…>` → gezielte Unit-Tests (mit Sperre).
- `cd web && pnpm exec eslint <dateien>` und `pnpm exec prettier --write <dateien>` nur auf eigene Dateien.

Reihenfolge: lesen → bauen → bei 1440 und 390 ansehen → nachschärfen (zwei, drei Runden, bis es wirklich gut aussieht) → zum
Schluss einmal axe, Typen, eslint, betroffene Unit-Tests.

**CSS je Baustein (ADR 0055 „Flüssig“ Nr. 34):** Neue Klassen kommen in die Datei ihres Bereichs in `web/src/app/gestaltung/`, und jeder Baustein, der sie benutzt, lädt sie selbst mit `import '@/app/gestaltung/<name>.css'`. Nichts Neues in `globals.css`; gemeinsame Bewegungen in `grund.css`.

**Flüssig (ADR 0055):** Nie `:has(~ …)`, `:has(+ …)` oder `* + *` (Nr. 32, die ganze Seite würde beim Laden neu berechnet). Beim Rollen bewegen sich nur `translate`, `scale`, `rotate`, `transform` und `opacity`. Wächst ein
Ausschnitt, steht die Form fest auf einem bewegten Fenster, und der Inhalt läuft gegen. Erscheinen mit `--ease-eintritt`, Antwort
auf Zeiger und Druck mit `--ease-feder`. Kein `html:has(…)` und kein nacktes `:has(…)`; Rollstand nur über `lib/rollstand.ts`.
