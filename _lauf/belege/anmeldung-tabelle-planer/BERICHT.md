# Bericht: Anmeldeformular, Schülertabelle und Lehrplan-Planer (21.12.2026)

Entscheidung und Grenzen: `web/docs/adr/0054-anmeldung-schuelertabelle-planer.md` · Handbuch: `web/docs/handbuch/bildung.md` ·
offene Punkte für Menschen: `_lauf/MENSCHEN.md` § 11 (M-125 bis M-133)

## 1. Auftrag

Das Papier-Anmeldeformular der Bildungsarbeit digitalisieren, eine Schülertabelle bauen, die sich wie Excel bedient (statt
der bisherigen Google-Tabelle), einen Lehrplan-Planer mit Ziehen und Ablegen, die Datenbank dafür vorbereiten, alles
fertigstellen und live bereitstellen – spielerisch und einfach zu nutzen.

## 2. Ergebnis

- **Anmeldeformular** (`/bildung/voranmeldung`, de/tr/en): die Angaben des Papierformulars in sechs kurzen Schritten – Kind
  und Klasse mit Monatsbeitrag, Mutter/Vater, Gesundheit (freiwillig, eigene Einwilligung), SEPA-Lastschriftmandat,
  Einwilligungen, Zusammenfassung. In der Produktion bleiben Gesundheit und Beitrag aus (Schalter `anmeldung_beitrag`),
  bis M-125, M-128 und M-129 geklärt sind; dann hat das Formular vier Schritte.
- **Schülertabelle** (`/verwaltung/lernende/tabelle`): Reiter und Zähler wie gewohnt, Bearbeiten in der Zelle, Pfeiltasten,
  Filter je Spalte, Suche, Notizen, Abmelden und Wiederaufnehmen, Import aus CSV mit Vorschau, Export als CSV ohne
  Gesundheit, IBAN und Notizen.
- **Lehrplan-Planer** (`/verwaltung/lehrplan/planer`): Stufen auf Termine ziehen (Maus, Finger, Stift), jeder Schritt auch
  ohne Ziehen, automatisch verteilen, rückgängig, gesammelt speichern. Lehrkräfte sehen den Plan in „Mein Bereich“.
- **Datenbank:** Migration 0025 (nur Ergänzungen: drei Spalten an `lernende`, Tabellen `lernende_notiz` und
  `unterrichtsplan`), geprüft auf PGlite (PostgreSQL 19) und auf PostgreSQL 16.
- **Testversion:** 22 ausgedachte Schülerinnen und Schüler und ein Beispielplan. Aus der echten Tabelle wurde nichts
  übernommen – kein Name, keine Nummer, auch nicht in Tests oder Doku.
- **Nebenbei behoben:** Auf der Testadresse ließ sich bisher kein Formular absenden (`/api/altcha` → 503). Jetzt geht es;
  jedes öffentliche Formular bittet dort sichtbar um ausgedachte Daten.

## 3. Unabhängige Gegenprüfung

Zwei Runden mit unabhängigen Prüfern, jeder Befund von einem weiteren Prüfer am Code bestätigt oder widerlegt, jede
Behebung von einem dritten nachgeprüft.

- **Runde 1:** 20 bestätigte Befunde, alle behoben.
- **Runde 2:** 25 Meldungen, davon 23 bestätigt (nach Zusammenlegen der doppelten 20), 2 widerlegt. Alle behoben. Die
  wichtigsten:
  - Der CSV-Export ließ sich über Suche und Filter auf eine Erkrankung eingrenzen und wäre so zur Liste „alle Kinder mit …“
    geworden. Jetzt wirken dort nur Spalten, die auch in der Datei stehen; die Tabelle sagt es.
  - Der Import übernahm die Spalte „Hastalık, Alerji“ von selbst. Jetzt nur noch von Hand zugeordnet und mit bestätigter
    Einwilligung der Eltern, die als Nachweis gespeichert wird.
  - Der Einwilligungstext „Datenschutz“ war umformuliert, obwohl die Datenschutzerklärung ihn wörtlich zitiert. Der
    bisherige Wortlaut steht wieder da.
  - Ein halb ausgefülltes Geburtsdatum löschte das alte. Jetzt wird es nie gespeichert.
  - Ein Netzabbruch beim Speichern des Planers verwarf den ganzen Plan. Jetzt bleibt er stehen.
- **Nachprüfung der Behebungen:** 14 von 14 Code-Punkten bestätigt. Fünf Randnotizen daraus sind ebenfalls erledigt:
  Rechtschreibprüfung in Gesundheits- und Notizfeldern aus (manche Browser senden den Text an ihren Anbieter), ein
  fehlender Text samt Test, der solche Lücken künftig findet, Übernahme erst nach erneutem Prüfen, klarere Texte zur
  Datumsschreibweise. Offen für Menschen: M-133.
- **Letzter Blick auf die eigenen Nachbesserungen** (zwei Prüfer, jeder Befund gegengeprüft): 9 bestätigt, alle behoben.
  Der wichtigste: Nach einer Fehlermeldung im Import zeigten alle Spalten „nicht übernehmen“, obwohl die Zuordnung noch
  galt. Jetzt bleibt stehen, was gewählt war.

## 4. Nebenbei gefunden: Fehler aus dem Stack-Upgrade

Der Upgrade-Bericht vom selben Tag nannte die E2E-Tests gegen eine echte Datenbank als nicht gelaufen. Das ist nachgeholt:
alle 1156 Tests der Website und Verwaltung (ohne den Ordner `lernapp`) gegen PostgreSQL 16. Erster Lauf: 1030 bestanden, 111 übersprungen (Projekt
oder Uhrzeit), 10 rot, 5 dadurch nicht gelaufen. Ursachen:

- **Zweiter Faktor (echter Fehler, nur mit echter Datenbank):** Wer ihn einrichtete, flog sofort wieder auf die
  Anmeldeseite. Better Auth gibt der neuen Sitzung seit 1.7.29 den Beginn der alten, und unser Aufräumen beendete sie mit.
  Behoben, mit Integrationstest gegen echtes Better Auth. Dabei zwei verwandte Lücken geschlossen: eine Anmeldung genau
  während der Einrichtung bekommt keine Sitzung ohne Code; „Passwort ändern“ und „Abschalten“ in „Mein Bereich“ springen
  nicht mehr zur Anmeldung.
- **Namen für Bildschirmleser (4 Stellen):** Der Name enthielt den sichtbaren Text nicht; axe prüft das seit 4.14.
  Behoben: Elifbe-Fundstelle (tr), Hatim „Lesen“, „Diese Fassung zurückholen“, „Bezug beenden“.
- **Veraltete Tests:** zwei feste Daten in der Vergangenheit, zwei mit dem alten Namen der Sprachwahl, einer maß mitten in
  einer Einblendung, einer suchte Medien im falschen Ordner. Angepasst, keine Prüfung abgeschwächt.

## 5. Prüfungen am Endstand

- `pnpm typen` (TypeScript 6), ESLint im ganzen Projekt ohne Warnung, `pnpm sprachen:pruefen` vollständig.
- Unit: 247 Dateien, 4397 Tests. Integration vollständig: 104 Dateien, 4195 Tests (2 übersprungen, 2 erwartet rot).
- E2E gegen PostgreSQL 16 mit `FUNKTION_ANMELDUNG_BEITRAG=an`, zweiter Lauf nach den Behebungen über alle betroffenen
  Specs: 167 bestanden, 0 rot. Darin die ganze Lernkette (Voranmeldung → Aufnahme → Einladung → Kinderzugang →
  Anwesenheit) und neu Passwortwechsel und zweiter Faktor in „Mein Bereich“. Übersprungen: Telefon-Doppel der
  Verwaltungsabläufe und das Senden im Kinder-Chat (nur 08 bis 20 Uhr).
- Vorführbau wie auf Vercel ohne `DATABASE_URL`: grün; Vercel hat auch die Vorschau des Zweigs gebaut.
- Klick-Durchläufe im Vorführbau (Chromium, 1440, 900, 390 und 320 px, axe WCAG 2.2 AA): Formular mit fremder und mit
  Beispiel-IBAN, Tabelle (Bearbeiten, mehrzeilige Gesundheit, unvollständiges Datum, Notiz, Hinzufügen, IBAN erst nach
  Klick), Export mit Gesundheitsfilter, Import mit Datumswahl und Einwilligung, Planer mit Maus, Finger, Tastatur und
  Netzabbruch, Sicht der Lehrkraft, alle neun öffentlichen Formularseiten. Ein Befund (die Zelle unter dem offenen Editor
  war ein zweiter Tab-Stopp), behoben; sonst ohne Befund.
- Nicht geprüft: Safari und Firefox, echte Telefone.

## 6. Live

Ausgeliefert am 21.12.2026 (umutcantezgel-cpu/IGMG#10, Bau-Kennung `ab902b88d787`) auf https://igmg-wetzlarer.vercel.app
und dort mit ausgedachten Daten durchgeklickt: Voranmeldung mit Beispiel-IBAN bis zur Bestätigung; als `bildung` die
Schülertabelle (24 Zeilen, Zelle gespeichert, Export mit Gesundheitsfilter ohne Wirkung und ohne Gesundheit und IBAN) und
der Planer (4 → 8 von 8 Stufen verteilt, gespeichert). axe auf Formular, Tabelle, offenem Editor und Planer ohne Befund.
Startseite, Türkisch, Selbstpräsentation, Import und Elifbe antworten mit 200.

## 7. Was offen bleibt

- **Nur Menschen** (`_lauf/MENSCHEN.md` § 11): Beiträge bestätigen (M-125), Bedeutung von „OÖ“ (M-126), Schema der
  Mitgliedsnummer (M-127), Gläubiger-ID, Mandatstext und Bank (M-128), Gesundheitsangaben und Datenschutzerklärung (M-129),
  Umzug aus der Google-Tabelle und Löschung dort (M-130), Kontaktdaten (M-131), Übersetzungen (M-132), Notizen
  in der Datenauskunft (M-133).
- **Testadresse:** Änderungen bleiben dort nicht (ADR 0052). Dauerhaft wird es erst mit einer echten Datenbank
  (`DATABASE_URL`, `web/docs/GO-LIVE.md`).
