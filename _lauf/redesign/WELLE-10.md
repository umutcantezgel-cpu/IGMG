# Welle 10 – Der Gebetsraum, das Kinderatelier und der letzte Schliff

Vorher lesen: `LEITFADEN.md`, ADR 0055 und 0056 (Nachtfassung). Aufbauen auf dem Bestand, Rapid Prototyping: bauen, ansehen,
nachschärfen. Kein tsc, kein Bau, keine Testsuite, keine Commits (macht die Leitung). Jede Datei gehört genau einem Block.
Jede neue Fläche muss bei Tag **und** Nacht stimmen (`data-taglicht` für Papier, `stroke-current text-tinte` für Linien direkt
auf dem Grund).

## A Die Moschee entdecken (Leitung)
Neue Seite `/moschee-entdecken`: ein gezeichneter, gedachter Gebetsraum zum Umschauen. Die Kamera fährt zu Gebetsnische, Kanzel,
Leuchter, Teppich …, ohne Browser-Code (Auswahlfelder und `:has()`). Dazu ein Arbeitsblatt für Schulklassen zum Drucken.

## B Kinderatelier: die Fliesenwerkstatt wächst
`/fliesenwerkstatt` (`components/website/werkstatt`, `lib/ornament/werkstatt.ts`, `messages/bereiche/werkstatt.json`) und
`/ramadankalender` nur zum Verlinken.
1. **Handy-Hintergrund:** die eigene Wand als Hochformat speichern (Telefon, Tablet, Rechner), oben ruhig für die Uhr, das Muster
   läuft nach unten zu; Vorschau in einem gezeichneten Telefon. Alles im Gerät, nichts wird übertragen.
2. **Mehr als Achtsterne:** zwei weitere Raster aus dem Bestand (`VORLAGEN` in `lib/ornament`), keine Sechssterne. Wechsel behält
   die Farben.
3. **Ausmalbuch:** Seiten zum Drucken (A4): Fliesenwand, große Rosette, Laterne, Teppich, Buchstaben aus `lib/elifbe/glyphen.json`
   (Buchstabe wählbar, Name daneben). Linien nach Alter: grob, mittel, fein. Auswahl als Blätterstapel, gedruckt wird nur, was
   ausgewählt ist. Keine Figuren.
4. JS-Grenze der Seite 180 kB gzip: Schweres erst beim Öffnen laden.

## C Islam, Lern-App und Verwaltung: Lücken aus dem Katalog und Nacht-Schliff
1. **Akkâse-Rand** (Katalog Nr. 22) auf `/islamisches-wissen/[thema]`: das Kapitel färbt den Rand, Text immer auf Papier.
2. **Murakka** (Nr. 32) auf `/hadith/auswahl`: solange die Gemeinde noch nichts freigegeben hat, ein gestalteter Leerstand, der die
   Seite trotzdem lohnt (Weg in die Sammlung, Bücher). Mit Inhalten je Hadith ein Blatt.
3. **Nacht-Schliff** mit `node $W/kontrast.cjs <breite> pfad…` (Schriftfarbe gegen gemalten Untergrund; Umgebung `WAHL=an|aus`,
   `KONTO=admin|eltern|lehrkraft|kind`; gedrehte Schrift meldet es zu Unrecht) und `nachtbogen.cjs`: Lern-App-Lektion mit ihren
   Übungen, Player, Einstellungen; alle Bereiche von „Mein Bereich“; alle Module der Verwaltung; Dialoge, Auswahllisten,
   Mega-Menü. Auch bei Tag gefundene Schwächen beheben.
4. Ornament `zwoelf` zeigt angeschnitten Sechssterne: überall, wo es groß oder angeschnitten steht, durch `acht` ersetzen
   (Fundstellen: Tagesblatt, Familienleiste, aushang/Blatt, Klassenbuch, PostfachRahmen, Startwand, Rueckmeldung,
   mein-bereich/Platte, DachverbandAbschnitt, igmg/Ueberblick, KalenderAbo, kontakt/Brief, start/Ueberblick, TextBloecke,
   ornament/Fliese, Seitenkopf, vorstand, muster).
