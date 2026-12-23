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

| Baustein                                   | Was er tut                                                                                                                                                                                                  | Wo                                                             |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Seitenkopf, Detailkopf                     | Himmel aus Fliesen hinter dem Titel; am Telefon liegt er als Fries darunter, nie hinter Text                                                                                                                | `website/Seitenkopf.tsx`, `DetailKopf.tsx`                     |
| Register, Tafel, Leitsatz                  | Zeilenlisten mit 2-px-Linien, Glasurplatten, große Leitsätze statt Karten                                                                                                                                   | `website/`                                                     |
| Weiter mit                                 | Glasur des Bereichs vor dem Fuß, führt zur nächsten sinnvollen Seite                                                                                                                                        | `website/WeiterMit.tsx`                                        |
| Klappfelder                                | Menüs am Desktop über die ganze Breite: links Glasur und Muster des Bereichs, rechts die Ziele                                                                                                              | `website/kopf/KopfMenues.tsx`, `Klappglasur.tsx`               |
| Türflügel                                  | Telefonmenü öffnet sich wie eine zweiflügelige Tür (Kündekâri)                                                                                                                                              | `website/ornament/Tuerfluegel.tsx`                             |
| Daumenleiste                               | Am Telefon unten: nächste Gebetszeit und die vier häufigsten Wege                                                                                                                                           | Klasse `daumenleiste`                                          |
| Jahresbild                                 | Alle Gebetszeiten eines Jahres als ein Bild, mit Regler für jeden Tag                                                                                                                                       | `website/gebetszeiten/jahr/`, `lib/gebetszeiten/jahr.ts`       |
| Takvim                                     | Abreißkalender: je Tag ein Blatt mit Hidschri-Datum, Kasım/Hızır-Zählung und Gebetszeiten; abreißen per Knopf oder Ziehen                                                                                   | `website/kalender/takvim/`, `lib/kalender/takvim.ts`           |
| Lichterschrift (Mahya)                     | Grüße aus Lampen an Seilen, wie sie an Festtagen zwischen Minaretten hängen                                                                                                                                 | `lib/ornament/lichtschrift.ts`, `website/lichtschrift/`        |
| Festband                                   | An Kandil, zum Ramadan und an Bayram hängt der Gruß auf der Startseite, sonst nichts                                                                                                                        | `lib/kalender/festgruss.ts`, `Festband`                        |
| Grußkarte                                  | Eigener Gruß als Lichterschrift, als Bild zum Verschicken; alles im Browser, nichts wird gespeichert                                                                                                        | `/grusskarte`                                                  |
| Fliesenwerkstatt                           | Sternmuster selbst legen und ausmalen, für Kinder und Unterricht                                                                                                                                            | `/fliesenwerkstatt`                                            |
| Wochenteppich, Plattenwand                 | Startseite: Termine der nächsten sieben Tage als Knüpfstreifen, Wege als Wand aus Glasurplatten                                                                                                             | `website/start/`                                               |
| Ramadan-Bühne                              | Im Ramadan zählt die Startseite bis Iftar bzw. İmsak; Vorschau jederzeit über „Ramadan-Vorschau“                                                                                                            | `website/start/BuehneZeit.tsx`                                 |
| Jahresblatt                                | Das ganze Jahr mit besonderen Tagen auf einem A4-Blatt zum Ausdrucken (`data-druckbild="jahresblatt"`)                                                                                                      | `/kalender`                                                    |
| Urkunde                                    | Urkunde für Elifbe, Koran und Hatim; die Fliese entsteht aus dem Namen. Name und Anlass bleiben im Browser                                                                                                  | `/urkunde`                                                     |
| Sternmarke                                 | Stern mit Anfangsbuchstabe statt Personenbild; Glasur je Name immer gleich                                                                                                                                  | `mein-bereich/Sternmarke.tsx`                                  |
| Platte, Fliesenzeile, Wochenband           | Kacheln, Zeilen und die nächsten sechs Tage in „Mein Bereich“                                                                                                                                               | `mein-bereich/`                                                |
| Fortschritts-Mosaik                        | Lernstand einer Gruppe als Sternfliesen, die sich je Stufe füllen (Stufe steht immer auch als Text da)                                                                                                      | `unterricht/FortschrittErfassen.tsx`                           |
| Startwand                                  | Verwaltung: Aufgaben des Tages als große Platten nach Rolle                                                                                                                                                 | `verwaltung/uebersicht/Startwand.tsx`                          |
| Zahlenwand                                 | „Gemeinde im Blick“: große Zahlen auf Glasur, Quote als zehn Sterne; druckbar                                                                                                                               | `verwaltung/(geschuetzt)/gemeinde-im-blick`                    |
| Aushänge und Bilder                        | Aus einem Termin wird ein Aushang (A4), ein Beitrag oder eine Story in drei Vorlagen und den Glasuren der Website; ein Blatt für Vorschau, Druck und PNG                                                    | `verwaltung/aushang/`, `lib/aushang/`                          |
| Woher die Muster kommen                    | Sechs Handwerke als sechs Bühnen: Fliesenwand mit Nachglühen, Holztür, die beim Rollen aufgeht, Gewölbe, Kufi neben Naschi, Mahya, Teppich, der sich ausrollt. Ohne eigenes JavaScript; Angaben mit Quellen | `/muster`, `website/muster/`                                   |
| Eine Sonne für alles                       | Azimut und Höhe der Sonne über Wetzlar drehen das Licht auf Türen, Fliesen, Flechtbändern und Schatten; nachts leuchtet die Laterne. Textflächen sind ausgenommen                                           | `relief-licht`, `relief-schatten`, `lib/gebetszeiten/licht.ts` |
| Kartusche                                  | Knöpfe und Marken laufen in Spitzen aus wie osmanische Schriftfelder; ohne `corner-shape` bleiben sie rund                                                                                                  | jede `.rounded-pill` mit `px-4` bis `px-8`                     |
| Ranke                                      | Zweite Stimme des Ornaments neben dem Stern: gerechnete Spiralranke, wächst beim Rollen; nie hinter Text                                                                                                    | `lib/ornament/ranke.ts`, `ornament/Ranke.tsx`                  |
| Bereichswände, Wandtafel                   | Je Bereich ein eigenes Sternmuster im Himmel: Islam zehnzackig, Bildung zwölfzackig, Organisationen achtzackig; `/muster` zeigt alle zu allen sechs Zeiten                                                  | `lib/ornament/wand.ts`, `ornament/Bereichswand.tsx`            |
| Astrolabium                                | Drehbarer Himmel über Wetzlar mit Gebetszeiten, Qibla und Sternen, dazu die vier Teile des Geräts                                                                                                           | `/astrolabium`                                                 |
| Mushaf, Bücherregal                        | Koran-Übersicht als aufgeschlagenes Mushaf mit Heftfaden; Sahih al-Bukhari als Regal mit Ledereinbänden                                                                                                     | `website/quran/`, `website/hadith/`                            |
| Mondjahr                                   | Jeder Tag der zwölf Hidschri-Monate als gerechnete Mondphase, dazu der Mond von heute Abend                                                                                                                 | `website/kalender/Mondjahr.tsx`                                |
| Lernweg als Ranke, Kursteppich, Stufentore | Bildung und Lern-App: der Weg wächst von Station zu Station, der Teppich mit jeder Lektion                                                                                                                  | `/lernen`, `components/lernapp/`                               |
| Lupe, Schriftschale, Şiraze, Randrose      | Topkapı-Lupe auf dem Musterblatt, Grußkarte als beschriftete Schale, Heftband am Artikel als Lesefortschritt                                                                                                | `gestaltung/werkstatt.css`                                     |
| Gartenteppich                              | Verzeichnis der ganzen Website als Garten aus vier Beeten zwischen Wasserläufen                                                                                                                             | `/alle-seiten`, `website/garten/`                              |
| Haus und Gemeinde                          | Vier Tore der Organisationen, Bogenbau der Moschee, Seekarte zur Hadsch, Spendenstein, Kontakt als Brief, Vorstand als Diwan, IGMG-Teller, Iftar-Tafel, Kurse auf Rahlen, Hatim als Regal                   | `gestaltung/haus.css`                                          |
| Haustür, Türgasse                          | Anmeldung antwortet als zweiflügelige Tür auf das Formular; der Testzugang ist eine Gasse mit neun Türen                                                                                                    | `konto/Tuerszene.tsx`, `vorfuehrung/Tuergasse.tsx`             |
| Nachrichtenwand                            | Ein Aufmacher und drei weitere Beiträge als Fliesen, jede aus der Kennung des Beitrags gerechnet                                                                                                            | `website/nachrichten/Aufmacher.tsx`                            |
| Verwaltung                                 | Klassenbuch (Schülertabelle), Fächerwand (Eingänge), Schlüsselbrett (Rollen), Startklar-Mosaik, Briefbogen, Wandnischen für leere Listen, Sprungwand (Strg + K), Dialog als Tür                             | `components/verwaltung/`, `gestaltung/verwaltung.css`          |
| Rundgang                                   | Bildschirme hinter der Anmeldung als Galerie in acht Kapiteln zum seitlichen Durchgehen                                                                                                                     | `/verwaltung/rundgang`                                         |
| Vorschaubilder                             | Jede Seite des Menüs trägt beim Teilen Glasur, Wand und Fliese ihres Bereichs                                                                                                                               | `lib/seo/og-bild.tsx`, `/vorschaubild/opengraph-image/<id>`    |
| Ziegelband                                 | E-Mails: Banna'i-Muster aus Tabellenzellen, ohne Bilder und ohne SVG                                                                                                                                        | `lib/mail/vorlagen/ziegelband.tsx`                             |
| App-Symbole                                | Website: goldene Fliese mit dem W der Titelschrift; Lern-App: dieselbe Fliese in Kobalt und Türkis mit Buch                                                                                                 | `scripts/symbol-fliese.mjs`                                    |
| Bedienelemente, Ladestern                  | Auswahl, Haken, Schalter, Regler und Dateifeld aus derselben Werkstatt; der Ladestern füllt sich Zacke für Zacke                                                                                            | `gestaltung/bedienung.css`, `Zustandsgrafik.tsx`               |
| Druckblätter                               | Gebetszeiten, Jahresblatt, Imsakiye, Sure und Urkunde tragen gedruckt ein Fliesenband und passen auf ganze Blätter                                                                                          | `website/DruckBand.tsx`                                        |
| Bühne der Selbstpräsentation               | Vorhang aus Fliesen, Kapitel als Band, Untertitel auf ruhiger Fläche                                                                                                                                        | `/praesentation`                                               |
| Moschee-Bildschirm                         | `/gebetszeiten/anzeige`: sechs Bogenfenster, jedes im Licht seiner Gebetszeit; hochkant 3 × 2 Fenster unter der Uhr                                                                                         | `/gebetszeiten/anzeige`                                        |
| Ruhige Ansicht der Lektion                 | Läuft in der Lern-App eine Lektion, bleiben Rückweg, gewebtes Fortschrittsband und Aufgabe (`data-lektion`)                                                                                                 | `gestaltung/lernapp.css`                                       |
| Leere Wand                                 | Noch nichts da: eine Wand aus ungebrannten Fliesen, in der die ersten zwei Sterne schon glasiert sind; klein auch in „Mein Bereich“                                                                         | `website/LeereWand.tsx`                                        |
| Serlevha                                   | Vers und Hadith des Tages als aufgeschlagene Doppelseite; Muster und Gold nur im Rahmen, das Schriftfeld bleibt leeres Papier                                                                               | `website/Serlevha.tsx`                                         |
| Direkte Ziele der Suche                    | Nennt der Begriff eine Seite oder eine Sure, steht sie als glasierte Platte über den Treffern                                                                                                               | `website/suche/Direktziele.tsx`                                |
| Verwaltung, zweite Runde                   | Sternfeld der Kennzahlen, Karteikasten der Konten, Wegweiser der Weiterleitungen, Briefmarken im Newsletter, Bauplan der Bausteine, Tonspur der Rezitationen                                                | `gestaltung/verwaltung.css`                                    |
| Muqarnas                                   | Blick senkrecht in ein Gewölbe: Aus dem geritzten Plan steigen beim Rollen die Kränze auf; jede Wand rechnet ihre Helligkeit aus ihrer Richtung und dem Stand der Sonne. Ohne JavaScript                    | `lib/ornament/muqarnas.ts`, `website/muster/Gewoelbe.tsx`      |
| Freitagsgruß                               | Freitags hängt auf der Startseite „Hayırlı Cumalar“ als Schriftschale, daneben die Öffnungszeit und der Weg zur Grußkarte; Feste gehen vor                                                                  | `website/lichtschrift/Schalenband.tsx`                         |
| Tagesbühne der Verwaltung                  | Der Fliesenhimmel im Licht der laufenden Gebetszeit, rechts das Kalenderblatt (Takvim), unten die Gebetszeiten des Tages; der Satz am Gruß sagt, ob etwas wartet                                            | `verwaltung/uebersicht/Tagesbuehne.tsx`                        |

Festband: Die Tage kommen aus dem Kalender der Gemeinde (bestätigte Einträge zuerst, sonst berechnet mit „vorläufig“). Kandil
hängt zwei Tage vorher, Ramadan drei, Bayram einen; Server und Browser prüfen beide das Datum in Wetzlar, weil die Seite
statisch ist. Religiöse Grußformeln ja, Verse und Gottesnamen nein – auch nicht als Lichterschrift.

## Bewegung

Erlaubte Bewegungen stehen im Register `tests/unit/bewegung-regeln.test.ts`. Neu gegenüber dem Bestand: `fluegel-auf`
(Türflügel), `ausrollen` (Klappfelder), Lampen der Lichterschrift beim Heranrollen (`.lampe`, `.lichterband`), Übergang von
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

- Neue Glasuren und Muster eines Bereichs an zwei Stellen gleich halten: `WeiterMit` und `kopf/KopfMenues`.
- Schrift-, Farb- und Maßwerte sind in Mail, Vorschaubildern und Styleguide gespiegelt (Tests `token-spiegel`,
  `styleguide-tokens`). Quellenseiten nennen Kufam und die abgeleitete Fassung.
- Neuer Schmuck kommt aus `components/website/ornament/`, nicht aus einzelnen Seiten.
- Stand der Umsetzung je Welle: `_lauf/redesign/PLAN.md`.
- Vercel baut nur `main`: Die Vorschau für den Arbeitszweig ist in beiden `vercel.json` abgeschaltet
  (`git.deploymentEnabled`), weil das Tageslimit sonst vor dem Livegang verbraucht ist.
- Umrisse der Seekarte zur Hadsch: Natural Earth (gemeinfrei), genannt auf `/quellen`.
