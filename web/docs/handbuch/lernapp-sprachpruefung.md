---
band: lernapp-sprachpruefung
bereich: verwaltung
fuer: sprachpruefung, bildung, administration
kurz: Sätze und Übersetzungen der Lern-App prüfen, Prüfende eintragen, Meldungen erledigen.
stand: 2026-12-24
---

# Die Sprachen der Lern-App prüfen

Für Menschen, die Deutsch, Türkisch oder Arabisch als Muttersprache sprechen oder sehr gut können. Ein Computer hat die Sätze der Lern-App
geschrieben. Sie lesen eine Auswahl davon und sagen, ob man das wirklich so sagt.

Ab [Kapitel 5](#pruefende) geht es um die Aufgaben der Redaktion.

<!-- intern -->

Recht `lernapp.bearbeiten`: Rolle „Bildung“ oder Administration. Je Sprache mindestens zwei Personen (LM-01), geschätzt 60 Stunden je Sprache,
verteilt auf mehrere. Die Texte der Prüfoberfläche auf Türkisch und Arabisch sind Entwürfe. Befunde übernimmt die Technik mit
`pnpm lernapp:export-korrekturen` und der Inhalts-Pipeline; eine Korrektur eines Menschen ist danach eingefroren, kein neuer KI-Entwurf
überschreibt sie. Hinweis der Sicherheitsprüfung S-L3, H-8: Auch die Administration darf prüfen, wenn unter „Prüfende“ eine Sprache für sie
eingetragen ist, und kann sich selbst eintragen. Mit dem Vorstand vereinbaren, dass sie es nicht tut; jede Änderung steht im Protokoll.

Das Bild zum Beurteilen zeigt die offene Stichprobe der Vorführung (Prüfsprache Türkisch bei der Administration).

<!-- /intern -->

## 1. Was soll ich heute prüfen? {#warteschlange}

Öffnen Sie die [Sprachprüfung](/verwaltung/lernapp/sprachpruefung). Unter „Warteschlange“ stehen alle Einheiten in Ihren Sprachen.

1. Oben können Sie wählen, ob die Seite Deutsch, Türkisch oder Arabisch ist.
2. Steht bei einer Einheit schon „Stichprobe öffnen“, tippen Sie darauf. Dort hat jemand angefangen.
3. Sonst tippen Sie auf „Stichprobe ziehen“. Die Website sucht dann Einträge zum Prüfen aus. Danach steht dort „Stichprobe öffnen“.

**Gut zu wissen**

- Unter dem Namen jeder Einheit steht ein Kürzel. „ar.a1.e03“ heißt: Arabisch, Stufe A1, Einheit 3.
- „Zieltext“ ist die Sprache, die man lernt. „Übersetzung“ ist die Erklärung dazu. „Audio“ sind Aufnahmen.
- Sie prüfen nur einen Teil, mindestens 20 Einträge. Alles, was Lernende gemeldet haben, ist immer dabei.

## 2. Wie prüfe ich einen Eintrag? {#beurteilen}

![Ein türkischer Satz groß auf dem Blatt, darüber die Reihe der nummerierten Sterne, darunter die drei Urteile](bild:sprachpruefung-beurteilen)

Oben laufen alle Einträge als Sterne mit Nummern durch. Darunter liegt der Eintrag, der gerade dran ist.

1. Lesen Sie den Text und die Übersetzung. Bei Audio tippen Sie auf „Anhören“.
2. Fragen Sie sich: Stimmt das? Und würde man es im Alltag so sagen?
3. Wählen Sie „In Ordnung“, „Korrektur“ oder „Abgelehnt“.
4. Ist etwas falsch, wählen Sie auch die „Fehlerkategorie“. Bei „Korrektur“ schreiben Sie die richtige Fassung in „Korrekturvorschlag“.
5. Tippen Sie auf „Urteil speichern“. Der nächste offene Eintrag kommt von selbst.

**Gut zu wissen**

- Stehen „Weitere angenommene Fassungen“ dabei, lesen Sie auch diese. Die App lässt sie als richtige Antwort gelten.
- Sie sind unsicher? Schreiben Sie es in den „Kommentar“.
- Schreiben Sie keine Namen in den Kommentar, auch nicht den einer Kollegin.

### Welches Urteil passt? {#urteile}

| Ihr Urteil   | Wann                                                         | Das gehört dazu                        |
| ------------ | ------------------------------------------------------------ | -------------------------------------- |
| „In Ordnung“ | Der Eintrag ist richtig und klingt natürlich                 | Nichts weiter                          |
| „Korrektur“  | Fast richtig, und Sie wissen, wie es heißen muss             | Fehlerkategorie und Korrekturvorschlag |
| „Abgelehnt“  | Falsch oder unpassend, und es lässt sich nicht leicht ändern | Fehlerkategorie                        |

Fehler bei Bedeutung, Grammatik oder Aussprache gelten als kritisch, ebenso alles Anstößige. Dann verschwindet der Eintrag sofort aus der App, bis
er verbessert ist. Natürlichkeit und Zeichensetzung gelten als leicht.

**„Abgelehnt“** verbirgt den Eintrag immer sofort, mit jeder Kategorie, auch einer leichten.

Kommen Alkohol, Schweinefleisch oder Ähnliches vor, als wäre es selbstverständlich, nehmen Sie „Anstößig“.

### Die Seite nimmt meinen Text nicht an {#religioese-formel}

Enthält Ihr Vorschlag eine religiöse Formel oder eine geschützte Wortfolge aus den religiösen Texten, speichert die Seite ihn nicht. Solche Einträge
bearbeiten nur Imam und Hoca.

1. Wählen Sie „Abgelehnt“ und eine Fehlerkategorie.
2. Beschreiben Sie die Stelle im Kommentar mit eigenen Worten, zum Beispiel „zweites Wort“, **ohne die Formel oder die Wortfolge zu zitieren**.
3. Tippen Sie auf „Urteil speichern“.

### Schneller mit der Tastatur {#tasten}

Neben dem Eintrag steht „Tastenkürzel verwenden“. Das Häkchen ist schon gesetzt. Tippen Sie einmal in den Eintrag, dann gehen diese Tasten.

| Taste | Was passiert                              |
| ----- | ----------------------------------------- |
| `1`   | In Ordnung, und der nächste Eintrag kommt |
| `2`   | Korrektur                                 |
| `3`   | Abgelehnt                                 |
| `N`   | Nächster Eintrag                          |
| `P`   | Vorheriger Eintrag                        |

In einem Textfeld schreiben die Tasten ganz normal.

## 3. Was passiert, wenn ich fertig bin? {#ergebnis}

Sind alle Einträge beurteilt, rechnet die Website das Ergebnis selbst aus.

- **„bestanden“:** Es gab keinen kritischen Fehler und höchstens zwei leichte je 20 Einträge. In der App verschwindet der Hinweis „Noch nicht von
  Muttersprachlern geprüft.“
- **„nachbessern“:** Es gab mehr Fehler. Die Redaktion sucht dieselben Fehler in der ganzen Einheit. Danach gibt es eine neue Stichprobe.

Steht „Inhalt seitdem geändert“ dabei, gibt es einen neuen Text. Dann können Sie wieder eine Stichprobe ziehen.

**Gut zu wissen**

- Mit „Ergebnis ansehen“ öffnen Sie eine fertige Stichprobe noch einmal.
- Bei den ersten drei Einheiten einer Sprache prüfen Sie mehr Einträge. Das heißt auf der Seite „Einlauf“.
- Sätze mit religiösem Bezug prüfen zusätzlich Imam und Hoca. Vorher zeigt die App sie nicht, auch wenn Sie „In Ordnung“ wählen.

## 4. Zum ersten Mal anmelden {#erste-anmeldung}

Sie bekommen eine Einladung per E-Mail. Legen Sie Ihr Telefon bereit: Sie brauchen eine App, die Zahlencodes anzeigt (Authentifizierungs-App).

1. Tippen Sie auf den Link in der E-Mail.
2. Denken Sie sich ein Passwort mit mindestens 12 Zeichen aus.
3. Verbinden Sie die App mit dem Bild auf dem Bildschirm und geben Sie den Code aus der App ein.
4. Schreiben Sie die 10 Ersatzcodes auf Papier. Sie helfen, wenn das Telefon weg ist.
5. Melden Sie sich in der [Verwaltung](/verwaltung) an. Sie landen gleich in der Sprachprüfung.

## 5. Für die Redaktion: Wer darf welche Sprache prüfen? {#pruefende}

Zuerst braucht die Person ein Konto mit der Rolle „Sprachprüfung“. Das legen Sie unter [Benutzer](/verwaltung/benutzer) an. Öffnen Sie danach
[Prüfende](/verwaltung/lernapp/pruefende).

1. Wählen Sie bei der Person zu jeder Sprache „Muttersprache“, „sehr gut“ oder „keine“.
2. Tippen Sie auf „Prüfsprachen speichern“.

![Eine Person mit den drei Sprachen, bei Türkisch steht „Muttersprache“, darunter der Knopf „Prüfsprachen speichern“](bild:sprachpruefung-pruefende)

**Gut zu wissen**

- Die Person sieht danach nur Einheiten in diesen Sprachen.
- Suchen Sie für jede Sprache mindestens zwei Personen.
- Tragen Sie sich nicht selbst ein, nur damit es schneller geht. Prüfen sollen Menschen, die mit der Sprache leben.

## 6. Für die Redaktion: Jemand hat einen Fehler gemeldet {#meldungen}

Lernende können in der App auf „Fehler melden“ tippen. Öffnen Sie [Meldungen](/verwaltung/lernapp/meldungen).

1. Lesen Sie die Aufgabe, den Grund und die Lösung.
2. War die Antwort auch richtig, schreiben Sie sie in „Weitere richtige Fassung“ und tippen auf „Fassung ergänzen“.
3. Ist der Eintrag falsch, tippen Sie auf den Knopf „Aufgabe sperren“ oder „Eintrag sperren“ und dann auf „Ja, sperren“.
4. Ist alles richtig, tippen Sie auf „Ohne Änderung erledigen“.

**Gut zu wissen**

- Wer gemeldet hat, sehen Sie nicht.
- Was Sie sperren, verschwindet sofort aus der App. Unter „Gesperrt“ holen Sie es mit „Wieder freigeben“ zurück.

### Wo stehen die Korrekturen der Prüfenden? {#befunde}

Unter [Befunde](/verwaltung/lernapp/befunde), ohne Namen. Dort sehen Sie jeden Vorschlag, jede Ablehnung und jeden Kommentar. Sie müssen dort
nichts eintippen: Die technische Betreuung übernimmt die Korrekturen in die nächste Fassung.

## 7. Es klappt etwas nicht {#hilfe}

| Was ist los?                                             | Das hilft                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| „Für Sie ist noch keine Prüfsprache hinterlegt.“         | Die Redaktion trägt Ihre Sprache unter „Prüfende“ ein                                |
| „Zurzeit wartet nichts in Ihren Prüfsprachen.“           | Alles ist geprüft, oder es gibt in dieser Sprache noch nichts                        |
| „Zum aktuellen Stand gibt es schon eine Stichprobe.“     | Eine neue gibt es erst, wenn sich der Text ändert                                    |
| „Bitte eine Fehlerkategorie wählen.“                     | Bei „Korrektur“ und „Abgelehnt“ gehört sie dazu                                      |
| „Der Clip lässt sich nicht laden.“                       | Die Seite neu laden. Hilft das nicht, der Redaktion Bescheid geben                   |
| „Dieser Eintrag ist inzwischen gesperrt oder entfernt …“ | Er zählt nicht. Tippen Sie auf „Nächster Eintrag“                                    |
| Das Telefon ist weg und damit der Code                   | Beim Anmelden einen Ersatzcode nehmen. Gibt es keinen mehr, hilft die Administration |

Die Gemeinde erreichen Sie unter [Kontakt](/kontakt).
