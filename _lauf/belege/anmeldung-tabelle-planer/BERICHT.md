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
  fehlender Text samt Test, der solche Lücken künftig findet, Übernahme von Gesundheitsangaben erst nach erneutem Prüfen,
  klarere Texte zur Datumsschreibweise. Offen für Menschen: M-133.

## 4. Prüfungen am Endstand

@@PRUEFUNGEN@@

## 5. Live

@@LIVE@@

## 6. Was offen bleibt

- **Nur Menschen** (`_lauf/MENSCHEN.md` § 11): Beiträge bestätigen (M-125), Bedeutung von „OÖ“ (M-126), Schema der
  Mitgliedsnummer (M-127), Gläubiger-ID, Mandatstext und Bank (M-128), Gesundheitsangaben und Datenschutzerklärung (M-129),
  Umzug aus der Google-Tabelle und Löschung dort (M-130), Kontaktdaten (M-131), Übersetzungen (M-132), Notizen
  in der Datenauskunft (M-133).
- **Testadresse:** Änderungen bleiben dort nicht (ADR 0052). Dauerhaft wird es erst mit einer echten Datenbank
  (`DATABASE_URL`, `web/docs/GO-LIVE.md`).
