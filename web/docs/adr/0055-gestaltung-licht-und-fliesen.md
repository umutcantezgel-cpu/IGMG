# 0055 – Gestaltung: Licht der Tageszeit und Fliesen

Stand: 22.12.2026 · Status: angenommen (Auftrag des Nutzers vom 22.12.2026)

## Anlass

Der Nutzer will die Gestaltungsidentität grundlegend aufwerten und ausbauen, mit islamischen Gestaltungselementen, auf der
bestehenden Seite aufbauend. Die früheren Gestaltungsregeln K-001 bis K-012 (`_archiv/lauf-gestaltung-2026-10/KERN.md`)
hielten Schmuck bewusst klein („Achtstern nur am Rand“, warmes Papier, Serifentitel). Dieser Auftrag löst sie ab, soweit sie
unten geändert sind. Bedienung, Inhalte, Adressen und Rechte bleiben unverändert.

## Entscheidung

1. **Licht.** `data-licht` am `<html>` nennt den laufenden Abschnitt des Gebetstages (`imsak`, `gunes`, `ogle`, `ikindi`,
   `aksam`, `yatsi`); gesetzt vor dem ersten Zeichnen aus den Zeiten für Wetzlar (`lib/gebetszeiten/licht.ts`,
   `LichtDerZeit`). Kopf, Gebetsleiste, Bühne, Seitenköpfe, Telefonmenü und Fuß nehmen ihre Farben nur aus `--licht-*`.
   Ohne Skript gilt der Mittag. `?licht=aksam` zeigt einen Abschnitt zur Ansicht.
2. **Himmel aus Fliesen.** Die Wiedererkennung: ein Stern-Kreuz-Verband (Achtstern und Kreuz, wie in Kubadabad), dessen
   Reihen in den Farben der Tageszeit gebrannt sind; die Sonne ist genau eine Fliese (`ornament/Himmel.tsx`). Der Rand des
   Verbands ist die Kante zum nächsten Abschnitt.
3. **Fliesen statt Platzhalter.** Jeder Inhalt ohne Foto bekommt eine Fliese, die aus seiner Kennung gerechnet wird
   (`ornament/Fliese.tsx`, `lib/ornament/`): gleiche Kennung, gleiche Fliese, kein Bildabruf.
4. **Farben.** Neutrale Töne von Creme zu Glasurweiß; dazu Glasuren Türkis, Kobalt, Koralle, Gold. Farbe trägt nie allein
   eine Bedeutung.
5. **Schrift.** Titel in „IGMG Wetzlar Kufi“ (aus Kufam, OFL; großes V deutlicher vom U unterschieden), Leitsätze, Zitate
   und Übersetzungen in der bisherigen Titelschrift (`--font-feder`), Fließtext bleibt Atkinson Hyperlegible Next.
6. **Aufbau.** Große Abschnittsköpfe, Glasurplatten, Zeilenlisten und die Bogenform statt gleichförmiger Kartenraster.

## Bausteine, die daraus entstanden sind

| Baustein                                   | Was er tut                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Wo                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Seitenkopf, Detailkopf                     | Himmel aus Fliesen hinter dem Titel; am Telefon liegt er als Fries darunter, nie hinter Text                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `website/Seitenkopf.tsx`, `DetailKopf.tsx`                     |
| Register, Tafel, Leitsatz                  | Zeilenlisten mit 2-px-Linien, Glasurplatten, große Leitsätze statt Karten                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `website/`                                                     |
| Weiter mit                                 | Glasur des Bereichs vor dem Fuß, führt zur nächsten sinnvollen Seite                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `website/WeiterMit.tsx`                                        |
| Klappfelder                                | Menüs am Desktop über die ganze Breite: links Glasur und Muster des Bereichs, rechts die Ziele                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `website/kopf/KopfMenues.tsx`, `Klappglasur.tsx`               |
| Türflügel                                  | Telefonmenü öffnet sich wie eine zweiflügelige Tür (Kündekâri)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `website/ornament/Tuerfluegel.tsx`                             |
| Daumenleiste                               | Am Telefon unten: nächste Gebetszeit und die vier häufigsten Wege                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Klasse `daumenleiste`                                          |
| Jahresbild                                 | Alle Gebetszeiten eines Jahres als ein Bild, mit Regler für jeden Tag                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `website/gebetszeiten/jahr/`, `lib/gebetszeiten/jahr.ts`       |
| Takvim                                     | Abreißkalender: je Tag ein Blatt mit Hidschri-Datum, Kasım/Hızır-Zählung und Gebetszeiten; abreißen per Knopf oder Ziehen                                                                                                                                                                                                                                                                                                                                                                                                                                              | `website/kalender/takvim/`, `lib/kalender/takvim.ts`           |
| Lichterschrift (Mahya)                     | Grüße aus Lampen an Seilen, wie sie an Festtagen zwischen Minaretten hängen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `lib/ornament/lichtschrift.ts`, `website/lichtschrift/`        |
| Festband                                   | An Kandil, zum Ramadan und an Bayram hängt der Gruß auf der Startseite, sonst nichts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `lib/kalender/festgruss.ts`, `Festband`                        |
| Grußkarte                                  | Eigener Gruß als Lichterschrift, als Bild zum Verschicken; alles im Browser, nichts wird gespeichert                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `/grusskarte`                                                  |
| Fliesenwerkstatt                           | Sternmuster selbst legen und ausmalen, für Kinder und Unterricht                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `/fliesenwerkstatt`                                            |
| Wochenteppich, Plattenwand                 | Startseite: Termine der nächsten sieben Tage als Knüpfstreifen, Wege als Wand aus Glasurplatten                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `website/start/`                                               |
| Ramadan-Bühne                              | Im Ramadan zählt die Startseite bis Iftar bzw. İmsak; Vorschau jederzeit über „Ramadan-Vorschau“                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `website/start/BuehneZeit.tsx`                                 |
| Jahresblatt                                | Das ganze Jahr mit besonderen Tagen auf einem A4-Blatt zum Ausdrucken (`data-druckbild="jahresblatt"`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `/kalender`                                                    |
| Urkunde                                    | Urkunde für Elifbe, Koran und Hatim; die Fliese entsteht aus dem Namen. Name und Anlass bleiben im Browser                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `/urkunde`                                                     |
| Sternmarke                                 | Stern mit Anfangsbuchstabe statt Personenbild; Glasur je Name immer gleich                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `mein-bereich/Sternmarke.tsx`                                  |
| Platte, Fliesenzeile, Wochenband           | Kacheln, Zeilen und die nächsten sechs Tage in „Mein Bereich“                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `mein-bereich/`                                                |
| Fortschritts-Mosaik                        | Lernstand einer Gruppe als Sternfliesen, die sich je Stufe füllen (Stufe steht immer auch als Text da)                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `unterricht/FortschrittErfassen.tsx`                           |
| Startwand                                  | Verwaltung: Aufgaben des Tages als große Platten nach Rolle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `verwaltung/uebersicht/Startwand.tsx`                          |
| Zahlenwand                                 | „Gemeinde im Blick“: große Zahlen auf Glasur, Quote als zehn Sterne; druckbar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `verwaltung/(geschuetzt)/gemeinde-im-blick`                    |
| Aushänge und Bilder                        | Aus einem Termin wird ein Aushang (A4), ein Beitrag oder eine Story in drei Vorlagen und den Glasuren der Website; ein Blatt für Vorschau, Druck und PNG                                                                                                                                                                                                                                                                                                                                                                                                               | `verwaltung/aushang/`, `lib/aushang/`                          |
| Woher die Muster kommen                    | Sechs Handwerke als sechs Bühnen: Fliesenwand mit Nachglühen, Holztür, die beim Rollen aufgeht, Gewölbe, Kufi neben Naschi, Mahya, Teppich, der sich ausrollt. Ohne eigenes JavaScript; Angaben mit Quellen                                                                                                                                                                                                                                                                                                                                                            | `/muster`, `website/muster/`                                   |
| Eine Sonne für alles                       | Azimut und Höhe der Sonne über Wetzlar drehen das Licht auf Türen, Fliesen, Flechtbändern und Schatten; nachts leuchtet die Laterne. Textflächen sind ausgenommen                                                                                                                                                                                                                                                                                                                                                                                                      | `relief-licht`, `relief-schatten`, `lib/gebetszeiten/licht.ts` |
| Kartusche                                  | Knöpfe und Marken laufen in Spitzen aus wie osmanische Schriftfelder; ohne `corner-shape` bleiben sie rund                                                                                                                                                                                                                                                                                                                                                                                                                                                             | jede `.rounded-pill` mit `px-4` bis `px-8`                     |
| Ranke                                      | Zweite Stimme des Ornaments neben dem Stern: gerechnete Spiralranke, wächst beim Rollen; nie hinter Text                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `lib/ornament/ranke.ts`, `ornament/Ranke.tsx`                  |
| Bereichswände, Wandtafel                   | Je Bereich ein eigenes Sternmuster im Himmel: Islam zehnzackig, Bildung zwölfzackig, Organisationen achtzackig; `/muster` zeigt alle zu allen sechs Zeiten                                                                                                                                                                                                                                                                                                                                                                                                             | `lib/ornament/wand.ts`, `ornament/Bereichswand.tsx`            |
| Astrolabium                                | Drehbarer Himmel über Wetzlar mit Gebetszeiten, Qibla und Sternen, dazu die vier Teile des Geräts                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `/astrolabium`                                                 |
| Mushaf, Bücherregal                        | Koran-Übersicht als aufgeschlagenes Mushaf mit Heftfaden; Sahih al-Bukhari als Regal mit Ledereinbänden                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `website/quran/`, `website/hadith/`                            |
| Mondjahr                                   | Jeder Tag der zwölf Hidschri-Monate als gerechnete Mondphase, dazu der Mond von heute Abend                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `website/kalender/Mondjahr.tsx`                                |
| Lernweg als Ranke, Kursteppich, Stufentore | Bildung und Lern-App: der Weg wächst von Station zu Station, der Teppich mit jeder Lektion                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `/lernen`, `components/lernapp/`                               |
| Lupe, Schriftschale, Şiraze, Randrose      | Topkapı-Lupe auf dem Musterblatt, Grußkarte als beschriftete Schale, Heftband am Artikel als Lesefortschritt                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `gestaltung/werkstatt.css`                                     |
| Gartenteppich                              | Verzeichnis der ganzen Website als Garten aus vier Beeten zwischen Wasserläufen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `/alle-seiten`, `website/garten/`                              |
| Haus und Gemeinde                          | Vier Tore der Organisationen, Bogenbau der Moschee, Seekarte zur Hadsch, Spendenstein, Kontakt als Brief, Vorstand als Diwan, IGMG-Teller, Iftar-Tafel, Kurse auf Rahlen, Hatim als Regal                                                                                                                                                                                                                                                                                                                                                                              | `gestaltung/haus.css`                                          |
| Haustür, Türgasse                          | Anmeldung antwortet als zweiflügelige Tür auf das Formular; der Testzugang ist eine Gasse mit neun Türen                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `konto/Tuerszene.tsx`, `vorfuehrung/Tuergasse.tsx`             |
| Nachrichtenwand                            | Ein Aufmacher und drei weitere Beiträge als Fliesen, jede aus der Kennung des Beitrags gerechnet                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `website/nachrichten/Aufmacher.tsx`                            |
| Verwaltung                                 | Klassenbuch (Schülertabelle), Fächerwand (Eingänge), Schlüsselbrett (Rollen), Startklar-Mosaik, Briefbogen, Wandnischen für leere Listen, Sprungwand (Strg + K), Dialog als Tür                                                                                                                                                                                                                                                                                                                                                                                        | `components/verwaltung/`, `gestaltung/verwaltung.css`          |
| Rundgang                                   | Bildschirme hinter der Anmeldung als Galerie in acht Kapiteln zum seitlichen Durchgehen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `/verwaltung/rundgang`                                         |
| Vorschaubilder                             | Jede Seite des Menüs trägt beim Teilen Glasur, Wand und Fliese ihres Bereichs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `lib/seo/og-bild.tsx`, `/vorschaubild/opengraph-image/<id>`    |
| Ziegelband                                 | E-Mails: Banna'i-Muster aus Tabellenzellen, ohne Bilder und ohne SVG                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `lib/mail/vorlagen/ziegelband.tsx`                             |
| App-Symbole                                | Website: goldene Fliese mit dem W der Titelschrift; Lern-App: dieselbe Fliese in Kobalt und Türkis mit Buch                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `scripts/symbol-fliese.mjs`                                    |
| Bedienelemente, Ladestern                  | Auswahl, Haken, Schalter, Regler und Dateifeld aus derselben Werkstatt; der Ladestern füllt sich Zacke für Zacke                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `gestaltung/bedienung.css`, `Zustandsgrafik.tsx`               |
| Druckblätter                               | Gebetszeiten, Jahresblatt, Imsakiye, Sure und Urkunde tragen gedruckt ein Fliesenband und passen auf ganze Blätter                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `website/DruckBand.tsx`                                        |
| Bühne der Selbstpräsentation               | Vorhang aus Fliesen, Kapitel als Band, Untertitel auf ruhiger Fläche                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `/praesentation`                                               |
| Moschee-Bildschirm                         | `/gebetszeiten/anzeige`: sechs Bogenfenster, jedes im Licht seiner Gebetszeit; hochkant 3 × 2 Fenster unter der Uhr                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `/gebetszeiten/anzeige`                                        |
| Ruhige Ansicht der Lektion                 | Läuft in der Lern-App eine Lektion, bleiben Rückweg, gewebtes Fortschrittsband und Aufgabe (`data-lektion`)                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `gestaltung/lernapp.css`                                       |
| Leere Wand                                 | Noch nichts da: eine Wand aus ungebrannten Fliesen, in der die ersten zwei Sterne schon glasiert sind; klein auch in „Mein Bereich“                                                                                                                                                                                                                                                                                                                                                                                                                                    | `website/LeereWand.tsx`                                        |
| Serlevha                                   | Vers und Hadith des Tages als aufgeschlagene Doppelseite; Muster und Gold nur im Rahmen, das Schriftfeld bleibt leeres Papier                                                                                                                                                                                                                                                                                                                                                                                                                                          | `website/Serlevha.tsx`                                         |
| Direkte Ziele der Suche                    | Nennt der Begriff eine Seite oder eine Sure, steht sie als glasierte Platte über den Treffern                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `website/suche/Direktziele.tsx`                                |
| Verwaltung, zweite Runde                   | Sternfeld der Kennzahlen, Karteikasten der Konten, Wegweiser der Weiterleitungen, Briefmarken im Newsletter, Bauplan der Bausteine, Tonspur der Rezitationen                                                                                                                                                                                                                                                                                                                                                                                                           | `gestaltung/verwaltung.css`                                    |
| Muqarnas                                   | Blick senkrecht in ein Gewölbe: Aus dem geritzten Plan steigen beim Rollen die Kränze auf; jede Wand rechnet ihre Helligkeit aus ihrer Richtung und dem Stand der Sonne. Ohne JavaScript                                                                                                                                                                                                                                                                                                                                                                               | `lib/ornament/muqarnas.ts`, `website/muster/Gewoelbe.tsx`      |
| Freitagsgruß                               | Freitags hängt auf der Startseite „Hayırlı Cumalar“ als Schriftschale, daneben die Öffnungszeit und der Weg zur Grußkarte; Feste gehen vor                                                                                                                                                                                                                                                                                                                                                                                                                             | `website/lichtschrift/Schalenband.tsx`                         |
| Tagesbühne der Verwaltung                  | Der Fliesenhimmel im Licht der laufenden Gebetszeit, rechts das Kalenderblatt (Takvim), unten die Gebetszeiten des Tages; der Satz am Gruß sagt, ob etwas wartet                                                                                                                                                                                                                                                                                                                                                                                                       | `verwaltung/uebersicht/Tagesbuehne.tsx`                        |
| Jahreswand (`/unser-jahr`)                 | Ein Jahr als Fliesenwand: jeder Tag ein Achtstern, jede Spalte eine Woche. So laufen die Freitage als blaues Band durch das Jahr, der Ramadan liegt als goldenes Feld darin, besondere Tage sind koralle, Tage mit Treffen haben einen goldenen Kern, Tage mit Beitrag sind umgekehrt gebrannt und führen zum Beitrag. Gewesene Tage sind glasiert, kommende roher Ton; beim Rollen brennt die Glasur ein. Alle Zahlen der Legende sind gezählt. Frühere Jahre hängen darunter, sobald es Beiträge gibt; gedruckt ist die Wand ein Plakat (A4 quer).                   |
| Lesen bei Nacht (Koran-Leser)              | Helle Tinte auf Indigo, das Arabische in Goldtinte, nach dem Vorbild des Blauen Korans (Goldschrift auf indigoblauem Pergament). `quran-nacht.css` tauscht nur Farbtokens an den Flächen des Lesers; Zierband und Surenköpfe behalten die Farben des Tages. Tajwid-Familien haben eigene helle Farben (≥ 4,5:1), ihre Linienmuster bleiben. Schalter „Nacht“ in der Leiste (ab md) und in der Ansicht, gemerkt im Browser wie die übrigen Einstellungen.                                                                                                               |
| Kinderkalender (`/ramadankalender`)        | Eine Hauswand bei Nacht mit einem Fenster je Fastentag: Kielbogen, zwei Läden mit Sternmuster, dahinter Licht und eine flache Zeichnung. Kommende Fenster sind gedämpft, das heutige steht einen Spalt offen, offene leuchten auf die Wand; so wird es über den Monat hell. Beginn, Länge und Kadir-Nacht kommen aus dem Kalender der Gemeinde. Inhalte ohne Religionslehre: Buchstaben, Wörter aus dem Wortschatz der Lern-App, gute Taten, Mondphasen, Wege zu Seiten der Website. Gedruckt wird ein Sternenblatt zum Ausmalen (A4). Der Stand liegt nur im Browser. |
| Druckwerkstatt (Verwaltung)                | Die Gestaltung auf Papier im Haus: Türschild, Namensschilder, Regalnummern, Tischkarten, Briefbogen, Liste, Girlande, QR-Schild, Urkunden mit Şemse (kleine Sonne der Buchmalerei), Lesezeichen, Geldumschlag und Bastellaterne aus denselben Glasuren, mit Schnitt- und Falzmarken. Alles bleibt im Browser; der Briefbogen nimmt nur gespeicherte Angaben.                                                                                                                                                                                                           |
| Nachtfassung                               | Die ganze Website bei Nacht, von Hand, nach dem Gerät oder ab Isha (ADR 0056)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Gebetsraum (`/moschee-entdecken`)          | Ein gezeichneter Gebetsraum zum Umschauen: dreizehn Stationen vom Brunnen bis zum Mihrab, mit Rätsel und Ausmalblatt; bei Nacht gehen die Lampen an. Angaben nur aus Museums- und Fachquellen, keine über den Raum der Gemeinde                                                                                                                                                                                                                                                                                                                                        |
| Kinderatelier (`/fliesenwerkstatt`)        | Ausmalbuch aus gerechneten Mustern, Hintergrundbild fürs Handy, Sterne mit zehn und zwölf Zacken, Blätter für die ganze Gruppe                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Schaufenster (`/webseite-fuer-moscheen`)   | Sechs echte Bildschirme hinter der Anmeldung als Tafeln zum Wischen (`scripts/schau-aufnehmen.mjs`), dazu Tag und Nacht zum Umschalten                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Film                                       | Dreißig Sekunden ohne Ton, Bild für Bild aus der Gestaltung gerechnet: Stern, Wand, sechs Himmel, Gebetsraum, Bildschirme, Lichterschrift; quer und hoch in drei Sprachen (`scripts/film`). Lädt erst beim Abspielen                                                                                                                                                                                                                                                                                                                                                   |
| Doublüre (`/hadith`)                       | Drei Lagen Einband mit Mandelöffnung wachsen beim Rollen am Blick vorbei, dahinter die Zahlen der Sammlung. Nur CSS; ohne Bewegung steht der Deckel offen und rahmt die Seite                                                                                                                                                                                                                                                                                                                                                                                          |
| Fächer (`/igmg`)                           | Verweise zum Dachverband als vier Glasurfelder nach der Frage, mit der jemand kommt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Tor (Startbühne)                           | Taçkapı mit Fliesenband, Muqarnas-Nische und Kündekâri-Flügeln neben dem Namen (am Telefon darunter). Einen Spalt offen, beim Rollen ganz; dahinter der Mihrab aus dem Raumbild derselben Seite. Der Stein nimmt das Licht der Gebetszeit an, die Tür führt nach `/moschee-entdecken`                                                                                                                                                                                                                                                                                  |
| Durch die Tür                              | Ein Verweis mit `data-tor` ist eine Tür: Das alte Fenster kommt näher, das neue wächst aus dem Türbogen (`SeitenUebergang.tsx`, `tor.css`). So führt das Tor der Startseite zur Gebetsnische, und „Weiter mit“ am Ende jeder Bereichsseite ist eine Kündekâri-Tür in der Fliesenwand der nächsten Seite. Ohne View Transitions oder bei reduzierter Bewegung ein normaler Verweis                                                                                                                                                                                      |
| Foyer-Programm (`/gebetszeiten/anzeige`)   | Plakate in der Fliesenwand neben Uhr und nächstem Gebet; Termine, besondere Tage und QR-Code entstehen von selbst aus der Datenbank. Wechsel als Fliesenblende, bei reduzierter Bewegung hart                                                                                                                                                                                                                                                                                                                                                                          |
| Gestaltung (`/gestaltung`)                 | Glasuren, Schriften, Muster, Zeichen und Regeln auf einer Seite, mit Dateien für Druckerei und Presse (`scripts/gestaltung/ausgeben.mts`)                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Akkâse                                     | Themenseiten in zwei Glasuren mit einer harten, goldenen Fuge dazwischen, wie zwei getrennt gefärbte Papiere                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Murakka (`/hadith/auswahl`)                | Hadithe als Klappalbum aus aneinandergesetzten Kartons, der Text auf leerem Papier                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Formular-Mosaik                            | Neben langen Formularen wächst je ausgefülltem Feld eine Wand aus Sternen; reines Bild, der Stand steht im Text                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Kıblenümâ (`/gebetszeiten`, Qibla)         | Städte stehen fächerförmig auf der Scheibe, jede an ihrer berechneten Richtung nach Mekka, der eigene Ort als farbiger Streifen; beim Öffnen schwingt sie ein. Vorbild: Istanbuler Kompass von 1808/09 (Khalili Collections, SCI 275)                                                                                                                                                                                                                                                                                                                                  |
| Tesbih (`/tesbih`)                         | Die Schlinge ist ein einziger Knopf: Jeder Druck zieht eine Perle durch die Lücke, Pul und Imame sitzen, wo sie hingehören. Die Seite zählt nur und sagt bewusst nicht, was (KI-Regel, ADR 0030)                                                                                                                                                                                                                                                                                                                                                                       |
| Menübilder                                 | Je Bereich eine gezeichnete Szene im Klappfeld und im Telefonmenü, als SVG-Datei, die der Browser erst mit dem Menü holt (`scripts/gestaltung/menuebilder.tsx`)                                                                                                                                                                                                                                                                                                                                                                                                        |
| Moschee-Faltblatt (Druckwerkstatt)         | A4 mit Wickelfalz: außen das Tor, innen der Gebetsraum über alle drei Seiten; die Vorschau lässt sich aufklappen und umdrehen, für die Druckerei mit Beschnitt und Falzmarken                                                                                                                                                                                                                                                                                                                                                                                          |
| Arkade und Klassenraum (Verwaltung)        | Der Stundenplan als Bogengang, ein Bogen je Unterrichtstag; Korankurse als Lesepulte auf dem Teppich                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Nischen als Türen („Mein Bereich“)         | Jede Nische der Übersicht ist eine Tür zur Seite dahinter (`data-tor`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Fliesenfeld, Koran-Arkaden (Lern-App)      | Jede Einheit ist ein Fliesenfeld, das mit jeder Lektion dichter wird; das Koran-Arabisch steht je Stufe unter Bögen; der Fortschritt zeigt die geknüpften Teppiche                                                                                                                                                                                                                                                                                                                                                                                                     |
| Hof der vier Tore (`/organisationen`)      | Vier Türen nebeneinander, je Organisation Torform und Glasur; unter der Maus oder im Fokus wird ein Tor breiter und die anderen rücken zusammen. Das Tor führt über den Seitenübergang in die Kopfbühne der Organisation                                                                                                                                                                                                                                                                                                                                               |
| Prüfpult (Verwaltung › Freigaben)          | Die Warteschlange liegt als Stapel links, ein Blatt offen in Lesegröße, darunter das Siegel. Nach der Entscheidung liegt das nächste Blatt oben; der Rand zeigt, dass noch Bögen darunter liegen                                                                                                                                                                                                                                                                                                                                                                       |
| Zeitenbühne (Verwaltung › Gebetszeiten)    | Die Zeiten von heute im Licht der laufenden Gebetszeit, darunter je kommendem Tag eine Nische in der Farbe ihrer Herkunft (Tabelle, IGMG-Kalender, Berechnung)                                                                                                                                                                                                                                                                                                                                                                                                         |

Festband: Die Tage kommen aus dem Kalender der Gemeinde (bestätigte Einträge zuerst, sonst berechnet mit „vorläufig“). Kandil
hängt zwei Tage vorher, Ramadan drei, Bayram einen; Server und Browser prüfen beide das Datum in Wetzlar, weil die Seite
statisch ist. Religiöse Grußformeln ja, Verse und Gottesnamen nein – auch nicht als Lichterschrift.

Die Bereichsdateien unter `src/app/gestaltung/` landen zusammen in einem Stylesheet: Ein Klassenname gehört genau einer Datei
(`tests/unit/gestaltung-klassen.test.ts`).

## Bewegung

Erlaubte Bewegungen stehen im Register `tests/unit/bewegung-regeln.test.ts`. Neu gegenüber dem Bestand:
Türflügel (Übergänge in `kopfzeile.css`, mittendrin umkehrbar), `ausrollen` (Klappfelder), Lampen der Lichterschrift beim Heranrollen (`.lampe`, `.lichterband`), Übergang von
Seite zu Seite (`seite-bleibt`, `seite-fliesen`). Mit `prefers-reduced-motion` bleibt höchstens eine Überblendung.

## Telefon

Entworfen wird zuerst bei 390 × 844 (`_lauf/redesign/WELLE-7.md`): Kopf, Gebetsleiste (eine Zeile, an ihrer Unterkante wandert
die Lichtmarke durch den Tag) und Pfad nehmen zusammen rund 170 px ein, das Motiv der Seite steht im ersten Bildschirm.
„berechnet“ steht am Telefon im aufgeklappten Teil der Leiste und im zugänglichen Namen des Knopfs.

Reihen zum Wischen lassen das nächste Stück sichtbar hereinragen (`.wischreihe`), Nebensachen liegen in Aufklappern, der Knopf
„Nach oben“ steht links, damit arabischer Text frei bleibt. In einer laufenden Lektion weicht auch der Kopf der Website; das
Attribut setzt ein kleines Skript vor dem ersten Zeichnen, damit nichts springt.

## Grenzen

- Keine Koranverse und keine Gottesnamen als Schmuck, keine Figuren, keine Kuppel-, Halbmond- oder Minarett-Symbole. Kein
  Muster hinter Koran-Text; Koran-Text steht immer in `--font-quran`.
- Muster prämierter Seiten werden verstanden und umgedeutet. Kein fremder Code, keine fremden Bilder, kein Nachbau.
- WCAG 2.2 AA: Text ≥ 4,5:1 in allen sechs Abschnitten (im Verlauf bis 78 % der Höhe ≥ 8:1, leiser Text ≥ 6:1, gerechnet).
  Bewegung nur mit reduzierter Variante. Öffentliche Seiten bleiben statisch, höchstens 180 kB JavaScript je Seite.
- Keine erfundenen Angaben über die Gemeinde; Fliesen sind erkennbar Schmuck, keine Bilder der Moschee.

- Der Himmel steht im Quelltext **hinter** dem Inhalt der Startseitenbühne: Am Telefon hängt er am unteren Rand, davor
  verursachte er beim Nachladen einen Layoutsprung (CLS 0,6).
- Urkunde: Aus der Verwaltung kommt der Name nur im Fragment der Adresse und wird sofort daraus entfernt; er erreicht nie
  einen Server.

## Folgen

- Neue Glasuren und Muster eines Bereichs an zwei Stellen gleich halten: `WeiterMit` und `kopf/glasur.ts`; danach die
  Menübilder neu ausgeben (`pnpm exec tsx scripts/gestaltung/menuebilder.tsx`).
- Schrift-, Farb- und Maßwerte sind in Mail, Vorschaubildern und Styleguide gespiegelt (Tests `token-spiegel`,
  `styleguide-tokens`). Quellenseiten nennen Kufam und die abgeleitete Fassung.
- Neuer Schmuck kommt aus `components/website/ornament/`, nicht aus einzelnen Seiten.
- Stand der Umsetzung je Welle: `_lauf/redesign/PLAN.md`.
- Vercel baut nur `main`: Die Vorschau für den Arbeitszweig ist in beiden `vercel.json` abgeschaltet
  (`git.deploymentEnabled`), weil das Tageslimit sonst vor dem Livegang verbraucht ist.
- Umrisse der Seekarte zur Hadsch: Natural Earth (gemeinfrei), genannt auf `/quellen`.

## Fortschreibung 23.12.2026: Grün trägt, Blau zeichnet

Rückmeldung des Nutzers: Grün in mehreren Abstufungen und Weiß sind das Markenzeichen der IGMG. Blau ist als Zeichen schön,
aber nicht als Farbe, die den ganzen Bildschirm füllt.

1. **Flächen sind grün, weiß oder hellgrau.** Drei neue Stufen aus dem Grün des Logos: `--color-zypresse`, `--color-salbei`,
   `--color-minze`, dazu das Tannengrün `--color-gruen-950`. `--color-gruen-700` und `-800` sind an das Logo angeglichen, die
   Neutraltöne haben keinen Blaustich mehr.
2. **Kobalt und Türkis nur klein:** Sternkerne, Fliesenstücke, Symbole, Tagesmarken. Nie als Bühne, Kopf, Karte oder Fließtext.
3. **Bolusrot und Gold** ebenso nicht über die ganze Breite, sondern auf Karten, Schildern und Stücken. Ausnahme: Gold als
   einzelne Bühne (Urkunde, Ausmalbuch).
4. **Licht der Tageszeit** läuft von Minze (Tag) über Gold und Bolus (Abend) bis Tannengrün (Nacht). Die Nachtfassung
   (ADR 0056) leitet ihre Flächen aus `--color-gruen-950` ab statt aus Indigo.
5. **Kennfarben der Gruppen** KT (Violett) und KGT (Magenta) bleiben als Wiedererkennung; GT liegt jetzt nahe am Grün.
6. Astrolabium: Der Dämmerungsring bleibt blau, der Text daneben erklärt ihn so.

Gespiegelt in `src/lib/gestaltung/marke.ts`, `src/lib/seo/og-bild.tsx`, `src/lib/mail/vorlagen/farben.ts`, den Symbolen
(`scripts/pwa-symbole.mjs`, `scripts/lernapp-symbole.mjs`) und den Dateien unter `public/gestaltung/`
(`scripts/gestaltung/ausgeben.mts`, `menuebilder.tsx`).

## Fortschreibung 23.12.2026: Durchs Tor gehen (Welle 13)

1. **Torweg** (`gestaltung/torweg.css`, `start/Buehne.tsx`): Auf der Startseite bleibt das Tor stehen, die Flügel gehen auf, und
   beim Weiterrollen tritt man in den gezeichneten Gebetsraum. Nur CSS (`view-timeline`), kein Browser-Programm. Ohne
   Rollsteuerung, bei reduzierter Bewegung und auf sehr flachen Fenstern stehen Tor und Raum einfach untereinander.
2. **Vorstellung ohne Fenster:** Das Angebot der Selbstpräsentation (ADR 0053 Nr. 9) ist ein Knopf neben den Wegen der
   Startbühne und öffnet eine Tafel (`popover`). Es legt sich nicht mehr von selbst über die Seite.
3. **Eine Kopfzeile** (`gestaltung/kopfzeile.css`): Ab der vollen Menübreite stehen Brotkrumen und Gebetszeiten in einer Zeile.
4. **Weg der Gemeinde** (`ueber-uns/Reisebilder.tsx`): gezeichnete Szenen vom Kellerlicht bei Nacht bis zum offenen Tor am Tag. Die
   Häuser sind gedacht, nicht abgezeichnet; hinterlegte Fotos ersetzen die Zeichnung.
5. **Bilderschatz** (`ornament/Dinge.tsx`): Gegenstände statt beliebiger Sterne, wo ein Bild etwas sagen soll (Themen,
   Nachrichten ohne Foto, Türen am Seitenende).
6. **Wochenteppich** mit wahren Uhrzeiten, **Sadaka-Stein** als Kopf der Spendenseite, lebende Kacheln auf der Startseite.
7. Seitenwechsel: Vom alten Bild bleibt nur, was unter dem Kopf liegt; vorher standen dort kurz beide Seiten übereinander.

## Fortschreibung 23.12.2026: Dieselbe Hand in allen Bereichen (Welle 14)

1. **Lern-App** (`gestaltung/lernapp.css`, `aufgabe.css`): Die Kurswahl ist ein Setzkasten mit zwei Laden und goldenem Griff. Jede
   Aufgabe steht auf derselben tannengrünen Tafel mit Flechtband, die Antworten sind Platten. Nach dem Prüfen setzt sich die
   Lösung in Gold in die Lücke, ein Knoten wandert ins Fortschrittsband. Der Lernpfad kommt fertig vom Server.
2. **Mein Bereich** (`bereich.css`, `unterricht.css`): flacher Kopf, am Telefon eine Leiste am unteren Rand mit höchstens fünf
   Zielen, Kinder als Karten mit eigener Fliese, Anwesenheit als Sternreihe.
3. **Verwaltung** (`verwaltung.css`, `listen.css`): Die Seitenleiste ordnet alle Punkte in sechs Fächer (Website, Unterricht,
   Gebet & Koran, Aushang & Druck, Post, Betrieb); das ersetzt die Gruppen aus H-B05. „Springen“ (Strg K) findet jede Seite.
   Die Übersicht ist ein Pult: Was wartet, liegt als Umschlag obenauf.
4. **Bausteine freier Seiten** (`bausteine.css`, ADR 0032): Seiten, die der Vorstand selbst baut, stehen auf denselben Flächen wie
   der Rest. Gebetszeiten sind sechs Bögen mit dem Himmel ihrer Zeit (`data-licht`), Kontakt und Aufruf Bänder über die ganze
   Breite, der Aufruf mit der Tür zu seinem Ziel.
5. **Wandbord** (`bord.css`, `weiter/Bord.tsx`): Seiten zum Entdecken verweisen mit den Gegenständen der Türen aufeinander.
6. **Tag und Nacht** heißt im Kopf ein halb gefüllter Achtstern (`TagNacht`), nie eine Mondsichel (MN-27).

## Fortschreibung 23.12.2026: Flüssig (Bewegung nur mit Ebenen)

Rückmeldung des Nutzers: Die Bewegung soll flüssiger laufen. Gemessen mit Wischgesten am Telefon (390 px, Rechner auf ein Viertel
gedrosselt) fiel auf der Startseite fast jedes vierte Bild aus, auf allen anderen Seiten kaum eines. Ursache war der Torweg:
Der Türbogen wuchs über `clip-path`, also wurde der ganze Raum bei jedem Bild neu gemalt.

1. **Beim Rollen und beim Seitenwechsel bewegen sich nur `translate`, `scale`, `rotate`, `transform` und `opacity`.** Das sind fertige
   Ebenen, die die Grafikkarte verschiebt. `clip-path`, `mask-*`, `filter` und eigene Eigenschaften (`--auf`, `--wisch`) nur bei
   kleinen Stücken oder einmaligen Auftritten.
2. **Fenster und Gegenbewegung:** Soll ein Ausschnitt wachsen oder wandern, steht die Form (Bogen, Fliesenkante) fest auf einem
   Fenster, das sich bewegt; der Inhalt darin läuft um genau so viel zurück. So gebaut sind der Torweg (Stützstellen aus
   `scripts/gestaltung/torweg.mjs`) und der Seitenwechsel (`seite-fenster`, `seite-steht`; die alte Seite heißt dabei `seite-alt`).
3. **Türen drehen ihre Flügel selbst** statt über eine Eigenschaft am Rahmen; unter dem Zeiger kommt `rotate` dazu.
4. **Federn als Kurven:** `--ease-eintritt` ist die Antwort einer Feder mit Dämpfung 1 und läuft aus dem Stand an (vorher sprang sie
   im ersten Zwanzigstel). Neu `--ease-feder` (Dämpfung 0,72) für Zeichen, die auf Zeiger und Druck antworten.
5. Sichtbarkeit (`visibility`) steht in einer eigenen Animation, sonst zieht sie Lage und Deckkraft vom Grafikprozess ab.
6. Kein Skript für weiches Rollen: Das Rollen des Geräts ist am weichsten.
7. **`:has()` nie am Wurzelelement, nie ohne Merkmal davor** (`html:has(…)`, `* > :has(…)`), außer im Druck. Next.js hängt beim
   Rollen laufend `<link>` und `<script>` in den Kopf der Seite; der Browser rechnete deshalb jedes Mal 1.300 Zeichnungen neu.
   Ohne diese Regeln: Startseite am gedrosselten Telefon 3,5 bis 4 statt 12 bis 15 % verlorene Bilder, keine Blockade über 50 ms.
   Prüfung: `tests/unit/bewegung-regeln.test.ts`.
8. Wer wissen will, wie weit gerollt ist, nimmt `beobachteRollstand` (`lib/rollstand.ts`, zwei Marken und ein
   IntersectionObserver) statt eines Zuhörers für `scroll`.
9. **Druck:** Knöpfe gehen in 90 ms auf 98 % und federn beim Loslassen zurück (`druck` mit `--ease-feder`). Dialoge und Schublade
   blenden auch beim Schließen aus (`display … allow-discrete`).
10. **CSS je Bereich:** `lernapp.css` und `aufgabe.css` lädt das Layout der Lern-App, `bereich.css` und `unterricht.css` das der
    Konto-Seiten, `verwaltung.css`, `listen.css` und `druckwerkstatt.css` das der Verwaltung, `anzeige.css` und
    `vorfuehrung.css` die Bausteine selbst. `globals.css` holt nur den Rahmen, der auf jeder Seite steht (Nr. 34). Klassennamen
    bleiben im ganzen Projekt eindeutig, weil Seiten beim Wechsel ihr CSS behalten. In diesen Dateien keine Tailwind-Funktionen
    (`--alpha()`).
11. **Zurück im Browser** ist kein harter Schnitt: `beobachteZurueck` (`SeitenUebergang.tsx`) hört auf die Navigation API und lässt den
    neuen Inhalt 1,5rem aus der Gegenrichtung kommen. Die gemerkte Rollstelle bleibt; zeigt der Browser selbst eine Geste
    (`hasUAVisualTransition`) oder ist Bewegung reduziert, geschieht nichts.
12. **Klappfelder im Kopf** rollen als Bahn hinter einem Fenster herunter und wieder hinauf (`.klappblende`, `.klappbahn`); beim
    Wechsel von einem Menü zum nächsten bleibt das Feld stehen, nur sein Inhalt kommt aus der Richtung des neuen Punkts.
    Schließen ohne Ausblenden, sonst stehen zwei Texte übereinander.
13. **Pfeile** in Knöpfen und Verweisen rücken unter Zeiger und Fokus 0,25rem weiter und federn zurück (Grundregel in `globals.css`,
    bei `dir="rtl"` gespiegelt). Gefüllte Knöpfe gehen eine Grün-Stufe weiter (`knopf-licht`), statt durchsichtig zu werden.
14. **Begleiter des Seitenwechsels:** Fuß, Daumenleiste und „Weiter mit“ tragen `data-geht` und gehen mit der alten Seite. Alles, was
    sich mit `<details>` öffnet, nimmt den gemeinsamen Aufklapper in `globals.css`.
15. **Der Fliesenhimmel zeichnet seine Reihen als Muster** statt mit Masken (`ornament/Himmel.tsx`), die Spiegelung der Wortmarke im Fuß
    ist ein Farbverlauf in der Schrift. Masken und Filter im Fuß ließen das Rollen am Seitenende stocken.
16. **Filter gleiten** (`lib/gestaltung/gleiten.ts`): Wechselt eine Liste ihre Auswahl, gleiten die bleibenden Einträge an ihren neuen
    Platz, wegfallende blenden kurz aus, neue kommen dazu, und alles darunter rückt mit. Einträge tragen dafür
    `data-gleitet`. So bei Terminen, Neuigkeiten, Suche, Koranregister, Wissen, Lesezeichen und Schülertabelle (Nr. 37 und 38).
17. **Das Tor antwortet sofort:** Auf der Startseite setzt sich das Tor nach 4 % des Wegs in Bewegung, Name, Uhr und Knöpfe gehen
    versetzt nach links. Am Telefon steht zuerst der Name, dann eine Zeile mit dem nächsten Gebet, dann das Tor; Einleitung, große
    Uhr und Knöpfe folgen nach dem Raum. „Gemeinde beitreten“ steht dort deshalb nicht mehr im ersten Bildschirm.
18. **Tore ohne Breitenänderung:** `/organisationen` und die Himmel auf `/webseite-fuer-moscheen` antworten mit Türflügeln und
    `scale`, die Wände bleiben gleich breit.
19. **Licht auf der Glasur:** Klasse `glanz` auf glasierten Flächen mit `isolate`: Ein weicher Schein folgt dem Zeiger, über dem Muster und unter
    dem Text. Ein Lauscher je Seite (`lib/gestaltung/glanz.ts`, gestartet in `SeitenUebergang`), bewegt wird nur `translate`. Höchstens 13 %
    Deckung, damit weißer Text auf Salbei und Koralle lesbar bleibt. Nur mit Maus, nie bei reduzierter Bewegung.
20. **Karte → Detail ohne leeres Papier:** Titel und Bild fliegen, und die neue Seite kommt darunter hinter derselben Fliesenkante wie bei
    jedem Wechsel (Welle 17; vorher blendete sie über, dann lagen kurz zwei Texte durchscheinend übereinander). Sie kommt von oben, damit
    Titel und Bild ihren Grund haben, wenn sie ankommen. Fliegende Teile tragen einen `z-index`, weil die neue Seite im Schnappschuss
    zuletzt kommt.
21. **Blättern trägt den Namen mit:** Am Ende einer Sure, eines Cüz und eines Hadith-Buchs wandern Titel und Zeichen in den Kopf der nächsten
    Seite (`QuranWeiter`, `morph`), aus dem Surenregister ebenso der arabische Name.
22. **Erst laden, dann wechseln:** `startViewTransition` hält das Bild an, bis die neue Seite steht; am Telefon stand es so bis zu einer Sekunde
    still. Deshalb holt der Router das Ziel schon beim Drücken (ein Finger, der nur rollt, löst nichts aus), und der Übergang beginnt erst, wenn
    Inhalte und Bausteine da sind (`lib/abrufe.ts` zählt sie, Next meldet es nicht). Bis dahin lebt die alte Seite. Dauert es länger als drei
    Sekunden, geht es ohne Übergang weiter.
23. **Jeder Verweis antwortet sofort:** Der angetippte Verweis und seine Karte tragen `data-geht-hin`, bis die neue Seite steht. Die Variante `hover`
    gilt auch dafür (globals.css): Was unter dem Zeiger geschieht, geschieht am Telefon beim Tippen. Ab 250 ms wächst unter dem Kopf ein goldener
    Faden (`ladefaden`).
24. **Kein Geist, kein Durchscheinen:** Ein fester Übergangsname gilt nur, wenn die andere Seite denselben trägt (`nurPaare`), sonst bleibt das Teil in
    seiner Seite. Steht ein Bild auf dem hellen Feld der Detailseite (Eintrittskarte), fliegt es darüber (`morphStil(…, 'auf-karte')`).
    Die Tore der vier Gruppen (`data-tore`, Klasse `gruppentor`) ziehen über der neuen Seite aus dem Hof in ihre Reihe und zurück. Was auf
    einer Wand steht, fährt in ihrem Tempo (`an-der-wand`).
25. **Blättern deckt zu:** Verweise in `[data-blatt]` (Sure, Cüz, Hadith-Buch) schieben die nächste Seite deckend von rechts herein, die vorige von links.
    Nie liegen zwei Korantexte durchscheinend übereinander.
26. **Der Kopf kommt mit:** Wer gerollt hat, sieht keinen Kopf; dann gleitet der neue samt der Zeile mit Weg und
    Gebetszeit von oben herein (`data-kopf`). Er liegt über allem, was fliegt.
27. **Türen gehen gleich auf:** 800 ms statt 1,2 s, ohne Halt am Anfang; der Ausschnitt sitzt von Beginn an auf der Schwelle.
28. **Öffnungen sind Löcher im Pfad** (`fill-rule: evenodd`), keine Ausschnitte: Eine bewegte Ebene mit `clip-path` oder Maske wird bei jedem
    Bild neu gemalt. Der Gang durchs Tor zeichnet damit bei 1440 px rund 12 statt 40 ms je Bild (Softwarezeichner).
29. **Himmel stehen still:** Tageszeiten blenden als wenige Flächen per `opacity` ineinander, statt mit der Bahn zu wandern. Verläufe über das
    ganze Fenster kosten ab etwa 1800 px spürbar Bilder, einfarbige Flächen nicht.
30. **Dauer ausschreiben:** Zwei rollgebundene Animationen mit `var()` in `animation-range` bekommen von Lightning CSS die Dauer 0 s und
    springen dann. Deshalb steht dort immer `1s linear both`.
31. **Die Gruppe ohne Bewegung vererbt keinen Halt:** Steht an `::view-transition-group(x)` `animation: none`, brauchen `old` und `new`
    `animation-fill-mode: both`. Sonst steht das Ausgeblendete bis zum Ende des Übergangs noch einmal da.
32. **Kein `:has()` nach nebenan, kein namenloser Nachbar:** Next hängt beim Laden Skripte an `<body>`. `footer:has(~ .leiste)` und
    `.x > * + *` lassen den Browser dann jedes Mal die ganze Seite neu berechnen (Startseite, mittleres Telefon: 979 → rund 350 ms
    Rechenzeit; „Webseite für Moscheen“: 1.064 → 140 ms). Stattdessen ein Datenattribut vom Server oder `:not(:first-child)`; ebenso
    hängt `::details-content` nie an einem `:has()` weiter oben. Wächter: `tests/unit/gestaltung-tempo.test.ts`.
33. **Sprungmarken im Verlauf:** `<a href="#…">` legt einen Eintrag an, den Next nicht kennt; nach „andere Seite → Zurück“ blieb die
    alte Seite stehen. `merkeSprungmarken` (`src/lib/gestaltung/sprungmarken.ts`) läuft in beiden Rahmen.
34. **Jede Seite lädt nur ihr eigenes Aussehen:** Bis Welle 20 hing das CSS aller Seiten in `globals.css`, 134 kB (gzip), bevor
    überhaupt etwas erschien. Jetzt trägt `globals.css` Tokens, Tailwind und den Rahmen (`grund`, `tor`, `haus`, `bedienung`,
    `kopfzeile`, `gabe`, `dinge`, `suche`, `sprachwechsel`, `nacht`: rund 70 kB); alles Übrige hängt mit
    `import '@/app/gestaltung/<name>.css'` an den Bausteinen, die seine Klassen benutzen. Wer eine Klasse benutzt, lädt ihre Datei
    selbst, auch wenn der Nachbar sie schon mitbringt. Was mehrere Dateien teilen (Bewegungen, `@property`, `--achtstern`), steht in
    `grund.css`. Wächter: `tests/unit/gestaltung-laden.test.ts`.
35. **Der Seitenwechsel kommt nach der Seite:** Der Übergang selbst (`website/seitenwechsel.ts`) lädt erst, wenn die Seite steht und der Browser
    Ruhe hat, spätestens mit dem ersten Druck auf den Schirm. Auf jeder Seite bleibt nur, was sofort gebraucht wird: Klicks annehmen, Abrufe
    zählen, Sprungmarken (`SeitenUebergang.tsx`, `lib/gestaltung/wege.ts`). Ohne Netz geht der Klick den gewöhnlichen Weg.
36. **Kleine Bausteine auf jeder Seite merken sich nichts:** Der React-Compiler schreibt für jeden Wert einen Merkzettel mit; bei
    Bausteinen, die viel zeichnen und selten wechseln, ist das die Hälfte ihres Gewichts. Kopf, Zeitleiste, Daumenleiste, Suchfeld
    und die Gebetszeiten tragen deshalb `'use no memo'` gleich unter `'use client'` (zusammen rund 12 kB gzip weniger, gemessen am
    einzelnen Baustein). Voraussetzung: Alle Effekte hängen an Zuständen oder an ausdrücklich gemerkten Funktionen (`useCallback`),
    nie an einem Wert, den nur der Compiler festhält. Große Listen und Werkstätten behalten den Merkzettel.
37. **Ein Takt für jeden Wechsel** (`lib/gestaltung/takt.ts`, Welle 25): Ordnet sich etwas auf der Seite um, gilt der neue Stand sofort, und nach
    höchstens 350 ms steht alles. Bewegt werden nur `translate`, `opacity` und `clip-path`. Wer mittendrin noch einmal tippt, startet
    dort, wo gerade alles zu sehen ist. `document.startViewTransition` bleibt dem Seitenwechsel: In der Seite sperrte es für den Moment
    jeden Tipp. Öffentliche Bausteine holen den Teil über `lib/gestaltung/spaeter.ts`, er lädt erst nach der Seite.
38. **Der Rest rückt nach:** Wechselt ein Reiter sein Feld (`merkeFeld`), rückt alles darunter in einem Zug an seinen neuen Platz, statt mit
    der neuen Höhe zu springen. Reiter und Filter behalten dabei ihre Breite: Der Platz für das fette Wort (`ReiterWort`) und für das
    Häkchen (`Filterhaken`) ist von Anfang an da. Listen der Verwaltung kommen vom Server: `TabellenRahmen folge` lässt bleibende Zeilen
    rücken und neue einblenden; der Strich läuft schon beim Tipp zum neuen Reiter. Wegfallende Zeilen gehen dort ohne Abbild, denn sie
    können Vertrauliches tragen.
39. **Das angetippte Wort wird zur Überschrift** (`website/titelwort.ts`): Steht auf dem Link dasselbe Wort wie im Titel der neuen Seite, fliegt es
    aus Telefonmenü, Suche oder Wegweiser an seinen Platz. Links tragen dafür `data-titelwort`. Heißt die Seite anders, wechselt sie wie immer.
    Das offene Klappfeld am Rechner rollt stattdessen hinter den Kopf hoch (`klappe`). Führt ein Link im Inhalt zurück zur Seite, von der man
    kam, geht es im Verlauf zurück: Die Liste steht wieder auf derselben Höhe.
40. **Der Kopf reißt nie ab** (`data-kopf` an `<html>`): Wer gerollt hat, behält die alte Seite bis zum oberen Rand, und der Kopf schiebt sich deckend
    darüber (`kommt`). Führt der Weg mitten in eine Seite, kommt die Fliesenkante hinter dem stehenden Kopf hervor, und erst dann geht er nach oben
    hinaus (`geht`). Rückt das Ziel noch nach (Sprung zum Vers), geht das Fenster mit: `--seite-oben` wird während des Wechsels nachgemessen.
41. **Das fertige Blatt wandert weiter** (`lib/gestaltung/blatt.ts`, mehrstufige Formulare): Mit „Weiter“ klappt das ausgefüllte Blatt zusammen und
    rutscht in das, was neben dem Formular mitwächst (Schultasche, Webstuhl, Fliesenwand), sonst auf die Marke seines Schritts; „Zurück“ holt es wieder
    heraus. Das Blatt ist gezeichnet: Striche an den Stellen der Felder, nie eine Angabe. Der neue Schritt steht vor dem nächsten Bild und ist sofort zu
    bedienen; bei Fehlern bewegt sich nichts. Der Teil lädt mit dem ersten berührten Feld.
42. **Der Kopf kommt beim Hochrollen wieder** (`kopf/Kopfband.tsx`, `data-kopfband` an `<html>`, Welle 34): von überall, am Telefon mit dem Finger,
    am Rechner mit Rad oder Tasten. Beim Hinunterrollen macht er Platz. Er haftet dafür erst, wenn er aus dem Bild ist; sein Platz oben auf der Seite
    bleibt frei, nichts rutscht. Die Richtung sagt die Hand, nicht der Rollstand: Rollt die Seite nach einem Klick von selbst, geht der Kopf weg,
    ebenso wenn der Fokus der Tastatur in den Inhalt geht. Gelesen wird der Rollstand höchstens alle 90 ms, nach dem Bild. Was sonst oben haftet,
    nimmt `haftet-*` statt `sticky top-*` (in CSS-Dateien eine Regel `html[data-kopfband='da'] &`) und rückt darunter. Szenen, die das ganze Fenster
    füllen, bleiben stehen. In der Selbstvorstellung (Rahmen) bleibt der Kopf im Fluss.

## Fortschreibung 23.12.2026: Bilder, die etwas sagen (Welle 16)

1. **Termine tragen ihre Zeichnung** (`veranstaltungen/bildwahl.ts`, `TerminBild.tsx`): Stichwort im Titel, sonst Rubrik, bei Trauer die
   ruhige Fliese. Die Wand dahinter hat die Farbe der Gruppe. Beim Öffnen wandert das Bild in die Nische der Eintrittskarte und
   steht dort auf der Linie wie auf einem Brett.
2. **Dasselbe Bild beim Teilen:** Die Vorschaubilder von Terminen und Neuigkeiten (`lib/seo/og-bild.tsx`) zeichnen die Nische nach.
   Die Farbklassen der Zeichnungen werden dafür in Werte aus `OG_FARBEN` übersetzt (Spiegel der Tokens, geprüft).
3. **„Unsere Werte“ sind ein Säulengang** (`ueber-uns/Werte.tsx`, `werte.css`): Die Seite nennt sie Grundpfeiler, also trägt jeder Wert
   eine Säule mit Rautenkapitell. Beim Rollen wachsen die Säulen aus ihren Steinen, dann setzt sich die Mauer mit den rot-hellen
   Bögen darauf. Hinter den Bögen steht der Himmel der laufenden Gebetszeit. Texte und Sockel bewegen sich nie.

### Kopfbogen (Welle 15)

- Seitenköpfe mit einer Tür in „Weiter mit“ tragen denselben Gegenstand in einem eigenen Bogen (`weiter/Kopfbogen.tsx`). Umriss, Mauer
  und Licht je Seite stehen in `weiter/koepfe.ts`. Der Weg durch die Tür zielt auf diesen Bogen (`data-tor="[data-kopfbogen]"`).
- Läuft der Kopf in Papier aus, steht der Bogen auf einem Sims (`aufSims`), sonst hinter der Fliesenkante.
- Die Wand in „Weiter mit“ steht still, nur die Tür bewegt sich.
- Weg und Gebetszeiten stehen bei jeder Breite in einer Zeile unter dem Kopf.

### Jahresrad (Welle 16, `/vorstand`)

- Ab 64rem steht neben der Liste der Vorsitzenden ein Rad aus ihren Amtszeiten und geht beim Lesen mit: Das Feld in der Fenstermitte
  leuchtet golden, die Mitte nennt die Jahre, ein Stern wandert durch sie. Jede Zeile trägt eine `view-timeline` auf der Fenstermitte, das Rad liest
  sie über `timeline-scope`. Die Drehungen liegen je Amtszeit ineinander, damit kein Skript und keine erzeugten Keyframes nötig sind.
- Unter 64rem bleiben die Medaillons. Ohne Rollzeitachsen und bei reduzierter Bewegung steht das Rad auf der laufenden Amtszeit.

### Bauinschrift im Ziegelverband (Welle 16, `/projekte`)

- Das Jahr der Fertigstellung steht als Mauer quer über die Seite: rohe Ziegel als Läufer, die Ziffern aus glasierten Köpfen (Bannâ'î, Iran und
  Zentralasien). Jede Lage ist eine eigene Ebene und setzt sich beim Rollen von unten auf. Die Ziegel sind Verläufe, nur die Schrift ist
  Markup (`projekte/Ziegelwand.tsx`, `ziegel.css`); das Raster kommt aus der Lichtschrift. Nachts ist die Mauer dunkel, die Schrift golden.
- Nur mit eingetragenem Jahr. Das Jahr steht zusätzlich als Text.

### Nischenwand (Welle 16, `/islamisches-wissen/<thema>`)

- Der Kopf einer Themenseite ist eine Wand: in der Mitte die erleuchtete Nische des Themas, daneben gedämpft die Nachbarn als Wege zum
  vorigen und nächsten Thema (`wissen/Nischenwand.tsx`). Beim Wechsel wandert die ganze Wand samt Muster in dieselbe Richtung.
  Von der Übersicht her (`data-wand='fest'`) gehört die Wand zur neuen Seite und kommt mit ihr hinter der Fliesenkante; nur die
  gewählte Nische fliegt darüber an ihren Platz.
- Der erste Artikel ist ein aufgeschlagenes Buch. Ohne gepflegten Text steht auf der linierten Seite nur der Satz dazu: keine Lesezeit
  und kein Knopf, der ins Leere führt. Das gilt auch für die Zeilen der Übersicht.
- Auf `/igmg` liegen die weiterführenden Verweise in den Laden eines Karteischranks (`igmg/Mehr.tsx`, natives `details`).
- Beiträge haben einen eigenen Satzspiegel (`beitragstext`): erster Satz groß in der Feder, Zwischenüberschrift mit kurzer Linie, Zitate nach
  links herausgezogen, ein Stern als Schluss.

### Koran ohne Übersetzung (Welle 16, `/quran/[sure]`)

- „Nur Arabisch“ zeigt den Text als fortlaufenden, mittigen Satzspiegel (`quran-satz.css`): goldene Achtsterne tragen die Versnummer, alle
  zehn Verse sitzt ein Stern am Heftfaden, Cüz und Secde stehen am Rand. Text, Reihenfolge und Tajwid-Farben kommen unverändert aus dem Import.
- Lange Suren stehen in Lagen zu zehn Versen, sonst rechnet der Browser den Umbruch sekundenlang.

### Zeitreise und Kalender (Welle 16)

- `/ueber-uns`: Himmel als rundes Morgenrot statt senkrechter Streifen; Pflaster, Hecke und Stauden sind eigene Ebenen mit eigener
  Geschwindigkeit. Ab 1792 px wachsen Häuser und Titel mit.
- `/kalender`: Eine Linie über zwölf Monate trägt die besonderen Tage und das Ramadan-Band (`Monatsleiste.tsx`); eine goldene Stufe zeigt im
  Monatsblatt, wo ein neuer Hidschri-Monat beginnt. Alles aus den vorhandenen Daten.

### Verwaltung: Weiche und Surenwand (Welle 16)

- Lange Einstellungsseiten beginnen mit der Frage, die sie beantworten. `/verwaltung/gebetszeiten` fragt „Woher kommen die Zeiten?“: drei
  Nischen, darunter nur der Weg der gewählten Quelle. Die anderen Wege bleiben eingehängt, damit halbe Eingaben nicht verloren gehen. Was auf eine
  Entscheidung wartet (Freigabe, Konflikte), steht davor, gleich welche Quelle offen ist.
- `/verwaltung/koran/woerter`: 114 Fliesen statt 114 Zeilen. Die Glasur steigt mit dem geprüften Anteil, ein goldener Stern zählt, was wartet.

### Verwaltung: Schreiben mit Stand und Vorschau (Welle 15)

- Die Speicherleiste sagt links, wie es steht: Achtstern in Gold „Noch nicht gespeichert“, in Grün „Gespeichert, 13:35“. Nach dem Speichern bleibt
  die Seite stehen, wo sie war; nur bei Fehlern geht der Fokus zur Zusammenfassung.
- „Entwurf | Auf der Website“ steht als Umschalter in der Leiste statt als Auswahlfeld im Formular. Die Vorschau zeigt beim Tippen, was die
  Gemeinde sieht: am Rechner neben dem Formular, am Telefon als Blatt.
  Nachrichten, Termine, Ankündigungen und Kurse arbeiten so; die Kursvorschau ist das Kursbuch der Website im Kleinen.
- Auswahlen, die ein Bild haben, bekommen es: Die Wochentage sind sieben Bögen, im gewählten geht das Licht an.
- Seiteninhalte liegen als geschlossene Zeilen da, eine ist offen. Reihenfolgen lassen sich ziehen, Pfeile und Ansage bleiben. Das
  gilt auch für die Stufen im Lehrplan.
- Das Protokoll bündelt nach Tag, Person und Vorgang; Gold mit Auge steht nur für angesehene Personendaten.
- Volle Breite haben nur Arbeitsflächen (Schülertabelle, Planer; Liste `BREIT` in `shell/ModulUebergang.tsx`).

### Dinge mit eigenem Handwerk (Welle 17)

- **Je Seite trägt höchstens ein Bogen Inhalt.** Ist der Inhalt selbst das Bild (Kalender, Hatim), entfällt der Bogen im Seitenkopf.
- **Organisationen bauen ihr Werkstück** (`organisation/handwerk/Werkstueck.tsx`, `werkstueck.css`): Holztür, Kilim, Papierschnitt und Ebru
  entstehen neben „Über die …“, Mission, Vision und Aktivitäten (seit Welle 20 vom ersten Satz an, am Telefon neben den Aktivitäten), jede Station
  bringt den nächsten Teil. Ohne Bewegung steht das fertige Stück da.
- **Besondere Nächte sind Lampen aus gelochtem Messing** (`kalender/Kandil.tsx`, Formen in `kandilform.ts`), die nächste brennt hell. Die große
  Lampe auf `/kalender` zählt die Tage: Im Kranz aus 30 Löchern brennen 30 minus Resttage. Der Satz mit der Zahl bleibt Text.
- **Hatim ist ein Kasten mit 30 Betten** (`hatim/HatimWand.tsx`, `Perle.tsx`): gelesen ein Perlmuttstern, übernommen ein gestrichelter
  Umriss, frei ein leeres Bett. Die Legende nennt alle drei, die Beschriftung für Vorleseprogramme ist unverändert.
- **Lesebändchen in der Koran-Kachel** (`start/Leseband.tsx`, nur aus dem Speicher des eigenen Geräts). Die Brunnenwand des Dachverbands
  ist mit Welle 21 entfallen: Die Startseite endet mit der offenen Tür (`start/OffeneTuer.tsx`).
- **Islam-Seiten enden mit einem Buch im osmanischen Einband** statt mit der Tür (`weiter/Einband.tsx`, `klappe.css`): Die Klappe (Mikleb) schlägt beim
  Heranrollen auf, im Medaillon liegt der Gegenstand der Zielseite. Ohne `data-tor`, der Wechsel ist die Fliesenkante. Alle übrigen Bereiche
  behalten die Tür.
- **`/quran` am Telefon** beginnt mit „Weiterlesen“ gleich unter dem Titel, auch ohne gespeicherte Stelle (dann Sure 1, Vers 1).

### Schreiben, Medien, Leerstände (Welle 18)

- **Vorschau heißt: das echte Bauteil.** Ankündigungen, Newsletter und freie Seiten zeigen beim Tippen die Ausgabe der Website oder der E-Mail
  (`formularstand/*Vorschau.tsx`, `seiten/SeitenVorschau.tsx`, `server/actions/seiten-vorschau.tsx`), keine Nachbildung. Bei mehreren Sprachen folgt die
  Vorschau dem Feld, in dem gerade geschrieben wird (`formularstand/Blicksprache.tsx`).
- **Was hinausgeht, wartet auf das Speichern** (`formularstand/StandKontext.tsx`): „Jetzt versenden“ ist gesperrt, solange nebenan etwas offen ist oder
  niemand die Ausgabe bekäme, und sagt, warum.
- **Lange Formulare haben Kapitel** (`seiteninhalte/Kapitelweiser.tsx`): Ein Verzeichnis zeigt, wo man ist, was noch nicht gespeichert ist und wo etwas
  fehlt. Ein Fehler in einem geschlossenen Kapitel öffnet es, der Fokus geht in das erste betroffene Feld.
- **Wer nur lesen darf, bekommt ein Dokument** statt gesperrter Felder.
- **Medien stehen im eigenen Seitenverhältnis** (`mediathek.css`), nichts wird abgeschnitten; fehlt die Bildbeschreibung, steht das unter dem Bild.
- **Rezitationen zeigen ihren Weg:** Vereinbarung, Aufnahmen, Abgleich, Freigabe, und immer den nächsten Schritt.
- **Leerstände der Lern-App** zeigen, was hier einmal steht, und genau einen goldenen Weg weiter. „Wiederholen“ räumt den Rahmen nur weg, solange eine
  Runde läuft, und nennt sonst den nächsten Tag aus den gespeicherten Karten.

### Die Website antwortet (Welle 19)

Grundsatz: Eine Bewegung beantwortet, was jemand gerade getan hat, und bleibt danach stehen. Herkunft der Muster: `_lauf/redesign/MUSTERKATALOG-3.md`.

- **Sprachwechsel am selben Ort** (`website/sprachwechsel.ts`, `sprachwechsel.css`, `data-uebergang="sprache"`): Bilder und Himmel bleiben, Überschriften
  rollen um, die Leseposition bleibt auf den Absatz genau. Der Code lädt erst beim Druck auf eine Sprache. Korantext wird nie überblendet.
- **Ordnen statt neu laden** (`quran/SurenSkyline.tsx`): Die 114 Pfeiler stehen nach Koran, Länge oder Offenbarung, ohne JavaScript. Die Folge der Offenbarung
  kommt aus den Tanzil-Daten; der Satz darunter nennt die Quelle.
- **Der Tag lässt sich drehen** (`gebetszeiten/Tageslauf.tsx`): Ein Regler mit echtem `input type="range"`; Himmel und Bahnen folgen den sechs Zeiten des Tages.
  Die Seite sagt „Vorschau“, die Gebetszeiten selbst ändern sich nie. „Jetzt“ führt zurück.
- **Der Stern von heute wird zur Jahreswand** (`jahr/Tagesstern.tsx`, `jahresblick.css`): nur `view-timeline`, ohne Bewegung steht die Wand gleich da.
- **Wer den Raum besucht, macht ihn farbig** (`moschee/Glasurstand.tsx`): Umriss, dann Farbe je Station. Der Stand liegt nur auf dem Gerät. Ohne JavaScript und
  überall sonst (Startseite, Kontakt, Film) ist der Raum farbig.
- **Buchstaben verbinden sich** (`elifbe/Verbinden.tsx`): Formen nur aus `lib/elifbe/alphabet.ts`; das Bild ist eine Übung für Formen, kein Wort.
- **Klassenwand** (`werkstatt/Klassenwand.tsx`): ein Bild auf 12, 24 oder 48 Blättern mit Schnittmarken und Kleberand, gerechnet in `lib/ornament/ausmalbuch.ts`.
- **Programm als Zeltwand** (`zelt.css`): ab drei Punkten, sonst die Liste. „läuft gerade“ kommt aus der Uhr des Geräts in Wetzlarer Zeit.
- **Termin aus einem Satz** (`lib/termine/lesen.ts`, `verwaltung/veranstaltungen/Zeitzeile.tsx`): Regeln im Browser, kein Netz, kein Sprachmodell. Was mehrdeutig ist,
  wird gefragt, nie geraten. „Übernehmen“ füllt nur das Formular. Eine eingefügte Nachricht wird zum Entwurf; Telefon, E-Mail und IBAN fallen weg.
- **Gitter vor Schützenswertem** (`verwaltung/lernen/Kafes.tsx`): Gesundheitsangabe und volle IBAN stehen erst nach dem Öffnen im Dokument, jedes Öffnen steht im
  Protokoll, nach 30 Sekunden geht es zu. „Gitter zu“ in der Schülertabelle gilt für das Gerät und kommt vom Server immer geschlossen.
- **Stimmt alles?** (`formulare/Angabenblatt.tsx`): Vor dem Absenden liegt die Voranmeldung als ausgefülltes Blatt da. „Ändern“ führt in genau diesen Schritt und
  gleich wieder zurück, die geänderte Gruppe trägt eine goldene Marke. Gesundheit ist zugeklappt, die IBAN gekürzt, gedruckt wird nur das Blatt.
- **Der Tag rückt vor** (`mein-bereich/TagesZeile.tsx`, `tagesfolge.ts`): „Was ansteht“ sagt, was beginnt und was läuft; Vorbeies rückt nach unten, der Rest steht nach
  Datum. Zeiten und Erlaubtes liefert der Server, die Uhr im Browser wählt nur aus. „… fehlt heute“ und „Anwesenheit öffnen“ stehen genau dann da, wenn man sie braucht.
- **Stell es hin** (`website/lernen/`, `hinstellen.css`): Drei Dinge kommen so ins Regal, wie der Satz es sagt, auf Deutsch oder Türkisch. Stimmt es, geht die Lampe an. Ein
  Buch liegt absichtlich nicht dabei: Das vorhandene liegt auf einem Rahle und wäre als Koran zu lesen.
- **Ladeglas** (Lern-App): Der Stand steigt mit den Bytes, die Streifen laufen nur, solange Daten ankommen. Stockt es, stehen sie still und ein Satz sagt es.

### Vier Menschen gehen ihre Wege (Welle 20)

Eine Jury ging als Familie, als Gast, als Lehrkraft und als Vorstand durch die Website. Gebaut wurde, was auf diesen Wegen fehlte.

- **Die Nische ist die Tür.** Auf `/islamisches-wissen` führt jede Nische direkt in ihr Thema, der Filter entfällt. Ein Thema ohne Text öffnet ein Buch
  mit Register und Wegen zu vorhandenen Seiten, nie eine leere Seite.
- **Das Tor der Startseite erwacht einmal je Besuch** (`torerwacht.css`): Stern, Fugen, Flügel, Licht. Danach steht es. Ohne Bewegung und beim
  zweiten Aufruf ist es gleich offen.
- **Wie alt ist Ihr Kind?** (`korankurse/`): Der Regler öffnet die passende Klassentür; die Voranmeldung beginnt mit dem Kind. Für Geschwister bleiben
  Adresse und Eltern stehen, Einwilligung und SEPA-Mandat gibt es je Kind neu.
- **Ein Freitag sieht aus wie ein Freitag** (`gebetszeiten/`): Das Blatt nennt das Freitagsgebet und die Predigt, eine Uhrzeit nur aus gepflegten Angaben.
- **Die Moschee in der Tasche:** Offline öffnen sich Gebetszeiten, Tesbih und Kalender; die Offline-Seite zeigt die nächsten Zeiten als Nische.
- **Stufe „große Schrift“:** Die Variante `gross:` (Fenster unter 19 rem) ordnet Leiste, Köpfe und Tafeln neu, statt sie abzuschneiden. Seit dem
  24.12. gilt sie auch in „Mein Bereich“ und auf der Übersicht der Verwaltung: Die Bereichsleiste steht dort im Textfluss und bricht um,
  Bühnen und Blätter ordnen sich untereinander (geprüft bei 390 px und 200 %).
- **„Ihr Platz“ wird gewebt** (`formulare/Platzteppich.tsx`, `platz.css`, Knoten in `lib/ornament/weben.ts`): Neben dem Mitgliedsantrag steht ein
  Webstuhl. Jede Angabe webt ein Stück weiter, mit dem Absenden ist der Teppich fertig und die Ampel brennt.
- **Mauerkopf auf `/projekte`, Poststelle auf `/newsletter`, Meldezettel auf `/meldung`:** Formulare und Köpfe tragen den Gegenstand, um den es geht.
- **Kurze Nachrichten hängen als Aushang,** lange liegen als Artikel. Die Länge entscheidet, nicht die Redaktion.
- **Leseband im Bücherregal** (`hadith/regal.css`): Es hängt aus dem Buch, in dem man zuletzt gelesen hat, nur aus dem Speicher des Geräts.
- **Termin am Telefon:** Eintrittskarte und Kalenderknopf stehen im Daumenbereich.
- **Modellwerkstatt auf `/webseite-fuer-moscheen`** (`moschee-anfrage/Modellwerkstatt.tsx`, `modell.css`, `lib/ornament/entwurf.ts`): Name eintippen,
  Farbton ziehen, Himmel wählen, und daneben steht die Startseite der eigenen Moschee. Tor und Himmel sind die echten Bauteile; der Farbton dreht
  nur ihre Variablen im Farbkreis (OKLCH), Helligkeit und damit Kontrast bleiben. Das Muster entsteht aus dem Namen. Der Entwurf lässt sich
  verschicken: Er steht hinter `#` in der Adresse, der Name geht nie an den Server. „Diesen Entwurf anfragen“ trägt ihn in die Anfrage ein.

Verwaltung und Mein Bereich:

- **Schuljahresband im Planer:** alle Termine als Sterne auf einem Faden, bis heute golden. Ein Stern führt zu seiner Woche.
- **Lernende als Karteikasten** (`verwaltung/lernen/LernendeKartei.tsx`): Reiter in Gruppenfarbe, Suche beim Tippen, nur Ausnahmen stehen auf der Karte. Seit Welle 21 ein Namensregister:
  je Kind eine Zeile, am großen Rechner dreispaltig.
- **„Ganzer Schirm“** in der Schülertabelle (`data-uebergang="buch"`): Leiste und Kopf weichen, das Klassenbuch schlägt auf. Das Gitter wird sichtbar
  Reihe um Reihe gezogen.
- **Nachricht wird Termin** (`veranstaltungen/Pruefkarte.tsx`): Nach „Übernehmen“ steht der fertige Termin groß auf der Tafel, „Stimmt alles so?“.
  „Alles stimmt“ löst alle Marken auf einmal; ein Titel, der noch auf Türkisch steht, bleibt offen.
- **Gemeinde im Blick auf der Startwand** des Vorstands; **Aufgaben als Regal** für Lehrkräfte; **Samstagsbrett** und Umschlag aus dem Elternkanal für
  Eltern; mehrere Kinder lassen sich in einem Zug abmelden.

### Weglassen (Welle 21)

Vier frische Blicke auf den fertigen Bau haben gezeigt: Neue Schauseiten braucht die Website nicht mehr. Dieselbe Auskunft stand zu oft da, das
Größte stand dort, wo der Inhalt fehlte, und innen begann die Arbeit unter dem ersten Bildschirm. Seitdem gilt:

1. **Erst die Auskunft, dann das Bild.** Preis, Uhrzeit, Adresse, Gruppe und Kontakt stehen vor der Szene.
2. **Jede Sache steht einmal.** Eine Seite sagt nichts zweimal, auch nicht in anderer Verkleidung. Regelmäßige Treffen heißen „Jede Woche“ mit
   Wochentag, nicht mit einem Kalenderdatum, das nächste Woche falsch ist.
3. **Nichts versprechen, was fehlt.** Fehlt ein Inhalt, wird der Platz klein, nicht groß. Leere Felder stehen gesammelt in einer Zeile.
4. **Ein Hauptknopf:** `bg-gruen-950 text-weiss hover:bg-gruen-800 druck` auf Hell und Gold, Gold auf Dunkel; 48 px mit 18 px Schrift oder 56 px
   mit 20 px. Speichern in der Verwaltung läuft über `Speichergriff`: Umriss ohne Änderung, gefüllt mit Änderung, danach zwei Sekunden ein Häkchen.
5. **Ein Textlink** (`text-gruen-800 decoration-minze`) und **drei Pfeile:** rechts = im Haus, runter = auf dieser Seite, `ExternalLink` = verlässt
   das Haus. `ArrowUpRight` gibt es nicht mehr.
6. **Ein Seitenende:** entweder die Tür („Weiter mit“) oder das Bord, nie beide.
7. **Verwaltung:** Die Liste beginnt im ersten Bildschirm. Eingänge zeigen zuerst Offenes; „Erledigt“ lässt sich an derselben Stelle rückgängig
   machen, samt der alten Löschfrist (versiegelte Marke, dieselben Rechte, derselbe Eintrag im Protokoll).
8. **Mein Bereich** steht nach Zeit: oben der nächste Termin mit den Kindern, Vergangenes von heute als eine Zeile „Heute gewesen“. Die Nischen
   unten zeigen nur, was weder in der Leiste noch in der Seitenleiste steht.
9. **Lern-App:** Die Kursseite beginnt mit einem goldenen Startbalken, der direkt in die nächste Lektion führt; der Teppich hat halbe Höhe.
   Grammatik-Tipps zeigen in der Übung und auf ihrer Seite dieselbe Tafel (`lernapp/Beispieltafel.tsx`), die Bedeutung stammt aus dem Wortschatz des Kurses.

### Zuerst die Auskunft (Welle 22)

Die sechste Jury hat keine neue Schauseite verlangt, sondern Ordnung in den vorhandenen: umstellen, zusammenlegen, dazu eine große Geste.

- **Licht aus dem Keller** (`/ueber-uns`, `reise.css`): Ein goldenes Sternlicht läuft beim Rollen den Weg der Gemeinde entlang und zündet Haus für Haus
  an, vom Keller bis zum Tor. Dort gehen die Flügel auf, das Licht hängt als Lampe im Bogen. Nur `translate`, `scale` und `opacity` auf der
  vorhandenen Zeitachse; mit reduzierter Bewegung steht alles erleuchtet da.
- **Ramadan am Telefon** (`start/FastenZeile.tsx`): Unter der Gebetsleiste stehen Fastentag, Iftar oder Imsak und ein Stern je Tag des Monats. Die
  Zeile sagt nie dasselbe wie die Leiste darüber.
- **Wochenteppich am Telefon:** Er bleibt ein Bild, sieben Nischen mit der Beginnzeit im Feld, statt zur Liste zu zerfallen. Der Seitenkopf von
  `/veranstaltungen` nennt den nächsten Termin mit Uhrzeit und Weg dorthin.
- **Kurze Titel stehen groß** (`h1[data-gross]`, `gabe.css`): Ab 1240 px füllt ein kurzer Seitentitel den Platz neben dem Bogen, immer in einer
  Zeile. `Seitenkopf.tsx` schätzt die Breite aus gemessenen Zeichenbreiten, nicht aus der Zahl der Zeichen.
- **Der Weg am Telefon:** Auf Seiten der ersten Ebene steht „Startseite“ mit dem Haus, kein abgeschnittener Seitenname.
- **Rot trägt keine Predigttafel mehr,** sie ist Salbei. Rot bleibt Teppich, Tür und Wegweiser.
- **„Es hängt.“** (`verwaltung/neuigkeiten/EsHaengt.tsx`): Nach dem Anlegen einer sichtbaren Neuigkeit fällt ihr Blatt an den Nagel. Beim Entwurf
  bleibt es beim leisen Hinweis.
- **Kleine Formulare der Verwaltung** antworten mit `Formulargriff` wie die großen Editoren.

### Kleine Dienste (Welle 24)

- **Aufs Pult legen** (`quran/Pult.tsx`): Das Gerät hält den Bildschirm wach, Kopf und Leiste gehen, die Schrift wird eine Stufe größer. Ein eigener
  Eintrag im Verlauf, damit „Zurück“ zuklappt. Nach dreißig ruhigen Minuten gibt es die Sperre selbst frei.
- **Verslineal** (`quran/Verslineal.tsx`): Der Regler ist ein natives `input type=range` von rechts nach links; gesprungen wird erst beim Loslassen.
- **Zwei Griffe auf einem Bild** (`jahr/Freitagspause.tsx`): zwei übereinanderliegende Regler, zu greifen ist jeweils nur der Knopf (`pointer-events`), sonst
  rollt die Seite wie immer. Senkrechte Regler brauchen `width`/`height`, die logischen Maße drehen sich mit der Schreibrichtung.
- **Form vor Farbe:** Ein Freitag in der Pause ist ein Stern, einer daneben ein Ring. Wer keine Farben sieht, liest dasselbe Bild.
- **Ein Bild, zwei Inhalte:** Tauscht eine Fläche ihren Inhalt, bleibt die getippte Marke unter dem Finger; was dazukommt, steht darunter.
- **Was unsicher ist, heißt auch so:** Ohne gepflegte Freitagszeit spricht die Seite vom Beginn der Mittagszeit, nie vom Freitagsgebet.
- **Uhr** (`lib/zeit/abgleich.ts`, `/api/zeit`): Gemessen wird nur auf Wunsch, auf der Moschee-Anzeige alle fünf Minuten. Die Website sagt, wie falsch das Gerät
  geht, und rechnet nichts still um. Nur die Anzeige rechnet mit der berichtigten Zeit und zeigt es ab dreißig Sekunden an.
- **Leise Seite** (`/todesfall`): kein Schmuck, keine Bewegung, kein „Weiter mit“, kein Assistent. Auskunft und Telefonnummer zuerst.

### Das Übungsblatt bleibt (Welle 25)

- **Karalama** (`lib/elifbe/karalama.ts`, `elifbe/Blatt.tsx`, `karalama.css`): Beim Nachspuren schreibt eine schräge Feder, und jeder angenommene Zug bleibt
  in der eigenen Handschrift stehen. Der fertige Buchstabe fliegt klein in die laufende Zeile eines Papierbogens; nach etwa drei Runden sind sechs
  Zeilen voll, und erst dann bekommt der Bogen seinen Rand: Tiefgrün mit Goldflitter und drei goldenen Linien. Sichern (1240 × 1754) und Drucken
  (eine Seite A4) geht ohne Namen und Datum.
- **Der Kern ist reine Rechnung** ohne React und Alphabet, damit die Lern-App ihn später nutzen kann. Gespeichert werden nur geglättete Linien, ein
  volles Blatt braucht unter 20 kB. Was nicht genau so aussieht, wie die Seite es schreibt, ergibt ein leeres Blatt.
- **Unter dem Finger zählt jede Millisekunde:** Während des Schreibens setzt der Zeiger den Pfad direkt am Element, React erfährt erst den fertigen Zug.
- **Ein Ort für die Ansage:** Anweisung, „Fast!“ und „Geschafft!“ stehen an derselben Stelle über dem Feld. So springt am Telefon nichts, und Feld und
  Zeile bleiben zusammen im Blick.
- **Papier ist hier wärmer als die Seite** (`--karalama-papier`, ein Hauch Lampenlicht) und bleibt nachts hell. Das gilt nur für den Bogen selbst.

### Hände, die mithelfen, und Seiten, die zeigen, was da ist (Welle 25)

- **Dienstwand** (`components/ehrenamt/Geraete.tsx`, `dienstwand.css`): Ein Dienst ist eine Wand mit Haken. Je Platz hängt ein Gerät, erst als Umriss; sagt
  jemand zu, läuft die Farbe von unten hinein. So sieht man ohne Zählen, wie viele noch fehlen. Der Vorrat steht einmal als `<symbol>`, jeder Platz ist
  ein `<use>`. Namen stehen nie an der Wand.
  Zusagen sperren erst die Zeile und zählen dann, damit der letzte Platz nur einmal vergeben wird. Verschwindet ein Dienst, während jemand tippt, bleibt
  er stehen und sagt, was los ist.
- **Klassentafel** (`components/mein-bereich/Klassentafel.tsx`, `klassentafel.css`, Welle 31): „Meine Gruppe“ beginnt mit der grünen
  Schultafel. In der Mitte steht der nächste Unterricht, Zirkel und Lineal zeichnen einen achtzackigen Stern um den Tag; der Flügel mit den
  Terminen danach klappt ab 64rem auf. Fällt vorher eine Stunde aus, steht sie durchgestrichen darüber; die üblichen Zeiten stehen nur
  dabei, wenn der nächste Unterricht davon abweicht.
- **Sitzteppich** (`components/verwaltung/lernen/Sitzteppich.tsx`, `sitzteppich.css`): Eine Unterrichtsgruppe ist ein Teppich mit Nischen,
  je Kind ein Platz. Wer noch nicht dabei ist, wartet daneben, zuerst alle ohne Gruppe. Ein Tipp, und das Kind gleitet auf den nächsten
  freien Platz; der Fokus geht zum nächsten in der Reihe, so füllt sich eine Klasse mit einem Tipp je Kind. Am Platz: Karteikarte oder „Aus
  der Gruppe nehmen“, immer mit „Rückgängig“. Neu Gesetzte sitzen bis zum nächsten Besuch hinten. Ohne JavaScript setzt derselbe Knopf
  über das gewöhnliche Formular; herausnehmen geht dann auf der Karteikarte.
- **Der Lernweg weiß, wo du stehst** (`components/website/lernen/{Lernweg,Stationsbilder,Lernstand}.tsx`, `ranke.css`): Im Stern jeder Station liegt, was
  man dort lernt, gezeichnet aus dem, was die Zielseite zeigt: ein Be, dessen Punkt sich setzt, die Linien des Tajwid-Lesers, alle Suren als
  Pfeiler, ein geschlossenes Buch, die Lesepulte. Wer auf diesem Gerät geübt hat, sieht 29 Perlen um den ersten Stern, je Buchstabe eine
  goldene, und „Weiterlesen“ an der eigenen Stelle. Kein Vergleich, keine Punkte; der Stand bleibt auf dem Gerät. Die drei Wege „Ich
  möchte …“ sind am Rechner drei Tasten in einer Reihe.
- **Das fertige Handwerk gibt den Termin frei** (`organisation/handwerk/Werkbuehne.tsx`, `werkbuehne.css`): Auf den vier Organisationsseiten liegt
  das Werkstück, das man oben entstehen sah, groß und geschlossen vor „Kommende Veranstaltungen“ und öffnet sich beim Hineinrollen: Die Holztür
  schwingt auf, das Papier gleitet lagenweise zur Seite, der Kilim wickelt sich auf den Baum, der Ebru-Bogen hebt sich an einer Ecke ab. Nur CSS
  (`view-timeline`), Grundzustand offen; Tastaturfokus öffnet sofort, im Druck entfällt das Stück. Die Zeichen der Aktivitäten sind Teile des
  Werkstücks. Diese Seiten haben ein Ende: „Familie der vier“, ohne „Weiter mit“; ein leerer Neuigkeitenblock entfällt.
- **Hinter der Tür steht, was dort heute ist** (`weiter/Heute.tsx`): Vor „Veranstaltungen“ zeigt die Tür von „Weiter mit“ das Kalenderblatt des
  nächsten Termins, vor „Neuigkeiten“ die neueste Meldung an der Nadel, vor „Unser Jahr“ nennt die Zeile den nächsten besonderen Tag. Ziele ohne
  Tagesdaten behalten Gegenstand und Beschreibung; ein Trauerfall wirbt nie für die nächste Seite.
- **Zettelbrett** (`/verwaltung/tickets`, `tickets/Zettelbrett.tsx`): Tickets hängen als Zettel an drei Leisten (Offen, In Bearbeitung, Gelöst),
  Dringendes oben. Ein Knopf hängt den Zettel weiter, einer zurück, breit lässt er sich auch ziehen; er pendelt an der neuen Leiste aus. Der
  Server zieht nach und lehnt ab, was nicht erlaubt ist. Filter und Geschlossenes stehen in der Liste (`?ansicht=liste`).
- **Offene Tür** (`projekte/Meilensteine.tsx`): Ist alles gebaut, fällt das Licht aus dem fertigen Bogen auf den Boden, und darin steht der Weg in die Moschee.
  Der Bogen ist schon die Tür, eine zweite wird nicht gezeichnet.
- **Werkzeuge erst, wenn es etwas zu tun gibt** (`wissen/WissenInhalte.tsx`): Suche und Reiter erscheinen ab fünf Einträgen, davor liegen die Dinge einfach da.
- **Tabelle am Telefon** (`unterricht/FortschrittErfassen.tsx`): Der Name steht über seinen Stufen, alle Felder passen in eine Reihe. Was beim Tippen sofort
  gespeichert wird, bekommt „Rückgängig“.
- **Noch einmal** (`lib/veranstaltung/formularwerte.ts` → `alsVorlage`, `Zeitzeile.tsx`): Ein früherer Termin wird zur Vorlage. Der Kalender liegt beim
  letzten Mal aufgeschlagen und blättert zum neuen Tag; was Zahlen trägt, steht in „Stimmt alles so?“ auf offen, denn Zeiten, Preise und Jahre veralten.
- **Der nächste Brief** (`verwaltung/brief/NaechsterBrief.tsx`, `ladeNaechstenEingang`): Nach „Erledigt“ taucht der gelesene Brief in das Fach im
  Balken, und der Umschlag, der am längsten wartet, schaut heraus: zuerst dieselbe Art, beschriftet nur mit Art und Zeit, ohne etwas zu entschlüsseln.
  „Rückgängig“ bleibt daneben und behält den Fokus. Liegt nichts Neues mehr da, führt der Griff zu den Fächern.
- **Vom Teppich zur Eintrittskarte** (`veranstaltungen/{Eintrittskarte,Uhrzeit}.tsx`, `karte.css`): Das angetippte Feld fliegt deckend und wird zum
  Abriss der Karte, die Uhrzeit wächst in derselben Schrift mit; danach schiebt sich das Papier hinter der gelochten Kante hervor. Fläche und
  Schrift fliegen getrennt, damit nichts gestreckt wird und nie Text durch Text scheint.
- **Abflüge im selben Maßstab** (`hadsch-umra/Abfluege.tsx`, `abflug.css`): Eine Jahresachse steht über beiden Tafeln, jede Gruppe trägt darunter ihre
  Bahn: gestrichelt bis zum Abflug, dann die Reise. Die Aussage steht auch als Text („noch 125 Tage“, „23 Reisetage“).
- **Cüz übernehmen** (`hatim/{Kasten,MeinKasten}.tsx`, `lib/hatim/steinzeichen.ts`): Der goldene Knopf führt in denselben Kasten in „Mein Bereich“. Ein
  Tipp auf ein freies Bett übernimmt den Cüz; das eigene Bett trägt ein Steinzeichen wie die Zeichen der Steinmetze am Bau. Zwölf eigene Zeichen aus
  geraden Strichen, ohne Kreuz, Stern und Buchstabe. Andere sehen nur Zahlen.
- **Lichterfeld** (`unterricht/AnwesenheitErfassen.tsx`, `unterricht.css`): In der Anwesenheit leuchtet je Kind ein Stern. Ein Tipp löscht das Licht, und
  nur dieses Kind steht darunter mit seinen vier Möglichkeiten. Der Zustand steht immer auch als Zeichen oder Wort da.
- **Briefmarken auf der Kontaktseite** (`kontakt/{Marken,Markenrolle,Stempel}.tsx`, `marken.css`): Die Angebote der Gemeinde liegen als Rolle vor dem
  Brief statt als Kacheln dahinter. Ein Tipp reißt eine Marke ab, sie fliegt auf den Bogen und schreibt den Betreff; ein eigener Betreff bleibt. Nach
  dem Absenden fällt der Poststempel. Das Bild wählt ein Wort im deutschen Text, ohne Treffer trägt die Marke eine Fliese.
- **Alles im Lot** (`/verwaltung`, `uebersicht/ImLot.tsx`, `lot.css`, `ladeBetriebslage`): Die Übersicht schließt mit einer drehbaren Steinsäule, die
  sich beim Weiterblättern dreht, solange nichts klemmt; darunter steht, was geprüft wurde. Klemmt etwas (Gebetszeiten laufen aus, E-Mails gehen nicht
  hinaus, Eingänge liegen, Sicherung alt, kein Termin mehr), steht die Säule schief gleich unter der Bühne, jeder Satz mit seinem Weg. Nur für das Recht
  `einstellung.bearbeiten`; in der Vorführung zählen nur Gebetszeiten und Termine. Vorbild: die drehbaren Säulen der Bostancı-Moschee in Gaziantep
  (Presseberichte, keine Fachstudie: deshalb „so erzählt man dort“;
  <https://www.trthaber.com/haber/turkiye/500-yillik-caminin-terazisi-depremde-kaydi-797795.html>,
  <https://www.haber7.com/yasam/haber/3066993-5-asirlik-camide-doner-tasli-deprem-duzenegi-sutunlardan-biri-hala-donuyor>).
- **Karteikasten bei der Aufnahme** (`AufnahmeKarte.tsx`, `kartei.css`): Die Gruppe eines neuen Kindes wird im Karteikasten gewählt statt in einer
  Auswahlliste: je Gruppe ein Fach in ihrer Farbe mit Tag und Uhrzeit, im gewählten steckt die Karte des Kindes und zieht beim Umwählen um (nur CSS,
  echte Radioknöpfe). Fächer zum Wunschkurs stehen vorn. Nach der Aufnahme kommt die fertige Karteikarte herauf, mit derselben Fliese wie auf der
  Seite des Kindes. Ob eine Gruppe voll ist, steht dort nicht: Eine Höchstzahl kennt das System nicht.
- **Der Filter greift in den Teppich** (`/veranstaltungen`, `VeranstaltungsFilter.tsx`, `.woche-wahl` in `woche.css`): Die Knöpfe stehen über dem
  Wochenteppich. Wer „Jugend“ wählt, sieht dort die Felder der Jugend leuchten; die übrigen ziehen sich auf einen Streifen ihrer Farbe zurück,
  und an Tagen ohne Treffer geht die Lampe aus. Die Liste darunter gleitet mit.
- **Erst das Anliegen, dann der Name** (`/meldung`, `formulare/Zettelwahl.tsx`, `anliegen.css`): Statt einer Auswahlliste liegen vier Zettel da, jeder mit
  eigener Kante und eigenem Streifen. Der gewählte hebt sich heraus, das Blatt darunter nimmt Streifen und Namen an, und nach dem Absenden fällt
  genau dieser Zettel in den Kasten. Danach fragt die Seite nach einer Rückmeldung, wie erst nach „Ja“, und zuletzt nach der Person. Ohne Skript.
- **„Und Ihr Tag?“ im Mondjahr** (`kalender/MeinTag.tsx`, `lib/kalender/wiederkehr.ts`): Ein eigenes Datum dreht den großen Mond in seine Phase und nennt
  Hidschri-Datum, nächste Wiederkehr und die Jahre nach Sonne und Mond. Zehn Wiederkehren gehen als Datei in den Kalender des Telefons, der kein Mondjahr
  kennt. Alles rechnet der Browser; das Datum wird nicht gespeichert und nicht gesendet.
- **Die Klassentür kommt mit** (`formulare/Klassenkopf.tsx`, `lib/lernen/klassenstand.ts`, `klassenkopf.css`): Im Kopf der Voranmeldung geht die Tür der
  gewählten Klasse auf, mit Alter, Beitrag und „Warteliste“, statt des Einleitungssatzes. Eine andere Wahl im Formular öffnet oben die andere Tür.
- **Das Lesebändchen** (`quran/buchband.ts`, `quran.css`): „Lesezeichen bei Vers n“ lässt ein grünes Stoffband vom Buchkopf bis in die erste Zeile
  des Verses fallen. Das Ende folgt per CSS-Ankerpositionierung Schriftgröße, Lesemodus und Pult; ohne Ankerpositionierung steht ein kurzes Stück am Vers.
  Das Band läuft im Rand, nie hinter dem Korantext.
- **Üben nach der Lektion** (`lib/elifbe/lektionsvorrat.ts`): `/elifbe/ueben#lektion-<n>` spielt eine Leserunde nur mit den Silben dieser Lektion und
  führt danach in die nächste. Es kommen nur vorhandene Silben vor.
- **Der Rahmen lässt sich ziehen** (`moschee-anfrage/rahmen.ts`, `modell.css`): Der gezeichnete Browser wird unter der Hand vom Rechner zum Tablet und
  zum Telefon; die Stufen hängen am Seitenverhältnis des Fensters (Container-Abfrage), nicht am Skript. Knöpfe führen denselben Weg ohne Ziehen. Die
  Breite wird hier ausnahmsweise je Bild als Layout gerechnet, weil sich der Text wirklich neu umbricht. Beim Anfragen fliegt der Entwurf aufs Blatt
  vor dem Formular und füllt Name und Notiz; eigene Worte dort bleiben stehen.
- **Hifz eintragen am Band** (`unterricht/HifzBand.tsx`, `hifzband.css`, `lib/lernen/hifz.ts`): Kind antippen, zwei Griffe ziehen, eintragen. Die Sure
  und das nächste Stück liegen schon bereit, Eingetragenes ist golden, derselbe Knopf führt zum nächsten Kind. Ein Vertipper lässt sich am selben Tag
  zurücknehmen (`nimmHifzZurueck`); was am Netz scheiterte, bleibt als „!“ am Stern des Kindes liegen.
- **Heft des Kindes** (`mein-bereich/Heft.tsx`, `heft.css`): Fortschritt, Hifz, Lernwoche und Anwesenheit auf einer Doppelseite statt in vier Listen,
  daneben die Einwilligungen als Siegelzeilen. Der ganze Text steht vor dem Knopf, nichts ist vorangekreuzt.
- **Fehlt noch etwas?** (`unterricht/Stundenschluss.tsx`, `stundenschluss.css`): Nach der Stunde stehen am Fuß des Tagesblatts Anwesenheit, Fortschritt
  und Aufgabe mit dem Stand vom Server. Mit jeder Antwort geht ein Hoftor einen Spalt weiter auf; dahinter wartet der nächste Termin. Nichts sperrt,
  nichts wertet. „Heute nichts“ bleibt nur im Gerät (`igmg-stundenschluss`, 14 Tage).
- **Der gelesene Vers bleibt stehen** (`quran/verssprung.ts`, `bisRuhig`): Verse außerhalb des Fensters haben geschätzte Höhen; nach Nachsatz,
  Schriftgröße und Pult wird je Bild nachgestellt, bis der Rollstand ruht oder jemand selbst rollt.
- **Das Handbuch steht im Regal** (`components/handbuch/`, `lib/handbuch/`, `handbuch.css`; Quelle `docs/handbuch/*.md`): Elf Bände als Buchrücken, jede
  Rolle sieht ihre vorn. Aus jedem Seitenkopf hängt ein grünes Stoffband „So geht das“; es schlägt neben der Seite genau das passende Kapitel auf
  (`orte.ts`), und die Arbeit läuft weiter. „Zeig es mir“ lässt die Ziffern des Kapitels auf die echten Knöpfe der Seite fliegen. Bilder entstehen aus
  der Vorführung (`scripts/handbuch/aufnehmen.mjs`), nie von Hand; nach einer Textänderung baut `scripts/handbuch/bauen.mjs` die Bände neu.
- **Die gemeinsame Tafel** (`components/ehrenamt/`, `lib/ehrenamt/`, `tafel.css`, `tafeldecken.css`): Vor einem Essen liegt ein Tischtuch da. Ein leerer
  Teller ist ein freier Platz, die Zahl der Teller ist die Angabe. „Ich bringe das mit“ schiebt den eigenen gefüllten Teller vom Rand auf das Tuch;
  beim letzten läuft das Licht einmal über den Tisch. Namen stehen nirgends öffentlich, gedeckt wird in der Verwaltung mit Plus, Minus oder Vorschlag.
- **Meine Gruppe als Schultafel** (`mein-bereich/Klassentafel.tsx`, `klassentafel.css`): Der nächste Unterricht steht mit Kreide an der Tafel, dahinter
  die folgenden Termine.
- **Große Schrift** (`gross:`, Fenster unter 19 rem): Was nebeneinander stand, steht untereinander. Haftende Bänder und Marken rücken in ihre eigene
  Zeile, Zierzeichnungen werden klein oder verschwinden, breite Listen halten ihre Griffe fest (`.griffspalte`).
- **Der Stern der Gebetszeiten antwortet** (`gebetszeiten/Vorschautafel.tsx`): Wer ihn zieht, liest in der großen Uhr „Vorschau 20:52“, darunter das
  Gebet danach und die Zeit bis dahin. Schrift und Himmel wechseln an derselben Kante, die alte Schrift zieht mit dem alten Himmel ab. Alle
  Zeiten kommen aus der Tabelle; Vorleseprogramme lesen weiter das echte nächste Gebet.
