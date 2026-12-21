# ADR 0054: Anmeldeformular wie auf Papier, Schülertabelle und Lehrplan-Planer

Datum: 21.12.2026 · Status: angenommen · Bezug: ADR 0016 (Sprache der Verwaltung), ADR 0019 (Migrationen nur additiv),
ADR 0026 (Gemeinde-Plattform), ADR 0043 (ohne Druck), ADR 0052 (Vorführung mit Testzugang)

## Anlass

Auftrag des Nutzers: „Anmeldeformular digitalisieren sowie auch Lehrplan-Planer mit Drag and Drop usw. Finalisieren,
Datenbank vorbereiten und Excel-like ready. Fertig machen und bereitstellen, spielerisch und einfach zu nutzen.“
Grundlage sind das Papierformular der Bildungsarbeit („Öğrenci kayıt formu / Anmeldeformular Schüler-Mitgliedschaft“:
Kurs mit Monatsbeitrag, Schülerdaten, Mutter und Vater mit Telefon, Allergien/chronische Erkrankungen, SEPA-Lastschrift,
Unterschrift, Schüler-Mitgliedsnummer) und die bisherige Google-Tabelle der Gemeinde (Reiter Eğitimciler, Anasınıfı,
Erkek, Kızlar; Zähler je Klasse Hazırlık/TE/OÖ; Spalten wie „Form geri geldi mi?“, „Kaydını sildirenler“, datierte
Notizen, Hastalık/Alerji). Inhalte der Screenshots (echte Namen, Nummern) sind nirgends übernommen.

## Entscheidung

### 1. Ein Anmeldeformular – die vorhandene Schüler-Voranmeldung wächst mit

Kein zweites Formular: `/bildung/voranmeldung` (tr `/egitim/on-kayit`, en `/education/pre-registration`) bleibt der
Weg, mit denselben Schutzmechanismen (ALTCHA, Ratenbegrenzung, Honigtopf, Verschlüsselung, Einwilligungsprotokoll,
Mails ohne Daten).

- **Immer:** Je Elternteil die Rolle (Mutter, Vater, andere sorgeberechtigte Person), vorbelegt wie auf dem Papier
  (1 = Mutter, 2 = Vater). Die Felder `eltern1*`/`eltern2*` bleiben; die Aufnahme liest sie wie bisher.
- **Mit dem Schalter `anmeldung_beitrag`** (Vorführung an, Produktion aus, beim Bau ausgewertet – die Seite bleibt
  statisch, die Action prüft denselben Schalter) sechs statt vier Schritte:
  - Klassenwahl mit den Namen des Papiers und dem Monatsbeitrag (`KURSBEITRAG_CENT` in `lib/lernen/schueler.ts`:
    25 € / 20 € / 20 €; Quelle: Papierformular, Bestätigung M-125).
  - **Gesundheit:** freiwilliges Feld (höchstens 500 Zeichen) mit eigener, nicht vorangekreuzter Einwilligung nach
    Art. 9 Abs. 2 lit. a DSGVO. Wer etwas einträgt, muss eigens einwilligen oder das Feld wieder leeren; ohne Angaben geht
    die Anmeldung ohne diese Einwilligung (keine Kopplung an die Anmeldung).
  - **Beitrag:** Zahlungsweise fest „monatlich per Bankeinzug (SEPA-Lastschrift)“, Kontoinhaber/in, Bank, IBAN (Prüfziffer,
    normalisiert gespeichert; nur Länder des SEPA-Raums laut European Payments Council) und das SEPA-Mandat als
    Pflicht-Einwilligung im Wortlaut des Papiers.
  - Letzter Schritt zusätzlich „Ich bin mit der Anmeldung meines Kindes einverstanden.“ Datum und Uhrzeit ersetzen die
    Unterschrift; sie werden automatisch gespeichert.
- Einwilligungen werden je Schlüssel (`voranmeldung.einwilligung.*`, neu `anmeldung`, `sepa`, `gesundheit`) mit SHA-256
  des angezeigten Textes protokolliert, beim Mandat Erklärung und Hinweis zur Erstattung zusammen. Bei der Aufnahme gehen
  sie mit Zeitpunkt, Textfassung (SHA-256) und Sprache in die verschlüsselten Daten der Lernenden über (`einwilligungen`),
  damit der Nachweis die Löschung des Eingangs überdauert. Der Wortlaut von „Kontakt“ und „Datenschutz“ bleibt wie bisher:
  Die Datenschutzerklärung zitiert ihn wörtlich.
- Datenauskunft „Daten exportieren“ in „Mein Bereich“ (Art. 15): Die volle IBAN steht in keiner Datei. Bestätigte Eltern
  erhalten Gesundheitsangaben und Mandat (IBAN gekürzt), ein unbestätigter Bezug (Vier-Augen-Freigabe steht aus) keins von
  beiden. Zum eigenen Datensatz erhält eine Person unter 16 weder Mandat noch Gesundheitsangaben noch Notizen. Maßgeblich
  ist das Alter (`einwilligungsLage`), nicht die Kontoart: Auch ein Kinderkonto bekommt ab dem 16. Geburtstag (ohne bekanntes Geburtsdatum nur ein eigenes Konto) die eigenen
  Gesundheitsangaben und Notizen, das Mandat (Bankverbindung der Eltern) aber nie. Notizen der Verwaltung (Text und Datum,
  ohne Autor) stehen dort, wo auch Gesundheitsangaben stehen dürfen; Mitgliedsnummer, „Formular zurück“ und Abmeldetag
  stehen immer darin.
- Die Website **bucht nichts ab**: kein Zahlungsdienst, keine Lastschriftdateien. Der Einzug bleibt bei der Bank des
  Vereins. Gläubiger-ID, Mandatsreferenz und verbindlicher Mandatstext fehlen (M-127, M-128) – deshalb ist der Schalter
  in der Produktion aus.

### 2. Schülertabelle in der Verwaltung (wie die Google-Tabelle, nur sicherer)

`/verwaltung/lernende/tabelle` (Recht `lernende.lesen`, Schalter `lernplattform`):

- Reiter wie bisher mit Zahl: Alle, Kindergarten (Anasınıfı), Jungen (Erkek), Mädchen (Kızlar), Abgemeldet und – mit
  `gemeindekonto.lesen` – Lehrkräfte (Eğitimciler, nur lesen). Zähler-Kacheln je Klasse als Schnellfilter, Klasse „OÖ“
  (`oo`) nur in der Verwaltung (Bedeutung offen, M-126).
- Sortieren, Filter je Spalte, Suche, Ansicht in der Adresse; Kopfzeile und Namensspalte kleben.
- **Bearbeiten in der Zelle** (Recht `lernende.bearbeiten`): Doppelklick, Enter, F2 oder Lostippen; Enter/Tab speichert,
  Esc bricht ab, Pfeiltasten wandern (roving tabindex). Jede Zelle wird sofort gespeichert (optimistisch, bei Fehler
  zurück). Vor- und Nachname ziehen den Anzeigenamen mit (auch im Kinderkonto, das Chat und Lern-App zeigen), das
  Geburtsdatum den Tag des 16. Geburtstags. **E-Mail-Adressen nie in der Tabelle** (Vier-Augen-Regel der
  Eltern-Freigabe bleibt in der Detailansicht); von Hand erfasste Eltern tragen `quelle: 'verwaltung'` und sparen die
  Freigabe nie. Gesundheit bearbeitet ein Textbereich (Umschalt + Enter = neue Zeile, Zeilenumbrüche bleiben). Gespeichert
  wird nur eine echte Änderung; ein unvollständiges Datum speichert nie, auch nicht als leeres.
- Neue Spalten im Klartext ohne Personenbezug an `lernende`: `mitgliedsnummer` (eindeutig, Schema offen M-127),
  `formular_zurueck_am`, `abgemeldet_am`. Datierte Notizen in `lernende_notiz` (verschlüsselt, Kaskade mit der/dem
  Lernenden).
- Abmelden/Wiederaufnehmen mit denselben Folgen wie der Austritt in der Detailansicht (geteilte Logik
  `lib/lernen/austritt.ts`: Gruppen enden, Abgaben lösen sich, Löschfrist 12 Monate).
- „Schüler/in hinzufügen“ für Papierformulare (Recht `lernende.aufnehmen`).
- **Import aus der Google-Tabelle** (`/verwaltung/lernende/import`, Recht `lernende.aufnehmen`): CSV je Reiter, Kopfzeile
  wird erkannt (türkisch mit und ohne Sonderzeichen, deutsch), Zuordnung änderbar, Geschlecht/Klasse für die ganze Datei
  wählbar, Vorschau ohne Speichern, Übernehmen prüft erneut auf dem Server; Dubletten und fehlerhafte Zeilen werden
  übersprungen und gezeigt. Höchstens 2 MB und 2000 Zeilen.
  - **Gesundheitsangaben** ordnet der Import nie selbst zu. Wer die Spalte von Hand zuordnet (nur mit Schalter
    `anmeldung_beitrag`), bestätigt in der Vorschau, dass für alle übernommenen Angaben eine unterschriebene Einwilligung
    der Eltern vorliegt; ohne das Häkchen lehnt der Server ab. Je Zeile mit Angabe entsteht der Nachweis
    `voranmeldung.einwilligung.gesundheit` mit dem Zeitpunkt der Übernahme und `quelle: 'papier'`.
  - **Geburtsdaten mit Schrägstrich:** Die Vorschau bietet Tag/Monat/Jahr und Monat/Tag/Jahr an, vorausgewählt nach der
    Erkennung über die ganze Datei; ist sie unklar, warnt sie. Die Wahl gilt auch beim Übernehmen. Daten mit Punkt oder
    Bindestrich und ISO-Daten sind eindeutig; mischt eine Datei beide Schreibweisen, bleiben mehrdeutige Daten Fehler.
- **Export** (`/verwaltung/lernende/export`) der sichtbaren Ansicht als CSV (BOM, Semikolon, Formelschutz) – ohne
  Gesundheitsangaben, ohne IBAN (nur „SEPA-Mandat ja/nein“), ohne Notizen. Suche, Filter und Sortierung wirken dort nur
  über Spalten, die auch in der Datei stehen (`exportSpalten`): Sonst wäre schon die Auswahl der Zeilen die Angabe („alle
  Kinder mit Asthma“). Enthält die Datei wegen Suche oder Filter andere Zeilen als die Tabelle, sagt die Tabelle es
  mit der Zahl der Zeilen; eine Sortierung nach Gesundheit oder Notiz entfällt in der Datei. Das Audit
  nennt nur die Namen der wirksamen Filter und ob gesucht wurde, nie Werte.
- **Bankverbindung:** in Tabelle und Detail nur maskiert; die volle IBAN nur mit dem neuen Recht
  `lernende.bankdaten.lesen` (Bildung, Administration) und mit Audit-Eintrag.

**Abweichung von der bisherigen Regel „Liste nur mit Anzeigenamen“:** Die Liste der Lernenden zeigt weiter nur den
Anzeigenamen. Die Tabelle entschlüsselt dagegen alle Datensätze, weil genau das die Arbeit der Bildungsarbeit ist (bisher
in einer Google-Tabelle ohne Protokoll). Ausgleich: eigenes Recht zum Lesen wie die Detailansicht, **ein** Audit-Eintrag
`lernende.tabelle_gelesen` mit der Anzahl je Aufruf, Audit für jede Änderung, jeden Export, Import, jede Notiz und jedes
Anzeigen einer IBAN – stets ohne Personendaten (nur Feldnamen und Anzahlen). Gesundheit und SEPA erscheinen nur mit dem
Schalter `anmeldung_beitrag`.

### 3. Lehrplan-Planer mit Ziehen und Ablegen

`/verwaltung/lehrplan/planer?gruppe=<id>` (Lesen mit `gruppe.lesen`, Ändern mit `lehrplan.bearbeiten`, Schalter
`lernplattform`); Einstiege von der Lehrplan-Seite und der Gruppe.

- Links die Stufen-Karten der Kursart der Gruppe, rechts die Unterrichtstermine nach Monat und Kalenderwoche; ausgefallene
  Termine sind markiert und nicht belegbar. Mehrere Stufen je Termin (Reihenfolge `position`), dazu ein freies Thema
  (`unterrichtstermin.thema`, bisher ungenutzt, höchstens 200 Zeichen). Eine Stufe darf mehrere Termine belegen.
- Neue Tabelle `unterrichtsplan` (Termin ↔ Stufe, Kaskade an beiden Seiten). Die Planung berührt den Lernfortschritt nie.
- **Ziehen** mit Pointer Events ohne neue Bibliothek (`components/verwaltung/lernen/ziehen.ts`): Maus, Finger, Stift;
  Griff mit `touch-none`, Start erst nach einigen Pixeln, Geisterbild per `transform`, Mitscrollen am Rand, Esc bricht ab.
- **Ziehen ist nie nötig** (WCAG 2.5.7, 2.1.1): „Einplanen in …“ mit vorgewähltem nächstem freien Termin, „Früher“,
  „Später“, „Herausnehmen“ je Chip (Symbol mit sichtbarem Text, 48 px hoch), Alt + Pfeil und Entf; der Fokus bleibt am bewegten Element, jede Änderung wird
  angesagt.
- Spielerisch und ohne Druck (ADR 0043): Fortschrittsbalken, kurzer Auftritt beim Ablegen (ohne Bewegung bei
  `prefers-reduced-motion`), „Automatisch verteilen“ (offene Stufen in Lehrplan-Reihenfolge gleichmäßig auf freie künftige
  Termine) mit Rückgängig, „Alles leeren“ mit Bestätigung.
- Haben zwei Personen dieselbe Gruppe offen, gewinnt nicht still die letzte: Die Seite schickt den Stand mit, den sie
  geladen hat; hat inzwischen jemand anderes gespeichert, antwortet die Action „veraltet“ und ändert nichts. Der Stand
  umfasst Einträge, Themen und den Ausfall der gezeigten Termine. Kommt die Antwort nicht an (Netz, Server), sagt der Planer
  das, und der ungespeicherte Plan bleibt stehen.
- **Gesammelt speichern** über die klebende Leiste. Die Action `planSpeichern` prüft Recht, Schalter, Zod (Grenzen 400
  Termine, 20 Stufen je Termin, Thema 200), dass Termine zur Gruppe und Stufen zu ihrer Kursart gehören und keine Stufe
  auf einem ausgefallenen Termin steht; sie ersetzt unter einer Sperre je Gruppe (`pg_advisory_xact_lock`) nur den Plan
  der übergebenen Termine. Audit `lehrplan.geaendert` mit `{ aenderung: 'geplant', anzahl }`.
- Lehrkräfte sehen in „Mein Bereich“ bei den Terminen ihrer Gruppe die eingeplanten Stufen und das Thema (nur lesen).

### 4. Vorführung (ADR 0052)

- `scripts/beispielkonten.ts` legt ohne Präfix 22 ausgedachte Schülerinnen und Schüler an (Nachnamen Örnek, Deneme,
  Muster, Probe; Telefon 0000 …; IBAN nur das Beispiel der Bundesbank; Notizen und Gesundheitsangaben mit „[Beispiel]“)
  und plant Elifbe-Stufen auf die nächsten Termine der Beispielgruppe.
- Das öffentliche Formular zeigt in der Vorführung einen Kasten „Testversion“ mit der Beispiel-IBAN; der Server nimmt
  dort **nur** Beispiel-IBANs an (`nurBeispielIban`).
- **ALTCHA in der Vorführung:** Ohne `ALTCHA_GEHEIMNIS` nimmt ALTCHA den öffentlichen `VORFUEHRUNG_SCHLUESSEL` (wie die
  Verschlüsselung, ADR 0052). Ohne das ließ sich auf der Testadresse kein Formular absenden (`/api/altcha` → 503). Weil der
  Schlüssel öffentlich ist, schützt ALTCHA dort **nicht** gegen gezielte Massen-Einsendungen (wer ihn kennt, signiert sich
  Aufgaben selbst); es wirkt nur die Ratenbegrenzung. Echten Schutz auf der Testadresse gibt `ALTCHA_GEHEIMNIS` in der
  Vercel-Umgebung (hat Vorrang). Mit `DATABASE_URL` greift der Rückfall nie (`vorfuehrung()` ist dann falsch); Unit-Test
  `tests/unit/anmeldung-altcha-vorfuehrung.test.ts`.
- Alle öffentlichen Formulare (die sieben der Website und „Registrieren“) zeigen in der Vorführung oben einen Hinweis
  „Testversion – bitte nur ausgedachte Beispieldaten“ (`FormularTestHinweis`), denn ihre Eingänge sind dort für alle
  Testzugänge derselben Instanz lesbar. Die Fehlermeldung der Lern-App sendet nur Aufgabe und Kategorie und braucht ihn
  nicht.

## Grenzen

- Kein Lastschrifteinzug, keine Zahlungsübersicht, keine Mahnungen. Beiträge stehen nur als Information im Formular.
- Gesundheitsangaben sehen in der Verwaltung alle mit `lernende.lesen` bzw. dem Leserecht auf Voranmeldungen (Bildung,
  Administration), Lehrkräfte nicht. Eine feinere Grenze ist eine Entscheidung nach M-129.
- Datenschutzerklärung und Verarbeitungsverzeichnis nennen Gesundheits- und Bankdaten noch nicht (M-129); deshalb
  Schalter `anmeldung_beitrag` im Betrieb aus.
- Die Tabelle lädt alle Lernenden auf einmal (für die Größe einer Gemeinde gedacht: einige hundert Zeilen).

## Vor dem echten Betrieb

M-125 (Beiträge), M-127/M-128 (Mitgliedsnummer, Gläubiger-ID, Mandatstext, Bank), M-129 (Einwilligung Gesundheit, DSFA,
Datenschutzerklärung), M-130 (Umzug aus der Google-Tabelle und Löschung dort), M-132 (Übersetzungen). Danach in Vercel
`FUNKTION_ANMELDUNG_BEITRAG=an` setzen und neu bereitstellen – die Formularseite wertet den Schalter beim Bau aus; das
Startklar-Cockpit zeigt ihn nur an, umlegen lässt er sich dort nicht.

## Prüfung

Siehe `_lauf/belege/anmeldung-tabelle-planer/BERICHT.md`.
