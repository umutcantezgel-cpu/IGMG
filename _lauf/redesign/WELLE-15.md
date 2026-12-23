# Welle 15 – Regie für Bewegung, Unterseiten, Lern-App und Verwaltung

Vorher lesen: `/home/user/IGMG/_lauf/redesign/LEITFADEN.md`, ADR 0055 (samt Fortschreibungen, vor allem „Flüssig“ und „Grün trägt, Blau zeichnet“) und 0056. Aufbauen auf dem Bestand: bauen, ansehen, nachschärfen. Kein Bau, keine ganze Testsuite, keine Commits, kein `stash`/`checkout` (macht die Leitung). Jede Datei gehört genau einem Block; geteilte Sprachdateien nur mit kleinen, gezielten Ersetzungen ändern. Pfade gelten ab `/home/user/IGMG/web/src/`, wenn nichts anderes dasteht.

Bilder der Jury: `$W` = `/tmp/claude-0/s/725061688166/scratchpad/werkzeug` (Nummern stehen bei den Punkten). Filmstreifen: `$W/jbew/film.cjs`, Ruckmessung: `$W/ruck.cjs`.

**Urteil der Jury:** Die großen Momente tragen (Torweg, Reise, Bogenbau, Weg durch die Tür). Dazwischen steht vieles still oder springt: der Schritt zur nächsten Aufgabe, der Wechsel der Module, fünf ganze Seiten ohne eine einzige rollgebundene Bewegung. Zwölf Unterseiten beginnen mit demselben Kopf. In der Verwaltung sind die Seiteninhalte eine Wand aus bis zu 139 Feldern.

**Bleibt, wie es ist:** Bogenbau auf `/projekte`, Reise auf `/ueber-uns`, Spendenstein, Weg durch die Tür (1200 ms), Fliesenkante beim Seitenwechsel, Türflügel im Telefonmenü, Prüfen-Moment der Lern-App, Gleitstern der Reiter auf `/gebetszeiten`, Laden im Konto, Sprungwand (Strg K), Wochenteppich, Elifbe-Auftakt, Bukhari-Regal, Pult, Druckwerkstatt, Prüfpult, Schlüsselbrett, Moschee-Anzeige.

**Schon erledigt, nicht noch einmal bauen:**
- Commit 073a59d9: Blauflächen, „Protokoll“ statt Audit-Log, interne Kürzel, Löschknöpfe mit Wort, Testband am Telefon.
- Vorab durch die Leitung (Commit direkt vor dem Start der Blöcke): „Weiter mit“, Nachtwechsel ohne Blitz, Leiste von „Mein Bereich“ über der Fliesenkante, Fuß und Daumenleiste gehen mit der alten Seite, Karte → Detail mit eigenem Titelfeld (`detail-karte`), Aufmacherbild mit Höhe, Text im Reihenteppich nicht mehr angeschnitten, Surenname in der Randspalte, Tesbih-Bühne grün, Leiste der Startbühne ab 48rem einzeilig, Pult der Verwaltung bei 768 bis 1360 px mit mehreren Umschlägen (D5 zum Teil), Platz der Modulfliese reserviert (D1 letzter Punkt), Rand der Themenwand (B6), Schritt `start-3` der Präsentation (A6), Moschee-Anzeige nach Sonnenaufgang, ein gemeinsamer Aufklapper für alle `details` (`globals.css`, `@layer base`): Er gilt von selbst, eigene Regeln dafür entfallen.

**Regeln für jede Bewegung dieser Welle:**
- Nur `transform`, `translate`, `scale`, `rotate`, `opacity`. Fenster mit Gegenbewegung statt wandernder Masken.
- Erscheinen mit `--ease-eintritt`, Antwort auf Zeiger und Druck mit `--ease-feder`, Gehen mit `--ease-austritt`. Keine neuen Kurven oder Dauern.
- Text ist in jedem Bild lesbar: rollgebundene Bewegung beginnt nie bei Deckkraft 0.
- Immer mit reduzierter Fassung. Kein `html:has()`, kein nacktes `:has()`. Keine Web Animations API und keine `@keyframes` im TSX.
- Vorhandene Bewegungen zuerst nutzen (`gleitet-herein`, `fuge-waechst`, `auftritt`, `stein-setzt`, `kachel-waechst`). Neue Keyframe-Namen im Bericht nennen; ins Register (`tests/unit/bewegung-regeln.test.ts`) trägt sie die Leitung ein.

## A Ankommen: Startbühne, Kopfzeile, Nachrichten
Dateien: `components/website/start/**`, `components/website/nachrichten/**`, `components/website/leiste/{LeisteLive,LeisteKompakt}.tsx`, `components/website/{PrayerTimesBar,PrayerTimesBarKompakt,Breadcrumbs}.tsx`, `components/website/veranstaltungen/Wochenband.tsx`, `components/praesentation/Praesentation.tsx`, `app/gestaltung/{torweg,start,kopfzeile,woche}.css`, `web/scripts/gestaltung/torweg.mjs`, `web/inhalte/praesentation/drehbuch.json` (nur `ziel`/`markiere`).
Nicht: `Seitenrahmen.tsx`, `DaumenleisteLive.tsx` (Leitung), `nachrichten/page.tsx` (Block B).

1. **Torweg ohne tote Strecke** (`$W/bt-tor.jpg`, `$W/bt-tor-3.jpg`, `$W/jo/torwegmitte.jpg`): Der Text ist bei 28 % weg, das Tor beginnt erst bei 18 % und hat bei 35,5 % erst 16 % seines Wegs zur Mitte. Dazwischen steht links eine leere Fläche.
   - In `torweg.mjs`: `VON = 4`; der Weg läuft schneller als das Wachsen: `g = weich(Math.min(1, u / 0.62))`, `q` ebenso, `s` bleibt. Sollwerte: bei 28 % mindestens 0,4 des Wegs, bei 45 % mindestens 0,85, danach steht das Tor in der Mitte und wächst nur noch. Skript laufen lassen, Prettier darüber.
   - Titel, Untertitel, Uhr und Knöpfe gehen gestaffelt nach links hinaus (je 4 bis 6 % später), statt als ein Block.
   - Die Leiste (`.torweg-halt > aside`) geht im selben Takt nach unten und blendet aus (neue Bewegung `torweg-leiste`, etwa 4 bis 20 %). Heute überdeckt der Bogen sie.
   - Großbild: In `--tor-e` den ersten Wert durch `max(47rem + …, 72svh)` ersetzen, damit das Tor bei 2560 × 1440 mit dem Schirm wächst.
   - Prüfen bei 1440, 1920, 2560: kein Bild mit leerer linker Hälfte; das Tor berührt den Text nicht, solange dieser über 40 % Deckkraft hat (sonst `VON` auf 8).
2. **Telefon: Das Tor steht im ersten Bildschirm** (`$W/jo/startm.jpg`): Heute füllen Willkommen, Titel, Einleitung, Uhr und Knöpfe den ersten Schirm, darunter liegen etwa 200 px leere Fläche.
   - Neue Reihenfolge: Titel, eine Zeile „Dhuhr 12:30 · noch 41 Min.“, dann das Tor angeschnitten. Einleitung, große Uhr und Knöpfe folgen nach dem Tor.
   - `.tor-halt` kommt in Reihe 2 des `.torweg-raster`; `--fuss`, der negative Rand und die dritte Rasterreihe werden neu gerechnet. Reihenfolge im DOM gleich der sichtbaren.
   - Ziel: Bei 390 × 664 ist der Bogenscheitel sichtbar, bei 390 × 844 mindestens das obere Drittel des Tors. Der Assistent bleibt erreichbar.
3. **Kopfzeile kürzer** (`$W/bt-q1-0.jpg`, `$W/bt-q2-3.jpg`, `$W/jo/klein.jpg`): Am Tablet nimmt der Kopf 252 von 820 px, am Telefon beginnt die Überschrift erst bei 219 px.
   - Unterseiten: einzeilige Fassung (`.kopfzeile:has(> .leiste-voll)`) ab 64rem statt 77,5rem. Von 48 bis 64rem nur die Tageslinie, Name und Restzeit über `leiste-still`.
   - Telefon: Weg und nächstes Gebet in einer Zeile. Links Haus und gekürztes Endglied, rechts Gebet und Uhrzeit als Knopf, der die sechs Zeiten öffnet. Trefferflächen 48 px, spart etwa 47 px. Die Höhe bleibt vor und nach dem Laden gleich.
   - Die einzeilige Leiste der Startbühne ab 48rem hat die Leitung angelegt: bei 768, 820 und 1024 px ansehen und nachstellen.
4. **Nachrichten bekommen eine Geste** (`$W/jbew/r-nachr.jpg`): in `NachrichtenRegister.tsx` gleitet die Jahreszahl beim Heranrollen an ihren Platz (`gleitet-herein` auf einem Kind der `h2`, damit das Haften bleibt), die Linie jeder Zeile zieht sich von links (`fuge-waechst` auf einem Pseudoelement). Sonst bewegt sich auf der Seite nichts. Das Aufmacherbild (Leitung) bei 768, 820, 1180, 1920 und 2560 gegenprüfen (vorher: `$W/bt-news-1920.jpg`).
5. **Kacheln antworten sofort** (`$W/jbew/h-kachel.jpg`): In `woche.css` laufen Pfeiler, Blatt, Karten und Feder unter dem Zeiger 1200 ms. Neu: `--dauer-geste` mit `--ease-feder`. Nur die Schreibzeile (`kachel-zug`) darf `--dauer-auftritt` brauchen. Tastaturfokus löst dasselbe aus wie der Zeiger.
6. **Kleines:** Präsentation, Schritt `start-3`: Ziel ist die Uhr im Auftakt (`BuehneZeit`) statt der Leiste, die dort nicht mehr trägt; der Text bleibt, keine Neuvertonung (`$W/bt-prf-4.jpg`). Portal auf dem Startschirm der Präsentation größer. Wochenteppich bei 820 px: „Jugendgruppe“ bricht nicht mehr mitten im Wort um (Schrift in `cqi` oder weiche Trennung).

## B Unterseiten: Köpfe, Bewegung, Enden
Dateien: `components/website/{PageHeader,Seitenkopf,WeiterMit,CourseCard}.tsx`, `components/website/weiter/**`, `components/website/{gebetszeiten,wissen,elifbe,quran,igmg,dachverband,organisation,astrolab}/**`, `app/gestaltung/{gabe,bord,tor,haus,werkstatt,lesen}.css`, `app/[locale]/(website)/**/page.tsx` außer der Startseite und `mitglied-werden`.
Nicht: `ornament/**`, `DetailKopf.tsx`, `Eintrittskarte.tsx`, `Footer.tsx`, `Abschnittskopf.tsx` (Leitung).

1. **Vier stille Seiten, je eine Geste** (`$W/jbew/r-wissen.jpg`): `/gebetszeiten`, `/quran`, `/islamisches-wissen` und `/elifbe` haben keine einzige rollgebundene Bewegung (zum Vergleich: `/projekte` 63).
   - `/gebetszeiten`: Das Jahresbild ist ein Fenster. Der Rahmen steht, das Bild fährt beim Heranrollen gegen die Rollrichtung auf seinen Platz.
   - `/quran`: Der Balken unter jeder Sure (`SurenRegister.tsx`, `bg-zypresse`) zieht sich von links auf seine Länge (`fuge-waechst`, `transform-origin: left`). Es sind 114 Balken: mit `$W/ruck.cjs` messen; über 5 % verlorene Bilder nur je Rasterzeile führen.
   - `/islamisches-wissen`: In den Nischen (`Themennische.tsx`) gleitet der Gegenstand hinter der Laibung an seinen Platz (`gleitet-herein`; die Laibung schneidet ab), je Spalte etwas später. Name und Brett stehen.
   - `/elifbe`: Die Schriftlinie im Buchstabenheft zieht sich von rechts nach links durch die Zeile (`fuge-waechst`, `transform-origin: right`, Versatz je Spalte). Die Buchstaben stehen von Anfang an und werden nicht verzerrt.
2. **Zwölf gleiche Köpfe bekommen ihren Gegenstand** (`$W/jo/zwoelfkoepfe.jpg`):
   - `PageHeader` nimmt `seite` (Schlüssel aus `weiter/ziele.ts`) und zeigt rechts einen großen Bogen in Torform, Tür- und Raumton dieser Seite, darin den `Gegenstand`. Neuer Baustein `weiter/Kopfbogen.tsx`, Serverkomponente, `aria-hidden`, mit `data-kopfbogen`.
   - Maße: am Rechner 320 bis 380 px hoch und unten von der Kante des Kopfs angeschnitten; am Telefon etwa 110 px rechts neben dem Titel, ohne den Kopf höher zu machen. Das Gitter bleibt leise Wand, `sonne` entfällt.
   - In `WeiterMit.tsx` wird `data-tor=""` zu `data-tor="[data-kopfbogen]"`: Der Gang durch die Tür endet im Bogen der neuen Seite, derselbe Gegenstand bleibt stehen. Ohne Bogen greift der vorhandene Rückfall auf den Seitenanfang.
   - Einsetzen auf: nachrichten, veranstaltungen, ueber-uns, unser-jahr, kontakt, igmg, hadith, kalender, hatim, hadsch-umra, islamisches-wissen, lernen, korankurse, moschee-entdecken, muster, astrolabium, fliesenwerkstatt, ramadankalender, soweit dort `zierde`, `bild` und `logo` frei sind. Eigene Köpfe behalten: vorstand, spenden, quran, gebetszeiten, organisationen, elifbe. Rechtstexte ohne Bogen.
3. **Seitenende ohne Ruck** (`$W/jo/endemd.jpg`): Gemessen bei gedrosselter Rechenleistung gehen am Ende von `/hatim` 40 bis 50 % der Bilder verloren, auf `/bildung/korankurse` 24 bis 44 %; ohne `.ziel-wand` sind es 16 %.
   - Die Fliesenwand steht still: `gleitet-herein`, die Überbreite `md:-right-[50vw]` und das Vergrößern unter dem Zeiger entfallen. Es bewegt sich nur die Tür.
   - Prüfen, ob die Wand als fertiges Bild statt als große SVG-Fläche gezeichnet werden kann. `will-change` nur, solange die Tür sich bewegt.
   - Ziel zusammen mit dem Fuß (Leitung): unter 5 % verlorene Bilder am Rechner und bei 390 px.
4. **Reiter und Felder** (`$W/jbew/reiter-igmg.jpg`, `$W/jbew/kr-ansicht.jpg`): `IGMGTabs.tsx` und `WissenInhalte.tsx` übernehmen `.reiter`, `.reiter-strich` und `.reiter-stern` aus `werkstatt.css`, wie `GebetszeitenTabs.tsx`. Das neue Feld kommt aus der Richtung seines Reiters (1,5rem, `--dauer-wechsel`, `--ease-eintritt`) und beginnt bei etwa 40 % Deckkraft statt bei 0. Das Feld „Ansicht“ im `QuranLeser.tsx` öffnet und schließt wie die Klappfelder im Kopf (`display` mit `allow-discrete`).
5. **Kursbuch mit Deckel** (`$W/jo/d5-0-1.jpg`): `haus-buch` fährt ab 1024 px einen Ausschnitt auf, dabei ist der Text angeschnitten. Neu: Das Buch steht ganz, ein Deckel in Einbandfarbe mit Achtstern (`::after`) klappt beim Heranrollen um den Falz auf (`rotateY`, `perspective` am Buch, `--ease-eintritt`, Bereich `entry 0%` bis `entry 60%`), danach ist er unsichtbar und nimmt keine Klicks an. Keyframe `haus-buch` ersetzen, nicht ergänzen.
6. **Tore auf `/organisationen` antworten sofort** (`$W/jbew/orga-hover.jpg`): Heute wächst `.torhof-wand` über `flex-grow` in 1200 ms, der Browser setzt die Seite dabei jedes Bild neu. Neu: Die Breite bleibt, Flügel und Inneres bewegen sich per `transform` mit `--dauer-geste` und `--ease-feder`. Ebenso `.sechs-himmel`.
   Dazu: Der Rand der Themenwand „Entdecken Sie diese Themen“ (`WissenInsel.tsx`) ist bei 820 und 1180 px 17 statt 32 px breit; an das Inhaltsmaß angleichen.

## C Lern-App, „Mein Bereich“, Formulare
Dateien: `components/lernapp/**`, `app/lern-app/**`, `components/mein-bereich/**`, `components/unterricht/**`, `components/formular/**`, `components/website/formulare/**`, `app/[locale]/(website)/mitglied-werden/page.tsx`, `app/gestaltung/{lernapp,aufgabe,bereich,unterricht,formular}.css`, `messages/lernapp/*`, `messages/bereiche/{mein-bereich,kinder,unterricht}.json`.

1. **„Weiter“ in der Lektion** (`$W/jbew/lb-weiter.jpg`): Der häufigste Schritt der App ist ein harter Schnitt, 16-mal je Lektion.
   - Tafel, Kopf und Fortschritt stehen. Das Aufgabenwort kommt mit `auftritt` (`--dauer-wechsel`, `--ease-eintritt`), die Antwortplatten folgen mit 40 ms Versatz (höchstens sechs Stufen), „Prüfen“ blendet in `--dauer-rueckmeldung` ein.
   - Ansatz: Klassen in `aufgabe.css` am Inhalt der `Uebung` (der `key={s.pos}` hängt sie ohnehin neu ein). Die erste Aufgabe nach dem Laden bleibt ruhig.
   - Tasten und Tippen gelten ab dem ersten Bild, die Fokusführung in `Spieler.tsx` bleibt unverändert. Ebenso in `Einstufung.tsx`.
   - Fehler dabei beheben (`$W/jbew/lb-falsch.jpg`): Bei 390 px verdeckt das Rückmeldeblatt die dritte Antwort. Die gewählte und die richtige Platte müssen sichtbar bleiben (Platz unter den Antworten oder flacheres Blatt).
2. **„Mitglied werden“ beginnt mit dem Teppich** (`$W/jo/mitglied.jpg`, `$W/bt-saf-820.jpg`):
   - Der Reihenteppich steht über die Inhaltsbreite direkt unter dem Titel; der freie Platz führt zu `#mitglied-anmeldung`. Er rollt sich beim Laden einmal aus (Fenster und Gegenbewegung, `--dauer-moment`), die Rolle läuft an der Kante mit.
   - Am Telefon wischbar, beginnend mit „Ihr Platz“. Unter dem Formular bleibt nur „Fördermitglied der IGMG“; die doppelte Fläche unten entfällt. Das Mosaik neben dem Formular nur behalten, wenn es neben dem Teppich nicht zu viel wird.
   - Die Leitung hat Ampel und Spaltenbreite schon berichtigt: bei 820 und 2560 px gegenprüfen, dass kein Text angeschnitten ist.
3. **Tipps wie eine Tafel** (`$W/jv/R1.jpg`): `inseln/TippsInsel.tsx` kennt `blockquote` nicht und zeigt Beispiele als Fließtext.
   - `blockquote` als Tafel mit Flechtband, `lang` und `dir` der Zielsprache, das geübte Wort (fett) in Gold. Am Rechner Erklärung links, Tafel rechts und haftend; am Telefon untereinander.
   - Die Tafel kommt rollgebunden herein, Text immer lesbar. Am Ende „Jetzt üben“ zur Lektion der Einheit neben dem Rückweg; der Text kommt nach `messages/lernapp/*` in allen drei Sprachen.
4. **Formulare zeigen, was passiert ist** (`$W/jbew/form-fehler.jpg`):
   - `Rueckmeldung.tsx`: Die Fehlerzusammenfassung kommt mit `tritt-auf`, der Fokus springt wie bisher.
   - `FormWizard.tsx`: Die Marke des erledigten Schritts setzt sich (`stein-setzt`), die Linie zur nächsten wächst (`fuge-waechst`), der neue Schritt kommt aus der Laufrichtung („Zurück“ von links) und beginnt bei 40 % Deckkraft. Nur nach einem Schrittwechsel, nie beim ersten Laden. Bleibt ohne eigenes JavaScript.
5. **Kursladen am Tablet** (`$W/bt-t3-12.jpg`): Bei 820 px steht je Lade zu wenig Platz. Mittlere Stufe unter etwa 26rem Containerbreite: das Schild über drei Rasterzeilen, die Lettern in eigener Zeile, der Titel in `cqi`. Die Einleitung endet vor dem Gitter. Beim ersten Erscheinen gleitet jede Lade ein Stück aus dem Schrank (`translate`, `--dauer-auftritt`, `--ease-eintritt`).
6. **Mein Bereich: Der Stern wandert mit** (`$W/jbew/mb-wechsel.jpg`): In `BereichLeiste.tsx` trägt der Stern der aktiven Marke einen eigenen Übergangsnamen und gleitet beim Seitenwechsel in `--dauer-wechsel` zur neuen Marke. Die Leiste selbst steht. Ohne View Transition springt er wie heute.

## D Verwaltung
Dateien: `components/verwaltung/**`, `app/[locale]/verwaltung/**`, `app/gestaltung/{verwaltung,listen,druckwerkstatt,vorfuehrung}.css`, `messages/verwaltung/*`.
Reihenfolge einhalten: 1 bis 3 zuerst, 4 bis 6 danach.

1. **Modulwechsel ohne Schnitt** (`$W/jv/w1.jpg`, `$W/jv/w2.jpg`, `$W/jbew/vw-sprung.jpg`): Heute springt der Inhalt, der dunkle Balken in der Leiste blendet (kurz dunkle Schrift auf dunklem Grund), das angeklickte Fach springt von 842 auf 398 px.
   - Neuer Baustein `shell/ModulUebergang.tsx` im Layout: Beim Wechsel des Pfads kommt der Inhalt von `main#inhalt` mit 0,75rem Weg und ab 40 % Deckkraft herein (200 bis 260 ms, `--ease-eintritt`), beim Rückweg aus der Gegenrichtung. Nur Erscheinen, kein Warten auf ein Ausblenden. `/verwaltung/rundgang` ausnehmen (sehr lange Seite).
   - Aktiver Eintrag: Eine Pille gleitet mit `--ease-feder` an die neue Stelle, die Schriftfarbe wechselt sofort.
   - Fächer (`Seitenleiste.tsx`): Beim Öffnen gleiten die Griffe an ihren Platz (Haken aus Punkt 3). Der angeklickte Griff bleibt unter dem Zeiger, soweit die Leiste Rollweg hat.
   - `ModulFliese.tsx` und `VerwaltungsKopf.tsx`: Der Platz der Fliese ist auch im `Suspense`-Ersatz reserviert, heute rückt der Titel um 100 px nach rechts.
2. **Seiteninhalte aufklappen statt Feldwand** (`$W/jv/U1.jpg`; gemessen: `ueber-uns` 26.507 px und 139 Felder, `igmg` am Telefon 51.713 px):
   - `Liste` in `seiteninhalte/Felder.tsx`: Jeder Eintrag ist eine geschlossene Zeile, offen ist höchstens einer. Der Name kommt aus dem Inhalt (erstes gefülltes Textfeld), nicht „Eintrag 3“. Daneben drei Sterne DE/TR/EN für den Stand der Übersetzung und ein goldener Punkt bei Platzhaltern, beide auch als Text für Hilfstechnik.
   - Die Sprache schaltet man am Kopf des Eintrags um, nicht mit einer Klappe je Feld (`anfangsOffen` entfällt). Ein Fehler öffnet Eintrag und Sprache; die Verweise der Fehlerliste landen auf dem Feld. Alle Werte bleiben im versteckten Feld `inhalt`, auch bei geschlossenen Einträgen.
   - `Rahmen.tsx`: Sprungreihe der Abschnitte mit Zahl offener Platzhalter, `SpeicherBalken` statt Knopf am Ende.
   - Öffnen und Schließen mit den Werten des gemeinsamen Aufklappers (Leitung). Ziel: `ueber-uns` im Ruhezustand unter 2.500 px.
   - `Liste` wird auch von `Vorstand`, `Projekte`, `HadschUmra`, `Igmg`, `Dachverband` und `Rechtstexte` genutzt: jede einmal öffnen, ändern und speichern.
3. **Reihenfolgen wandern** (`$W/jv/w3.jpg`): Beim Verschieben tauschen Zeilen heute ohne Bewegung die Plätze.
   - Neuer Haken `bewegung/useWandern.ts`: Lage vor und nach der Änderung merken, die Zeilen gleiten per `translate` mit `--ease-feder` und `--dauer-geste`; die bewegte Zeile liegt oben und ist um 1 % größer. Reduziert ohne Bewegung.
   - Einsetzen in `ReihenfolgeEditor.tsx`, `MenueEditor.tsx`, `BausteinListe.tsx` und bei den Stufen im Lehrplan. Darauf Ziehen am Griff mit `useZiehen` aus `lernen/ziehen.ts` (dafür `ZugQuelle` verallgemeinern, der Planer bleibt unverändert), beim Ablegen `plan-rastet`.
   - Die Pfeilknöpfe, der Fokus am verschobenen Knopf und die Ansage bleiben (WCAG 2.5.7). Lehrplan: die fünf Kursarten als Reiter statt untereinander.
4. **Speichern mit Stand, Schreiben mit Vorschau** (`$W/jv/F1.jpg`): zuerst Nachricht und Termin, Ankündigung und Newsletter nur bei verbleibender Zeit.
   - `SpeicherBalken` zeigt links einen Achtstern mit Wort: gold „Noch nicht gespeichert“, grün „Gespeichert, 11:40“ (`stein-setzt`). Daneben der Umschalter „Entwurf | Auf der Website“ für das Feld `status`; er ersetzt das Auswahlfeld im Formular.
   - Nach dem Speichern kein Sprung nach oben, Ansage über `role="status"`. Nur bei Fehlern geht der Fokus zur Zusammenfassung.
   - Rechner: klebende Vorschau neben dem Formular (Nachricht aus `schaufenster/`, Termin als `kalenderblatt`). Telefon: Knopf „Ansehen“.
   - Termin in drei Schritten auf einer Seite: Was, Wann, Wo; alles Weitere in einer `Klappe`. Wochentage als sieben Bögen von Montag bis Sonntag.
5. **Tablet und breite Schirme** (`$W/bt-v3-0.jpg`, `$W/bt-v1-2.jpg`): Die Übersicht läuft bei 820 px um 84 px über. Das Pult wird ein Container: unter etwa 60rem steht der Satz in voller Breite, die Umschläge liegen in `repeat(3, minmax(0, 1fr))` statt fester 11,5rem, das Kalenderblatt oben rechts. Schülertabelle und Planer lösen sich bei 1920 und 2560 vom Deckel `max-w-400` im Layout; alle anderen Seiten behalten ihn.
6. **Protokoll und Konten am Telefon** (`$W/jv/N2.jpg`): `AuditTabelle.tsx` und die Benutzerliste bekommen eine Fassung über `mobil` in `TabellenRahmen`. Konten als `listenzeile` mit ihren Rollen. Protokoll nach Tagen, gleiche Vorgänge gebündelt, Filter in einer `Klappe` mit den Schnellwegen Heute, Woche, Personendaten.
   Kleine Fehler nebenbei: Der Titel in `neuigkeiten/[id]` ist am Telefon abgeschnitten (`textarea` mit `field-sizing: content`); die Überschrift unter `koran/woerter` läuft bei 390 px über den Rand (`$W/jv/V1.jpg`); im Rundgang steht „Inhalte pflegen“ vollflächig rot, dort Zypresse oder Salbei.

## Leitung
- **Vor dem Start der Blöcke:** die Liste „Sofort durch die Leitung“ abarbeiten und committen, soweit sie Dateien der Blöcke berührt (dort als „vorab“ markiert). Danach gehören diese Dateien den Blöcken.
- **Während der Welle:** `globals.css`, `nacht.css`, `Seitenrahmen.tsx`, `SeitenUebergang.tsx`, `Footer.tsx`, `fuss/**`, `kopf/**`, `ornament/**`, `DetailKopf.tsx`, `Eintrittskarte.tsx`, Hauptdateien in `messages/`, `neu-uebersetzt.json` und gemeinsame Tests.
- **Danach:** Bewegungsregister nachtragen, Probebau, Typen, eslint, Unit, axe, Größe des öffentlichen JavaScripts (180 kB je Seite), Ruckmessung am Seitenende, Filmstreifen von A1, C1 und D1 bei Tag und Nacht, reduzierte Bewegung. Aufnahmen des Rundgangs ganz zum Schluss neu.
- **Zurückgestellt für Welle 16:** „Unsere Werte“ als Säulen (`$W/jo/wertem.jpg`), Bord und Tür als ein Bild (`$W/jo/endem.jpg`), bewohnte Nischenwand (`$W/jo/thema.jpg`), Termine mit eigenem Bild (`$W/jo/termine.jpg`), `/igmg` in Schubladen (`$W/jo/igmg.jpg`), Mushaf ohne Übersetzung mittig (`$W/jo/d3-3-0.jpg`), Amtszeiten auf `/vorstand` (`$W/jo/vorst.jpg`), Reise bei 820 und 2560 (`$W/bt-p1-10.jpg`), Surenraster für Wortbedeutungen (`$W/jv/O1.jpg`), Gebetszeiten der Verwaltung als Weiche (`$W/jv/G2.jpg`).
- **Verworfen:** „Was ansteht“ der Lehrkraft umsortieren – die Reihenfolge ist in `anstehend.ts` Absicht. Dazu alles, was unter „Schon erledigt“ steht.

---

# Sofort durch die Leitung

Grundlage: Code gelesen, Belegbilder der stärksten Befunde angesehen. Messwerte stammen von der Jury; ich habe nichts gebaut, nichts gestartet und keine Tests ausgeführt.

**Liegt schon im Arbeitsbaum – ansehen, prüfen, committen**
1. Nachtwechsel ohne Blitz: `nacht.css`, `max(0px, var(--wisch))`.
2. Leiste in „Mein Bereich“ über der Fliesenkante: `bereich.css`, `z-index: 2` (vorab, Datei von C).
3. Fuß und Daumenleiste gehen mit der alten Seite: `SeitenUebergang.tsx`, `globals.css`, `Footer.tsx`, `DaumenleisteLive.tsx`.
4. Karte → Detail: `.detail-karte` in `globals.css`, `DetailKopf.tsx`, `Eintrittskarte.tsx`. Soll laut Jury: Titel nach etwa 500 statt 850 ms lesbar (`$W/jbew/fix-karte2.jpg`).
5. Aufmacherbild und Nachrichtenwand mit Höhe: `Aufmacher.tsx` (vorab, Datei von A). Vorschlag für einen Test: Breite des Dings größer als 0.
6. Reihenteppich: `formular.css`, `Safteppich.tsx` (vorab, Dateien von C).
7. Surenname in der Randspalte: `SurenKopf.tsx` (vorab, Datei von B). Tesbih-Bühne: `Tesbih.tsx`. Startleiste ab 48rem: `kopfzeile.css` (vorab, Datei von A).

**Echte Fehler, noch offen**
1. **„Weiter mit“ verschwindet weiter im ersten Bild** (`$W/jbew/w-alle.jpg`): `nav[data-weiter]` liegt in `main`, aber außerhalb von `data-seite`, und trägt kein `data-geht`. Betroffen ist jeder Klick auf einen anderen Verweis, solange die Fläche im Bild ist. Lösung: `data-geht="weiter"` in `WeiterMit.tsx` (vorab, Datei von B) und `weiter-alt` neben `fuss-alt` in `globals.css`. Der Weg durch die Tür ist nicht betroffen: `tor.css` nimmt dort alle Namen weg.
2. **Browser-Zurück ist ein harter Schnitt** (`$W/jbew/zurueck-tel.jpg`): `SeitenUebergang.tsx` behandelt nur Klicks. Prüfen, ob `popstate` mit Gegenrichtung möglich ist, ohne die gemerkte Rollstelle zu verlieren; sonst in ADR 0055 als Grenze festhalten.
3. **Anzeige „Aktuell“:** `components/website/anzeige/AnzeigeLive.tsx` überspringt `gunes`. Zwischen Sonnenaufgang und Dhuhr steht deshalb Imsak als laufende Zeit. Das ist eine Lesart und keine Gestaltungsfrage: entscheiden, dann mit der Leiste angleichen.
4. **`/nachrichten` bei 390 px:** Die Karten „Aus dem Dachverband“ zeigen leere weiße Fläche (`$W/jbew/r-nachr.jpg`). Ursache nicht geklärt; Dateien `components/website/dachverband/**` (vorab klären, danach B).
5. **`/en/events`:** Termine erscheinen auf Deutsch. Prüfen, ob die englische Fassung in den Beispieldaten fehlt oder der Rückfall falsch greift.

**Gemeinsame Dateien: `globals.css`, Kopf, Fuß, `ornament/`**
1. **Klappfelder im Kopf** (`$W/jbew/mega-wechsel.jpg`): `.klappfeld` hat nur eine Bewegung beim Öffnen; Wechseln und Schließen sind hart, weil `KopfMenues.tsx`, `Sprachwahl.tsx` und `KontoMenue.tsx` über `hidden` schalten. Beim Wechsel steht das Feld sofort, nur Glasur und Punkte kommen mit `auftritt`. Schließen mit Deckkraft und kleinem Weg in `--dauer-rueckmeldung`, `--ease-austritt`, `display` mit `allow-discrete` nach dem Vorbild der Dialogregeln in derselben Datei.
2. **Ein Aufklapper für alle `details`** (`$W/jbew/faq-auf.jpg`): gemeinsame Klasse in `globals.css` mit `interpolate-size` und `::details-content`. Öffnen `--dauer-wechsel` und `--ease-eintritt`, Schließen `--dauer-rueckmeldung` und `--ease-austritt`, das Plus im selben Takt, abgesichert mit `@supports`. Einsetzen in `TextBloecke.tsx`, `hadsch-umra/Fragen.tsx`, `spenden/Zwecke.tsx`, `KalenderAbo.tsx`, `ueber-uns/page.tsx`, `ramadan/page.tsx`, `quellen/page.tsx`. `.fuss-klappe` (`gabe.css`, heute `--dauer-moment`) und `.klappblatt` (`bereich.css`) auf dieselben Werte (alles vorab, weil B und C diese Dateien übernehmen; D nutzt die Klasse).
3. **Knöpfe und Textverweise** (`$W/jbew/h-knopf.jpg`): eine gemeinsame Antwort. Der Grund geht eine Grün-Stufe weiter, der Pfeil rückt 0,25rem mit `--dauer-wechsel` und `--ease-feder`, bei `dir="rtl"` gespiegelt.
4. **Linie der Abschnittsköpfe:** in `Abschnittskopf.tsx` rollgebunden wachsen lassen (`fuge-waechst`), damit auch ruhige Seiten eine leise Bewegung haben. Nicht auf den vier Seiten aus B1, dort genügt die eine Geste.
5. **Fuß ohne Ruck** (`$W/jo/endemd.jpg`): Fliesenkante und Spiegelung der Wortmarke ohne `mask` und Filter zeichnen. Die Jury maß 26 % verlorene Bilder ohne Masken und Filter im Fuß. Gemeinsames Ziel mit B3: unter 5 %.
6. **Nachtfassungen** (`$W/bt-n3-7.jpg`): Seekarte `/hadsch-umra`, Brief `/kontakt`, Holzwand `/vorstand` und Salbeiband `/kalender` stehen nachts als Tagflächen. Nachtwerte in `nacht.css`.
7. **Lern-App auf breiten Schirmen:** Der Rahmen folgt nicht der Großbild-Regel in `globals.css`; das Logo springt zwischen Website und Lern-App von 272 auf 640 px. Rahmen in die Regel aufnehmen.
8. **`/kalender` am Großbild** (`$W/bt-y3-0.jpg`): Sterne im Monatsblatt auf höchstens 4rem begrenzen (vorab, falls die Regel in `haus.css` oder `werkstatt.css` liegt; beide Dateien gehören B).
9. **Bewegungsregister** in `tests/unit/bewegung-regeln.test.ts`: absehbar neu sind `torweg-leiste` (A), der Ersatz für `haus-buch` (B), das Ausrollen des Teppichs und der Auftritt der Aufgabe (C) und der Modulwechsel (D). Endgültige Namen nennen die Blöcke im Bericht.