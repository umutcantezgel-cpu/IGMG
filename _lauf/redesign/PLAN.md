# Redesign der Website – Plan und Stand

Auftrag des Nutzers vom 22.12.2026: Gestaltungsidentität grundlegend aufwerten und ausbauen, mit islamischen
Gestaltungselementen, auf dem Bestand aufbauend („nichts neu machen“). Arbeitsweise: Rapid Prototyping, viel bauen, wenig
Prüfrunden. Zeitraum bis Sonntag, 27.12.2026.

**Grenze:** Muster prämierter Seiten werden verstanden und umgedeutet. Kein fremder Code, keine fremden Bilder, keine
Nachbauten einzelner Seiten.

## Leitgedanke

„Takt des Tages“ und Achtstern-Geometrie bleiben, werden aber von der Randnotiz zur Bühne:

1. **Licht:** Die Seite trägt die Stimmung der laufenden Gebetszeit (İmsak, Aufgang, Dhuhr, Asr, Maghrib, Isha).
2. **Geometrie:** ein Baukasten echter seldschukisch-osmanischer Konstruktionen statt eines einzelnen Sterns.
3. **Fliesen:** Jeder Inhalt ohne Foto bekommt eine eigene, aus seiner Kennung berechnete Fliese statt eines Platzhalters.
4. **Schrift:** eine Anzeigeschrift mit kufischer Herkunft, groß und selbstbewusst gesetzt.
5. **Aufbau:** Bühnen, Listen und Brüche statt gleichförmiger Kartenraster.

## Was nicht verhandelbar ist

- Keine Koranverse oder Gottesnamen als Schmuck, keine Figuren, keine erfundenen Angaben über die Gemeinde.
- WCAG 2.2 AA, `prefers-reduced-motion`, 180 kB JavaScript je öffentliche Seite, öffentliche Seiten statisch.
- `main` bleibt jederzeit vorzeigbar; die Selbstpräsentation (`/praesentation`) muss weiter laufen.

## Wellen

| Welle | Inhalt | Stand |
|---|---|---|
| 0 | Fundament: Farben, Schrift, Ornament-Baukasten, Fliesen, Licht, Kopf, Fuß, Seitenkopf, Knöpfe | fertig |
| 1 | Startseite | fertig, live seit 22.12.2026; Festband dazu |
| 2 | Moschee-Seiten: Gebetszeiten, Veranstaltungen, Nachrichten, Über uns, Vorstand, Projekte, Kontakt, Spenden, Kalender | fertig |
| 3 | Islam, Bildung, Organisationen: Koran, Hadith, Wissen, Elifbe, Hatim, Korankurse, Lernen, IGMG | fertig |
| 4 | Formulare, Konto, Mein Bereich, Verwaltung, Lern-App | fertig |
| 5 | Übergänge, 404 und Offline, Moschee-Anzeige, Vorschaubilder, Druck, Präsentation | fertig |
| 6–7 | Große Momente (Sonne, Ranke, Astrolabium, Mushaf, Bücherregal, Haustür …), Telefon zuerst | fertig |
| 8 | Verwaltung zweite Runde, leere Wand, Serlevha, Freitagsgruß, Bedienelemente, Druckblätter | fertig |
| 9 | Nachtfassung (ADR 0056), Jahreswand, Kinderkalender, Druckwerkstatt, Muqarnas | fertig |
| 10 | Moschee entdecken, Kinderatelier, Schaufenster für andere Gemeinden | fertig |
| 11 | Foyer-Programm, Doublüre, Fächer auf `/igmg`, Film (de/tr/en), Gestaltungsseite, Murakka | fertig |
| 12 | Tor auf der Startbühne, Weg durch die Tür, Faltblatt, Lern-App zweite Runde, Kıblenümâ, Tesbih, Menübilder | fertig |
| 13 | Grün statt Blau auf Flächen, Gang durchs Tor, Weg der Gemeinde, Wochenteppich, lebende Kacheln, Bilderschatz, Sadaka-Stein | fertig |
| 14 | Lern-App, Mein Bereich und Verwaltung nach der Jury, Bausteine freier Seiten, Wandbord, Tablet-Breiten | fertig |
| 15 | Bewegung nach der zweiten Jury (`WELLE-15.md`): Startbühne, Seitenköpfe, Lern-App, Verwaltung | fertig |
| 16 | Bilder, die etwas sagen: Terminzeichnungen, Teilen-Vorschau, Werte als Säulengang, Nischenwand, Koransatz, Kalenderleiste, Verwaltung | fertig |
| 17 | Flüssig bis zur letzten Seite, Dinge mit eigenem Handwerk: Seitenwechsel, Brunnen, Kandil, Cüz-Kasten, Werkstücke, Lektionsende (`WELLE-17.md`) | fertig |
| 18 | Schreiben mit echter Vorschau (Ankündigungen, Newsletter, freie Seiten), Kapitel in langen Formularen, Medienwand, Leerstände der Lern-App | fertig |
| 19 | Die Website antwortet: Sprachwechsel am selben Ort, Suren ordnen sich, Tag drehen, Termin aus einem Satz, Raum wird glasiert (`WELLE-19.md`, `MUSTERKATALOG-3.md`) | fertig |
| 20 | Vier Menschen gehen ihre Wege: Alter des Kindes, Kinder abmelden, „Nächster Unterricht“, Anwesenheit am Telefon, Modellwerkstatt (`WELLE-20.md`) | fertig |
| 21 | Weglassen: Auskunft zuerst, jede Sache einmal, ein Knopf, ein Seitenende (`WELLE-21.md`) | fertig |
| 22 | Zuerst die Auskunft: Licht aus dem Keller, Ramadan und Wochenteppich am Telefon, große kurze Titel, Kalender, Kontakt, Mein Bereich, „Es hängt.“ (`WELLE-22.md`) | fertig |
| 23 | Lern-App: erst zeigen, dann fragen; Nachspuren passt aufs Telefon; das eigene Band kommt in den Teppich (`WELLE-23.md`) | fertig |
| 24 | Kleine Dienste zum Weitererzählen: Koran-Pult, Verslineal, Koffer, Führung, Freitagspause, Buchstabenschloss, leise Seite (`WELLE-24.md`) | fertig |
| 25 | Hände, die mithelfen, und Seiten, die mehr zeigen: Dienstwand, Übungsblatt, Wissen, Projekte, fließende Zustandswechsel (`WELLE-25.md`) | fertig |
| 26 | Was man antippt, antwortet: Teppichfeld wird Eintrittskarte, Band im Koran, Üben nach der Lektion, Rahmen ziehen, Cüz übernehmen, Lichterfeld (`WELLE-26.md`) | fertig |
| 27 | Organisationsseiten: Das fertige Handwerk öffnet sich und gibt den nächsten Termin frei. Dazu Briefmarken im Kontakt, „Und Ihr Tag?“ im Kalender, Termin noch einmal, nächster Brief, die Klassentür kommt mit | fertig |
| 28 | Räume, die antworten: Sitzteppich der Gruppe, Lernweg mit Stationsbildern und eigenem Stand, das Formularblatt wandert, Hifz-Band mit „Zurücknehmen“ und Heft des Kindes, Abschluss der Stunde, Meldung als Zettel, Filter im Wochenteppich, „Alles im Lot“ und Karteikasten der Aufnahme in der Verwaltung | fertig |
| 29 | Das Handbuch zieht ein: Bände im Regal, „So geht das“ auf jeder Seite, echte Bilder mit Ziffern (`WELLE-29.md`) | fertig |
| 30 | Die gemeinsame Tafel: Vor einem Essen decken alle den Tisch zusammen; ein leerer Teller ist ein freier Platz (`WELLE-30.md`) | fertig |
| 31 | Große Schrift bis zur Lern-App, breite Listen mit haftenden Griffen, „Meine Gruppe“ als Schultafel | fertig |
| 32 | Sicherheitsblick auf den eigenen Code: vertrauliche Unterlagen, Anmeldung, Mail, Freigaben an den gelesenen Stand gebunden | fertig |
| 33 | Vier Menschen gehen ihre Wege auf dem fertigen Bau: kleine Fehler behoben, Kopfmenü, Gebetszeiten und Moschee entdecken flüssiger | fertig |
| später | Große Blöcke aus Welle 33 (`WELLE-33.md`, `MUSTERKATALOG-5.md`) | nur geplant, nicht begonnen |
| Schluss | E2E, Zugänglichkeit, Leistung, Bericht | fertig, 24.12.2026 |

## Verlauf

- 22.12.2026: Auftrag, Ist-Aufnahme, Recherche gestartet (awwwards.com lehnt automatische Zugriffe ab; gearbeitet wird mit
  den prämierten Seiten selbst, Fallstudien und Museen).
- 22.12.2026: Fundament, Startseite, Konto, Verwaltung und Lern-App umgebaut, erster Meilenstein live (`8a5392ee`).
- 23.12.2026: Moschee-Seiten umgebaut; dazu Türflügel, Klappfelder, Daumenleiste, Jahresbild, Lichterschrift mit Grußkarte
  und Festband, Fliesenwerkstatt (Bausteine: ADR 0055).
- 23.12.2026: Islam, Bildung und Organisationen umgebaut; Wochenteppich, Ramadan-Bühne, Jahresblatt, Urkunde; Unterricht,
  Kinder und Chat in „Mein Bereich“; „Gemeinde im Blick“ als Zahlenwand. Startseite ohne Layoutsprung am Telefon.
- 23.12.2026: Wellen 6 bis 10 auf dem Arbeitszweig (Aufträge `WELLE-6.md` bis `WELLE-10.md`). Tagesgrenze der Deployments bei
  Vercel erreicht; `main` geht deshalb nur noch je Meilenstein hoch, der Arbeitszweig baut dort nicht.
- 23.12.2026: Welle 11 fertig, Welle 12 begonnen (`WELLE-12.md`).
- 23.12.2026: Welle 12 fertig. Die Vorführung bringt jetzt Beispiel-Eingänge, Tickets, eine Unterhaltung und einen Hatim mit
  (`web/scripts/beispielbetrieb.ts`), damit die Verwaltung beim Zeigen nicht leer steht.
- 23.12.2026: Auf Rückmeldung des Nutzers tragen Grün-Stufen, Weiß und Grau die Flächen, Blau bleibt kleinen Zeichen vorbehalten
  (ADR 0055, Fortschreibung). Welle 13 (`WELLE-13.md`) setzt um, was die Design-Jury vermisst hat.
- 23.12.2026: Welle 13 fertig und auf `main` (`a939bf85`). Welle 14 (`WELLE-14.md`): Lern-App, Mein Bereich und Verwaltung nach der
  Jury umgebaut; dazu Wandbord, Bausteine freier Seiten, Tablet-Breiten.
- 23.12.2026: `a939bf85` live. Bewegung flüssiger: Torweg, Seitenwechsel und Türen am Seitenende laufen als reine Ebenen,
  Federkurven als Token (ADR 0055, Fortschreibung „Flüssig“).
- 23.12.2026: Kopfmenüs, Pfeile, Zurück-Weg und Fuß flüssig gemacht; Termine tragen ihre Zeichnung in Liste, Eintrittskarte und
  Vorschaubild; „Unsere Werte“ als Säulengang (ADR 0055, Fortschreibungen „Flüssig“ Nr. 11–15 und „Bilder, die etwas sagen“).
- 23.12.2026: Zweite Runde Bewegung: Seitenköpfe mit eigenem Bogen, Aufgabenwechsel und Teppich der Lern-App, Jahresrad auf `/vorstand`,
  Bauinschrift aus Ziegeln auf `/projekte`, Licht unter dem Zeiger auf glasierten Flächen (ADR 0055 „Flüssig“ Nr. 16–19, „Kopfbogen“,
  „Jahresrad“, „Bauinschrift“). 16 ungenutzte Bausteine entfernt.
- 23.12.2026: Welle 16 fertig: Nischenwand je Thema, Artikel als Buch, Karteischrank auf `/igmg`, „Nur Arabisch“ als Satzspiegel, Zeitreise
  mit Tiefe, Jahresleiste im Kalender; Verwaltung mit Weiche der Gebetszeiten und Surenwand (ADR 0055, Fortschreibung Welle 16).
- 23.12.2026: Welle 15 fertig: Schreiben mit Vorschau und Stand, Seiteninhalte als Liste, Reihenfolgen zum Ziehen, Protokoll nach Tagen; Karte →
  Detail ohne leeres Papier, Blättern im Koran nimmt den Namen mit (ADR 0055 „Flüssig“ Nr. 20–21, „Verwaltung: Schreiben“). Auswahlfelder behalten
  nach dem Speichern ihre Wahl (`lib/formulare/auswahl.ts`).
- 23.12.2026: Dritte Lieferung live (`10560b4c`). Danach auf dem Arbeitszweig: Kurse mit Kursbuch-Vorschau, Lehrplan-Stufen zum Ziehen, „Alle Einblicke“
  im Protokoll. Dritte Design-Jury am fertigen Bau (gemessene Bewegung, Wege am Telefon, Momente, Anmeldebereiche, breite Schirme und Nacht);
  daraus Welle 17 (`WELLE-17.md`).
- 23.12.2026: Welle 17 fertig (Blöcke H, I, J, K und Vorabliste): Seitenwechsel lädt erst und fließt dann, Tor und Zeitreise mit Löchern statt
  Ausschnitten, Brunnenwand, Messinglampen, Perlmutt-Kasten, vier Werkstücke der Organisationen, Einband mit Klappe, Münzschlitze, Schultasche,
  ein Verzeichnis für Vorschläge und Trefferseite, Lern-App und Verwaltung nach der dritten Jury (ADR 0055 „Flüssig“ Nr. 20–31, „Dinge mit eigenem
  Handwerk“). Danach von drei Lesern gegengelesen, fünf Funde behoben.
- 23.12.2026: Vierte Lieferung live (`81ab35d6`, Welle 17). Film in Grün neu gerendert. Welle 18 gebaut: Vorschau für Ankündigungen, Newsletter und
  freie Seiten, Kapitel in langen Formularen, Medienwand, Weg der Rezitationen, Leerstände der Lern-App (ADR 0055, „Schreiben, Medien, Leerstände“).
  Danach: voller E2E-Lauf, Gegenlesen, Rundgang neu aufnehmen.
- 23.12.2026: Voller E2E-Lauf (1.472 Fälle, Telefon und Rechner) auf dem Stand von Welle 18: 1.247 grün, 69 rot, 155 übersprungen, 1 nicht gestartet.
  Echte Fehler daraus behoben: Spamschutz im Kontaktformular lud nicht, wenn jemand vor dem Programm tippte; Fokusringe der Kartenlinks; Zeile unter der
  Speicherleiste beim Verschieben; „jetzt“ nach Isha; Seitenschub auf `/gebetszeiten` und in der Übersicht der Verwaltung am Telefon; Sprung im arabischen
  Kopf der Lern-App. Der Rest waren Erwartungen an ältere Fassungen und Messungen mitten im Auftritt. Musterkatalog 3 gelesen und Welle 19 begonnen.
- 23.12.2026: Fünfte Lieferung live (`b08e4f90`): Welle 18, Film in Grün, Funde des E2E-Laufs, Rundgang mit 65 neu aufgenommenen Bildschirmen.
  Volle Unit-Suite auf diesem Stand: 4.784 Fälle, ein echter Fund (Nachtname im Rundenkalender der Lern-App, behoben), zwei Fälle brauchen nur
  ein Git-Verzeichnis und laufen im Arbeitsbaum grün. Layoutsprung auf zwölf öffentlichen Seiten gemessen: 0,000 bis 0,002.
- 23.12.2026: Welle 19 fertig: vierzehn Muster aus Katalog 3 umgedeutet und gebaut (ADR 0055, „Die Website antwortet“), von drei Lesern
  gegengelesen: 24 Funde, 23 davon behoben, darunter drei ernste (IBAN blieb nach dem Zurückgehen offen, Telefonnummern aus
  eingefügten Nachrichten, hängengebliebene Wiederholung). Volle Unit-Suite: 4.937 grün.
- 23.12.2026: Vierte Jury: vier Menschen gehen ihre Wege (32 Funde). Daraus Welle 20: sechs Blöcke parallel, dazu von der Leitung Schuljahresband,
  Termin am Telefon, Mauerkopf, Poststelle, Aushang, Leseband, Karteikasten, „Ganzer Schirm“, Webstuhl auf `/mitglied-werden`, „Stimmt alles so?“,
  Modellwerkstatt auf `/webseite-fuer-moscheen` und das Werkstück der Organisationen vom ersten Satz an (ADR 0055, „Vier Menschen gehen ihre Wege“).
- 23.12.2026: Laden: Jede Seite holt nur noch ihr eigenes Aussehen (CSS je Seite 135 kB → 79 bis 94 kB, ADR 0055 „Flüssig“ Nr. 34). 366 Ansichten vorher
  und nachher Element für Element verglichen: fünf Stellen, an denen die Ladefolge etwas verschob, zurückgeholt. Sechste Lieferung (`b9b26026`, Welle 19)
  liegt auf `main`; Vercel baut sie erst, wenn das Tageslimit wieder frei ist.
- 23.12.2026: Fünfte Jury am fertigen Bau (Rechner, Telefon, Geschlossenheit, Anmeldebereiche). Urteil: Die Handschrift steht, die letzte Runde soll
  weglassen. Daraus Welle 21 mit fünf Blöcken.
- 24.12.2026: Welle 21 fertig und im Browser durchgeprüft. Dabei aufgefallen: Die Vorführung hätte nach 45 Tagen alte Gebetszeiten als „Heute“ gezeigt; jetzt
  holt sich die Seite die Zeiten des laufenden Monats selbst, und Seiten mit Datum erneuern sich stündlich (ADR 0052 Nr. 10).
- 24.12.2026: Sechste Jury, daraus Welle 22 mit vier Blöcken: Dopplungen weg, Auskunft nach vorn, eine große Geste auf „Über uns“. Der Seitenwechsel lädt
  seither erst nach der Seite.
- 24.12.2026: Siebte Lieferung (`76233af1`, Wellen 19 bis 21) und achte Lieferung (`da8d925a`, Welle 22) sind live und auf der Testadresse
  stichprobenartig geprüft. Musterkatalog 4 (22 Muster aus Museen, Handwerk und Hilfsdiensten), daraus acht Ideen als Welle 24. Drei Juroren haben
  Lektionen der Lern-App durchgespielt, daraus Welle 23.
- 24.12.2026: Leise Seite `/todesfall` (Welle 24, Block O): Beileid und Kontakt zuerst, drei Blätter, ein Blatt A4 im Druck. Fristen am Gesetzestext
  nachgelesen, bis zur Freigabe als Entwurf gekennzeichnet und für Suchmaschinen gesperrt (M-167).
- 24.12.2026: Welle 24, Blöcke K und M: Verslineal und Pult im Koran-Leser; „Freitage“ im Jahresbild mit der eigenen Mittagspause und einem Blatt für
  das Gespräch; „Geht Ihre Uhr richtig?“ und eine Moschee-Anzeige, die sich selbst richtet und wach bleibt. Zwanzig öffentliche Hauptseiten
  erstmals bei 820 und 1920 px angesehen: zwei kleine Stellen am Tablet gerichtet (Schnellzugriff im Fuß, Nummern der Surenliste).
- 24.12.2026: Vierzig Ansichten bei 820 und 1920 px von einem frischen Leser beurteilt. Gemeinsame Ursache der meisten Funde: Ab 768 px griff schon das
  Layout für große Bildschirme. Zehn Stellen gerichtet; auf der Startseite steht keine zwei Monate alte Freitagspredigt mehr. Baupläne für Welle 25
  (`WELLE-25.md`): Dienstwand fürs Ehrenamt, Übungsblatt der Elifbe, Wissen und Projekte, danach fließende Zustandswechsel.
- 24.12.2026: Wellen 23 und 24 fertig, im Browser gegengelesen und auf dem Arbeitszweig. Von Welle 25 stehen die fließenden Zustandswechsel und das
  Übungsblatt der Elifbe. Vier Leser haben die ganze Seite noch einmal angesehen (33 Vorschläge); daraus Welle 26.
- 24.12.2026: Seitenwechsel im Film Bild für Bild geprüft: Aus der Mitte einer Seite stand über der alten Seite für eine Zehntelsekunde ein weißer
  Streifen, bei Sprungmarken kam das Fenster von der falschen Seite. Behoben (ADR 0055 „Flüssig“ Nr. 40). Wer am Spendenstein „Für unsere Moschee“
  tippt, findet im Kontaktformular den Betreff und die Bitte um die Bankverbindung schon vor.
