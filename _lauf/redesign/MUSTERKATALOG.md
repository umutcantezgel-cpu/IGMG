# Musterkatalog Redesign IGMG Wetzlar

Stand 22.12.2026, verdichtet aus acht Blickwinkeln (Aufbau, Schrift, Bewegung, Navigation, Kultur, Geometrie, Farbe, ohne Fotos) und abgeglichen mit dem Arbeitsstand in `web/` (Welle 0). „Gebaut“ heißt: im Arbeitsverzeichnis vorhanden, noch nicht eingecheckt.

## 1. Gestaltungsthese

1. Die Website ist eine Fliesenwand, auf die das Licht der laufenden Gebetszeit fällt: Wer sie öffnet, sieht zuerst, welche Zeit in Wetzlar gerade ist.
2. Jedes Bild ist gerechnet und sagt etwas Wahres (die Kennung eines Beitrags, die Dauer eines Gebetsabschnitts, die Länge einer Sure), darum fehlt kein Foto.
3. Die Geometrie stammt aus seldschukisch-osmanischer Handwerkslogik (Stern und Kreuz, Kontaktwinkel, Doppelseite, Kalenderrolle) und nicht aus aufgesetztem Zierrat.
4. Drei Schriften haben je eine Aufgabe: Kufam trägt Titel und Zeiten, Source Serif spricht den einen Leitsatz, Atkinson gibt Auskunft.
5. Jede Seite hat genau einen lauten Ort, der Rest ist ruhig, groß lesbar und ohne Bewegung vollständig.

## 2. Die 18 Muster, nach Wirkung je Aufwand

**Gilt für jedes Muster**

- Scrollbewegung nur doppelt geschützt; der Endzustand steht in der Grundregel des Elements, der Anfang nur in `from`:
  ```css
  @media (prefers-reduced-motion: no-preference) {
    @supports ((animation-timeline: view()) and (animation-range: entry)) { /* hier */ }
  }
  ```
  Der vorhandene Block für reduzierte Bewegung setzt nur Dauern und hält scrollgetriebene Animationen nicht an. Dort zusätzlich `animation-timeline: auto !important`.
- `overflow: hidden` an einem Vorfahren macht ihn zum Scrollbereich: `view()` misst dann dort, `sticky` bricht. `overflow: clip` nehmen (33 Zeilen in `components/website` prüfen).
- `calc(var(--d) * 1fr)` ist in Chromium 158 ungültig (nachgeprüft). Spaltenanteile als fertige `fr`-Zahlen vom Server schreiben.
- Neue Bewegungen ins Bewegungsregister eintragen; Hover-Bewegung immer mit `motion-safe:` (Test `bewegung-regeln`).

### 1 · Eine Fliese, eine Familie — Wirkung 5, Aufwand klein (gebaut, drei Korrekturen)

**Prinzip:** Wiedererkennung entsteht durch das, was fest bleibt. Reiner Zufall über alle Regler liefert Vielfalt, aber keine Familie. Auf İznik-Wänden sind die Farbmengen stark ungleich.
**Umdeutung:** Die Rubrik bestimmt Muster und Farbfamilie, die Kennung nur Winkel (3 Stufen), Maßstab (2), Lage (3) und Brand (2–3). Zuordnung: Gemeinde grün, Religiöses kobalt, Bildung türkis, Soziales koralle, Organisationen in ihrer Farbe.
**Korrekturen an `Fliese.tsx`:**
- Die Rosette sitzt heute an einer Zufallsstelle wie ein Aufkleber. Neu: „Stern im Stern“, also `hankin()` ein zweites Mal auf die Innenpunkte des großen Sterns anwenden (höchstens 60°), Ring, Stern und Kern in drei Glasuren. Der Blickpunkt liegt immer auf einem Gitterpunkt bei 50/50, 70/42 oder 30/58 %.
- Großer Stern und Grund nie in `papier`, sonst löst sich das Bild in der Seite auf (heute `frauenkreis`, `arabisch-sprachkurs`, `junge-schwestern-kreis`).
- `sechs` und `zwoelf` aus `ARTEN` nehmen: In den Proben steht das Hexagramm deutlich im Blick (`interreligioeser-dialog`, `ramadan-2024`). Ersatz ohne Sechseck: `quadrat10`, `fuenfstern10`, `tuer72`, `feld36`, `zwoelf3`, `zwoelf34` aus `redesign/geometrie/vorlagen.json`. Als feine Linie im Gitter dürfen beide bleiben.

**CSS-Weg:** Server-SVG, 0 kB Skript. Mengen: Grund 40, Kontur 15, Hauptfarbe 25, Zweitfarbe 12, Akzent höchstens 8 %. Zwischen satten Glasuren immer 2–3 px Fuge. Ab etwa acht Fliesen je Seite als Datei `/fliese/<kennung>.svg` mit `loading="lazy"` ausliefern (im Mittel 4,3 kB roh je Stück, bei Next steht Inline-SVG doppelt im Dokument).
**Seiten:** Nachrichten, Veranstaltungen, Projekte, Korankurse, Organisationen, alle Detailseiten.

### 2 · Lautstärkeplan: der Rhythmus der Abschnitte — Wirkung 5, Aufwand klein

**Prinzip:** Gute Seiten lassen Zwischengrößen weg (Faktor 4–7 zwischen größtem Wort und Text), und kein Abschnitt ist gebaut wie sein Nachbar.
**Umdeutung:** `Abschnittskopf` bekommt `laut | mittel | leise`. Laut: `display-1` ohne Kennung und Vorspann, höchstens einmal unter der Bühne. Mittel: `display-2`, Link auf der Grundlinie. Leise: 20 px fett über einer 2-px-Linie. Die Lautstärke hängt am Abschnittstyp und nicht an der Position, weil die Redaktion umsortieren kann. Abstand vor laut `clamp(6rem, 12vw, 11rem)`, zwischen leisen 3rem.
**Kanten:** Linien zwischen gleichfarbigen Abschnitten entfallen. Die Fliesenkante steht nur beim Wechsel hell/dunkel, höchstens dreimal je Seite.
**CSS-Weg:** Die Fuge eröffnet den Abschnitt, der Text steht schon:
```css
.fuge::before { content: ''; display: block; inline-size: 6rem; block-size: 2px;
  background: var(--color-gruen-700); transform-origin: 0 50%; }
/* geschützt: */ .fuge::before { animation: fuge 1ms linear both; animation-timeline: view(); animation-range: entry 10% cover 30%; }
@keyframes fuge { from { scale: 0 1; } }
```
**Seiten:** alle öffentlichen.

### 3 · Uhrzeit als Bild — Wirkung 5, Aufwand klein (teilweise gebaut)

**Prinzip:** Ein Zeichen nimmt die ganze Breite ein, der Rest bleibt bei 18–20 px. Größe über Gewicht statt über Rahmen.
**Umdeutung:** Jede Uhrzeit und Tageszahl steht in Kufam (glatte Null, alle Ziffern gemessen 0,616 em breit). „HH:MM“ ist immer 2,746 em breit, also füllen `36.4cqi` die Spalte bei jeder Zeit genau (bei 358 und 1248 px geprüft). Die Strichstärke zeigt die Nähe: `--w = clamp(400, 900 − 62 × Stunden bis dahin, 900)`, der Wechsel verschiebt nichts. Drei Zustände: vergangen (Häkchen, 400, `tinte-3`), laufend (Fläche in `licht-text`, Restanteil als 4-px-Leiste), kommend (fett). Nie über `opacity`.
**CSS-Weg:**
```css
@utility zeit { font-family: var(--font-display); font-weight: 600; font-variant-numeric: lining-nums tabular-nums; }
.uhr-rahmen { container-type: inline-size; }
.uhr { font: 800 36.4cqi/1 var(--font-display); text-box: trim-both cap alphabetic; margin-inline-start: -.03em; white-space: nowrap; }
```
Dazu `aria-current="time"` und ein Achtstern, damit die Aussage nicht am Gewicht allein hängt. Atkinson behält seine durchgestrichene Null in IBAN, Codes und Verwaltung.
**Seiten:** Gebetszeiten, Leiste, Startseite, Termine, Kalender, Kontakt, Fuß, Moschee-Anzeige.

### 4 · Registerzeile: die Liste ist das Bild — Wirkung 5, Aufwand klein (Termine gebaut)

**Prinzip:** Vollbreite Zeilen mit großem Titel und kräftiger Linie ersetzen Karten. Ein kleines Bild sitzt in der Zeile. Knappheit macht das eine Bild wertvoll.
**Umdeutung:** `TerminZeile` wird zur gemeinsamen Form: Zeit oder Nummer, Titel, Fliese, Pfeil. Linie 2 px in `tinte` statt 15 % Deckkraft. Zustand als zweiter Ton in gleicher Größe („Frauenkreis / jeden Dienstag, 14:00“ in `tinte-3`) statt Schildchen. Hover und Fokus: Zeile füllt sich mit der Tönung der Organisation.
**CSS-Weg:** `ol { display: grid; grid-template-columns: auto minmax(0,1fr) auto } li { grid-column: 1/-1; display: grid; grid-template-columns: subgrid }`, Titel `clamp(1.75rem, 1.2rem + 2.2vw, 3.5rem)/1.12`. **Telefon:** Zeit über dem Titel, Fliese 4,5rem rechts; drei Spalten passen bei 390 px nicht (geprüft). Ganze Zeile klickbar über `after:absolute after:inset-0`.
**Seiten:** Veranstaltungen, Nachrichten ab dem fünften Beitrag, Dachverband, Wissensthemen, Hadith-Bücher, Vorstand, Unterlagen, Suche.

### 5 · Himmel aus Fliesen — Wirkung 5, Aufwand klein (gebaut, zwei Fehler, ein Moment)

**Prinzip:** Eine Wand hat keinen stufenlosen Verlauf. Jede Fliese ist eine Farbe, erst die Wand wirkt als Übergang. Das ist das Kennzeichen der Website.
**Beheben:**
- Der Text der Startbühne reicht bis rund 86 % der Höhe, gerechnet ist die Textzone nur bis 78 %. In Maghrib steht „morgen · verbleibt …“ und „Über uns“ dadurch an Reihe 8: dort nur 2,8:1. Unten mindestens 1,3 Reihen freihalten (`md:pb-36` bei 900 px Höhe).
- Die Sonne läuft in Aufgang und Imsak in die Textspalte. `--buehne-x: calc(60% + var(--sonne-x, 40%) * 0.36)` hält sie zwischen 62 und 94 %.

**Der Augenblick:** Beginnt eine Gebetszeit, während die Seite offen ist, deckt der neue Himmel den alten einmal von unten auf (1200 ms, 3 px Goldkante) und eine Zeile meldet 60 s lang „Jetzt: Maghrib · 16:33“ (`role="status"`, kein Ton, nichts verdeckt). Aufdecken statt überblenden, weil zwischen hellen und dunklen Zeiten jeder Mischton unlesbar ist (nur 2,8 bis 3,2:1).
**CSS-Weg:** `document.startViewTransition(() => { wurzel.dataset.licht = neu })`, Name `buehne`, `::view-transition-old(buehne) { animation: none }`, `::view-transition-new(buehne) { animation: aufdecken 1200ms var(--ease-standard) }` mit `from { clip-path: inset(100% 0 0 0) }`. Nur beim echten Wechsel, nie beim Laden; reduziert sofort.
**Seiten:** Startseite, Seitenköpfe, Fuß, Moschee-Anzeige, 404, Offline.

### 6 · Satz-Navigation „Ich möchte …“ — Wirkung 5, Aufwand klein

**Prinzip:** Man liest sein eigenes Anliegen statt der Gliederung der Einrichtung.
**Umdeutung:** „Ich möchte [heute beten] [mein Kind anmelden] [den Koran lesen] [spenden] [mitmachen]. Ich komme [zum ersten Mal] [mit Kindern] [mit einer Schulklasse].“ Türkisch mit eigenem Satzbau („… istiyorum“), nicht aus deutschen Bausteinen. Auf der Startseite bleibt die Fliesenwand (Muster 10); der Satz steht dort, wo Menschen nicht weiterwissen.
**CSS-Weg:** `clamp(1.375rem, 1rem + 1.6vw, 2.25rem)`, Zeilenhöhe 1,9, Links als `inline-flex` mit 1-px-Rahmen und mindestens 48 px Klickhöhe, Hover füllt von unten (`background-size: 100% 0 → 100% 100%`). Je Satz eine `ul` mit dem Satzanfang als Beschriftung.
**Seiten:** Kontakt, 404, leere Suche, Lernen, Telefonmenü.

### 7 · Der Bestand als Kopfbild — Wirkung 5, Aufwand klein

**Prinzip:** Eine Tabelle wird zur Heldengrafik, wenn jede Form eine Tatsache trägt.
**Umdeutung:**
- **Koran:** 114 Pfeiler, Höhe = Wurzel der Verszahl × 10,5, Farbe nach Offenbarungsort mit Legende in Worten, 30 Kerben für die Cüz. 7,2 kB roh, 1,1 kB gzip. Auf der Surenseite 32 px hoch, der eigene Pfeiler in Koralle.
- **Ramadan:** Rhombenrosette mit 30 Feldern in drei Ringen (0,7 kB gzip): vergangen gefüllt, heute Gold mit dunkler Zahl. Nur Anzeige, keine Links.
- **Vorstand:** ein Ring seit 1978 mit einem Strich je Jahr; alle Amtszeiten zusammen ergeben genau einen Kreis. Einmal groß am Seitenanfang, Teiler aus dem laufenden Jahr rechnen.

**CSS-Weg:** Server-SVG (`rhomben.mjs`, Metadaten aus `leseMetadaten()`), Einzug je Pfeiler `scale: 1 0`, 400 ms, 4 ms Versatz. Grafik `aria-hidden`, Angaben als Text oder Liste daneben.
**Seiten:** Koran, Surenseiten, Ramadan, Vorstand.

### 8 · Leitsatz mit fließender Tinte — Wirkung 4–5, Aufwand klein

**Prinzip:** Ein Satz zwischen Titel- und Textgröße mit viel Leere darum ersetzt das Bild. Er färbt sich in Leserichtung, wie eine Feder schreibt.
**Umdeutung:** Genau ein Leitsatz je Seite in Source Serif, zwei bis fünf Zeilen, darunter der übrige Text ab `lg` in zwei Spalten zu 52ch. Auf „Über uns“ ersetzt er Absatz und leeren Bildkasten. Startfarbe `tinte-3` (5,7:1), der Satz ist also immer lesbar. Nicht für Koranverse.
**CSS-Weg (geprüft, reduziert steht er fertig da):**
```css
@property --tinte { syntax: '<percentage>'; inherits: true; initial-value: 100%; }
.leitsatz { font: 600 clamp(1.5rem, 1.1rem + 1.7vw, 2.75rem)/1.35 var(--font-feder); max-inline-size: 26em; text-wrap: pretty; }
.leitsatz span { background: linear-gradient(var(--color-gruen-950) 0 0) no-repeat 0 0 / var(--tinte) 100%, var(--color-tinte-3);
  background-clip: text; color: transparent; }
/* geschützt: */ .leitsatz { animation: tinte 1ms linear both; animation-timeline: view(); animation-range: entry 60% cover 45%; }
@keyframes tinte { from { --tinte: 0%; } }
@media (forced-colors: active), print { .leitsatz span { background: none; color: CanvasText; } }
```
**Seiten:** Über uns, IGMG, Spenden, Nachricht, Wissensthema, Hadsch und Umra.

### 9 · Eine Drehung, zwei Geschwindigkeiten — Wirkung 4, Aufwand klein

**Prinzip:** Farbe antwortet sofort, Form langsamer und läuft lange aus. Eine Hauskurve statt zehn.
**Umdeutung:** Farbe 150 ms, Form 480 ms (`--dauer-geste` neu) mit `--ease-eintritt`, Rückweg 60 %. Ein Achtstern sieht nach 45° wieder gleich aus: Auf Hover drehen nur die Sterne, 640 ms, auch ein Abbruch steht nie schief. Dialoge und Aufklapper schließen so gestaltet, wie sie öffnen. Die Fliese wandert von der Zeile in die Detailseite, weil gleiche Kennung gleiches Bild ergibt.
**CSS-Weg:** `dialog[open]` mit `@starting-style` und `transition: opacity, translate, display allow-discrete, overlay allow-discrete` (320 ms auf, 150 ms zu); `details::details-content` in `@supports (interpolate-size: allow-keywords)`; `::view-transition-old/new(.fliese) { block-size: 100%; object-fit: cover; animation: none }`, Gruppe 400 ms. Kür für die sechs Platten der Startseite: neue Seite öffnet sich als Achtstern (`clip-path`, 640 ms).
**Seiten:** alle; Verwaltung nur 150 und 320 ms.

### 10 · Fliesenwand und Sternwand — Wirkung 5, Aufwand klein bis mittel (Wand gebaut)

**Prinzip:** Gleiche Bauform, verschiedene Farbpaare, wachsende Teilung: Das Raster trägt die Rangfolge. In Kubadabad greifen Sterne und Kreuze lückenlos ineinander.
**Entscheidung:** Die Fliesenwand (verschieden große Platten) trägt **Wege**, die Sternwand trägt **Zählbares** (30 Cüz, Hatim, 28 Buchstaben). Benannte Themen bleiben Registerzeilen: Ihre Namen sind in drei Sprachen lang, tragen die Marke „Entwurf“, und Gottes- oder Prophetenname gehören nicht als Motiv auf eine Kachel.
**Nachbessern:** Am Telefon stehen sechs Platten untereinander (rund 1650 px). Koran voll, zwei nebeneinander, die übrigen drei als Zeilen.
**CSS-Weg Sternwand (geprüft, Stern 72 px bei 390 px Breite):**
```css
.sternwand { display: grid; grid-template-columns: repeat(5, 1fr); align-items: start; background: var(--color-tuerkis); }
@media (width >= 48rem) { .sternwand { grid-template-columns: repeat(10, 1fr); } }
.sternwand a { aspect-ratio: 1; display: grid; place-items: center; background: var(--color-papier);
  clip-path: polygon(50% 0, 64.64% 14.64%, 85.36% 14.64%, 85.36% 35.36%, 100% 50%, 85.36% 64.64%, 85.36% 85.36%, 64.64% 85.36%,
    50% 100%, 35.36% 85.36%, 14.64% 85.36%, 14.64% 64.64%, 0 50%, 14.64% 35.36%, 14.64% 14.64%, 35.36% 14.64%); }
```
`clip-path` schneidet den Fokusring ab: Fokus als Farbumkehr mit innerem Ring, bei `forced-colors` Beschneidung aufheben. Vergeben oder gelesen: Gold plus Häkchen. Die Kreuze bleiben immer Grundfarbe, nie eigenes Motiv.
**Seiten:** Startseite, Organisationen (Wand); Koran, Hatim, Elifbe (Sterne).

### 11 · Serlevha: der Seitenkopf als Doppelseite — Wirkung 5, Aufwand mittel (Grundform gebaut)

**Prinzip:** Die erste Doppelseite sagt, welches Buch man aufschlägt.
**Umdeutung:** Drei Höhen je Seitentyp. **Bühne** (nur Start), **Doppelseite** (Bereichs- und Themenseiten, `min-block-size: 52svh`): links Titel unten bündig, rechts die Fliese der Adresse oder das Kopfbild aus Muster 7, dazwischen ein 1-px-Falz mit Auslauf. **Zeile** (Formulare, Rechtstexte, Suche, rund 160 px, ohne Himmel). Auf Islam- und Bildungsseiten steht der arabische Name in Kufi rechts auf derselben Grundlinie, `.93em` des Lateins, `lang="ar" dir="rtl"`, `letter-spacing: 0`. Darunter die Nachbarseiten des Bereichs als Reiter.
**CSS-Weg:** `grid-template-columns: 1fr 1fr` ab `lg`, `align-content: end`; Reiter `overflow-x: auto; scroll-snap-type: x proximity`, `aria-current="page"`. Am Telefon Fliesenstreifen 40vw über dem Titel.
**Seiten:** alle Bereichsseiten.

### 12 · Wie eine Seite endet — Wirkung 5, Aufwand mittel (Schlussbild gebaut)

**Prinzip:** In osmanischen Handschriften trägt das Blattende das erste Wort der nächsten Seite (Reddâde), der Schlussvermerk nennt Ort und Datum (Ketebe).
**Umdeutung:** (a) `NaechsteSeite` vor dem Fuß, `min-block-size: 44svh`, ganz ein Link: „Weiter mit“, erstes Wort in `display-1`, Fliese der Zielseite als angeschnittener Streifen. Reihenfolge fest in `navigation.ts`. (b) Schlussbild wie gebaut. (c) Kolophon als letzte Zeilen, zentriert, nach unten schmaler (44, 30, 16ch): Wetzlar, Datum, Hidschri-Datum, Maghrib, IGMG Wetzlar.
**CSS-Weg:** Streifen `translate: 40% 0 → 0` mit `view()`, `entry 0% cover 45%`; `data-morph` an Titel und Fliese führt in den nächsten Kopf. Soll das Schlussbild hinter dem Inhalt liegen, haftet nur das Bild ohne Links (`position: sticky; bottom: 0`), nie der ganze Fuß. Rechtslinks oberhalb von Reihe 8 halten.
**Seiten:** alle Inhaltsseiten; Koran (nächste Sure), Hadith, Wissen, Elifbe.

### 13 · Tagesbahnen — Wirkung 5, Aufwand mittel

**Prinzip:** Der Tag als sechs Farbflächen, die Breite ist die echte Dauer. Im Dezember ist Isha riesig, im Juni schmal: Die Jahreszeit wird sichtbar ohne ein Wort.
**Umdeutung:** Kopfbild der Gebetszeiten statt der grünen Karte, der Titel läuft über alle Bahnen. Als 14-px-Band (im Kopf 6 px, 3 px Weiß zwischen den Feldern) dieselbe Zeichnung klein für Kalender und Fuß. Ersetzt die Idee einer festgehaltenen Scrollbühne: gleiche Aussage, sofort lesbar.
**CSS-Weg (geprüft):** Der Server schreibt `style="--spalten: minmax(6.75rem,115fr) minmax(6.75rem,252fr) …"`. Schmal `grid-template-rows: var(--spalten)`, Höhe 46rem, Name links, Zeit rechts; ab `@container (width >= 56rem)` als Spalten, Höhe 30rem, Name 18 px, Zeit 28 px. Am Telefon steht der Titel **über** den Bahnen, sonst liegt er auf „Imsak“. Bahnfarben mit weißer Schrift: Imsak `#234277`, Aufgang `#17607a`, Dhuhr `#0a6b63`, Asr `#8a4d08`, Maghrib `#6d2348`, Isha `#06141f` (alle ab 6,4:1). Auftritt je Bahn `clip-path: inset(100% 0 0 0)`, 640 ms, 80 ms Versatz.
**Seiten:** Gebetszeiten, Ramadan, Moschee-Anzeige; Band in Kalender und Fuß.

### 14 · Zeit und Wege haften — Wirkung 5, Aufwand mittel

**Prinzip:** Sichtbare Navigation schlägt versteckte. Die wichtigste Auskunft liegt auf der Schwelle zwischen Bild und Inhalt und geht nie verloren.
**Umdeutung:** (a) Ab 1240 px zwei Kopfreihen, nur die zweite (56 px: Bereiche, nächstes Gebet, Suche) bleibt stehen. (b) Die Gebetsleiste klebt auf der Startseite am unteren Rand, bis die Bühne vorbei ist. (c) Darunter eine Daumenleiste mit fünf Fächern: **Asr 14:14**, Termine, Koran, Lernen, Menü. Das erste Fach zeigt die Zeit statt eines Wortes.
**CSS-Weg:** (a) `position: sticky; top: calc(var(--reihe-1) * -1)`; (b) `position: sticky; bottom: 0` im normalen Fluss; (c) `position: fixed`, Höhe `calc(72px + env(safe-area-inset-bottom))`, Zeichen 24 px, Wort 16 px, aktives Fach mit gefülltem Stern und `aria-current`. Pflicht: `scroll-padding` oben und unten, eigener `view-transition-name`, eine Variable `--unten-belegt` für Assistent, „Nach oben“ und Leiste.
**Seiten:** alle öffentlichen; die Lern-App behält ihre Reiter.

### 15 · Türflügel-Menü — Wirkung 5, Aufwand mittel

**Prinzip:** Das Menü ist ein Raum mit zwei Schriftgraden, keine Liste mit Kästen.
**Umdeutung:** Oben Suchfeld und Schließen. Mitte: Gebetszeiten, Termine, Koran, Lernen in `clamp(1.875rem, 8vw, 2.5rem)`, darunter die vier Bereiche in 20 px als `<details name="menue">`. Unten nächstes Gebet, Anfahrt, DE/TR/EN als 56-px-Felder. Beim Öffnen gleiten zwei Kündekâri-Flügel auseinander, der Inhalt steht dahinter schon fertig.
**CSS-Weg:** `dialog::before/::after` je 50 % breit mit `Gitter` auf Tiefgrün, `translate: ∓100% 0` in 420 ms, `pointer-events: none`; Gruppen `animation-delay: calc(180ms + var(--i) * 20ms)`. Flügel gleiten, drehen nicht. Reduziert `display: none`. Fokusfalle und Escape bleiben wie heute.
**Seiten:** alle öffentlichen unter 1240 px, Lern-App-Rahmen.

### 16 · Levha und Randrosen — Wirkung 4, Aufwand mittel

**Prinzip:** Die Schrifttafel gibt einem Text ohne Bild den Rang eines Bildes: Hauptfeld, Zwickel, Gürtel, Fuß. Im Mushaf ist Schmuck Wegweiser am Rand, nie im Text.
**Umdeutung:** `Tafel` für Hadith, Vers mit Übersetzung, Zitat, Freitagspredigt: Rahmen türkis mit Goldgitter 1,2 px, Feld papier, Gürtel tiefgrün mit Quelle und Nummer. Im Koran-Leser eine Randspalte mit drei Rosettenformen für Cüz, Hizip und Secde, immer mit Wort, zugleich Sprungmarken. Lange Texte bekommen denselben Rand mit neutralen Kapitelsternen.
**CSS-Weg:** Feld `border-radius: clamp(3rem, 16cqi, 8rem); border: 3px solid var(--color-gold)`, dadurch entstehen die Zwickel von selbst. Leser `grid-template-columns: minmax(3.5rem, 6rem) minmax(0, 46rem)`, aktiver Stern über `view-timeline` und `timeline-scope`.
**Seiten:** Hadith, „Des Tages“, Koran, Islamisches Wissen.

### 17 · Der Weg der Gemeinde — Wirkung 4, Aufwand mittel

**Prinzip:** Ein Maßstab, eine Linie, das Jahr bleibt stehen, während man liest.
**Umdeutung:** Einstieg mit drei Klammern übereinander: heute (sechs Zeiten), dieses Jahr (1448), seit 1978. Dann die sieben Stationen ohne Kästen: Jahr groß links und haftend, Text rechts, Fliese am Rand. Die Linie ist genau so weit wie die Leseposition. Stationen ohne Jahr behalten ihre Bezeichnung.
**CSS-Weg:** `ol { view-timeline: --weg block }`, Linie `scale: 1 0 → 1 1`, `transform-origin: top`, `animation-range: entry 100% exit 0%`; Jahr `position: sticky; top: 7rem` ab `md`. Die `data-sicht`-Regeln bleiben als Rückfall in `@supports not (animation-timeline: view())`.
**Seiten:** Über uns, Projekte (Meilensteine), Korankurse (Lernweg).

### 18 · Rolle und Teppich — Wirkung 5, Aufwand groß

**Prinzip:** Osmanische Kalenderrollen schmücken nur Rahmen und Monatsschild, die Zahlen bleiben nüchtern.
**Umdeutung:** Monatstabelle und İmsakiye als echte `table`: Goldrahmen 6 px, haftendes Monatsschild in Bolus, jede fünfte Zeile mit Goldlinie, unter jeder Zeile ein 5-px-Lichtband der Tagesabschnitte. Dieselbe Technik waagerecht als Wochenteppich: sieben Tage auf der Achse 5–24 Uhr, gefärbt nach den Gebetszeiten, Termine liegen darin („Frauenkreis liegt um Asr“).
**CSS-Weg:** `linear-gradient(to right, …)` mit harten Stopps aus `--i --g --o --a --m --y` je `tr`; Schild `#8f2a18` mit `#ffe7ad` (6,9:1), `position: sticky`. Termine als Links mit `left`/`width` in Prozent, mindestens 24 px breit, Titel erst ab 80 px Feldbreite, am Telefon als Liste darunter. `@media print` auf A4.
**Seiten:** Gebetszeiten (Monat), Ramadan, Kalender, Veranstaltungen.

### Vorgemerkt, nicht in den 18

| Idee | Wann |
|---|---|
| Vorschaubild für WhatsApp: Fliese oben 45 %, Etikett unten 55 % (`og-bild.tsx`) | Welle 5, lohnt sich sofort danach |
| Mahya-Lichtschrift für Ramadan und Kandil (nur Seile, keine Minarette) | erledigt: Grußkarte, Lichterband, Festband |
| Jahr als ein Bild (365 Tage, Regler) aus der eigenen Zeitentabelle | erledigt: Jahresbild auf /gebetszeiten |
| „Wie das Muster entsteht“ (fünf Schritte) | erledigt: Abschnitt `Entstehung` in der Fliesenwerkstatt |
| Terminsiegel (24-Stunden-Ring mit Datum) auf der Termin-Detailseite | verworfen: Der Detailkopf zeigt das Datum schon groß |
| Suche als Befehlsfeld, Plan aus acht Richtungen | später; Plan erst mit bestätigter Anschrift |
| Tönung für Handyfotos in Listen (höchstens 60 % bei Menschen) | wenn die ersten Fotos kommen |

## 3. Komposition je Seitentyp

**Startseite.** Bühne (laut) mit haftender Gebetsleiste, dann Fliesenwand, dann „Unsere neue Moschee“ mit viel Leere und einem Objekt. Danach Termine als Registerzeilen, ein randloser Nachrichten-Aufmacher mit drei kleinen, der Dachverband als leise Textliste. Die Assistentenkarte gehört aus der Bühne heraus. Laut sind nur Bühne und Moschee-Titel.

**Gebetszeiten.** Tagesbahnen als Kopfbild mit nächstem Gebet und Restzeit, darunter die Reiter. „Heute“ zeigt die sechs Zeiten mit Gewicht nach Nähe und den vorhandenen Tagesbogen, „Monatlich“ die Rolle. „Berechnet (vorläufig)“ steht neben der Zeit, die Fragen am Ende als ruhige Aufklapper.

**Listen (Veranstaltungen, Nachrichten, Suche).** Doppelseite als Kopf, dann ein großes erstes Element, höchstens drei Kacheln, danach nur Registerzeilen mit haftender Jahreszahl oder Woche. Veranstaltungen bekommen oben den Wochenteppich. Kein Raster aus elf gleichen Karten.

**Detail (Nachricht, Termin, Projekt).** Die Fliese wandert aus der Liste in den Kopf und steht dort randlos in 7 von 12 Spalten, der Titel überlappt sie auf einem Papierfeld. Der erste Absatz wird Leitsatz, der Rest steht einspaltig in 52ch. Am Ende „Weiter mit“ statt „Ähnliche Artikel“ als Kartenreihe.

**Über uns, Vorstand, IGMG.** Leitsatz mit fließender Tinte, dann der Weg der Gemeinde mit Zeitklammern, dann vier Werte als leise Zeilen. Vorstand: Ring der Amtszeiten einmal groß, darunter Register (Jahr, Balken der Dauer, ein Satz); heutige Ämter als Zeilen ohne Kopf-Symbole.

**Koran, Hadith, Hatim.** Suren-Skyline als Kopfbild, Sternwand für die 30 Cüz, Suren als zweispaltige Zeilen statt 114 Kästen. Der Leser bleibt auf heller Glasur ohne Muster hinter der Schrift, Randrosen links. Hadithe stehen in der Levha mit Quelle im Gürtel.

**Islamisches Wissen, Hadsch und Umra.** Themen als Registerzeilen mit gut sichtbarer Marke „Entwurf“. Lange Seiten bekommen ab `lg` eine haftende Kapitelleiste (15rem, Zeilen mindestens 36 px, `aria-current`), am Telefon „Auf dieser Seite“ zum Aufklappen. Leitsatz am Anfang, Levha für Zitate, „Weiter mit“ am Ende.

**Formulare (Voranmeldung, Mitglied, Kontakt, Spenden).** Kopf nur als Zeile, kein Himmel, kein Muster neben Feldern. Schritte als Reihe von Achtsternen (leer, laufend, Häkchen) mit Text, eine Spalte, Felder mindestens 48 px, Fehler in Fehlerrot mit Zeichen und Wort. Kontakt beginnt mit der Satz-Navigation und dem Zahlenpaar aus nächstem Gebet und Weg.

**Verwaltung, Mein Bereich.** Dieselben Tokens und Kufam-Titel, sonst Ruhe: weiße Flächen auf `sand`, Tabellen mit Atkinson-Ziffern, Bewegung nur 150 und 320 ms. Das Tageslicht erscheint höchstens als 6-px-Zeitband im Kopf, Fliesen nur als kleines Zeichen der Rubrik.

**Fuß.** Kante, Himmel der laufenden Zeit, drei Spalten (Kontakt, Öffnungszeiten, Wege) statt sechs gleich lauter Blöcke; Netzwerk und Moschee-Angebot werden eine Zeile. Darunter Rechtslinks, Kolophon und der Name am Horizont. Text nur oberhalb von Reihe 8.

**Menü.** Breit: ein Klappfeld unter Kopfreihe 2 mit Bereichsfliese, Zielen in zwei Spalten und einer lebenden Karte (nächstes Gebet oder nächster Termin), nur per Klick. Schmal: Daumenleiste plus Türflügel-Menü.

## 4. Farbe und Schrift

### Farbe

Die gesetzten Tokens tragen; Kontraste hier neu gerechnet.

| Token | Wert | auf Papier `#f7fbfb` | Rolle |
|---|---|---|---|
| `papier` / `sand` / `weiss` | `#f7fbfb` / `#ecf6f5` / `#ffffff` | – | Glasurweiß statt Creme |
| `tinte` / `-2` / `-3` | `#10231c` / `#3d5048` / `#55685f` | 15,8 / 8,3 / 5,7 | Text, leiser Text, kleinste Angabe |
| `gruen-700` / `-800` / `-950` | `#047857` / `#065f46` / `#0e3929` | 5,3 / 7,4 / 12,3 | nur Handeln: Knopf, Link, Fokus |
| `kobalt` | `#19479a` | 8,4 | Religiöses, Titelglasur |
| `tuerkis` / `-hell` | `#08707f` / `#5fcbd6` | 5,5 / 1,8 | Bildung; hell nur Fläche |
| `koralle` | `#b23a1c` | 5,7 | Soziales, Termine |
| `gold` / `gold-tief` | `#d7ae58` / `#664b11` | 2,0 / 7,8 | Gold nur Fläche und Linie; Text in `gold-tief` |

- Auf Tiefgrün trägt Gold 6,2:1, auf Kobalt nur 4,2:1 (dort nur große Schrift). Dunkle Tinte auf Gold 7,9, auf hellem Türkis 8,6, Weiß auf Koralle 6,0.
- **Nie als einziges Merkmal nebeneinander:** Türkis und Grün 700 (1,05:1), Koralle und Grün 700 (1,09:1), Koralle und Fehlerrot (1,10:1). In Formularen keine Koralle.
- **Grün ist knapp:** höchstens eine grün gefüllte Fläche je Bildschirm außer dem Fuß. Rubriken nehmen ihre eigene Farbe.
- Ein großes sattes Feld je Bildschirmhöhe, danach Ruhe auf Papier oder `licht-hauch`.

**Licht der Tageszeit** (gebaut, `data-licht`):

| Zeit | Himmel von oben nach unten | Text / leise | Knopf | Hauch |
|---|---|---|---|---|
| Imsak | `#07122c` `#002846` `#014553` `#358189` `#e5d6b6` | `#f1f7f8` / `#bdd5db` | `#e5d6b6` | `#ebf7fa` |
| Aufgang | `#8ec5ec` `#c1e4f7` `#ebf6f7` `#fee7d1` `#fca171` | `#10233f` / `#2a3b56` | `#10233f` | `#ecf7fd` |
| Dhuhr | `#85dae7` `#c3eef1` `#f6fbfb` | `#0b2b22` / `#26443d` | `#0b2b22` | `#eaf9fa` |
| Asr | `#7fcac7` `#b3e5c9` `#e7e6a0` `#edbc51` | `#15291b` / `#2f3d22` | `#15291b` | `#f1f9ea` |
| Maghrib | `#071a4b` `#1b2c6a` `#522a5c` `#87251a` `#d45d23` `#f4c358` | `#fff5ec` / `#f3d3c4` | `#f4c358` | `#f6f3fc` |
| Isha | `#080e21` `#011e30` `#012d2d` `#0e3929` | `#eef6f1` / `#b7d2c6` | `#d7ae58` | `#eaf6f1` |

Text nur in 0–78 % der Höhe. Die Bühne darf dunkel werden, Lesetext (Koran, Hadith, Nachrichten, Formulare) bleibt zu jeder Zeit auf heller Glasur. Bahnfarben (Muster 13) und Lichtfarben aus einer gemeinsamen Tabelle ableiten.

### Schrift

| Stimme | Schrift | Einsatz |
|---|---|---|
| Stein | Kufam 400–900, V berichtigt (gebaut, 30 kB; Arabisch 24 kB nur bei Bedarf) | Titel, Zeiten, Tageszahlen, Wortmarke, arabische Namen in Titeln |
| Feder | Source Serif 600 (lädt nur, wo gebraucht) | ein Leitsatz je Seite, Zitat, Hadith, Übersetzung |
| Auskunft | Atkinson 400/700 | alles andere, ab 18 px, kleinste Angabe 16 px |
| Naschi | Amiri, Amiri Quran | arabischer Fließtext, Koran |

- Größen: Bühne 52→148 px, `display-1` 40→80, `display-2` 32→52, Ziffer 56→104, Leitsatz 24→44, Text 18–20. Für Abschnittstitel keine 30 oder 36 px mehr.
- **Zeilenhöhe:** Kufam braucht wegen İ, Ü, ş, ğ und g mehr Luft. `display-1` von 1,08 auf 1,12, `display-2` auf 1,15. Die 0,92 der Bühne nur für „IGMG Wetzlar“, die 0,9 der Ziffern nur für Ziffern.
- **Trennung am Telefon:** heute „Mo-schee“, „Gemeinschaftskü-che“. In Titeln `hyphenate-limit-chars: 14 6 6` setzen; Safari kennt das meines Wissens nicht, dort weiche Trennzeichen in langen Wörtern.
- Arabisch: `letter-spacing: 0`, Zeilenhöhe mindestens 1,3, immer `lang` und `dir`.

## 5. Was wir bewusst lassen

- **Keine Nachbauten.** Vierpass des Nordiska museet, Spitzenkamm von Son Daven, Klammern von Telha Clarke, Gelb von Low-tech: nur das Prinzip, nie die Form. Kein fremder Code, keine fremden Bilder.
- **Kein Eingriff ins Scrollen:** kein Glätten, kein Einrasten, kein automatischer Seitenwechsel, keine waagerechten Strecken, keine Scrollbühnen über mehrere Bildschirme. Dafür entfallen Tagesbühne, Cüz-Regal und das sich öffnende Sternfenster.
- **Keine Ladevorhänge, Karussells, Laufbänder, Töne, Autoplay-Videos.** Nichts Lesbares startet mit `opacity: 0`.
- **Kein WebGL, keine Animationsbibliothek, kein Polyfill.** Älteres Telefon heißt fertiges Standbild.
- **Kein Koranvers, kein Gottesname, keine Basmala als Schmuck,** auch nicht unscharf, angeschnitten oder als Scheinschrift. Kein Muster hinter Korantext. Keine Deutung von Zahlen.
- **Keine Kuppel, kein Halbmond, keine Minarette, keine erzeugten Moscheebilder** (ADR 0050 Nr. 8). Offen und mit dem Nutzer zu klären: Der Kielbogen in „Unsere neue Moschee“ ist gebaut, aber weder erlaubt noch verboten; ein Mondphasen-Band im Kalender bleibt bis dahin weg.
- **Kein Sechsstern als Blickpunkt,** kein Kreuz als eigenes Motiv.
- **Nichts Erfundenes:** keine Gemeinschaftsgebetszeiten, kein großes „Jetzt geöffnet“, solange die Öffnungszeiten ungeklärt sind (M-019), kein Lageplan vor bestätigter Anschrift (M-010, M-131).
- **Kein Musterbuch:** je Seite eine große Geste, höchstens zwei kleine. Reliefs, Mukarnas-Gesims, Nachhall der Ziffern und Kaschida-Band liegen als Proben bereit, kommen aber nicht in die erste Fassung.
- **Kein allgemeiner Dunkelmodus,** keine Schrift unter 16 px, keine blassen inaktiven Wörter.

Vor dem Livegang von Menschen zu prüfen: arabische Wörter im Schriftbild (Muttersprache), Bogenform und Türmuster, Aussagen zu Serlevha, Reddâde und Mushaf-Rosen, falls sie als Text erscheinen. Nach dem Umbau einmal die Selbstvorstellung (`/praesentation`) durchlaufen lassen, sie fährt Abschnitte an.

## 6. Quellen

Für diesen Katalog habe ich keine fremde Seite geladen, sondern die acht Rechercheberichte, ihre Proben und den Arbeitsstand ausgewertet. „Selbst gesehen“ heißt: in der jeweiligen Recherche im Browser geöffnet und betrachtet. Auszeichnungen stammen durchweg aus Suchergebnissen und sind nicht einzeln geprüft. awwwards.com wurde nicht im Browser geöffnet; nur eine Liste der Seiten des Monats kam über das Lesewerkzeug.

**Selbst gesehen (Recherche):**
- *Aufbau, Listen:* stedelijk.nl, nordiskamuseet.se, floema.com, lamalama.com, telhaclarke.com.au, shopify.com/editions/winter2026, basement.studio, studio-size.com, landonorris.com, sondaven.com, ljubljanafestival.si, press.stripe.com, rijksmuseum.nl, whitney.org, jameelartscentre.org, sharjahart.org, oxide.computer/blog, schauspielhaus.ch, asteriskmag.com, linear.app/changelog, volksbuehne.berlin
- *Schrift:* almujadilah.qa, gt-standard.com, ateliertriay.github.io/bricolage, eps51.com, typographyprinciples.obys.agency, 29lt.com, designdoha.org.qa, arabicdesignarchive.com, rosettatype.com, gt-alpina.com; Kufam: github.com/originaltype/kufam
- *Navigation:* louvre.fr, elbphilharmonie.de, whitecube.com, humboldtforum.org, koto.com, vangoghmuseum.nl, rauno.me, locomotive.ca, cuberto.com, experiencealula.com, apple.com
- *Kultur, Zeit:* mia.org.qa, mplus.org.hk, davidmus.dk, longnow.org, thepillarsapp.com, namazvakitleri.diyanet.gov.tr, cambridgecentralmosque.org, koelner-dom.de, agakhanmuseum.org, abrahamicfamilyhouse.ae, szgmc.gov.ae, imarabe.org, islamic-art.smb.museum, tilemaker.qfi.org; Kalenderrollen: openn.library.upenn.edu (msroll1906, lewis_o_088)
- *Farbe:* accudio.com, localghost.dev, mo.lt, estheet.com; İznik-Objekte des Metropolitan Museum 445276, 447013, 447014, 447015, 447017, 451839, 453024, 456964, 934485 (Farbwerte aus Fotos genähert)
- *Bewegung, Daten:* getty.edu/tracingart, gehry.getty.edu, grids.obys.agency, thelinestudio.com, davidwhyte.com, alireza.com, noho.ink, mont-fort.com, everytimezone.com, showyourstripes.info, ciechanow.ski, typotheque.com, solar.lowtechmagazine.com, nypl.org (Generative eBook Covers), patterninislamicart.com

**Nur nachgelesen (Fallstudie, Aufsatz):**
- Craig S. Kaplan, „Islamic Star Patterns from Polygons in Contact“, 2005 (Kontaktwinkel, Bänder, Verläufe)
- Mustafa Bulut zu osmanischen Türflügeln (72°-Rechteck); Özyalvaç 2025 zu den Bögen der Selimiye; Hietbrink, Bridges 2025, zu Mukarnas. Text ausgezogen, nicht vollständig gelesen
- Codrops: Exat-Microsite, SVG Mask Transitions, Horeca, 1820 Productions, TrueKind, Design Embraced
- developer.chrome.com (View Transitions, Google KI-Modus), dev.to (Tag-Nacht-Verlauf), nngroup.com (Einblendungen, Navigation am Telefon)
- Pentagram zum MIT Media Lab, Faber Finds, OECD Better Life Index, Visit Nordkyn, Cogapp zu Qatar Museums

**Nur aus Suchergebnissen:**
- Kubadabad-Fliesen, Hilye-Aufbau, Mushaf-Rosen, Mahya, Takvim-Blatt, Institut du monde arabe und Louvre Abu Dhabi (Architektur), Rüstem-Paşa-Moschee, Mondkalender
- TDV İslâm Ansiklopedisi zu Serlevha, Reddâde und Ferağ-Vermerk (Direktabruf abgelehnt, nur Auszüge)
- Browserstand: Scroll-Animationen in Chrome 115, Safari 26, Firefox 159 (letzteres nicht aus erster Quelle bestätigt)

**Abgelehnt oder nicht erreichbar, nicht umgangen:** Louvre Abu Dhabi, Islamic Arts Biennale, Zayed National Museum, MoMA, Met-Startseite, Moco, Aesop, Notre-Dame, Muziekgebouw und weitere.

**Eigene Prüfung für diesen Katalog:** Kontraste der Tokens und des Horizonts gerechnet; Ziffernbreiten und Zeichenvorrat der erzeugten Kufam-Datei gemessen; Tagesbahnen, Sternwand, Registerzeile, Leitsatz und Uhrzeit auf Maß in Chromium 158 bei 1280 und 390 px gebaut und angesehen (`redesign/katalog-probe/`). Safari, Firefox und echte Telefone sind ungeprüft. Alle übrigen CSS-Wege stammen aus den Proben der Recherche (`redesign/ref/`, `redesign/geometrie/`) oder sind Vorschläge. Die Ordner sind flüchtig: Was gebraucht wird, vor Sitzungsende ins Repository übernehmen, vor allem `geometrie/`.
