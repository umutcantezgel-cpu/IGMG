# Bericht: Die Website stellt sich selbst vor (`/praesentation`)

Stand: 20.12.2026 · Zweig `claude/festive-shannon-e9yuf9` · Entscheidung: `web/docs/adr/0053-selbstpraesentation.md` ·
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
