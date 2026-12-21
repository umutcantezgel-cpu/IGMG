# Bericht: Die Website stellt sich selbst vor (`/praesentation`)

Stand: 20.12.2026, fortgesetzt 21.12.2026 (Abschnitt 7) · Zweige `claude/festive-shannon-e9yuf9`, `claude/vibrant-mayer-cr1vm1` · Entscheidung: `web/docs/adr/0053-selbstpraesentation.md` ·
Anleitung: `web/docs/handbuch/praesentation.md`

## 1. Auftrag

Die Website soll sich in einem Videocall selbst vorstellen: wählbar auf Deutsch oder Türkisch, mit natürlicher Stimme aus
den eigenen Sprachmodellen (Stimmwerk, Repository Sprache-und-Wort), „nicht wie ein Roboter“.

## 2. Ergebnis

- **Seite `/praesentation`** (auch `/tr/praesentation`, `/en/praesentation`): Startbild mit Sprachwahl, danach öffnet die
  Website ihre echten Seiten in einem Rahmen, scrollt, folgt Links mit sichtbarem Mauszeiger, hebt das Gezeigte hervor und
  erklärt es mit Stimme und Untertiteln. Anhalten, vor, zurück, Untertitel, Vollbild; angehalten darf man selbst klicken.
- **Drehbuch** `web/inhalte/praesentation/drehbuch.json`: 13 Szenen, 37 Sätze; ohne Testzugang 28 (Verwaltung, „Mein
  Bereich“ und der Satz zur Testversion nur in der Vorführung).
- **Stimme „Jonas“** in beiden Sprachen: Deutsch aus Stimmwerk (Qwen3-TTS), Türkisch mit VoxCPM2 aus dem deutschen Anker
  derselben Stimme. Vorab erzeugt, je Satz eine MP3 unter `web/public/praesentation/{de,tr}/`; kein Dienst zur Laufzeit,
  keine Anfrage an Dritte.
- **Kennzeichnung** wie in Stimmwerk (K-010): Die Stimme sagt selbst, dass sie künstlich ist; „KI-Stimme“ steht während der
  ganzen Vorstellung im Bild; jede MP3 trägt das AudioSeal-Wasserzeichen und die ID3-Angaben `AI_GENERATED`,
  `GENERATOR`, `AI_NOTICE`.

## 3. Vertonung

| | Deutsch | Türkisch |
|---|---|---|
| Modell | Stimmwerk `tts_qwen3` (Qwen3-TTS 0.6B) | VoxCPM2, Stimme Jonas aus dem deutschen Anker |
| Sätze | 37 | 37 |
| Sprechdauer | 4:12 min | 4:45 min |
| Gesamtdauer Testadresse / ohne Vorführung (gerechnet, 1,7 s je Schritt) | 5,3 / 4,1 min | 5,8 / 4,5 min |
| Zeichenfehler der Rückerkennung | 34 fehlerfrei, höchstens 2,5 % | 32 fehlerfrei, höchstens 2,9 % |
| Wasserzeichen (Rücklesen nach MP3) | Wert ≥ 0,965, Nutzlast 12305 | Wert ≥ 0,963, Nutzlast 12289 |
| größte Datei | 93 KB | 114 KB |

Rückerkennung mit Whisper large-v3-turbo, Auswahl nach Zeichenfehlerrate. Türkisch zusätzlich mit Lauterkennung
(wav2vec2 XLSR-53) auf das „c“ geprüft. Die Erzeugung läuft nur auf einem freien Rechner zügig: Parallel zu Bau oder
Browser-Tests war VoxCPM2 rund zehnmal langsamer.

## 4. Unabhängige Prüfung

### 4.1 Erste Prüfung (12 Agenten: sechs Prüfer, sechs Gegenprüfer)

Sechs Blickwinkel, jeder Fund von einem zweiten Agenten nachgeprüft: 66 Funde, davon 51 bestätigt.

| Blickwinkel | Funde | bestätigt | davon hoch / mittel / niedrig |
|---|---|---|---|
| Aussagen über die Website, Szenen 1–7 | 6 | 6 | 2 / 2 / 2 |
| Aussagen über die Website, Szenen 8–13 | 9 | 8 | 2 / 3 / 3 |
| Türkisch (Sprache, Begriffe, Aussprache) | 18 | 9 | 0 / 6 / 3 |
| Code der Steuerung (Regie) | 9 | 7 | 0 / 4 / 3 |
| Code der Oberfläche, Barrierefreiheit | 11 | 9 | 1 / 3 / 5 |
| Regeln des Projekts (KERN, MUSTER, Kennzeichnung) | 13 | 12 | 0 / 5 / 7 |

Die wichtigsten bestätigten Funde und was daraus wurde:

- **Aussagen zu weit:** „mit Übersetzung“ beim Koran (auf der Testadresse ist keine Übersetzung freigegeben), „für die
  Woche“ bei den Gebetszeiten, „gilt für alle religiösen Inhalte“, „immer mit zweitem Faktor“, „die Spracherkennung hört
  beim Sprechen zu“ (nur Deutsch und Türkisch, auf Wunsch), „ich lade nichts von fremden Servern“ (Karte und Videos nach
  Klick), „frage nur, was nötig ist“. Alle Sätze sind berichtigt und neu vertont. Dabei fiel auf, dass auch die
  Startseite der Website selbst „für die Woche“ versprach; der Text dort ist mitberichtigt (de, tr, en).
- **Auf der echten Website falsch:** Der Schluss sprach von der Testversion, auch ohne Testzugang. Jetzt gibt es ein
  Kennzeichen je Satz (`nurVorfuehrung`); der Satz zur Testversion und der Hinweis im Startbild erscheinen nur in der
  Vorführung. Ein Unit-Test hält das fest.
- **Unterricht hing am Bautag:** Der Schritt zur Anwesenheit suchte einen Termin von heute. Er nimmt jetzt den ersten
  Termin der Gruppe, gleich an welchem Tag.
- **Türkisch:** neun bestätigte Funde zu Grammatik, Begriffen der Website („Namaz salonundaki ekran“ statt „Camideki
  ekran“) und Aussprache; alle umgesetzt. Neun weitere hielten der Gegenprüfung nicht stand.
- **Steuerung:** Sprung während eines Seitenwechsels, Anhalten während der Ton noch lädt, Anhalten wirkte erst vor dem
  Sprechen, Seitenwechsel von Hand während der Pause, Abbruch-Zuhörer blieben hängen. Alle behoben, mit Unit-Tests
  (`web/tests/unit/praesentation-regie.test.ts`).
- **Oberfläche:** Fokus auf dunklem Grund unsichtbar, Steuerung verschwand unter dem Tastaturfokus, Fokus beim
  Phasenwechsel, Untertitel ohne Live-Region, Sprachnamen im Code. Alle behoben.
- **Kennzeichnung schwächer als in Stimmwerk:** nur ein ID3-Kommentar. Jetzt Wasserzeichen und ID3-Angaben wie im Dienst,
  mit Rücklesen nach der Kodierung.
- **Bewertung der Vertonung:** Die Wortfehlerrate bestrafte Bindestriche und getrennt geschriebene Zahlen. Die Auswahl
  läuft jetzt über die Zeichenfehlerrate.

### 4.2 Zweite Runde

- **Code** (je ein Agent für Steuerung und Oberfläche, danach unabhängige Prüfer): Die Prüfer bestätigten die Korrekturen und fanden
  fünf neue Punkte (Startwert beim Laden, Neustart während des eigenen Seitenwechsels, ein Rückschritt beim Fokus der
  Steuerung, verweigerte Wiedergabe nicht gemeldet, Schatten am Zeiger ohne Token). Alle behoben.
- **Türkisch:** eine zweite Gegenlesung der geänderten Sätze; drei Sätze daraufhin noch einmal umformuliert
  (`lernapp-2`, `technik-2`, `koran-4`).

## 5. Tests und Belege

- Unit: `praesentation.test.ts`, `praesentation-regie.test.ts` (14 Fälle mit Attrappen für Rahmen und Ton),
  `quellen-texte.test.ts` – 37/37 grün; `pnpm typen`, eslint, `sprachen:pruefen` grün.
- Vorführbau lokal (`vercel-bau.mjs` ohne `DATABASE_URL`): fand den fehlenden Text `quellen.einleitung.praesentation`
  (behoben, neuer Unit-Test).
- Browser-Durchlauf Deutsch im Vorführbau (vor der Tonspur, Untertitel im Sprechtempo): 37 Sätze, 348 s, keine Fehler in
  der Konsole; Verwaltung, Unterricht (Anwesenheit), Eltern und Telefonansicht im Bild geprüft.
- E2E `praesentation.spec.ts` gegen den Vorführbau: Ziele de/tr, Spieler, K-14, noindex grün, nachdem der Test den
  Konzept-Hinweis bestätigt (Fehler im Test, behoben). Der Starttest scheiterte nur am älteren Bau (neuer KI-Hinweistext).
- Nicht gelaufen: vollständige E2E-Suite mit Datenbank, Durchlauf mit Ton nach dem letzten Bau, Türkisch im Browser.

## 6. Offen

- **Nur Menschen:** `_lauf/MENSCHEN.md` M-121 (Türkisch muttersprachlich prüfen), M-122 (Stimme und Aussprache abnehmen),
  M-123 (Vorstellung auch auf der echten Website).
- **Stimmwerk:** VoxCPM2 ist kein Teil von Stimmwerk. Türkisch in Stimmwerk selbst wäre ein eigener Schritt dort (Adapter,
  Lizenzprüfung, Messungen).
- **Dritte Gegenprüfung (lesend):** offene Punkte in `FORTSETZUNG.md` im selben Ordner.

## 7. Fortsetzung 21.12.2026 (Zweig `claude/vibrant-mayer-cr1vm1`)

### 7.1 Was dazukam

- **Regie** (Punkt 2 der alten FORTSETZUNG, `2f844f1`): Fortsetzen nach einem fremden Seitenwechsel beginnt den Satz auf
  seiner Seite neu (F1), nach der Anmeldung kein unnötiger Neustart (F2), Fortsetzen und Springen holen den
  Tastaturfokus aus dem Rahmen (R1); Tests T1–T3.
- **Doku** (Punkt 3, `253c3e0`) und **M-121 vollständig** (Punkt 4, `160845c`).
- **Gegenprüfung der Regie, Runde 1** (`4059a09`): Ein angehalten begonnener Seitenwechsel zählt schon beim Beginn
  (Klick auf einen Link zu einer anderen Seite, `beforeunload`), nicht erst bei seiner Ankunft; Dokumente statt Adressen
  vergleichen; bei der Anmeldung zählt das Ziel des Testkontos.
- **Gegenprüfung, Runde 2** (`6fba8da`): Links mit externem Protokoll (`webcal:` „Abonnieren“, `mailto:`, `tel:`) zählen
  nicht als Wechsel, obwohl Chromium dafür `beforeunload` meldet; ein Formular während der eigenen Ladung zählt.
- **Assistent auf der Startseite** (`038370e`, ADR 0053 Nr. 9): Auf der Testadresse bietet die Startseite (de/tr/en)
  unten rechts an, die Website vorzustellen; ein Klick startet die Vorstellung direkt in Deutsch oder Türkisch
  (`/praesentation?start=de|tr`). Darf der Browser keinen Ton ohne weiteren Klick abspielen, steht die gewählte Sprache
  im Startbild bereit – nie ein stummer Start. Im echten Betrieb mit Datenbank gibt es den Assistenten nicht.

### 7.2 Unabhängige Prüfung

| Runde | Gegenstand | Agenten | Ergebnis |
|---|---|---|---|
| 1 | `cc02c41..160845c` | 10 (Prüfer und Gegenprüfer) | 7 Funde bestätigt, alle niedrig, alle behoben (`4059a09`); 6 widerlegt |
| 2 | `4059a09` | 6 (Browser, Tests, Doku, je mit Gegenprüfer) | 10 Funde, 9 bestätigt (niedrig), 1 unklar |

Aus Runde 2 umgesetzt: externe Protokolle (B1), Formular während der eigenen Ladung (D1/B3/REGIE-1), E2E ohne Service
Worker mit Nachweis der Verzögerung (E2E-1), zwei Sätze in ADR und Kommentar (D2), dieser Bericht (D3). Bekannte Grenze
statt Umbau (B2, ADR 0053 „Grenzen“): Ein Klick genau zwischen Übernahme und `load` der Seite, die die Regie selbst
lädt, wird nicht erkannt. Nicht umgesetzt: UNIT-1 (die Attrappe bildet `capture` und die Abfrage nicht nach; die
betroffenen Fälle belegt der E2E-Test im Browser), E2E-2 (unklar: Der Pfadvergleich nach 6,5 s unterscheidet).

### 7.3 Tests und Belege

- Unit: `praesentation-regie.test.ts` 38 Fälle (14 aus Runde 1, 2 aus Runde 2); je ein gezielter Fehler pro neuer Regel
  wird gefangen (Runde 1: 12 von 12, Runde 2: 2 von 2). Ganze Suite `pnpm test:unit`: 240 Dateien, 4289 grün.
  `pnpm lint` und `pnpm typen` grün.
- Vorführbau (`vercel-bau.mjs` ohne `DATABASE_URL`, nachgestellt) bei `160845c`: Durchlauf **mit Ton** in Chromium,
  Deutsch 37/37 Sätze gespielt und zu Ende (313 s), Türkisch 37/37 (342 s); keine Antwort ≥ 400, keine Fehler in der
  Konsole (nur Hinweise zum vorab geladenen Logo); jede Hervorhebung wie im Drehbuch. Bei `4059a09` Deutsch noch einmal
  37/37 (311 s).
- E2E `praesentation.spec.ts` gegen den Vorführbau bei `4059a09`: 14 grün, 4 nur auf dem Desktop. Die zwei Fälle
  „Seitenwechsel in der Pause“ scheitern am alten Stand `cc02c41` (Gegenprobe) und laufen seit `6fba8da` ohne Service
  Worker, mit Nachweis der Verzögerung.
- Assistent und Direktstart im Vorführbau (Chromium, `038370e`, nach der Anpassung fürs Telefon `33542f7`): Die Karte
  erscheint erst nach dem Konzept-Hinweis und nimmt keinen Fokus; ein Klick auf „Deutsch“ öffnet `/praesentation`, die
  Vorstellung läuft sofort mit Ton (nach 6 s spielt `start-1.mp3` bei Sekunde 5, Lautstärke 1), `?start` ist aus der
  Adresse; im Rahmen erscheint kein Assistent; zurück auf der Startseite bleibt er weg. `/tr`: türkische Texte, Ziele
  `/tr/praesentation?start=de|tr`; ✕ schließt, auch nach Neuladen weg. Frischer Link `?start=tr`: Startbild mit der
  Bitte um einen Klick, „Türkçe“ im Fokus. Telefon (390 px): Die Karte war 471 px hoch und verdeckte den Kopf der
  Startseite; ohne Fließtext jetzt 263 px. Keine Antwort ≥ 400, keine Fehler in der Konsole. E2E
  `praesentation.spec.ts` gegen diesen Bau: 15 grün, 5 nur auf dem Desktop; der neue Fall „Direktstart“ fiel zuerst
  einmal in drei Läufen, weil Chromium den Ton bei frischem Link manchmal doch erlaubt – er nimmt jetzt beide Wege an
  und prüft, dass nie stumm gestartet wird (danach 5 von 5 grün).
- Nicht gelaufen: vollständige E2E-Suite mit Datenbank; unterricht-2 an einem anderen Tag als dem Bautag; Safari.
- Live (https://igmg-wetzlarer.vercel.app), 21.12.2026 gegen 07:15 Uhr, Bau-Kennung `496c2e547eb1`: `/`,
  `/praesentation`, `/tr/praesentation`, `/praesentation/{de,tr}/start-1.mp3` antworten 200; Startbild „ca. 5 Minuten“ /
  „ca. 6 Minuten“ (tr „yaklaşık 5/6 dakika“) mit Hinweis auf die Testversion; `/quellen` zeigt „Stimme der
  Selbstpräsentation“. Dieselbe Probe wie lokal (Chromium): Assistent nach dem Konzept-Hinweis, Klick auf „Deutsch“
  startet mit Ton, im Rahmen kein Assistent, danach weg; `/tr` mit türkischen Texten; frischer Link `?start=tr` zeigt das
  Startbild mit „Türkçe“ im Fokus; Telefon 263 px; keine Antwort ≥ 400, keine Fehler in der Konsole. Nicht live
  gelaufen: ein ganzer Durchlauf mit Ton (lokal belegt, gleicher Stand).

