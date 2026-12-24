# Handbuch für die Bildungsarbeit: Anmeldungen, Schülertabelle, Lehrplan-Planer

Für alle, die Schülerinnen und Schüler aufnehmen, die Schülerliste führen und den Unterricht planen. Du brauchst kein
Technikwissen. Die Schritte sind kurz.

**Stand:** 21.12.2026. Entscheidung und Grenzen: `web/docs/adr/0054-anmeldung-schuelertabelle-planer.md`. Bildschirmfotos
folgen (Marke **[Bildschirmfoto folgt]**). Schaltflächen stehen in „Anführungszeichen“.

## 1. Das Wichtigste in fünf Sätzen

1. Eltern melden ihr Kind im Internet an (Seite „Schüler-Voranmeldung“). Papierformulare tippst du in der Schülertabelle ab.
2. Die Schülertabelle ersetzt die Google-Tabelle. Jede Änderung ist sofort gespeichert und steht im Audit-Log.
3. Gesundheitsangaben und Bankverbindungen sind besonders geschützt: Sie gehen nie in einen Export der Verwaltung, die
   IBAN siehst du nur gekürzt (ganz nur mit eigenem Recht). Eltern bekommen sie in ihrer Datenauskunft (Art. 15) nur
   gekürzt.
4. Den Unterricht planst du im Lehrplan-Planer: Stufen auf Termine ziehen – oder per Auswahl einplanen.
5. Keine Daten von Kindern in Chats, Mails an Verteiler oder private Tabellen kopieren.

## 2. Anmeldungen aus dem Internet

1. Verwaltung → **„Eingänge“** → Art „Voranmeldung“. Die Liste zeigt keine Namen; erst die Detailansicht entschlüsselt.
   Nach **„Erledigt“** liegt im Balken schon der nächste Brief: **„Nächster Brief“** öffnet den, der am längsten wartet.
2. In der Detailansicht stehen alle Angaben, die Rolle der Eltern (Mutter, Vater, sorgeberechtigt), auf Wunsch
   Allergien/chronische Erkrankungen und das SEPA-Mandat (IBAN gekürzt).
3. Unter „Aufnahme“ wählst du die **Gruppe im Karteikasten** (mit Tag und Uhrzeit; Gruppen zum Wunschkurs stehen vorn) oder
   „Später zuordnen“. **„Aufnehmen“** legt die Karteikarte des Kindes an und lädt die Eltern ein.
4. Beitrag und Gesundheit fragt das Formular nur, wenn der Schalter **„Anmeldung: Kursbeitrag per SEPA-Lastschrift und
   Gesundheitsangaben“** an ist. Das Startklar-Cockpit zeigt nur, ob er an ist; umlegen lässt er sich dort nicht. Einschalten:
   in Vercel die Umgebungsvariable `FUNKTION_ANMELDUNG_BEITRAG=an` setzen und neu bereitstellen (die Formularseite wird beim
   Bau erzeugt). Im echten Betrieb bleibt er aus, bis Gläubiger-ID, Mandatstext und Datenschutz geklärt sind
   (`_lauf/MENSCHEN.md`, M-125 bis M-129).

## 3. Die Schülertabelle

Verwaltung → **„Lernende“** → Umschalter **„Tabelle“**. Ohne Umschalten zeigt „Lernende“ das Namensregister: oben je Gruppe ein Reiter, daneben die Suche nach dem Vornamen, darunter je Kind eine Zeile. Ein Tipp öffnet das Kind; dort stehen gleich unter dem Namen die Eltern zum Anrufen und Schreiben. [Bildschirmfoto folgt]

- **Reiter** wie bisher: Alle, Kindergarten (Anasınıfı), Jungen (Erkek), Mädchen (Kızlar), Abgemeldet, Lehrkräfte.
- **Kacheln** oben zählen je Klasse (Vorbereitung/Hazırlık, Grundkurs/TE, OÖ, Kindergarten, Gesamt). Antippen filtert.
- **Suchen und filtern:** Suchfeld über allem, darunter je Spalte ein Filter. Spaltenkopf antippen sortiert.
- **Bearbeiten:** Zelle doppelt antippen (oder Enter, F2 oder einfach lostippen), ändern, **Enter** oder **Tab** speichert,
  **Esc** bricht ab. Mit den Pfeiltasten gehst du von Zelle zu Zelle – wie in Excel. Ein Haken bei „Formular zurück“
  setzt das heutige Datum. In „Gesundheit“ beginnt Umschalt + Enter eine neue Zeile. Ein unvollständiges Geburtsdatum wird
  nie gespeichert: ganz ausfüllen, oder leeren mit Entf auf der Zelle.
- **Eltern:** Name, Telefon und Rolle in der Zelle „Elternteil 1/2“. E-Mail-Adressen änderst du nur in der Detailansicht
  (eine zweite Person gibt sie frei).
- **Notiz:** „Notiz“ in der Zeile – Datum und dein Kürzel kommen automatisch dazu. Keine Gesundheitsangaben und
  nichts über Dritte (etwa den anderen Elternteil) in Notizen: Bestätigte Eltern bekommen sie in ihrer Datenauskunft.
- **Abmelden:** „Abmelden …“ in der Zeile. Gruppen enden heute, die Daten werden 12 Monate später gelöscht.
  „Wieder aufnehmen …“ hebt das auf.
- **Papierformular abtippen:** **„Schüler/in hinzufügen“** – Name und Klasse genügen, den Rest direkt in der Zeile.
- **Ganzer Schirm:** rechts über der Tabelle (am Telefon im Menü mit den drei Punkten). Navigation und Kopf treten zurück, die
  Tabelle füllt den Schirm; noch einmal drücken bringt alles zurück.
- **Gitter zu:** Bevor du die Tabelle am Beamer oder im Videogespräch zeigst, drück **„Gitter zu“**. Gesundheit, SEPA, Notizen und die
  Telefonnummern der Eltern liegen dann hinter einem Gitter und lassen sich nicht bearbeiten. Der Stand bleibt auf deinem Gerät. Suche und
  Filter bleiben sichtbar: Such dann nicht nach einer Krankheit.
- **Angabe anzeigen:** Auf der Seite eines Kindes stehen die Gesundheitsangabe und die volle IBAN hinter einem Gitter. Beim Öffnen läuft eine
  Uhr von 30 Sekunden, danach geht es von selbst zu; **„Länger zeigen“** und **„Offen halten“** stehen daneben. Jedes Öffnen steht im Protokoll.
- **Export:** **„Als CSV exportieren“** speichert die angezeigte Ansicht für Excel – ohne Gesundheit, ohne IBAN, ohne
  Notizen. Suche und Filter über Gesundheit oder Notizen gelten für den Export nicht (sonst wäre schon die Liste eine
  Gesundheitsangabe); die Tabelle sagt es dann und nennt die Zahl der Zeilen in der Datei.

## 4. Umzug aus der Google-Tabelle

1. In Google Tabellen einen Reiter öffnen (z. B. „Kizlar“) → „Datei“ → „Herunterladen“ → „Kommagetrennte Werte (.csv)“.
2. Schülertabelle → **„Aus Google-Tabelle importieren“** → Datei wählen. Bei Reitern ohne Spalte „Geschlecht“ das
   Geschlecht für alle Zeilen wählen; beim Reiter „Anasinifi“ die Klasse „Kindergarten“, wenn die Zelle leer ist.
3. **„Datei prüfen“** zeigt eine Vorschau: was übernommen wird, was fehlt, was schon da ist. Noch ist nichts gespeichert.
   Stehen die Geburtsdaten mit Schrägstrich in der Datei (z. B. 9/24/2015), zeigt die Vorschau **„Schreibweise der
   Geburtsdaten“**: Tag/Monat/Jahr oder Monat/Tag/Jahr. Der Import wählt vor, was er an der Datei erkennt. Steht dort
   „Bitte prüfen“, an einem bekannten Geburtstag nachsehen und bei Bedarf umstellen – die Datei wird sofort neu geprüft.
   Mischt eine Datei beide Schreibweisen, sind mehrdeutige Daten (etwa 3/4/2012) als Fehler markiert.
4. **Gesundheitsangaben** („Hastalık, Alerji“) übernimmt der Import nie von selbst. Nur wenn für jede Angabe eine
   unterschriebene Einwilligung der Eltern vorliegt: Spalte von Hand auf „Gesundheit“ stellen, neu prüfen und das
   Pflicht-Häkchen setzen.
5. **„… Zeilen übernehmen“**. Für jeden Reiter wiederholen.
6. Danach die Google-Tabelle bei Google löschen (auch im Papierkorb) und die Freigaben entziehen (M-130).

## 5. Der Lehrplan-Planer

Verwaltung → **„Lehrplan“** → **„Planer öffnen“** (oder in der Gruppe „Unterricht planen“). [Bildschirmfoto folgt]

Die Reihenfolge der Stufen legst du vorher auf der Seite „Lehrplan“ fest: Zeile am Griff an ihren Platz ziehen oder mit den
Pfeilen verschieben. Beides ist sofort gespeichert.

1. Gruppe wählen. Oben klebt das **Schuljahresband**: Jeder Termin ist ein Stern, eingeplante tragen die Nummer ihrer Stufe, bis heute
   ist der Faden golden. Ein Tipp auf einen Stern holt den Termin ins Bild. Links stehen die Stufen der Kursart, rechts die
   kommenden Termine nach Woche; vergangene liegen zugeklappt darüber.
2. **Ziehen:** Karte am Griff festhalten und auf einen Termin ziehen – oder gleich auf einen Stern im Band, egal wie weit unten der
   Termin steht. Eine eingeplante Stufe ziehst du auf einen anderen Termin oder zurück in die Liste.
3. **Ohne Ziehen:** an der Karte „Einplanen in“ den Termin wählen und „Einplanen“ tippen. An einer eingeplanten Stufe auf **„…“**
   tippen: **„Früher“** und **„Später“** nennen den Tag, auf den es geht, **„Herausnehmen“** nimmt sie aus dem Plan. Mit der
   Tastatur: Alt + Pfeil verschiebt, Entf nimmt heraus.
4. **„Automatisch verteilen“** legt die offenen Stufen gleichmäßig auf die freien Termine; „Rückgängig“ holt den alten
   Stand zurück.
5. Je Termin kannst du ein freies **Thema** eintragen (z. B. „Wiederholung“).
6. Zum Schluss **„Änderungen speichern“**. Die Lehrkräfte sehen den Plan in „Mein Bereich“ bei ihren Terminen.

## 6. Kinder in eine Gruppe setzen

Unter **„Gruppen“** die Gruppe öffnen. Der Teppich zeigt, wer dabei ist: je Kind ein Platz. Unter **„Wer kommt dazu?“** stehen alle anderen, zuerst Kinder ohne Gruppe.

1. Auf ein Kind tippen: Es nimmt sofort Platz und ist gespeichert. Bei langen Listen hilft „Name suchen“.
2. Vertippt? **„Rückgängig“** steht daneben.
3. Auf ein Kind im Teppich tippen: **„Karteikarte öffnen“** oder **„Aus der Gruppe nehmen“**. Anwesenheit und Fortschritt bleiben dabei erhalten.

## 7. Urkunden für eine Gruppe

Unter **„Gruppen“** die Gruppe öffnen und bei den Mitgliedern **„Urkunden und Schilder für die Gruppe drucken“** antippen. Die Druckwerkstatt öffnet sich mit allen Namen der Gruppe: ein Blatt je Kind.

1. Anlass antippen (Elifbe, Korankurs, Teilnahme, Wettbewerb, Dank) und den Text bei Bedarf ändern.
2. Nachnamen ergänzen, wo nur ein Anfangsbuchstabe steht.
3. **„Drucken“** – im Druckfenster „Tatsächliche Größe“ oder 100 % wählen.

Mit denselben Namen gibt es auch Namensschilder, Lesezeichen und Geldumschläge. Die Namen bleiben im Browser und werden nirgends zusätzlich gespeichert.

## 8. Wenn etwas nicht klappt

- „Nicht gespeichert“ in der Tabelle: Der alte Wert steht wieder da. Eingabe prüfen (z. B. Datum in der Zukunft,
  Telefonnummer mit Buchstaben, Mitgliedsnummer schon vergeben).
- Planer meldet „Termin gehört nicht (mehr) zu dieser Gruppe“ oder „Plan oder Termine wurden inzwischen anderswo
  geändert“: Seite neu laden – jemand hat inzwischen den Plan oder die Termine geändert, zum Beispiel einen Termin abgesagt.
  Ungespeicherte Änderungen gehen dabei verloren.
- Planer meldet „Die Verbindung ist unterbrochen“: Deine Änderungen sind noch da, einfach erneut „Änderungen speichern“.
- Auf der Testadresse bleibt nichts dauerhaft gespeichert; dort nur ausgedachte Beispieldaten eintragen.
