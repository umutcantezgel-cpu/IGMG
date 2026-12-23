# Welle 16: Bilder, die etwas sagen

Reste aus der zweiten Design-Jury (WELLE-15.md, „Zurückgestellt“), dazu Punkte, die beim Bau aufgefallen sind. Schon fertig:
Termine mit eigenem Bild, Vorschaubilder beim Teilen, Eintrittskarte, „Unsere Werte“ als Säulengang, gleitende Filter bei Terminen
und Neuigkeiten (`lib/gestaltung/gleiten.ts`), Sofortsuche aus dem Kopf (`suche/Suchfenster.tsx`).

`$W` = `/tmp/claude-0/s/725061688166/scratchpad/werkzeug`

## Block E: Wissen, IGMG, Artikel

Dateien: `components/website/wissen/**`, `components/website/igmg/**`, `components/website/nachrichten/**`, `app/gestaltung/bord.css`,
`(website)/islamisches-wissen/**`, `(website)/igmg/page.tsx`, `(website)/nachrichten/[slug]/**`, neue Datei `app/gestaltung/wissen.css`
(Import in `globals.css` trägt die Leitung schon ein).

1. **Bewohnte Nischenwand** (`$W/jo/thema.jpg`): Der Kopf einer Themenseite zeigt eine lange leere Wand mit einer einzigen Nische rechts.
   Dabei gibt es 16 Themen mit eigener Zeichnung. Aus der Wand wird der Ort, an dem man steht: Die Nische des Themas ist groß und
   erleuchtet, links und rechts stehen die Nachbarthemen in ihren Nischen, kleiner und gedämpft, und sind die Wege dorthin (vorher und
   nachher in der Reihenfolge der Themen). Wechselt man zum Nachbarn, wandert die Wand, statt dass alles neu erscheint (gemeinsame
   Elemente über `view-transition-name`, wie Karte → Detail; `SeitenUebergang.tsx` nur lesen, nicht ändern). Der doppelte Block
   „Nächstes Thema / Vorheriges Thema“ rechts neben dem Text kann dann kleiner werden oder entfallen, wenn seine Verweise erhalten bleiben.
   Am Telefon: eine Nische in der Mitte, die Nachbarn angeschnitten.
2. **Themenseite, Leere** (gleiches Bild): Unter dem Reiter „Artikel“ steht ein einzelner Artikel auf viel Weiß. Artikel als Aufmacher mit
   klarer Lesezeit und Weg hinein, nicht als kleine Zeile.
3. **`/igmg`** (`$W/jo/igmg.jpg`): Der Abschnitt „IGMG kennenlernen“ ist eine Wand aus gleich aussehenden Karten mit vielen kleinen
   Verweisen. Daraus wird ein Schrank mit Schubladen (Kartei einer Bibliothek, Holz `gold-tief`/Grün): je Bereich eine Lade mit Schild,
   sie zieht sich beim Öffnen heraus (natives `details`, Regel „Klappfelder“ in ADR 0055), darin die Verweise als Karteikarten. Offen
   beim ersten Laden ist die erste Lade; auf breiten Schirmen dürfen zwei Spalten Laden nebeneinander stehen. Alle Verweise bleiben im HTML.
4. **Neuigkeit im Detail**: Weg zurück steht doppelt (Pfad in der Kopfzeile und „Zurück zu den Nachrichten“ darunter). Unter 64rem
   übernimmt die Kopfzeile, der zweite Weg entfällt dort. Der Artikel selbst: große erste Zeile, ruhiger Satzspiegel, Zitat und
   Zwischenüberschriften mit den vorhandenen Bausteinen; keine Texte ändern.

## Block F: Koranleser, Zeitreise, Kalender

Dateien: `components/website/quran/**`, `components/website/ueber-uns/{Reisebilder,Zeitleiste,Zielwand,Bildflaeche,Aufruf}.tsx`,
`components/website/kalender/**`, `app/gestaltung/{lesen,haus,werkstatt,siraze}.css` (soweit vorhanden), `(website)/quran/**`, `(website)/kalender/**`,
`(website)/ueber-uns/page.tsx`.

1. **Koran ohne Übersetzung** (`$W/jo/d3-3-0.jpg`): Ist keine Übersetzung sichtbar, steht der arabische Text rechts am Rand und links bleibt
   eine leere Spalte. Dann gehört die Seite dem Text: mittiger Satzspiegel wie im gedruckten Mushaf, größere Schrift, Versnummern in
   Rosetten im Text, ruhiger Rahmen. Der Korantext selbst bleibt unverändert, kein Muster dahinter, immer `--font-quran`.
2. **Zeitreise auf „Über uns“** (`$W/bt-p1-10.jpg`): Bei 2560 px zeigt der Himmel senkrechte Streifen im Verlauf, der Boden ist eine große
   leere dunkle Fläche, die Häuser stehen klein am Horizont. Bei 820 px prüfen, ob Text und Bild sich drängen. Der Boden bekommt Tiefe
   (Weg, Hecke, Schatten der Häuser, Pflaster in drei Ebenen mit eigener Geschwindigkeit, nur `translate`), das Gebäude wächst auf
   Großbild mit. Zeichnung und Reihenfolge der Stationen bleiben; keine neuen Fakten.
3. **Kalender am Großbild:** Die Sterne im Monatsblatt werden ab etwa 1920 px zu groß; höchstens 4rem.
4. **`/quran`, erste zwei Bildschirme:** Die Messung zeigte dort viele verlorene Bilder (25–50 % bei 4-fach gedrosselter CPU, auch ohne die
   neuen Balken). Ursache finden (Zahl der SVG-Teile, `content-visibility` je Block, Animationen an 114 Zeilen) und beheben, ohne dass das
   Bild ärmer wird. Vorher und nachher mit `$W/ruck.cjs` messen.
5. **`/kalender`**: Ansehen, was die Seite im Vergleich zu den neuen Köpfen schwächer macht, und die eine stärkste Verbesserung bauen.

## Block G: Verwaltung (nach Block D der Welle 15)

1. Wortbedeutungen: 114 Suren als Raster statt einer Liste von 114 Zeilen, mit Fortschritt je Sure (`$W/jv/O1.jpg`, zweite Spalte).
2. Gebetszeiten: Die lange Seite beginnt mit einer Weiche „Woher kommen die Zeiten?“, darunter nur der gewählte Weg (`$W/jv/G2.jpg`, erste Spalte).
