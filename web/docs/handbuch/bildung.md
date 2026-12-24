---
band: bildung
bereich: verwaltung
fuer: bildung, administration
kurz: Kinder aufnehmen, die Schülertabelle führen, Gruppen und Unterricht planen.
stand: 2026-12-24
---

# Unterricht: Anmeldungen, Schülertabelle, Gruppen, Lehrplan

Für alle, die Kinder aufnehmen, die Schülerliste führen und den Unterricht planen. Eltern melden ihr Kind im Internet an. Papierformulare tippst
du ab. Beides landet in derselben Tabelle.

> Daten von Kindern gehören nicht in Chats, nicht in E-Mails an viele und nicht in private Tabellen. Sie bleiben hier.

<!-- intern -->

Entscheidungen und Grenzen: `web/docs/adr/0054-anmeldung-schuelertabelle-planer.md`. Beitrag und Gesundheit fragt das Formular nur mit dem Schalter
`anmeldung_beitrag` („Anmeldung: Kursbeitrag per SEPA-Lastschrift und Gesundheitsangaben“, Umgebungsvariable `FUNKTION_ANMELDUNG_BEITRAG=an`, danach neu
bereitstellen, weil die Formularseite beim Bau entsteht). Im echten Betrieb bleibt er aus, bis Gläubiger-ID, Mandatstext und Datenschutz geklärt sind
(`_lauf/MENSCHEN.md`, M-125 bis M-129). Volle IBAN: Recht `lernende.bankdaten.lesen`. Eltern bekommen Gesundheit und IBAN in ihrer Datenauskunft
(Art. 15) nur gekürzt. Auf der Testadresse bleibt nichts dauerhaft gespeichert; dort nur ausgedachte Beispieldaten eintragen.

<!-- /intern -->

## 1. Eine Anmeldung aus dem Internet annehmen {#anmeldung-annehmen}

Öffne [Eingänge](/verwaltung/eingaenge), tippe auf das Fach „Schüler-Voranmeldung“ und öffne den Brief. Die Liste selbst zeigt keine Namen.

1. Lies das Blatt: Kind, Eltern, gewünschter Kurs. Bei einer Frage tippe bei den Eltern auf „Anrufen“ oder „Schreiben“.
2. Wähle unter „Gruppe“ die passende Gruppe. Gruppen zum gewünschten Kurs stehen vorn. Weißt du es noch nicht, lass „Später zuordnen“ stehen.
3. Prüf unter „Eltern einladen“, wer eine Einladung für ein Elternkonto bekommt.
4. Tippe auf „Aufnehmen“. Das Kind steht jetzt in der Schülertabelle.
5. Tippe unten auf „Erledigt“. Mit „Nächster Brief“ geht es gleich weiter.

![Eine Voranmeldung: links das Blatt mit Kind und Eltern, rechts die Aufnahme mit den Gruppen im Karteikasten](bild:anmeldung-annehmen)

**Gut zu wissen**

- Ein zweiter Tipp auf „Aufnehmen“ legt nichts doppelt an.
- Hinter den drei Punkten neben „Erledigt“ stehen „In Bearbeitung“ und „Abgelehnt“. Vertippt? „Rückgängig“ steht gleich daneben.
- Nach „Erledigt“ oder „Abgelehnt“ läuft die Frist, bis der Brief gelöscht wird. Was offen bleibt, wird spätestens nach 365 Tagen gelöscht.

## 2. Ein Papierformular abtippen {#papierformular}

Öffne die [Schülertabelle](/verwaltung/lernende/tabelle) und tippe auf „Schüler/in hinzufügen“.

1. Schreib Vorname und Nachname.
2. Wähle die Klasse.
3. Geschlecht und Geburtsdatum kannst du gleich eintragen oder später.
4. Tippe auf „Hinzufügen“.
5. Trag den Rest direkt in der neuen Zeile ein: Eltern, Telefon, und den Haken bei „Formular zurück“.

![Das Fenster „Schüler/in hinzufügen“ mit Vorname, Nachname, Klasse und Geschlecht](bild:papierformular)

**Gut zu wissen**

- Der Haken bei „Formular zurück“ merkt sich das Datum von heute.
- Die E-Mail der Eltern steht nicht in der Tabelle. Lade die Eltern auf der [Seite des Kindes](#elternteil-einladen) ein.

## 3. Ein Kind finden und die Eltern anrufen {#eltern-anrufen}

Öffne [Lernende](/verwaltung/lernende).

1. Tippe auf den Reiter der Gruppe, oder schreib den Anfang des Vornamens in „Vorname suchen“.
2. Tippe auf den Namen des Kindes.
3. Unter dem Namen stehen die Eltern. Tippe auf „Anrufen“ oder „Schreiben“.

![Die Liste der Lernenden am Telefon: oben die Reiter der Gruppen, daneben „Vorname suchen“, darunter die Namen](bild:kind-finden)

**Gut zu wissen**

- Die Liste zeigt nur Vorname, ersten Buchstaben des Nachnamens, Alter und Gruppe. Alles Weitere steht auf der Seite des Kindes.
- Jedes Öffnen steht im Protokoll. Öffne nur, was du brauchst.
- Wer pausiert oder ausgetreten ist, steht unter „Pausiert“ und „Ausgetreten“.

### Eine Notiz schreiben {#notiz-schreiben}

1. Öffne die Seite des Kindes und geh zu „Notizen“.
2. Schreib in „Neue Notiz“ und tippe auf „Notiz speichern“. Datum und dein Kürzel kommen von selbst dazu.

Schreib nichts über die Gesundheit und nichts über andere Menschen, auch nicht über den anderen Elternteil. Eltern bekommen die Notizen zu lesen,
wenn sie eine Auskunft über ihre Daten verlangen.

### Ein Elternteil einladen {#elternteil-einladen}

1. Öffne die Seite des Kindes, geh zu „Elternkonten“ und tippe auf „Elternteil einladen“.
2. Trag Name und E-Mail-Adresse ein und wähle die Sprache der E-Mail.
3. Tippe auf „Einladung senden“. Nimmt der Elternteil an, sind Konto und Kind verbunden.

**Gut zu wissen**

- Stand die Adresse nicht in der Voranmeldung, muss erst eine zweite Person aus Vorstand oder Kinderschutz zustimmen.
- „Bezug beenden“ trennt Konto und Kind wieder. Auch das gilt erst, wenn eine zweite Person zustimmt.

### Gesundheitsangabe oder IBAN ansehen {#vertrauliches-ansehen}

Beides liegt auf der Seite des Kindes hinter einem Gitter.

1. Tippe auf „Angabe anzeigen“ oder „IBAN anzeigen“.
2. Nach 30 Sekunden geht das Gitter von selbst zu. Brauchst du länger, tippe auf „Länger zeigen“ oder „Offen halten“.
3. Tippe auf „Verbergen“, wenn du fertig bist.

Jedes Öffnen steht im Protokoll. Die ganze IBAN sieht nur, wer das Recht dazu hat. Alle anderen sehen sie gekürzt.

## 4. In der Schülertabelle arbeiten {#schuelertabelle}

Öffne [Lernende](/verwaltung/lernende) und tippe oben auf „Tabelle“. Sie ersetzt die alte Google-Tabelle.

1. Wähle oben den Reiter: „Alle“, „Kindergarten“, „Jungen“, „Mädchen“, „Ausgetreten“ oder „Lehrkräfte“.
2. Im grünen Balken siehst du, wie viele Formulare und Mandate noch fehlen. Tippe auf die Zahl, dann zeigt die Tabelle genau diese Kinder.
3. Such nach Name, Telefon oder Notiz.
4. Tippe auf eine Klasse, um nur sie zu sehen. „Vorbereitung“ ist die frühere Hazırlık, „Grundkurs“ die frühere TE.
5. Tippe auf „Ganzer Schirm“, wenn du mehr Platz brauchst. Noch einmal tippen bringt alles zurück.

![Die Schülertabelle mit Reitern, dem grünen Balken, Suche, Klassen und den ersten Zeilen](bild:schuelertabelle)

**Gut zu wissen**

- Ein Tipp auf den Kopf einer Spalte sortiert. Darunter hat jede Spalte ihr eigenes Feld zum Filtern, beim Alter zum Beispiel „8-10“.
- Ein Mandat ist die Erlaubnis der Eltern, den Kursbeitrag vom Konto abzubuchen.
- Am Telefon stehen Filter, „Gitter zu“ und „Ganzer Schirm“ hinter den drei Punkten neben der Suche.

### Eine Angabe ändern {#tabelle-aendern}

1. Tippe doppelt auf die Zelle und ändere sie.
2. Drück `Enter`. Die Änderung ist sofort gespeichert.
3. Mit `Esc` brichst du ab.

Wer viel tippt, kommt ohne Maus aus:

| Taste                | Was sie tut                                          |
| -------------------- | ---------------------------------------------------- |
| Pfeiltasten          | Von Zelle zu Zelle gehen                             |
| `Enter` oder `F2`    | Zelle bearbeiten                                     |
| Einfach lostippen    | Alten Inhalt überschreiben                           |
| `Enter` oder `Tab`   | Änderung speichern                                   |
| `Leertaste`          | Haken bei „Formular zurück“ setzen                   |
| `Umschalt` + `Enter` | Neue Zeile in „Gesundheit“                           |
| `Entf`               | Zelle leeren, zum Beispiel ein falsches Geburtsdatum |

**Gut zu wissen**

- Name, Telefon und Rolle der Eltern änderst du in den Spalten „Elternteil 1“ und „Elternteil 2“.
- Ein halb ausgefülltes Geburtsdatum wird nicht gespeichert.

### Die Tabelle am Beamer zeigen {#gitter-zu}

1. Tippe auf „Gitter zu“, bevor du den Bildschirm teilst. Gesundheit, SEPA, Notizen und die Telefonnummern der Eltern sind dann verdeckt.
2. Tippe danach noch einmal auf „Gitter zu“, um weiterzuarbeiten. Solange das Gitter zu ist, lässt sich Verdecktes nicht ändern.

Suche und Filter bleiben sichtbar. Such vor anderen also nicht nach einer Krankheit.

### Eine Liste für Excel speichern {#tabelle-exportieren}

1. Stell mit Reiter, Klasse und Filter ein, wen du brauchst.
2. Tippe auf „Exportieren“. Du bekommst eine Datei, die Excel öffnet.
3. Lösch die Datei, wenn du sie nicht mehr brauchst.

**Gut zu wissen**

- Gesundheit, IBAN und Notizen stehen nie in der Datei.
- Hast du nach Gesundheit oder Notizen gesucht, gilt das in der Datei nicht. Die Tabelle sagt es dir und nennt die Zahl der Zeilen.

## 5. Ein Kind abmelden oder wieder aufnehmen {#kind-abmelden}

Öffne die [Schülertabelle](/verwaltung/lernende/tabelle) und such das Kind.

1. Tippe am Ende der Zeile auf „Abmelden …“.
2. Lies, was geschieht, und bestätige mit „Abmelden“.
3. Kommt das Kind zurück, öffne den Reiter „Ausgetreten“ und tippe auf „Wieder aufnehmen …“. Setz es danach neu [in eine Gruppe](#kinder-in-gruppe).

**Gut zu wissen**

- Mit der Abmeldung enden alle Gruppen noch am selben Tag. Zwölf Monate später werden die Daten gelöscht.
- Wer wieder aufgenommen wird, dessen Daten bleiben.
- Für eine Pause wählst du auf der Seite des Kindes unter „Status“ den Stand „Pausiert“.

## 6. Die alte Google-Tabelle übernehmen {#google-tabelle}

Öffne die alte Tabelle bei Google und dort einen Reiter, zum Beispiel „Kizlar“. Wähle „Datei“, „Herunterladen“, „Kommagetrennte Werte (.csv)“. Öffne
dann hier [Importieren](/verwaltung/lernende/import).

1. Wähle die Datei.
2. Hat der Reiter keine Spalte „Geschlecht“, wähle es für alle Zeilen.
3. Beim Reiter „Anasinifi“ wähle die Klasse „Kindergarten“ für leere Zellen.
4. Tippe auf „Datei prüfen“. Noch ist nichts gespeichert.
5. Lies die Vorschau: was übernommen wird, was fehlt, was schon da ist.
6. Tippe auf „… Zeilen übernehmen“. Auf dem Knopf steht die Zahl.
7. Wiederhol das für jeden Reiter.

![Die Seite „Aus der Google-Tabelle importieren“ mit Dateiwahl, Geschlecht, Klasse und dem Knopf „Datei prüfen“](bild:google-tabelle)

**Gut zu wissen**

- Kinder, die schon in der Tabelle stehen, werden übersprungen.
- Lösch danach die Google-Tabelle bei Google, auch im Papierkorb, und nimm allen die Freigabe.

<!-- intern -->

Löschen der Google-Tabelle: M-130.

<!-- /intern -->

### Geburtsdaten mit Schrägstrich {#import-geburtsdaten}

Steht in der Datei zum Beispiel „9/24/2015“, fragt die Vorschau nach der „Schreibweise der Geburtsdaten“. Sie wählt vor, was sie erkennt.

1. Steht dort „Bitte prüfen“, sieh bei einem Kind nach, dessen Geburtstag du kennst.
2. Stimmt er nicht, wähle die andere Schreibweise. Die Datei wird sofort neu geprüft.

Mischt eine Datei beide Schreibweisen, sind unklare Daten wie „3/4/2012“ als Fehler markiert. Trag sie von Hand nach.

### Gesundheitsangaben aus der alten Tabelle {#import-gesundheit}

Die Spalte „Hastalık, Alerji“ wird nie von selbst übernommen. Du darfst es nur, wenn für **jede** Angabe eine unterschriebene Einwilligung der Eltern
vorliegt.

1. Stell die Spalte unter „Zuordnung der Spalten“ von Hand auf „Gesundheit (nur mit Einwilligung)“.
2. Tippe auf „Zuordnung übernehmen und neu prüfen“.
3. Setz den Haken, dass die Einwilligungen vorliegen.

## 7. Eine neue Gruppe anlegen {#gruppe-anlegen}

Öffne [Gruppen](/verwaltung/gruppen) und tippe auf „Neue Gruppe“.

1. Schreib den Namen der Gruppe.
2. Wähle die Kursart. Sie bestimmt, welcher Lehrplan zur Gruppe gehört.
3. Tippe auf die Wochentage und trag Beginn und Ende ein.
4. Trag den ersten und den letzten Tag ein. Ohne letzten Tag läuft die Gruppe weiter.
5. Tippe auf „Gruppe anlegen“. Danach kommen Leitung, Kinder und Termine.

![Das Blatt „Neue Gruppe“ mit Name, Kursart, Wochentagen und Uhrzeit](bild:gruppe-anlegen)

### Wer leitet die Gruppe? {#gruppe-leitung}

1. Öffne die Gruppe und geh zu „Leitung“.
2. Wähle unter „Konto“ die Person und unter „Aufgabe“ „Lehrkraft“ oder „Aufsicht“.
3. Tippe auf „Zuweisen“.

**Gut zu wissen**

- Fehlt die Person in der Auswahl, hat sie noch kein Konto als Lehrkraft. Tippe auf „Lehrkraft einladen“.
- „Zwei-Faktor fehlt noch“ heißt: Die Person muss beim Anmelden noch den zweiten Schritt mit dem Code einrichten.
- Die Lehrkraft unterrichtet und trägt den Fortschritt ein. Die Aufsicht begleitet und achtet auf den Chat.

### Die Termine für das Schuljahr {#gruppe-termine}

1. Öffne die Gruppe und geh zu „Termine“.
2. Trag „Von“ und „Bis“ ein, höchstens ein Jahr.
3. Tippe auf „Termine anlegen“. Die Termine folgen den Wochentagen der Gruppe. Was schon da ist, bleibt.

### Der Gruppenchat {#gruppe-chat}

Den Chat stellst du beim Anlegen oder später unter „Angaben der Gruppe“ ein.

1. Wähle „Nur die Leitung schreibt“ oder „Alle Mitglieder schreiben“.
2. Trag ein, ab welchem Alter Kinder mitlesen, nie unter 10 Jahren.
3. Trag ein, von wann bis wann geschrieben werden darf, frühestens ab 08:00 und höchstens bis 20:00 Uhr.
4. Tippe auf „Speichern“.

**Gut zu wissen**

- Der Chat öffnet erst, wenn mindestens zwei Erwachsene die Gruppe leiten. Oben auf der Seite der Gruppe steht, was noch fehlt.
- 30 Tage nach dem letzten Tag der Gruppe werden die Chatnachrichten gelöscht.

## 8. Kinder in eine Gruppe setzen {#kinder-in-gruppe}

Öffne [Gruppen](/verwaltung/gruppen) und dann die Gruppe. Auf dem Teppich sitzt, wer schon dabei ist.

1. Such unter „Wer kommt dazu?“ das Kind. Bei langen Listen hilft „Name suchen“.
2. Tippe auf das Kind. Es nimmt Platz, und alles ist gespeichert.
3. Vertippt? „Rückgängig“ steht gleich daneben.

![Unter „Wer kommt dazu?“ stehen die Kinder, die noch nicht in der Gruppe sind](bild:kinder-in-gruppe)

**Gut zu wissen**

- Kinder ohne Gruppe stehen zuerst. Wer schon woanders dabei ist, kann in beiden Gruppen sitzen.
- Ein Tipp auf ein Kind im Teppich öffnet „Karteikarte öffnen“ und „Aus der Gruppe nehmen“. Anwesenheit und Fortschritt bleiben erhalten.

## 9. Einen Kurs auf der Website ändern {#kurs-aendern}

Öffne [Kurse](/verwaltung/kurse) und tippe auf den Kurs, oder auf „Neuer Kurs“.

1. Ändere Titel, Bild und Beschreibung.
2. Trag die „Angaben zum Kurs“ ein: für wen, wann, wo, was es kostet und wer unterrichtet.
3. Wähle unter „Anmeldung“ die Verfügbarkeit. Sie bestimmt, was auf der Karte steht: „Für diesen Kurs voranmelden“, „Einfach teilnehmen“ oder „Nicht
   verfügbar“.
4. Stell unten auf „Auf der Website“, wenn alle den Kurs sehen sollen. „Entwurf“ heißt: noch nicht.
5. Tippe auf „Speichern“, bei einem neuen Kurs auf „Erstellen“.

![Ein Kurs in der Verwaltung mit Titel, Angaben und dem Balken unten mit „Entwurf“, „Auf der Website“ und „Speichern“](bild:kurs-aendern)

**Gut zu wissen**

- Die Karte daneben zeigt sofort, wie der Kurs aussehen wird. Am Telefon öffnet sie sich mit „Ansehen“.
- Fehlt Türkisch oder Englisch, zeigt die Website den deutschen Text mit dem Hinweis „Nur auf Deutsch verfügbar“.
- Ein Kurs im Papierkorb ist nicht mehr auf der Website. Unter „Papierkorb“ kannst du ihn wiederherstellen.

## 10. Die Stufen im Lehrplan ordnen {#lehrplan-ordnen}

Öffne [Lehrplan](/verwaltung/lehrplan) und tippe oben auf die Kursart, zum Beispiel „Elifbe“.

1. Zieh eine Stufe am Griff an ihren Platz, oder nimm die Pfeile nach oben und unten. Das ist sofort gespeichert.
2. Mit „Umbenennen“ änderst du die Bezeichnung.
3. Unter „Neue Stufe“ schreibst du eine weitere dazu und tippst auf den Knopf darunter, zum Beispiel „Stufe anlegen (Elifbe)“.

![Die Stufen der Kursart Elifbe mit Griff, Pfeilen und „Umbenennen“](bild:lehrplan-ordnen)

**Gut zu wissen**

- Hier stehen nur kurze Bezeichnungen. Religiöse Inhalte schreibt und prüft die zuständige Lehrkraft.

## 11. Den Unterricht einer Gruppe planen {#unterricht-planen}

Öffne den [Lehrplan-Planer](/verwaltung/lehrplan/planer) und tippe bei der Gruppe auf „Planen“. Links stehen die Stufen, rechts die Termine.

1. Tippe auf „Automatisch verteilen“. Der Planer legt alle offenen Stufen gleichmäßig auf die freien Termine.
2. Darunter liegt das ganze Schuljahr. Jeder Stern ist ein Termin, die Zahl darin ist die Stufe. Ein Tipp auf den Stern bringt dich zum Termin.
3. Willst du es selbst machen, zieh eine Stufe am Griff auf einen Termin oder oben auf seinen Stern. Oder wähle bei der Stufe den Termin und tippe auf „Einplanen“.
4. Schreib bei einem Termin ein „Thema“ dazu, wenn etwas Besonderes ansteht, zum Beispiel „Wiederholung“.
5. Tippe auf „Änderungen speichern“. Erst dann sehen die Lehrkräfte den Plan in „Mein Bereich“.

![Der Planer mit dem Band des Schuljahres, „Automatisch verteilen“, den Stufen links und den Terminen rechts](bild:unterricht-planen)

**Gut zu wissen**

- Eine Stufe verschieben: Tippe an ihr auf „…“, dann auf „Früher“, „Später“ oder „Herausnehmen“. Mit der Tastatur: `Alt` + Pfeiltaste
  verschiebt, `Entf` nimmt heraus.
- „Rückgängig“ holt den letzten Stand zurück, auch nach „Automatisch verteilen“ und „Alles leeren“.
- Fehlen Termine, leg sie zuerst [in der Gruppe](#gruppe-termine) an.

## 12. Urkunden für eine Gruppe drucken {#urkunden-drucken}

Öffne [Gruppen](/verwaltung/gruppen), dann die Gruppe, und tippe auf „Urkunden und Schilder für die Gruppe drucken“. Alle Namen stehen schon da.

1. Tippe auf den Anlass: „Elifbe“, „Korankurs“, „Teilnahme“, „Wettbewerb“ oder „Dank“.
2. Ergänz die Nachnamen. Es steht nur der erste Buchstabe da. Jeder Name bekommt ein eigenes Blatt.
3. Ändere den Text, wenn du willst.
4. Tippe auf „Drucken“ und wähle im Druckfenster „Tatsächliche Größe“ oder 100 %.

![Die Druckwerkstatt mit den Anlässen, den Namen und der fertigen Urkunde daneben](bild:urkunden-drucken)

**Gut zu wissen**

- Mit denselben Namen kannst du auch Namensschilder, Lesezeichen und Geldumschläge drucken.
- Die Namen bleiben nur in diesem Fenster. Schließt du es, sind sie weg.

## 13. Wenn etwas nicht klappt {#wenn-etwas-nicht-klappt}

| Was steht da?                                                                                       | Was du tust                                                                                                                                                |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| „Nicht gespeichert“ in der Tabelle                                                                  | Der alte Wert steht wieder da. Prüf deine Eingabe: ein Datum in der Zukunft, Buchstaben in der Telefonnummer oder eine Mitgliedsnummer, die es schon gibt. |
| „Das Gitter ist zu“                                                                                 | Tippe auf „Gitter zu“, dann lässt sich wieder alles bearbeiten.                                                                                            |
| Der Planer sagt, ein Termin gehöre nicht mehr zur Gruppe oder der Plan sei anderswo geändert worden | Lade die Seite neu. Jemand anderes hat inzwischen etwas geändert. Was du noch nicht gespeichert hattest, ist dann weg.                                     |
| Der Planer sagt „Die Verbindung ist unterbrochen“                                                   | Deine Änderungen sind noch da. Tippe noch einmal auf „Änderungen speichern“.                                                                               |
| „Diese Gruppe hat noch keine Unterrichtstermine“ im Planer                                          | Leg die Termine [in der Gruppe](#gruppe-termine) an.                                                                                                       |
