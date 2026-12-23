# Welle 14 – Regie für Lern-App, „Mein Bereich“ und Verwaltung

Vorher lesen: `LEITFADEN.md`, ADR 0055 (samt Fortschreibungen, vor allem „Grün trägt, Blau zeichnet“) und 0056. Aufbauen auf dem
Bestand, Rapid Prototyping: bauen, ansehen, nachschärfen. Kein Bau, keine ganze Testsuite, keine Commits (macht die Leitung).
Jede Datei gehört genau einem Block; geteilte Sprachdateien nur mit kleinen, gezielten Ersetzungen ändern.

**Urteil der Jury:** Die Wiedererkennung ist stark, es fehlt Regie. Zu viel Navigation vor dem Inhalt, die häufigste Aufgabe steht
oft hinten, und der Kern der Lern-App (die Aufgabe selbst) ist am wenigsten gestaltet. Bilder der Jury:
`$W/jx*.jpg` (Nummern stehen bei den Punkten).

**Bleibt, wie es ist:** Kursteppich und Knüpfmoment, Laternenwoche, Setzkasten im Wortschatz, Nischenwand, Abreißblatt „Unterricht“,
Fortschritts-Mosaik der Lehrkraft, Stationenwand des Kindes, Bogenwoche unter „Gruppen“, Prüfpult, Druckwerkstatt, Haftleiste
„Richtig / Noch nicht ganz“.

## A1 Lern-App: die Aufgabe (Herzstück)
Dateien: `components/lernapp/aufgaben/**`, `Spieler.tsx`, `Fortschrittsleiste.tsx`, `Rueckmeldung.tsx`, `uebungskopf.ts`,
`Zeichen.tsx`, `Anhoeren.tsx`, `schreiben/**`, `sprechen/*.tsx`, neu `gestaltung/aufgabe.css`.
1. **Eine Tafel für alle Aufgabentypen** (jx7a, jx7b, jx30, jx31): Tannengrün, Flechtband oben und unten (gibt es bei „su“). Heute
   wechselt die Vorgabe zwischen weißem Kasten, dunkler Tafel und weißem Band. Antworten sind Platten aus demselben Holz: ruhig,
   groß, eindeutig in Ruhe/gewählt/richtig/falsch (nie nur Farbe).
2. **Die Lösung vollendet das Wort:** Nach dem Prüfen setzt sich der richtige Buchstabe in Gold in die Lücke („_ocuk“ wird „çocuk“),
   der Knoten wandert ins Fortschrittsband.
3. **Paare:** Gefundene Paare rücken zu einer Fliese zusammen, statt acht gleiche Kästen zu bleiben.
4. **Bildkarten als Druckstock:** dieselben Pfade als versetzte Goldfläche plus kräftige Kontur, für alle Motive ohne neue Daten.
5. Der Ziffernstern (Tastenkürzel) bekommt eine eigene Spalte und verdeckt nichts mehr; am Rechner ruhiger Kopf während der Lektion
   (kein volles Website-Menü), Tafel und Antworten nebeneinander und gleich hoch.
6. Auch die Typen, die die Jury nicht gesehen hat: Nachspuren, Sprechen, Geschichte, Lesen, arabische Schrift.

## A2 Lern-App: Ankommen und Weg
Dateien: `app/lern-app/**`, übrige `components/lernapp/*.tsx`, `inseln/**`, `teppich/**`, `gestaltung/lernapp.css`.
1. **Lernpfad steht sofort** (jx4): Webstuhl kommt vom Server (Kettfäden, blasse Felder, Stufe), das Muster knüpft sich beim Laden ein.
   „Aufgabe wird geladen“ als leere Tafel. Kopf am Telefon kürzen, „Hier geht es weiter“ steht im ersten Bildschirm.
2. **Start für Neue** (jx1–jx3): Ohne Lernstand sind die Kurse die Bühne: zwei Setzkasten-Laden (ğ, ض) am Telefon untereinander, ganz
   sichtbar, mit „Erste Lektion“. Tagesziel und Teppich kommen mit der ersten Lektion. Mit Lernstand bleibt „Weiter lernen“ oben.
   „Islamisches Wissen“ und „Koran-Arabisch“ als Nischen mit `buch` und `regal` aus `ornament/Dinge`.
3. ß-Karte (tr/ar) Zypresse statt Rot. Danach tr und ar ansehen, soweit die lokalen Kurse reichen.

## B1 Mein Bereich: Eltern und Kind
Dateien: `(konto)/mein-bereich/{page,kinder/**,gruppen/**,lesezeichen/**}`, `components/mein-bereich/**` außer den Dateien von B2,
`gestaltung/bereich.css`, `messages/bereiche/{mein-bereich,kinder}.json`.
1. **Vier Navigationen vor dem Inhalt** (jx9, jx10, jx35c): am Telefon flacher Kopf (Rückweg, Titel, Sternmarke), das Reiterband wird
   eine feste Leiste unten nach dem Vorbild der Daumenleiste (4 bis 5 Ziele mit Symbol und Wort). „Zurück“ nur einmal. Kopf mit
   eigenem Gegenstand aus `Gegenstaende.tsx`. Inhalt beginnt am Telefon vor 300 px.
2. **Kinderblatt** (jx12, jx13; heute 8.780 px): nächster Termin groß, darin „… fehlt am Samstag“, das die Gründe als große Tasten
   öffnet (`details`). Darunter Anwesenheit als Sternreihe, Fortschritt als kleine Stationenwand. Offene Einwilligungen zuerst,
   erteilte einzeilig, Wortlaut vor dem Einwilligen immer lesbar. Ziel unter 4.000 px.
3. **Start der Eltern und „Meine Kinder“** (jx8, jx13): gleiche Termine bündeln („Samstag 10:00 – Elifbe“ mit Sternmarken). Je Kind
   große Sternmarke in seiner Farbe, Teppichstreifen „Stufe 3 von 8“, letzte Anwesenheiten. Nur vorhandene Daten.
4. **Start des Kindes** (jx11, jx33, jx38): Stationenwand als Startbühne, die laufende Station als leuchtende Tür (Gold auf Tannengrün
   statt Rot), Gebetszeit klein daneben.

## B2 Mein Bereich: Lehrkraft und Konto
Dateien: `(konto)/mein-bereich/{unterricht/**,konto/**,benachrichtigungen/**}`, `components/unterricht/**`,
`components/mein-bereich/{Wochenband,Kontoblatt,KontoFormulare,PasskeyHinzufuegen,MitteilungImBrowser}.tsx`, neu
`gestaltung/unterricht.css`, `messages/bereiche/{unterricht,konto,benachrichtigungen}.json`.
1. **Gruppenseite der Lehrkraft** (jx10, jx38): oben das Abreißblatt mit der laufenden oder nächsten Stunde, darauf „Anwesenheit
   erfassen“ in Gold und „1 noch nicht erfasst“. Fortschritt groß, Lern-App, Chat, Elternkanal, Moderation als kleine Nischen.
   Termine als Wochenband, „Ausfallen lassen“ erst nach Tipp auf den Tag.
2. **Konto als Schlüsselbund** (heute 6.722 px): je Thema eine Zeile mit Stand, das Formular klappt auf (`details`, `id` und Sprungziele
   bleiben, Fehler öffnen das Fach). Kind: nur Sprache, Passwort, Abmelden und „das machen deine Eltern“, durchgehend Du.
3. **Benachrichtigungen als Briefkasten:** was geht, als Schalter oben, der Rest unter „Kommt später“.

## C1 Verwaltung: Leiste, Übersicht, Farben
Dateien: `components/verwaltung/{shell/**,uebersicht/**,VerwaltungsKopf.tsx,kurse/Klassenraum.tsx,lernapp/Kursmosaik.tsx,`
`lernen/planerfliesen.tsx}`, `verwaltung/(geschuetzt)/{layout,page}.tsx`, Regeln dazu in `gestaltung/verwaltung.css`,
`messages/verwaltung/uebersicht.json`, Gruppennamen der Leiste.
1. **Seitenleiste in Fächern** (jx15, jx35a; heute über 30 gleiche Zeilen): Website, Unterricht, Gebet & Koran, Aushang & Druck, Post,
   Betrieb, je mit kleiner Zeichnung aus `ornament/Dinge`; nur das aktuelle Fach ist offen. Am Telefon Fächer als Platten in zwei
   Spalten, Suche oben. Adressen, Rechte und Namen der Module bleiben. `#verwaltung-navigation` bleibt. Betroffene Tests anpassen.
2. **Übersicht** (jx15-0-0): Gruß einzeilig, Bühne halb so hoch; neben dem Kalenderblatt die wartende Post als gezeichneter Stapel,
   jeder Umschlag führt hin. Nichts da: aufgeräumtes Pult mit Teeglas. Nullen klein. Kopfleiste 80 statt 130 px. `#heute-titel` bleibt.
3. **Rot und Blau als Zeichen, nicht als Saal** (jx21, jx22, jx18, jx33): Teppich in „Kurse verwalten“ Zypresse mit rotem Muster (Variable
   `--teppich-grund`, liegt in `haus.css` bereit), „Automatisch geprüft“ als Salbei-Stern mit blauem Kern, „Veranstaltung anlegen“ und
   Planer-Platte Tajwid grün mit roter Kante.

## C2 Verwaltung: Tabelle und Listen
Dateien: `components/verwaltung/{TabellenRahmen.tsx,lernen/{Klassenbuch,SchuelerTabelle,SchuelerZeile}.tsx,register/**}`,
`verwaltung/(geschuetzt)/{lernende/**,neuigkeiten/page.tsx,veranstaltungen/page.tsx}` und weitere Listenseiten, neu
`gestaltung/listen.css`, `messages/verwaltung/schuelertabelle.json`.
1. **Schülertabelle im ersten Bildschirm** (jx15-1-0, jx18, jx28): Klassenbuch als flacher Rücken (höchstens 120 px), Klassen als Register
   an der Tabellenkante, Suche und Knöpfe in einer Zeile, Zeilen 48 bis 52 px. Telefon: Vor- und Nachname in einer festen Spalte,
   Klasse als Farbkante, „Nr.“ nach hinten.
2. **Listen am Telefon** (jx18, jx38): Die ganze Zeile öffnet. Titel über volle Breite, darunter eine ruhige Zeile (Datum · Rubrik ·
   Status als Stern), Löschen im Drei-Punkte-Menü. Gilt über `TabellenRahmen` für etwa 20 Listen.

## Leitung
`globals.css`, `haus.css`, `ornament/*`, `neu-uebersetzt.json`, Registrierung neuer CSS-Dateien und Keyframes, Übersicht über alles,
Nachtfassung querlesen, Probebau, Commits. Dazu Verknüpfungen zwischen den neuen Seiten (Tesbih, Muster, Astrolabium, Jahr, Raum).
