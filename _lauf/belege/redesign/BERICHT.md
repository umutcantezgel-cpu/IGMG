# Bericht: Neue Gestaltung „Licht, Fliesen, Tor“ (22. bis 27.12.2026)

Regeln: `web/docs/adr/0055-gestaltung-licht-und-fliesen.md`, `web/docs/adr/0056-nachtfassung.md` · Arbeitsweise und Verbote kurz:
`_lauf/redesign/LEITFADEN.md` · Wellen und Verlauf: `_lauf/redesign/PLAN.md` · offene Punkte für Menschen: `_lauf/MENSCHEN.md`

## 1. Auftrag

Die Gestaltung der ganzen Website grundlegend aufwerten und ausbauen, angelehnt an islamische Gestaltungselemente, auf dem Bestand aufbauend. Viel
bauen, wenig Prüfrunden. Zwei Rückmeldungen unterwegs: weniger Blau, dafür Grün-Stufen, Weiß und Grau; und flüssigere Bewegung.

Muster prämierter Seiten sind verstanden und umgedeutet worden. Kein fremder Code, keine fremden Bilder, keine Nachbauten.

## 2. Was sich geändert hat

- **Eigene Bildsprache.** Ein Baukasten aus Bögen, Sternnetzen, Muqarnas, Holz- und Fliesenarbeit (`web/src/components/website/ornament/`). Was kein Foto
  hat, bekommt eine Zeichnung, die etwas sagt: Termine, Organisationen, Seitenköpfe, Leerstände.
- **Licht der Tageszeit.** Die Startseite trägt den Himmel der laufenden Gebetszeit. Dazu eine vollständige Nachtfassung.
- **Momente.** Gang durch das Tor auf der Startseite, Zeitreise auf „Über uns“, Säulengang der Werte, Messinglampen im Kalender, Hatim als Kasten
  mit 30 Betten, Bauinschrift der Projekte, Werkstücke der Organisationen.
- **Bewegung.** Seitenwechsel laden erst und fließen dann; beim Rollen bewegen sich nur Ebenen, die der Browser ohne Neuberechnung verschiebt.
- **Alle Bereiche.** Nicht nur die öffentlichen Seiten: Lern-App, „Mein Bereich“ und Verwaltung haben dieselbe Sprache. In der Verwaltung zeigt eine
  Vorschau beim Tippen, was die Gemeinde sieht.
- **Antworten statt Schmuck.** Vier Testgänge (Mutter am Telefon, älteres Mitglied mit großer Schrift, Besucher, Vorstand) haben gezeigt, wo
  Antworten fehlen (Welle 20). Danach kam das Weglassen (Welle 21): Auskunft zuerst, jede Sache einmal, ein Knopf, ein Seitenende.
- **Kleine Dienste.** Koran-Pult mit Verslineal, Koffer für die Reise, Führung anmelden, Freitagspause, Buchstabenschloss, „Und Ihr Tag?“ im Kalender
  (Wellen 22 bis 27). Nichts davon erklärt sich lange, jedes beantwortet eine Frage.
- **Was man antippt, antwortet.** Das Teppichfeld wird zur Eintrittskarte, der Meldezettel fällt in den Kasten, das fertige Handwerk der Organisation
  öffnet sich und gibt den nächsten Termin frei. Zustände wechseln fließend und bleiben mit reduzierter Bewegung ruhig.
- **Unterricht als Raum.** Lehrkräfte tippen Kinder auf dem Sitzteppich an, tragen Hifz an einem Band aus Versen ein (auch zurück) und sehen nach der
  Stunde „Fehlt noch etwas?“. Eltern haben ein Heft je Kind, Einwilligungen sind Siegel.
- **Verwaltung mit Werkzeugen.** Zettelbrett für Tickets, Dienstwand für Helfende, „Alles im Lot“, Karteikasten der Aufnahme, Termin „Noch einmal“.
- **Gemeinsame Tafel.** Vor einem Essen decken alle den Tisch zusammen: Ein leerer Teller ist ein freier Platz, ein Tipp sagt „Das bringe ich mit“.
  Auf der Terminseite, in „Mein Bereich“ und gedruckt als Tischliste.
- **Handbuch im Haus.** Alle Anleitungen stehen als Bände im Regal der Verwaltung und in „Mein Bereich“. „So geht das“ öffnet auf jeder Seite das
  passende Kapitel, 98 Bilder zeigen mit Ziffern die echten Knöpfe, „Zeig es mir“ führt auf der Seite selbst hin.
- **Schultafel.** Wer in „Mein Bereich“ zu einer Gruppe gehört, sieht nächste Stunde, Aufgabe und Neues wie an der Tafel im Klassenraum.
- **Sicherheitsblick.** Eine eigene Durchsicht des Codes hat Lücken gefunden und geschlossen: vertrauliche Unterlagen liegen getrennt von der
  Mediathek, eine Freigabe gilt genau für den gelesenen Stand, Anfragen haben Grenzen.
- **Große Schrift.** Bei 200 % ordnen sich Website, „Mein Bereich“, Lern-App und die Übersicht der Verwaltung neu, statt Wörter zu zerhacken.
- **Tempo.** Jede Seite lädt nur das CSS ihrer eigenen Bausteine, 79 bis 94 kB statt 136 kB (gzip). Die Rechenzeit beim Laden sank bei vierfach
  gedrosseltem Prozessor auf der Startseite von rund 950 auf 445 ms, auf der Seite für Moscheen von 1.064 auf 315 ms.
- **Zum Mitnehmen.** Film (quer und hochkant, de/tr/en), Hintergrundbilder, Grußkarte, Faltblatt, Jahresblatt, Fliesenwerkstatt.

## 3. Was bewusst nicht drin ist

Keine Koranverse oder Gottesnamen als Schmuck, keine Figuren, keine Kuppel-, Halbmond- oder Minarett-Bildchen, nichts Erfundenes über die
Gemeinde. Offene Entscheidungen der Gemeinde sind nicht vorweggenommen.

## 4. Wie geprüft wurde

Wenige, dafür gezielte Runden: Nach jeder Welle hat ein unabhängiger Leser den Unterschied gelesen und den Bau angesehen; Funde sind behoben oder stehen
unten. Dazu die üblichen Tore des Projekts. Zahlen am Endstand: siehe Tabelle.

| Prüfung (24.12.2026) | Ergebnis |
| --- | --- |
| Typen, ESLint, Prettier | ohne Fehler |
| Unit | 337 Dateien, 5.392 bestanden |
| Integration (PostgreSQL) | 112 Dateien, 4.509 bestanden |
| Browser, alle Bereiche ohne Lern-App | 1.287 bestanden, 16 rot aus vier Ursachen; behoben und unten mitgeprüft |
| Browser, Lern-App | 179 bestanden, 6 rot (Testschritte überholt); angepasst, Wiederholung grün |
| Browser, Schlussrunde: 39 Dateien, Telefon und Desktop | 707 bestanden, 4 rot; behoben, Wiederholung grün (Suche, Zustandswechsel, je zweimal) |
| Vorführ-Bau | 2.651 Seiten |
| JavaScript je öffentliche Seite (gzip) | höchstens 178,8 kB, Grenze 180 |

Die Schlussrunde hat zwei echte Fehler in der Suche gezeigt: „cuma“ führte auf der deutschen Seite zuerst zur Sure 62 statt zu den Gebetszeiten, und wer
die Lupe vor dem Skript antippte, stand ohne Cursor im offenen Fenster. Beide sind behoben und mit Tests abgesichert.

## 5. Offen

- **Deploy.** `main` trägt den ganzen Stand, gebaut wird erst nach Freigabe (Sperre in `CLAUDE.md`). Ein Deployment genügt, nur im Projekt „igmg“.
- **Menschen.** Entscheidungen und Angaben der Gemeinde: `_lauf/MENSCHEN.md`, zuletzt M-172 bis M-218. Ratenregel für die Suche in der Firewall:
  `web/docs/GO-LIVE.md` B8.
- **Nicht im Browser angesehen.** Die beiden neuen Knöpfe im Audio-Studio („Vereinbarung beenden“, „Gilt wieder“) sind nur durch Tests belegt.
- **Rezitationen.** „Aktivieren“ ist noch nicht an die gehörte Fassung gebunden, anders als die Freigaben von Texten.
- **Große Schrift.** Bei 200 % bleiben die Kalenderblätter, die Eintrittskarte des Termins und die Wochenleiste der Gruppe eng.
- **Aufnahmen.** Film, Schaufenster und Rundgang zeigen einzelne Seiten noch im Stand vor den letzten Wellen.
- **Kleine Reste der Schlussrunde.** Bei reduzierter Bewegung landet „Zurück zu den Veranstaltungen“ oben statt an der alten Stelle. Der Knopf bei
  „Mithelfen“ führt zur Übersicht, nicht zum Dienst. Türkische und englische Namen im Testband sollte jemand mit Muttersprache mitlesen.
- **Später.** Die großen Vorschläge aus der letzten Begehung stehen als Plan in `_lauf/redesign/WELLE-33.md`; begonnen ist davon nichts.
