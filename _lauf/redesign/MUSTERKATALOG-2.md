# Musterkatalog 2: fünfzehn weitere Muster (Nr. 19–33)

Stand 23.12.2026. Ergänzt `MUSTERKATALOG.md` (Nr. 1–18) und wiederholt nichts aus ADR 0055 oder Welle 6. Die Nummern folgen der Rangliste: 19 zuerst.

**Schutzregeln** wie in Teil 1: Rollsteuerung nur hinter `@supports ((animation-timeline: view()) and (animation-range: entry))` und `prefers-reduced-motion: no-preference`, Endzustand in der Grundregel, `overflow: clip`. Wo unten „Rückfall: Endzustand“ steht, ist genau das gemeint.
**Probe** heißt: von mir als lose HTML-Seite gebaut und in Chromium 158 angesehen, nicht in der Website, nicht in Firefox oder Safari. Ohne diesen Vermerk ist es ein Vorschlag auf dem Papier.

## 1. Was die Browser können

Quelle: `@mdn/browser-compat-data` 8.1.14 vom 17.12.2026; aktuell sind Chrome 159, Firefox 162, Safari 27.3.

| Stand | Fähigkeit (Chrome / Firefox / Safari) |
|---|---|
| überall | `view()`, `view-timeline`, `timeline-scope` (116/159/26) · `anchor()` (125/147/26) · `sibling-index()` (138/154/26.2) · `shape()` (135/148/18.4) · `random()` (156/161/26.2) · `text-box` (133/154/18.2) · `@property` (85/128/16.4) · `asin()`, `sin()` (111/108/15.4) |
| ohne Firefox | `corner-shape` (139/–/27.3) · `@function` und `if()` (139 bzw. 137/–/27.3) |
| nur Chrome | `scroll-target-group` · `animation-trigger` · `row-rule` · `text-fit` · `border-shape` · `scroll-state()` |
| nur Safari | `grid-lanes` (26.4; Firefox nur Vorschau) |

„Überall“ gilt für aktuelle Fassungen. Auf älteren Telefonen greift der Rückfall, er muss also gut aussehen.

## 2. Die Muster

### 19 · Kartusche: Ecken mit Form
- **Gesehen:** limburgsmuseum.nl (eine Markenform kehrt als Fenster, Linie und Fuß wieder); Technik: CSS-Tricks und Chrome zu `corner-shape`.
- **Technik:** `border-radius: 14px; corner-shape: scoop` (eingezogene Ecke) oder `notch` (gestuft). Rahmen, Schatten und Fokusring folgen der Form, was `clip-path` nicht kann. Nur in `@supports (corner-shape: scoop)`, denn mit `rounded-pill` (999 px) zerfällt die Form.
- **Vorbild:** Kartuschen in Teppichborten, Buchtiteln und Bauinschriften (Kitabe).
- **Ort:** Hauptknöpfe, Etiketten, Platten, Klappfelder, seitenweit als eine Klasse `kartusche`. `rounded-pill` steht in rund 300 Zeilen: mit den Hauptknöpfen anfangen.
- **Aufwand:** klein, nur CSS. **Rückfall:** Firefox und ältere Browser behalten die Pille; keine Bewegung. Probe: ja.

### 20 · Gleitende Randrose
- **Gesehen:** museoreinasofia.es (Marke wandert zum aktuellen Abschnitt); una.im „Follow the anchor“; Chrome-Leitfaden zum Reiterstrich.
- **Technik:** Die Zeile unter Zeiger oder Fokus trägt `anchor-name: --zeile`, sonst die aktive. Ein einziges Element steht auf `top: calc(anchor(--zeile center) - 24px)` mit `transition: top .32s`. Der ausdrückliche Name in `anchor()` läuft früher als `position-anchor` (dort erst Firefox 151, Safari 27).
- **Vorbild:** Randrosetten des Mushaf, die Abschnitte am Blattrand markieren.
- **Ort:** Surenregister auf `/quran`, Bücherliste `/hadith/bukhari`, Reiter auf `/gebetszeiten`.
- **Aufwand:** klein, nur CSS. **Rückfall:** ohne Anker ein Stern je Zeile; reduziert springt die Rose ohne Übergang. Probe: ja, Rose sitzt auf der Zeilenmitte.

### 21 · Ziegelverband: die Zahl im Mauerwerk (gebaut 23.12.2026, `/projekte`)
- **Gesehen:** igloo.inc (Awwwards Site of the Year 2024 laut Suchtreffer): ein Bau fügt sich aus Blöcken.
- **Technik:** Server-SVG aus versetzten Läufern; wo das Punktraster von `lampen()` (`lib/ornament/lichtschrift.ts`) einen Punkt hat, liegt ein glasierter Kopfziegel. Je Reihe eine Gruppe mit `--r`; benannte `view-timeline`, `animation-range` je Reihe um 2 % versetzt, so wächst die Mauer von unten.
- **Vorbild:** Bannâ'î, glasierte und rohe Ziegel im Wechsel, die Schrift ergeben (Iran, Zentralasien).
- **Ort:** `/projekte`: Jahr der Fertigstellung (`projekt.fertigstellung`); während eines Baus die erreichten Meilensteine als Reihen. Nur gepflegte Angaben, die Zahl steht zusätzlich als Text.
- **Aufwand:** klein, nur CSS und SVG (Probe: 14 kB roh, 1,3 kB gz). **Rückfall:** Endzustand, fertige Mauer. Probe: ja.

### 22 · Akkâse-Rand: das Kapitel färbt den Rand
- **Gesehen:** landonorris.com, shopify.com/editions/winter2026 (Grundfarbe wechselt von Abschnitt zu Abschnitt).
- **Technik:** Jedes Kapitel ist ein Raster Rand – Papier – Rand mit `background: linear-gradient(var(--vor), var(--eigen) 160px)`; `--vor` ist die Farbe des vorigen Kapitels. Der Text liegt immer auf Papier, der Kontrast ändert sich nie. Es bewegt sich nichts, das Rollen genügt.
- **Vorbild:** Akkâse, osmanische Blätter mit verschieden gefärbter Mitte und Randzone.
- **Ort:** `/islamisches-wissen/[thema]` und die Schritte von `/hadsch-umra`. Am Telefon ein 12-px-Rand links.
- **Aufwand:** klein, nur CSS. **Rückfall:** keiner nötig, läuft überall. Probe: ja.

### 23 · Şiraze: Lesefortschritt als Heftband
- **Gesehen:** eduardbodak.com (ein Fortschrittswert steuert die ganze Vorschau; Fallstudie auf Codrops).
- **Technik:** festes 10–12 px hohes Band aus `conic-gradient(from 135deg …)` in zwei Farben, 14 px je Zacke; `animation-timeline: scroll(root)`, Keyframe `clip-path: inset(0 100% 0 0)` nach `inset(0)`. Kapitelgrenzen als kleine Sterne an ihrer Stelle.
- **Vorbild:** zweifarbig gewebtes Zackenband (Şiraze) am Buchrücken islamischer Bände.
- **Ort:** `/nachrichten/[slug]`, `/islamisches-wissen/[thema]`, Teile der Hadith-Bücher. Nicht im Koran-Leser, der hat seinen eigenen Rand.
- **Aufwand:** klein, nur CSS, `aria-hidden`. **Rückfall:** ruhendes Band unter dem Kopf. Probe: ja, bei halber Seite steht das Band genau halb.

### 24 · Nokta-Maß: der Buchstabe wird vermessen
- **Gesehen:** Exat-Microsite von Studio Size (European Design Awards Gold 2026), Fallstudie auf Codrops: der Bau der Schrift wird sichtbar.
- **Technik:** Rauten mit Kantenlänge der Strichstärke, als SVG über den vorhandenen Umriss aus `lib/elifbe/glyphen.json` gelegt; sie setzen sich mit `animation-delay: calc(sibling-index() * 90ms)`. Zuerst die Rauten, dann füllt sich der Buchstabe.
- **Vorbild:** Proportionsschrift: Rautenpunkte der Rohrfeder messen Höhe und Weite der Buchstaben (Ibn Muqla zugeschrieben).
- **Ort:** `/elifbe/buchstaben/[buchstabe]`, neben dem Schreibweg. Keine Punktzahl nennen: Sie schwankt je Schriftart und Schule, das muss eine kundige Person festlegen.
- **Aufwand:** klein, nur CSS und SVG. **Rückfall:** Rauten stehen.

### 25 · Schalenrand: Schrift um den Teller
- **Gesehen:** palmer-dinnerware.com (Teller frei auf ruhiger Fläche); Kartenrad auf eduardbodak.com.
- **Technik:** SVG `textPath` auf einem Kreis, `textLength` schließt den Ring genau; `rotate` der Gruppe hängt an `view()`, höchstens 40° je Durchlauf. Der Gruß steht daneben als normaler Text, das SVG ist `aria-hidden`.
- **Vorbild:** samanidische Schriftschalen (10. Jh.): weißer Grund, Segenswunsch am Rand, ein Punkt in der Mitte.
- **Ort:** `/ramadan#ramadan-gemeinde` (Iftar) und als zweite Vorlage in `/grusskarte`. Nur Grüße, keine Verse, kein Gottesname.
- **Aufwand:** klein, nur CSS und SVG. **Rückfall:** Endzustand, stehende Schale. Probe: ja, als Standbild.

### 26 · Topkapı-Lupe: Blindlinien unter der Glasur
- **Gesehen:** landonorris.com (der Zeiger legt weiche Flecken frei, darunter liegt eine zweite Ebene).
- **Technik:** zwei deckungsgleiche SVG, unten Zirkelkreise und Hilfslinien, oben die farbige Fliese mit `mask-image: radial-gradient(circle 110px at var(--x) var(--y), transparent 97%, #000)`. `pointermove` setzt zwei Variablen. Beide Ebenen kommen aus demselben `kachel()`-Aufruf, Art `tuer72` oder `zwoelf34`; „Stern und Kreuz“ scheidet aus.
- **Vorbild:** Topkapı-Rolle (um 1500): Hilfslinien nur in das Papier geritzt, erst im Streiflicht sichtbar.
- **Ort:** `/muster#fliese`, zusätzlich im Kopf von `/fliesenwerkstatt`.
- **Aufwand:** klein bis mittel, rund 0,3 kB. **Rückfall:** Am Telefon wandert ein Lichtstreifen per `view()`; ohne ihn und reduziert liegen beide Zeichnungen nebeneinander. Probe: ja, als Standbild.

### 27 · Rubu' tahtası: der Quadrant erklärt die Zeiten
- **Gesehen:** persepolis.getty.edu (Webby 2023): eine Sache durch Rollen begreifen statt durch Absätze.
- **Technik:** Viertelkreis mit Faden: `rotate: asin(sin φ · sin δ + cos φ · cos δ · cos(15° · --std))`, φ = 50,56°, δ für den Tag beim Bau gerechnet. `--std` ist per `@property` eine Zahl und läuft mit `view()` oder einem `<input type="range">`. Daneben ein Stab mit Schatten: Asr beginnt bei Mittagsschatten plus Stablänge.
- **Vorbild:** osmanischer Astrolab-Quadrant (rubu' tahtası), Faden mit verschiebbarer Perle.
- **Ort:** `/gebetszeiten`, neuer Abschnitt „Wie die Zeiten entstehen“ vor den Fragen. Nur die Schattenregel zeigen, die der Zeitenquelle der Website entspricht; der Imam liest den Text gegen.
- **Aufwand:** mittel, nur CSS, mit Regler unter 1 kB. **Rückfall:** sechs feste Fäden, je Gebet einer. Probe: ja; 16,01° zur Mittagszeit am 21.12. stimmt mit der Rechnung überein.

### 28 · Tuğrakeş-Teller: Ranken wachsen im Kreis
- **Gesehen:** frequencybreathwork.com (Codrops): kreisförmiger Aufbau, feine Linien begleiten die ganze Seite.
- **Technik:** Spiralen auf Ringen, wechselnder Drehsinn, vom Server gerechnet. `pathLength="1"`, `stroke-dashoffset` 1 → 0 mit `view-timeline`; Blätter als `<use>`, Einsatz je Blatt mit `sibling-index()`.
- **Vorbild:** İznik-Schalen im „Tuğrakeş“-Stil, blau auf weiß, um 1540–50 (Met 450384).
- **Ort:** `/igmg`, Überblick: Mitte = Zentralverband, je Region eine Spirale (`zahlen.regionen`, nur wenn gepflegt), die eigene Region in Koralle. Die Zahl steht als Text daneben.
- **Aufwand:** mittel, nur CSS und SVG (Probe: 40 kB roh, 9 kB gz bei 21 Spiralen). **Rückfall:** Endzustand. Probe: ja; die Spiralen hängen noch nicht zusammen, im Vorbild sind sie ein durchgehender Zug.

### 29 · Menzil-Weg: Stationen statt Schritte
- **Gesehen:** Codrops „scroll-triggered curved path“ (17.12.2025), nach dem Einstieg von landonorris.com.
- **Technik:** S-Kurve aus kubischen Bézierstücken im SVG mit `preserveAspectRatio="none"`, `stroke-dasharray: 1 13`, runde Enden, `vector-effect: non-scaling-stroke`. Aufgedeckt mit `clip-path: inset(0 0 100% 0)` nach `inset(0)` über `view()`; die Stationen stehen abwechselnd links und rechts.
- **Vorbild:** Matrakçı Nasuhs Buch der Stationen (1537): Wegkarten mit Hügeln, Bäumen, Brücken.
- **Ort:** `/hadsch-umra`: Die vorhandenen Schritte (Wissen, Programme, Abflüge, Anmeldung, Unterlagen) werden Stationen. Nur Landschaft, keine Zeichnung heiliger Stätten.
- **Aufwand:** mittel, nur CSS und SVG. Am Telefon läuft der Weg am linken Rand. **Rückfall:** Endzustand, ganzer Weg. Probe: ja, ohne Landschaft.

### 30 · Mosaikfayence: das Foto setzt sich aus Fliesen
- **Gesehen:** Codrops „Bayer Dithering“ (30.07.2025) und das Fußbild aus Zellen bei Loopsii (28.11.2026).
- **Technik:** Beim Hochladen entsteht ein 12 × 8 Pixel kleines Bild (Probe als PNG: 0,7 kB) als Hintergrund mit `image-rendering: pixelated`. Darüber das Foto mit zwei gekreuzten `linear-gradient`-Masken im Zellraster (`mask-composite: intersect`); `--r` von 0 % bis 50 % öffnet je Zelle eine Raute.
- **Vorbild:** seldschukisches Fliesenmosaik (kesme çini), etwa Karatay-Medrese in Konya, 1251.
- **Ort:** `MedienBild` in Nachrichten, Veranstaltungen, Projekten. Greift erst mit echten Fotos.
- **Aufwand:** mittel (Bildverarbeitung beim Hochladen), sonst nur CSS. **Rückfall:** Foto sofort ganz. Probe: ja, drei Stufen als Standbild; bei 14 % noch unruhig.

### 31 · Doublüre: durch den Buchdeckel treten
- **Gesehen:** telescope.fyi und Codrops „Layered Zoom Scroll Effect“ (29.10.2025): Ebenen wachsen verschieden schnell am Betrachter vorbei.
- **Technik:** Abschnitt 190–220 svh mit `view-timeline`, darin eine haftende Bühne. Drei Papierlagen mit Loch in der Mitte (`fill-rule: evenodd`), Endmaß 3,9 / 4,4 / 4,9, die vorderste beginnt zuerst; `drop-shadow` gibt die Tiefe. Die Überschrift steht darunter und bleibt stehen.
- **Vorbild:** Innendeckel osmanischer Einbände mit durchbrochenem Leder auf Farbgrund. Hier geometrisch: der florale Papierschnitt gehört schon der Frauenorganisation.
- **Ort:** `/hadith`, zwischen Einleitung und Weg in die Bücher. Die Startseite hat mit dem Lichtraum schon ihre Bühne.
- **Aufwand:** mittel bis groß, nur CSS. Sterne als `<pattern>`, sonst zu schwer (Probe: 27 kB gz). **Rückfall:** offene Lagen als Rahmen, 60 svh. Probe: ja; die kleinste Öffnung schnitt den Titel an, sie muss von Anfang an größer sein.

### 32 · Murakka-Leporello: Blätter klappen auf
- **Gesehen:** eduardbodak.com (Karten drehen beim Rollen, Rückseite mit Muster).
- **Technik:** Behälter mit `perspective: 1100px`; jedes Blatt `transform-origin: 50% 0`, `rotate: x -62deg` nach 0 über `entry`, Falzschatten als Verlauf. Die Layouthöhe bleibt, darum das nächste Blatt erst drehen, wenn das vorige liegt, sonst klafft eine Lücke.
- **Vorbild:** ziehharmonikaförmiges Album (körüklü murakka) mit einzelnen Schriftblättern.
- **Ort:** `/hadith/auswahl`: je Hadith ein Blatt, abwechselnd zwei Papiertöne, Rahmen in der Glasur. Das Blatt liegt flach, bevor der Text die Bildmitte erreicht.
- **Aufwand:** mittel, nur CSS. **Rückfall:** Endzustand, flache Blätter. Probe: ja, als Standbild.

### 33 · Gartenteppich: die ganze Website als Plan
- **Gesehen:** phantom.land und palmer-dinnerware.com: eine Fläche zum Umhergehen statt einer Liste.
- **Technik:** CSS-Raster mit zwei Längskanälen und einem Querkanal in H-Form, also kein Kreuz. Drei Spalten, die mittlere geteilt: Moschee, Islam über Bildung, Organisationen. Beete sind Listen echter Links, Wasser ist ein wandernder Verlauf. Kein Ziehen in alle Richtungen: Tastatur und Leseprogramm brauchen eine Reihenfolge.
- **Vorbild:** „Wagner“-Gartenteppich (Kirman, 17. Jh., Burrell Collection) mit genau diesem Kanalplan; ohne seine Tiere.
- **Ort:** neue Seite „Alle Seiten“, verlinkt im Fuß und von der 404-Seite; Daten aus `baueMenues()`.
- **Aufwand:** mittel, nur CSS. **Rückfall:** stehendes Wasser; am Telefon Beete untereinander, Kanal links. Probe: Grundriss ja.

## 3. Rangliste nach Wirkung je Aufwand

| Rang | Muster | Wirkung | Aufwand | Skript | Warum an dieser Stelle |
|---|---|---|---|---|---|
| 1 | 19 Kartusche | 4 | klein | 0 | eine Klasse, wirkt auf jeder Seite |
| 2 | 20 Gleitende Randrose | 4 | klein | 0 | drei große Register, spürbar bei jeder Bewegung |
| 3 | 21 Ziegelverband | 5 | klein | 0 | trägt eine echte Angabe, Raster schon im Bestand |
| 4 | 22 Akkâse-Rand | 4 | klein | 0 | läuft in jedem Browser, kein Kontrastrisiko |
| 5 | 23 Şiraze | 3 | klein | 0 | nützlich auf allen Langtexten |
| 6 | 24 Nokta-Maß | 4 | klein | 0 | lehrt etwas; wartet auf fachliche Prüfung |
| 7 | 25 Schalenrand | 4 | klein | 0 | bis zum Ramadan fertig, auch als Karte |
| 8 | 26 Topkapı-Lupe | 4 | klein–mittel | 0,3 kB | nur auf zwei Seiten, dort stark |
| 9 | 27 Rubu' tahtası | 5 | mittel | 0–1 kB | erklärt die meistgesuchte Angabe der Website |
| 10 | 28 Tuğrakeş-Teller | 4 | mittel | 0 | Vorstufe zu Mega-Idee B |
| 11 | 29 Menzil-Weg | 4 | mittel | 0 | Seite ist schon als Schrittfolge gebaut |
| 12 | 30 Mosaikfayence | 4 | mittel | 0 | wirkt erst mit Fotos der Gemeinde |
| 13 | 31 Doublüre | 5 | mittel–groß | 0 | große Bühne, aber zweite ihrer Art neben Holztür und Lichtraum |
| 14 | 32 Murakka-Leporello | 3 | mittel | 0 | schön, ändert am Lesen wenig |
| 15 | 33 Gartenteppich | 3 | mittel | 0 | neue Seite, wird seltener besucht |

## 4. Drei Mega-Ideen

### A · Eine Sonne für alles
Heute färbt die Gebetszeit den Himmel, und die Sonne hat schon einen Ort (`--sonne-x`, `--sonne-y`). Neu bekommt sie eine Richtung: Aus Azimut und Höhe für Wetzlar werden `--licht` (Winkel) und `--licht-hoehe`. Holzfelder, Fliesenkanten, Kartuschen, Goldlinien und Schatten rechnen ihre Helligkeit in CSS als `cos(Kantenwinkel − --licht)`. Morgens glänzen die linken Kanten, abends die rechten (so zieht die Sonne schon heute über den Himmel der Website), nachts kommt das Licht aus der Laterne. Die ganze Website wird ein Relief, das mit dem Tag geht.
**Weg:** Azimut in `lib/gebetszeiten/licht.ts` ergänzen (fehlt bisher), zwei Klassen `relief-kante` und `relief-schatten`, zuerst Türflügel, `/muster` und Kartuschen. Proben `relief.mjs` und `mukarnas.mjs` aus der ersten Recherche rechnen schon so. **Aufwand:** mittel, geschätzt 0,3–0,5 kB. **Risiko:** Textflächen bleiben ausgenommen, sonst schwankt der Kontrast.

### B · Die Ranke, zweite Stimme des Ornaments
Alles Eigene ist bisher Geometrie. Osmanische Kunst hat immer zwei Stimmen: Stern und Pflanze. Eine einzige Spiralranke läuft vom Kopf jeder Seite bis zum Fuß, wächst mit dem Rollen, verzweigt sich an den Abschnitten und schließt sich im Schlussbild zum Teller (Nr. 28). Aus der Adresse gerechnet hat jede Seite ihre eigene. Mit der Jahreszeit blüht sie anders: Tulpe, Hyazinthe, Nelke, Rose nach dem Vier-Blumen-Stil des Kara Memi.
**Weg:** Rankengenerator neben `geometrie.ts`, erst auf `/igmg` und `/islamisches-wissen/[thema]`, dann seitenweit im Rand. **Aufwand:** groß, kein Skript; Pfade je Seite unter 10 kB gz halten. **Risiko:** wird leicht Zierrat. Nur am Rand, nie hinter Text, nicht im Koran-Leser.

### C · Die Jahreswand der Gemeinde
Jede Nachricht und jede Veranstaltung hat schon ihre eigene, aus der Kennung gerechnete Fliese. Die Jahreswand setzt sie an ihren Tag: 365 Felder, leere Tage bleiben roher Ton, jede Fliese führt zum Beitrag. Im Januar ist die Wand fast leer, im Dezember steht ein Bild des Gemeindejahrs, das so niemand anders hat. Am Jahresende wird daraus ein Plakat im Druckweg von Jahresblatt und Aushang.
**Weg:** `/nachrichten` als große Bühne, im Fuß als schmaler Streifen „dieses Jahr“; Daten aus den veröffentlichten Beiträgen, statisch, neu gerechnet beim Veröffentlichen. **Aufwand:** mittel bis groß, kein Skript. **Risiko:** Eine dünn gepflegte Seite zeigt eine leere Wand. Erst ab etwa 20 Einträgen im Jahr einschalten.

**Empfehlung:** A zuerst, weil es allem Gebauten auf einmal zugutekommt. C danach, weil es aus echten Daten lebt. B als eigene Welle.

## 5. Vorgemerkt und verworfen

- **Ebru als Vorsatzpapier je Hadith-Buch:** Marmorpapier entsteht gerade für die Organisationsseiten (`scripts/ornament/ebru.mjs`). Danach mit der Buchnummer als Saat auch für `/hadith/bukhari/[buch]` nutzbar. Meine Probe als SVG lag bei 17 kB gz je Blatt.
- **Warten auf Browser:** `grid-lanes` für ein Murakka-Blatt aus ungleichen Stücken, `text-fit` für gedehnte Titel (Kaschida), `row-rule` für Cetvel-Linien, `scroll-target-group` für die Kapitelleiste ohne Skript.
- **Goldsprenkel (Zerefşan) mit `random()`:** läuft überall, ist aber reiner Schmuck. Höchstens auf Urkunde und Grußkarte.
- **Verworfen:** Ziehflächen in alle Richtungen, 3D-Szenen, Ton, Eingangsbildschirme mit Ladezähler. Das trägt mehrere der gesehenen Seiten und passt nicht zu Budget und Zugänglichkeit dieser Website.

## 6. Was Menschen prüfen müssen

1. **Nokta-Maß:** Zahl und Lage der Rauten je Buchstabe (Kalligraf oder Lehrkraft).
2. **Quadrant:** Schattenregel für Asr und der erklärende Text (Imam).
3. **Tulpe:** *Lâle* wird in osmanischer Deutung mit dem Gottesnamen verbunden (gleiche Buchstaben). Als Schmuck mit der Gemeinde klären; das betrifft auch den Papierschnitt der Frauenorganisation, der schon Tulpen zeigt.
4. **Schalengrüße:** Wortlaut in Deutsch und Türkisch.
5. **Menzil-Weg:** ob eine Landschaft auf der Hadsch-Seite gewünscht ist.

## 7. Quellen

Awwwards.com habe ich nicht geöffnet, die Seite lehnt automatische Zugriffe ab. Auszeichnungen stammen aus Suchergebnissen und den Seiten der jeweiligen Preise. Bei Seiten ohne genannten Preis habe ich keinen festgestellt.

**Selbst im Browser gesehen** (1280 × 800, sechs Rollstufen): limburgsmuseum.nl · museoreinasofia.es · igloo.inc · landonorris.com · shopify.com/editions/winter2026 · eduardbodak.com · palmer-dinnerware.com · persepolis.getty.edu · frequencybreathwork.com · telescope.fyi · phantom.land

**Technik, nachgelesen:**
- Codrops: tympanus.net/codrops – Exat-Microsite (10.04.2026), curved path (17.12.2025), Layered Zoom (29.10.2025), Eduard Bodak (29.07.2025), Bayer Dithering (30.07.2025), Frequency Breathwork (29.12.2025), Loopsii (28.11.2026)
- una.im/follow-the-anchor · developer.chrome.com (Tab-Unterstreichung mit Ankern; Web UI I/O 2026) · web.dev/blog/baseline-digest-aug-2026
- smashingmagazine.com/2026/05/mathematical-layouts-sibling-index-sibling-count · webkit.org/blog/17660 (grid-lanes, Museumsbeispiel)

**Vorbilder, nachgelesen oder als Suchauszug; vor Veröffentlichung einer Aussage im Original prüfen:**
- Ziegelverband: iranicaonline.org „bannāʾī“; Wikipedia „Banna'i“; Aufsatz im Magazin Make
- Topkapı-Rolle: G. Necipoğlu, getty.edu/publications/virtuallibrary/9780892363353.html · patterninislamicart.com
- Proportionsschrift: Metropolitan Museum „Proportional scripts“; Yaghan 2020, pmc.ncbi.nlm.nih.gov/articles/PMC7255603
- Schriftschalen: metmuseum.org/art/collection/search/452778 · Brooklyn Museum 4901
- Quadrant: khalilicollections.org/?p=2775 · British Museum W_1997-0210-1 · Science Museum co56613
- Tuğrakeş-Stil: metmuseum.org/art/collection/search/450384 (Datierung und Name des Stils bestätigt, Beschreibung der Spiralen dort nicht) · Vier Blumen: sites.courtauld.ac.uk/illuminating-objects
- Matrakçı Nasuh: islamansiklopedisi.org.tr/beyan-i-menazil-i-sefer-i-irakeyn · publicdomainreview.org
- Kesme çini: link.springer.com/10.1186/s40494-022-00806-2 · Murakka: art.thewalters.org/object/W.672
- Einband, Akkâse: turkishculture.org/traditional-arts/bookcovers-575.htm · Papierschnitt: iranicaonline.org „cut-paper“ · Heftband: State Library Victoria, blogs.slv.vic.gov.au/our-stories/islamic-bookbinding
- Gartenteppich: Metropolitan Museum „Eternal Springtime“ (nur Suchauszug)
- Marmorpapier: people.csail.mit.edu/jaffer/Marbling (Jaffer; Lu, Jaffer, Jin 2012)

**Nicht erreichbar, nicht umgangen:** exat.hottype.co, nga.gov, metmuseum.org im Direktabruf, curbcph.com, 24momentsofharmony.com, westdean.ac.uk (403), hsm.ox.ac.uk-Datei (404). Nur den Eingangsbildschirm sah ich bei mamalbury.com.au und Mouthful of Dust; sie dienen hier nicht als Beleg.

**Eigene Proben:** `/tmp/claude-0/s/725061688166/scratchpad/mk2/probe/` (`probe.html`, `p2.html`, `p3.html`), Relief und Mukarnas in `/tmp/claude-0/s/725061688166/scratchpad/redesign/geometrie/`. Beide Ordner sind flüchtig; wer etwas davon braucht, übernimmt es vor dem Ende der Umgebung.
