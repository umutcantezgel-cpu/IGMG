# Welle 13 – Was die Jury mit frischem Blick vermisst hat

Vorher lesen: `LEITFADEN.md`, ADR 0055 (samt Fortschreibung „Grün trägt, Blau zeichnet“) und 0056. Aufbauen auf dem Bestand,
Rapid Prototyping: bauen, ansehen, nachschärfen. Kein Bau, keine ganze Testsuite, keine Commits (macht die Leitung). Jede Datei
gehört genau einem Block; CSS nur in den eigenen Regeln ändern (kleine, gezielte Ersetzungen, nie die ganze Datei schreiben).

## L Leitung: Tor-Auftakt, Seitenwechsel, Vorstellungsfenster, Gebetsleiste
- Das Tor bleibt stehen, während es aufgeht, und führt beim Weiterrollen in den gezeichneten Gebetsraum. Danach erst „Was Sie
  hier finden“.
- Seitenwechsel ohne stehenden Streifen der alten Seite.
- Vorstellungsfenster verdeckt den Auftakt nicht mehr.
- Kopf der Unterseiten flacher.
Dateien: `start/Buehne`, `Portal`, `Assistent`, `moschee/RaumBand`, `Header`, `PrayerTimesBar`, `Breadcrumbs`, `SeitenUebergang`.

## A Woche und lebende Kacheln
1. **Wochenteppich zeigt wahre Zeiten** (`veranstaltungen/Wochenband.tsx`, genutzt auf Startseite und `/veranstaltungen`): Die
   Kästen sind heute länger als der Termin, nur das Goldstück ist wahr. Achse auf die Stunden der Woche zuschneiden, Blöcke
   zeitgetreu, Text passt hinein; das Goldstück entfällt. Telefon: Uhrzeit groß, Titel, darunter ein zeitgetreuer Strich.
2. **Rosettenlicht auf dem Teppich** (`start/UnsereMoschee.tsx` + Abschnitt „Veranstaltungen“ der Startseite): Das Buntglaslicht
   fällt heute auf einen leeren Streifen und wird abgeschnitten, dann kommt Weiß mit einem Kopf im immer gleichen Muster „fetter
   Titel links, grauer Text rechts“. Besser: der Boden läuft durch, der Teppich liegt darauf, das Licht läuft über seine Kante;
   die Überschrift sitzt im Raum, „Alle Veranstaltungen“ in der Titelzeile. Überschriftentexte und `id` bleiben.
3. **Sechs Kacheln leben** (`start/Ueberblick.tsx`): Gebetszeiten mit Tagesstreifen und nächster Uhrzeit (nur aus den Abfragen,
   K-08), Veranstaltungen mit dem nächsten Termin, Mitglied werden mit einem freien Platz im Teppich, Koran mit den 114 Pfeilern
   (gibt es auf `/quran`), Lern-App und Elifbe mit ihrem Gegenstand. Kein zusätzliches Browser-Programm (180 kB je Seite).

## B Spenden, Türen, Fuß
1. **`/spenden` beginnt mit einer Absage** („Bankverbindung auf Anfrage“). Umkehren: „Geben, ohne gesehen zu werden“ mit dem
   Sadaka-Stein ist der Kopf; beim Rollen fällt eine Münze hinein, die Goldlinie läuft zu vier gezeichneten Szenen (Moschee,
   Unterricht, Jugend, Nachbarschaft) statt vier nackter Wörter. Die Bankverbindung kommt danach, solange keine hinterlegt ist als
   freundlicher Weg („Schreiben Sie uns“) statt als Schlagzeile. Ist eine hinterlegt, bleibt sie prominent. Texte und Zusagen
   nicht erfinden, bestehende Schlüssel nutzen und behutsam umstellen (de/tr/en).
2. **Tür am Seitenende zeigt das Ziel** (`WeiterMit.tsx`, Türzeichnung): Heute steht überall dieselbe rot-grüne Tür. Hinter der Tür
   soll der Gegenstand des Ziels stehen (Buchständer, Gebetskette, Weg, Uhr …) und der Ton der Tür zum Ziel passen; Gruppen
   bekommen Tor und Farbe ihrer Gruppe.
3. **Fuß am Telefon** (`Footer.tsx`): heute gut 1300 px. Netzwerk und Rechtliches einklappen (`details`, ohne Skript), Doppeltes zur
   Daumenleiste weg, Ziel unter 800 px. Alle Verweise bleiben erreichbar; am Rechner bleibt der Fuß.

## C Zeichnungen statt Zufallssterne
1. **Bilderschatz** `website/ornament/Dinge.tsx` (Server-Komponente, reines SVG aus Tokens): kleine, liebevolle Zeichnungen im Stil
   von `moschee/Raumbild.tsx`, `scripts/gestaltung/menuebilder.tsx` und den Nischen in „Mein Bereich“: Gebetsraum, fünf Säulen,
   Buch auf dem Ständer, Gebetskette, Waschbrunnen, Gebetsteppich, Laterne, Sadaka-Stein, Datteln und Wasserglas, Teegläser an der
   Tafel, Koffer/Weg für die Pilgerfahrt, Tür, Brief, Uhrentafel, Tafel mit Kreide, Bücherregal … Keine Menschen, Tiere, Kuppeln,
   Halbmonde, Minarette, keine Kaaba-Abbildung als Dekoration, keine arabischen Schriftzüge.
2. **`/islamisches-wissen`** (schwächste Seite laut Jury): heute zwei Listen mit fast denselben Themen und Zufallssternen als
   Symbolen. Eine klare Bühne: Themen als Nischenwand mit den Zeichnungen, Artikel daneben oder darunter ohne Dopplung. Suche,
   Reiter, `id`, Rollen, Überschriften und Entwurf-Kennzeichen bleiben. Artikelseiten (`/islamisches-wissen/<slug>`) tragen im Kopf die
   Zeichnung ihres Themas.
3. **Nachrichten ohne Foto** (`nachrichten/*`): Statt eines beliebigen Sternbilds eine Zeichnung, die aus Rubrik und Titelstichwort
   gewählt wird (reine Funktion mit Unit-Test, sonst Fliese wie bisher).
