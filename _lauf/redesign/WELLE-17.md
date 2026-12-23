# Welle 17: Flüssig bis zur letzten Seite, Dinge mit eigenem Handwerk

Grundlage: fünf Urteile am fertigen Bau (Fluss, Wege am Telefon, Momente, Anmeldebereiche, breite Schirme und Nacht). Alle Messwerte
stammen aus diesen Urteilen. Wo „nachstellen“ steht, hat die Regie den Befund nicht selbst im Code gefunden: zuerst nachstellen, dann bauen.

Schon fertig und nicht neu zu bauen: Eintrittskarte, Wochenteppich, Sofortsuche, Nischenwand, Kalenderblatt, Umschläge auf dem Pult,
Fliesenkante beim Seitenwechsel, Kopfmenüs am Rechner, Öffnen des Telefonmenüs, die Idee des Tors.

`$W` = `/tmp/claude-0/s/725061688166/scratchpad/werkzeug`

## Regeln für diese Welle

- LEITFADEN und ADR 0055 gelten ganz. Beim Rollen bewegen sich nur `translate`, `scale`, `rotate`, `transform`, `opacity`; `visibility`
  steht in einer eigenen Animation. Aufdecken heißt Fenster (`overflow: clip`) und Gegenbewegung, nie Maske oder `clip-path`.
- Vorhandene Keyframes zuerst (`gleitet-herein`, `fuge-waechst`, `auftritt`, `stein-setzt`, `kachel-waechst`, `schiebefenster`,
  `schiebefenster-gegen`). Neue Namen meldet der Block, die Leitung trägt sie in `tests/unit/bewegung-regeln.test.ts` ein.
- Die Endlage steht in der Grundregel. Ohne `animation-timeline`, bei reduzierter Bewegung und im Druck ist jedes Bild fertig.
- **Neu:** je Seite höchstens ein Bogen als Behälter. Ist der Inhalt selbst das Bild, entfällt der Bogen im Seitenkopf
  (`$W/jm-koepfe.jpg`: 16 gleich gebaute Köpfe).
- Texte in de, tr, en (Lern-App: de, tr, ar). In den Hauptdateien `messages/{de,tr,en}.json` nur kleine Ersetzungen. Nichts über die
  Gemeinde erfinden.
- Anker, `id`, `data-*`, `aria-*` und Überschriften bleiben. An diesen hängt die Selbstpräsentation: `#hero-titel`, `#buehne-gebet`,
  `#ueberblick-titel`, `#gz-naechstes`, `#kalender-besondere`, `#kalender-hinweis`, `#kalender-abo`, `#suren-titel`, `ol[data-sure]`,
  `#sprachen`, `#heute-titel`, `#anwesenheit-titel`, `#verwaltung-navigation`, `#inhalt h1`.
- Kein Bau, kein eigener Server, kein `git commit`. Zu jeder rollgebundenen Bewegung vorher und nachher `$W/ruck.cjs` bei 390×844 (4-fach
  gedrosselt) und 1440×900 (2-fach). Die Seite darf danach nicht mehr Bilder verlieren als vorher.

**Leitung vor dem Start:** Nr. 1 bis 25 unter „Sofort durch die Leitung“ erledigen, weil mehrere davon Dateien der Blöcke berühren. Danach
die leeren Dateien `app/gestaltung/{brunnen,kandil,klappe,werkstueck,karte}.css` anlegen und in `globals.css` vor `nacht.css` eintragen.

## Block H: Startseite, Über uns, Projekte

Dateien: `components/website/start/**`, `components/website/moschee/{RaumBand,Raumbild}.tsx`,
`components/website/dachverband/{DachverbandAbschnitt,DachverbandKarte,HutbaKarte}.tsx`, `components/website/ueber-uns/**`,
`components/website/projekte/**`, `(website)/page.tsx`, `(website)/ueber-uns/page.tsx`, `(website)/projekte/page.tsx`,
`app/gestaltung/{start,torweg,haus,raum,brunnen}.css`, `scripts/gestaltung/torweg.mjs`,
`messages/bereiche/{dachverband,projekte,ueber-uns}.json`.

1. **Brunnenwand am Ende der Startseite** (heute `$W/jm-2.jpg` oben rechts, `$W/jm-13.jpg`; Probe `$W/jm-probe/jm-film1.jpg` Bild 7–9, Telefon
   `$W/jm-probe/jm-film2.jpg` Bild 5–6): Unter der Predigtkarte steht eine leere Spalte, daneben laufen drei Texte.
   - *Aufbau:* Nur `variante="startseite"`. Erste Reihe: Abschnittskopf links, Predigttafel rechts, nicht mehr klebend. Darunter der Brunnen: links
     auf der Inhaltskante eine Rinne von 7rem, rechts die Gemeinschaftsthemen, je mindestens 40svh hoch. Neben jedem Thema hängt eine Schale
     (Stein in `minze`, Rand `weiss`), dazwischen läuft die Rinne. Wasser in `minze` und `weiss` auf `gruen-950`, kein Blau. Die Rinne trägt ein
     stilles Schuppenrelief. Das Wasser endet in der letzten Schale: Die Redaktion kann die Abschnitte umordnen (F-40), der Fuß folgt also nicht immer.
     Muss mit einem, zwei oder drei Themen und ohne Predigt stehen.
   - *Bewegung:* je Thema eine `view-timeline`. Das Rinnenstück ist ein Fenster, der Wasserstreifen darin läuft von `translate: 0 -100%` auf `0`
     (etwa `entry 40%` bis `cover 45%`). Ist er unten, füllt sich der Spiegel der Schale (`scale`), ein Ring läuft einmal aus (`scale`,
     `opacity`), dann beginnt das nächste Stück. Nur beim Rollen, keine Dauerschleife.
   - *Telefon:* Rinne 4rem links, Texte daneben, die Wischkarten entfallen hier. *Nacht:* Wasser in den Nachtwerten von `salbei` und `minze`.
     *Reduziert:* alles gefüllt, kein Ring.
   - Nicht: das Wort „Selsebil“, Wassergeräusch, Änderungen an den Varianten `nachrichten` und `organisation`, `data-vor-fuss` entfernen.
2. **Gang durchs Tor entlasten** (`$W/jf-start-r.jpg`, `$W/jn-tw.jpg`): Bei 1440×900 kostet jedes Bild zwischen 0,8 und 1,7 Fensterhöhen 39 ms;
   ohne Tor und Bogenschnitt sind es 16,7. Bei 1920 px gehen stellenweise 57 bis 76 % der Bilder verloren.
   - *Ursache:* `.tor-halt > .portal` wächst bis zum 15-Fachen und bleibt sichtbar, `.tor-fenster` behält `clip-path` und Laibung auch, wenn der
     Bogen längst größer als das Fenster ist.
   - *Bau:* (a) Portal ab der Stelle, an der der Bogen das Fenster füllt, in eigener Animation `visibility: hidden` (Vorbild
     `torweg-karte-da`). (b) `.tor-fenster` ab `BIS` = 88 % `clip-path: none`, `::after` mit der Laibung aus. (c) Beide Stützstellen rechnet
     `torweg.mjs`, nicht von Hand. Füllpunkt gerechnet etwa 74 % bei 1440×900, 80 % bei 2560×1440, 68 % bei 390×844: Den spätesten Wert nehmen
     und am Bild prüfen, dass nie eine Kante aufblitzt. (d) Ab 1920 px zeichnet `RaumBand` weniger Teile (Flechtmuster als eine Kachel statt
     vieler Pfade), das Bild bleibt gleich.
   - *Ziel:* unter 25 ms je Bild bei 1440 px, höchstens ein Viertel der heutigen Verluste bei 1920 und 2560 px. Zurückrollen ebenso prüfen.
3. **Zeitreise auf „Über uns“** (`$W/jn-n-ueber-1440.jpg`, `$W/jn-n-ueber-1440.jpg.05.jpg`): Nachts ist der Himmel hinter „2008“ eine leere
   mittelgrüne Fläche, davor stehen weiße Häuser. Bei 2560 px gehen 28 bis 48 % der Bilder verloren, weil `.arkade-himmel` über alle Stationen
   reicht und mitfährt.
   - *Bau:* Der Himmel steht still und ist nur so groß wie die Bühne: vier gemalte Flächen übereinander (Nacht, Dämmerung, Morgen, Tag). Beim Rollen
     blendet nur `opacity` an der Zeitleiste `--arkade` um; `Nachtsterne` liegen auf der ersten Fläche. `.reise-morgenrot` geht in Dämmerung und Morgen auf.
   - *Nacht:* Es bleibt Nacht, `gruen-950` nach `zypresse`, Sterne über den ganzen Weg. Hauswände gedämpft (`minze` statt `weiss`), die Fenster in
     `lampe` leuchten mit kleinem Hof. Schrift hell, 4,5:1. *Reduziert:* Stationen untereinander wie heute, jede auf ihrer Fläche.
   - Reihenfolge, Texte und Zeichnung der Stationen bleiben.
4. **Lesebändchen in der Koran-Kachel**: Wer liest, soll von der Startseite in einem Tipp zurück an seine Stelle kommen (`$W/jw-w-yasin2.jpg`).
   Die Stelle liegt schon auf dem Gerät (`SPEICHER.weiterlesen`, `quran/leser-typen.ts`, nur lesen).
   - *Aufbau:* In der Kachel „Koran“ (`Ueberblick.tsx`) hängt oben ein goldenes Band herein, daneben eine Zeile „Yaseen · Vers 34“ als eigener
     Verweis (≥ 48 px, über dem Kachelverweis). Ohne gespeicherte Stelle bleibt die Kachel wie heute. Der Platz ist von Anfang an reserviert,
     nichts verschiebt sich.
   - *Bewegung:* Das Band fällt einmal herein (`translate`, `--dauer-geste`, `--ease-eintritt`), wenn die Kachel ins Bild kommt. *Reduziert:* Es hängt.
   - *Technik:* kleine Insel ohne `next-intl`; Texte, Namen und Adressmuster kommen vom Server wie in `quran/Weiterlesen.tsx`.
   - Nicht: eine Zeile in die Bühne einfügen; das verschiebt die Maße des Torwegs.
5. **Kacheln „Was Sie hier finden“** (`$W/jn-start-2560.jpg.02.jpg`, `$W/jn-start-820.jpg.03.jpg`): Bei 2560 px beginnt der Text 40 px vom Fensterrand,
   die Überschrift darüber bei 272 px.
   - *Bau:* Die Kachelflächen reichen weiter bis zum Rand, Schrift und Bild beginnen auf der Inhaltskante (Innenabstand wie bei `Direktziele`), die
     rechte Spalte spiegelbildlich. `Kachelbilder` wachsen mit der Kachel. Bei 820 px darf der Pfeil der Lern-App-Kachel nicht angeschnitten sein.
6. **`/projekte` im Hochformat** (`$W/jn-projekte-820.jpg`): Zwischen 48 und 64rem im Hochformat steht der Bogen klein neben viel Leere (rund 600 px).
   Dort gilt die Telefonfassung: Zeichnung oben haftend (45svh), Meilensteine darunter. Querformat und Rechner bleiben.

## Block I: Koran, Kalender, Hatim, Wissen

Dateien: `components/website/{ramadan,kalender,quran,wissen,weiter}/**`, `components/website/hatim/**` ohne `HatimRing.tsx` (gehört der Verwaltung),
`components/website/WeiterMit.tsx`, `(website)/{ramadan,kalender,hatim,quran,islamisches-wissen}/**`,
`app/gestaltung/{werkstatt,wissen,kandil,klappe}.css`, `messages/bereiche/{ramadan,kalender,hatim,quran,wissen}.json`.

1. **Kandil: Lampen für die besonderen Nächte** (heute `$W/jm-14.jpg` unten rechts, `$W/jm-12.jpg` unten; Probe `$W/jm-probe/jm-film1.jpg` Bild 1–2,
   Telefon `$W/jm-probe/jm-film2.jpg` Bild 1): „Besondere Nächte und Tage“ auf `/ramadan` zeigt zufällige Fliesen, die der Kadir-Nacht ist halb leer.
   - *Aufbau:* neuer Baustein `kalender/Kandil.tsx`. Statt der Fliese hängt je Tag eine gelochte Messinglampe (`gold`, `gold-tief`, Löcher
     `lampe`) an einem Faden. Lochung je nach Tag: Acht-, Zehn- oder Zwölfstern oder Raute, Kadir-Nacht am dichtesten. Pfade aus `lib/ornament/stern.ts`.
     Kein Fünf- und kein Sechsstern; die Probe zeigt beim Beginn des Ramadan einen Fünfstern, der nicht bleibt.
   - *Licht:* hinter der Lampe eine Scheibe aus vier bis fünf Ringen mit 12 bis 16 Lochbildern, nach außen auslaufend. In der Probe liegen die Sterne
     hinter Datum und Namen: Hier endet das Licht über der Ziffer, hinter Text liegt nichts.
   - *Bewegung:* Beim Hereinrollen gehen die Lampen nacheinander an (`opacity`), die Scheibe dreht sich über den Weg durchs Fenster um etwa 48°,
     Nachbarn gegenläufig. Ganz hell ist nur die nächste anstehende Nacht; mit Zeiger auf einer Karte ist diese hell, die übrigen gehen auf 15 %.
   - *Telefon:* Wischreihe bleibt, `view(inline)`: die mittlere Karte hell, die Nachbarn auf 15 %. *Nacht:* unverändert, die Fläche ist schon dunkel.
     *Reduziert:* Lampen an, Scheiben still.
   - *`/kalender`:* In `NaechsterTag` trägt eine große Lampe die Zahl der Tage auf einer dunklen Platte, ein Kranz aus 30 Löchern leuchtet um so
     viele, wie von den letzten 30 Tagen vergangen sind; die Sternreihe darunter entfällt. Der Satz „noch 12 Tage“ bleibt Text. In der Liste
     „Besondere Tage“ stehen kleine Lampen statt Fliesen.
2. **Cüz-Kasten mit Perlmutt auf `/hatim`** (`$W/jm-12.jpg` oben, Probe `$W/jm-probe/jm-probe.png` unten): Heute zeigt der Kopf ein Regal im Bogen, gleich
   darunter dasselbe Regal noch einmal, danach drei nackte Ziffern.
   - *Aufbau:* Ein Kasten aus dunklem Holz (gemischt aus `gold-tief` und `gruen-950`) ersetzt Kopfbogen und Regal. Darin 30 Betten in Sternform, je Bett
     der Verweis in den Koran-Leser wie heute (`aria-label` und Stand als Wort bleiben). Frei: leeres Bett mit Goldrand und Ziffer. Übernommen:
     gestrichelter Umriss. Gelesen: Stern aus Perlmutt, 16 Facetten nur in `weiss`, `minze`, `gruen-50`, `lampe` (die rosa Töne der Probe entfallen).
     Die Legende erklärt alle drei.
   - *Ablauf „So machen Sie mit“:* Ab 64rem haftet links ein kleiner Kasten, rechts stehen die drei Schritte je etwa 60svh hoch. Schritt 1: Der Deckel
     hebt sich (`transform`, `perspective`). Schritt 2: Ein Band steigt heraus. Schritt 3: Es kehrt zurück, ein Stern setzt sich (`stein-setzt`),
     drei Facettengruppen schimmern einmal nacheinander (`opacity`). Zeitleiste je Schritt, `timeline-scope` am gemeinsamen Rahmen.
   - Dieser kleine Kasten trägt keine Zahlen. Den echten Stand zeigt nur der große.
   - *Telefon:* Kasten fünf mal sechs Betten, jedes ≥ 48 px; im Ablauf haftet der kleine Kasten oben auf 45svh. *Reduziert:* Kasten offen, Schritte als Liste.
     *Nacht:* Holz bleibt dunkel, Perlmutt eine Stufe gedämpft.
   - `/hatim/[id]` nutzt dieselben Bausteine: Übergang Karte → Detail (`data-morph="ring"`) mitprüfen.
3. **`/quran` am Telefon ruhig und mit der eigenen Stelle zuerst** (`$W/jw-w-yasin2.jpg`, `$W/jw-w-fenster.jpg` Bild 1):
   - Die 114 Linien `suren-mass` wachsen unter 48rem nicht mehr: Regel in `werkstatt.css` auf `width >= 48rem` begrenzen, den Beobachter in `SurenSuche.tsx`
     dort gar nicht starten. Messung: 12 bis 33 % verlorene Bilder mit, 2 bis 6 % ohne.
   - Unter 48rem steht „Weiterlesen“ direkt unter Titel und Einleitung, vor dem Pfeilerbild: eine flache Karte mit Name, Vers und Pfeil. Die Reihenfolge ist
     immer gleich, auch ohne gespeicherte Stelle, damit beim Laden nichts springt.
4. **Buch auf der Themenseite** (`$W/jn-wissen-2560.jpg.00.jpg`, `$W/jn-buch.jpg`): Die rechte Seite steht wie ein Segel schräg über dem Buch und verdeckt den Kopf.
   - *Bau* (`wissen.css`): Startwinkel −35° statt −78°, `perspective` deutlich größer (etwa 220rem), Ende bei `entry 60%`. Ist beim Laden mehr als die Hälfte
     des Buchs sichtbar, steht es offen. Ein Schatten auf der linken Seite geht mit dem Blatt mit (`opacity`). `.aufschlag-folgt` bis 30ch.
   - *Liste darunter* (`$W/jm-14.jpg` unten links): Der Satz, dass der vollständige Text folgt, steht einmal als Legende. In den Zeilen reicht ein Zeichen: voller Punkt =
     Text da, hohler Punkt = Text folgt; für Leseprogramme bleibt der Satz je Zeile.
5. **Ende der Islam-Seiten als Einband mit Klappe** (`$W/jm-v3.jpg`, `$W/jm-v5.jpg`): 25 Seiten enden mit derselben Tür. Osmanische Bände haben eine Klappe, die sich
   um den Schnitt legt; das erste Wort des nächsten Blatts steht schon unter dem Text (so ist „Weiter mit“ begründet, siehe `WeiterMit.tsx`).
   - *Aufbau:* nur `bereich="islam"`, die übrigen behalten die Tür. Rechts liegt ein Einband (`zypresse`, Goldlinie, ein Achtstern), seine Klappe ist zu. Links bleiben
     „Weiter mit“, Titel, Beschreibung und der eine Verweis über die ganze Fläche.
   - *Bewegung:* Beim Heranrollen öffnet sich die Klappe (`rotateY`, zwei Flächen mit verdeckter Rückseite, Ende bei `cover 45%`), dahinter liegt der Gegenstand der
     Zielseite aus `weiter/Gegenstand.tsx`. *Telefon:* Einband oben, Text darunter. *Nacht:* wie Tag, Papier in Nachtwerten. *Reduziert:* offen.
   - Der Verweis trägt hier kein `data-tor`; es gilt der normale Seitenwechsel. `gabe.css` und `tor.css` nicht anfassen, Eigenes in `klappe.css`.
   - Dazu entfällt der Kopfbogen auf `/kalender` und `/islamisches-wissen` (die Seite lässt `seite` am `PageHeader` weg), weil dort direkt darunter das eigentliche Bild steht.

## Block J: Organisationen, Anmeldung, Termine, Spenden, Suche

Dateien: `components/website/{organisation,veranstaltungen,spenden,formulare}/**`, `components/formular/**`,
`components/website/suche/{SucheFormular,Direktziele,Trefferliste,TitelTrefferliste,TrefferGruppe}.tsx`, `lib/suche/**`, `app/suchindex/**`,
`components/website/gebetszeiten/GebetszeitenSeite.tsx`, `(website)/{organisationen,veranstaltungen,spenden,suche,gebetszeiten}/**`,
`(website)/bildung/voranmeldung/**`, `app/gestaltung/{formular,gabe,woche,werkstueck,karte}.css`,
`messages/bereiche/{organisationen,voranmeldung,formulare,spenden,suche,gebetszeiten}.json`.
(`Suchfenster.tsx`, `SucheLeer.tsx`, `Sofortliste.tsx` und `suche.css` gehören der Leitung.)

1. **Werkstück: Die Organisation baut ihr Handwerk** (heute `$W/jm-v2.jpg`, `$W/jm-v6.jpg`; Probe `$W/jm-probe/jm-film1.jpg` Bild 3–7, Telefon `$W/jm-probe/jm-film2.jpg`
   Bild 2–4): Alle vier Seiten sind rund acht Schirme lang und gleich gebaut; die Aktivitäten sind vier Sterne mit Text.
   - *Aufbau:* neuer Baustein `organisation/handwerk/Werkstueck.tsx`, `Handwerk.tsx` bleibt unverändert (viele nutzen es). Im Abschnitt Aktivitäten haftet ab 64rem links ein
     Rahmen (etwa 70svh), rechts stehen die Aktivitäten je etwa 40svh. Jede bringt den nächsten Teil des Stücks; nach der letzten ist es fertig. Zahl der Teile =
     Zahl der Aktivitäten aus dem Seiteninhalt.
   - *AT, Holztür:* Fünfecke schieben sich von den Seiten herein, Perlmuttstücke von oben, zuletzt der Goldstern (`kachelFelder('tuer72', …)` aus `lib/ornament/geometrie.ts`).
     *KT, Papierschnitt:* Das gefaltete Blatt klappt mit `scaleX` auf, die drei vorhandenen Lagen `kaati-*.svg` nacheinander, keine neuen Blumen.
     *GT, Kilim:* Streifen aus `kilim.svg` laufen abwechselnd von links und rechts ein. *KGT, Ebru:* erst Tropfen in den Farben der Gruppe (`scale`), dann zieht ein Kamm
     darüber und gibt `ebru.webp` frei (Fenster und Gegenbewegung).
   - *Bewegung:* höchstens zehn bewegte Lagen, nicht einzelne Pfade. `view-timeline` je Aktivität, `timeline-scope` am Rahmen, wie beim Jahresrad.
   - *Telefon:* Rahmen haftet oben auf 40svh, Texte laufen darunter; die Wischkarten entfallen. *Nacht:* Holz und Papier in Nachtwerten, KT-Violett und KGT-Magenta wie heute.
     *Reduziert:* fertiges Stück.
   - *Kürzen:* Mission und Vision ab 64rem nebeneinander, Öffnungszeiten zum Programm. Ziel: höchstens sechs Schirme bei 1440×900. Alle Texte bleiben.
   - Reihenfolge des Baus: AT, dann GT, KT, KGT. Lieber zwei gute Stücke als vier halbe; wer noch keins hat, behält die heutige Fassung.
2. **Voranmeldung: kürzer, und die Schultasche packt sich** (`$W/jw-w-form-390.jpg`): Am Telefon steht über jedem Schritt derselbe Testkasten, der Titel erscheint doppelt, „Weiter“
   liegt bei 1.650 bis 2.735 px.
   - Ab Schritt 2 beginnt der Bildschirm mit der Schrittzeile. Der Testhinweis ist dann eine Zeile zum Aufklappen (`details`; `role="note"` und `id="formular-testversion"` bleiben).
     Die Beispiel-IBAN steht nur im Schritt „Beitrag“, direkt am Feld.
   - Hat ein Schritt nur eine Gruppe, entfällt am Telefon die zweite Überschrift sichtbar (`legend` bleibt für Leseprogramme). Männlich/Weiblich nebeneinander. „Zurück“ klein links neben
     „Weiter“ (≥ 48 px, Beschriftung bleibt).
   - Schrittmarken: erledigt immer `zypresse` mit Häkchen, aktuell `gold`, kommend blass. Die bunte Reihe `GLASUR` entfällt, sie sah nach Bedeutung aus.
   - *Schultasche* (`Zierden.tsx`): Mit jedem Schritt kommt ein Ding hinein: Namensschild, Heft, Stift, Lineal, Brotdose, zuletzt schließt die Klappe. Ohne Beitrag sind es vier
     Schritte: Namensschild, Heft mit Lineal, Stift, Klappe. Am Rechner steht sie anstelle des Mosaiks unter der Schrittliste, am Telefon klein (4,5rem) neben der Schrittzeile.
     Heft in `salbei` statt `kobalt`.
   - *Bewegung:* Das neue Ding fällt hinein (`translate`, `rotate`, `--ease-feder`), gesteuert über `--schritt` in `formular.css`, ohne Skript. „Zurück“ hebt es wieder heraus.
     *Reduziert:* Es liegt sofort darin. Die Erfolgsseite zeigt die geschlossene Tasche.
   - Prüfen: `tests/e2e/formular-voranmeldung.spec.ts`, auch Fehlerfall und ohne JavaScript.
3. **Termin im Detail und der Weg dorthin** (`$W/jw-w-termin2.jpg`):
   - Am Telefon stehen Tag und Uhrzeit unter Ort und Zielgruppe, außerhalb des ersten Bildschirms. Neue Reihenfolge unter 64rem: Titel, Abriss, Knöpfe, dann Ort und Zielgruppe. Ab 64rem bleibt
     die Karte, wie sie ist. Eigenes CSS in `karte.css` (`haus.css` gehört Block H).
   - Der Knopf für den Kalender fehlt in der Vorführung. Bedingung in `[slug]/page.tsx` Zeile 333: `ohneLaufzeitDatenbank() && !vorfuehrung()`; `ohneLaufzeitDatenbank()` selbst nicht ändern,
     drei weitere Stellen nutzen es. Er wird der goldene Hauptknopf unten im Abriss. Die Leitung prüft im Vorführ-Bau, dass `/api/ical/de/veranstaltung/<slug>` mit 200 antwortet; sonst bleibt er weg.
   - *Bewegung:* Beim Antippen löst sich der Abriss an der gelochten Naht (`rotate` 2°, `translate` 8 px) und federt zurück (`--ease-feder`). Kein Satz „gespeichert“, das weiß die Seite nicht.
     *Reduziert:* keine Bewegung.
   - Ohne hinterlegte Anschrift heißt der Verweis „Anfahrt“ statt „Route anzeigen“. Auf `/gebetszeiten` kommt unter die Zeiten eine Zeile „Fatih-Moschee Wetzlar · Jetzt geöffnet“ zu `/kontakt#karte`
     (Stand aus `fuss/JetztGeoeffnet.tsx`, nur einbinden).
   - Termine im Wochenteppich (`Wochenband.tsx`) bekommen `data-morph-karte` und `data-morph="titel"`, damit der Titel in die Karte wandert (`$W/jf-z-woche-t.jpg`).
4. **Spenden: drei Schlitze im Stein** (`$W/jw-w-spende.jpg`): Der erste Bildschirm hat einen einzigen Knopf „Schreiben Sie uns“. Zakat, Fitra und Kurban kommen erst nach fünf Schirmen.
   - *Aufbau:* Im Kopf stehen direkt unter der Überschrift drei Wege als Münzschlitze im Stein, am Telefon untereinander, je ≥ 56 px hoch: „Für unsere Moschee“ (mit Bankverbindung `#spenden-bank`, sonst
     `/kontakt#nachricht`), „Weltweit mit Hasene“ (`#spenden-hasene`), „Zakat, Fitra, Kurban“ (Abschnitt mit der Erklärung, bekommt eine `id`). Der erklärende Text folgt danach unverändert.
   - *Bewegung:* Mit Zeiger, Fokus und beim Drücken steht über dem Schlitz eine Münze, beim Tippen fällt sie hinein (`translate` im Fenster, `--dauer-geste`). Der Sprung wartet nicht darauf.
     *Reduziert:* Münze liegt still daneben.
   - `AufAnfrage` verweist ebenfalls auf `/kontakt#nachricht`. Der Hinweis, dass Hasene-Spenden nicht an die Gemeinde gehen, bleibt wörtlich.
5. **Trefferseite der Suche** (`$W/jw-w-spende2.jpg`): „cuma“, „adresse“ und „Kurse für Kinder“ haben beim Tippen einen Vorschlag, die Trefferseite sagt danach „Keine Treffer“, weil sie die Stichworte nicht kennt.
   - *Bau:* Das Verzeichnis aus `app/suchindex/[datei]/route.ts` in eine gemeinsame Serverfunktion legen (gleicher Cache, gleiche Tags). `/suche` zeigt daraus zuerst Seiten und Suren als `Direktziele`,
     danach die Treffer im Text. „Keine Treffer“ nur, wenn beides leer ist. Doppelte Ziele einmal.
   - *Kopf mit Begriff am Telefon:* eine Zeile mit Feld und Lupe im Feld, Schrift so groß, dass 20 Zeichen passen; Filter klein darunter. Das erste Ergebnis beginnt über 400 px (heute 540).
   - Stichworte ergänzen: deutsch lernen, Öffnungszeiten, beten, heute, Parkplatz, Hochzeit, kuran kursu. Nur zu Seiten, die dazu wirklich etwas sagen; sonst weglassen.

## Block K: Lern-App, Mein Bereich, Verwaltung

Dateien: `components/lernapp/**` ohne `Rahmen.tsx`, `lib/lernapp/**`, `app/lern-app/**`, `components/{mein-bereich,unterricht}/**`, `(konto)/mein-bereich/**`,
`components/verwaltung/{uebersicht,freigaben,shell}/**`, `components/verwaltung/lernen/AufnahmeKarte.tsx`, `verwaltung/(geschuetzt)/page.tsx`,
`verwaltung/(geschuetzt)/{eingaenge,freigaben}/**`, `server/queries/verwaltung/uebersicht.ts`, `app/gestaltung/{lernapp,aufgabe,bereich,unterricht,verwaltung,listen}.css`,
`messages/lernapp/*`, `messages/bereiche/{mein-bereich,kinder,unterricht}.json`, `messages/verwaltung/{uebersicht,eingaenge,freigaben,medienwahl}.json`, zugehörige Tests unter `tests/unit/lernapp`.

1. **Lernpfad flüssig am Telefon** (Messung `$W/jb-wisch.cjs`): Beim Rollen gehen 11 bis 16 % der Bilder verloren. Ohne die geknüpften Läufer sind es 9,7 %, ohne Läufer, Kopf und Masken 6,9 %.
   - *Ursache im Code:* Jede Station trägt bis zu zwei Leinwände, die immer für 1.400 px Höhe gezeichnet und dann abgeschnitten werden (`LAEUFER` in `LernpfadInsel.tsx`).
   - *Bau:* je Motiv einen Rapport einmal zeichnen und als wiederholte Kachel legen, statt einer langen Leinwand je Station; gleiche Motive teilen sich das Bild. Stationen außerhalb des Fensters mit
     `content-visibility: auto` und einer Höhe nach Zahl der Lektionen. Danach Masken und Kopf einzeln messen. Der Teppich sieht gleich aus, auch von rechts nach links.
   - *Ziel:* höchstens 6 %. Gleicher Lauf vorher und nachher, Werte ins Ergebnis.
2. **Lektionsende: weiter statt zurück** (`$W/jb-end-ende.png`): Der einzige Knopf heißt „Zum Lernpfad“. Das neue Abzeichen liegt unter Tagesziel und Lampen, außerhalb des Bildschirms.
   - *Bau:* `fertig()` in `UebenInsel.tsx` kennt über `folge()` schon die nächste Lektion. Daraus der goldene Knopf „Weiter: <Titel>“ direkt unter den XP, „Zum Lernpfad“ als leiser Verweis daneben
     (Beschriftung bleibt, `lektion.spec.ts` hängt daran). Ohne Titel „Weiter zur nächsten Lektion“, ohne nächste Lektion wie heute.
   - *Reihenfolge:* Titel, Knopf, neues Abzeichen, Tagesziel, Lampen. Bei 390×844 sind Knopf und Beginn der Nische im ersten Bildschirm.
   - *Bewegung:* Das Abzeichen fällt in seine Nische und setzt sich (`stein-setzt`), danach geht die Lampe des Tages an. Der Knopf steht von Anfang an fest. *Reduziert:* alles steht. Fokus bleibt auf der Überschrift.
     Auf Arabisch die Richtung prüfen.
3. **Aufgaben, die man wirklich lösen kann** (`$W/jb-lek.jpg`):
   - *Fehler:* `gemischteIndizes` (`engine/zufall.ts`) verbietet die Ausgangsreihenfolge. Bei zwei Antworten steht die erste deshalb immer an zweiter Stelle, bei drei nur in einem von sechs Fällen vorn. Für Auswahlfragen eine
     zweite Funktion ohne dieses Verbot: `auswahl`, `luecke`, `dialog`, `hoeren_waehlen`, `schrift_wahl`, `schrift_ar`, `geschichte`, `harakat`, `lesen_fragen`, `bild_wort`, `fallfrage`; `koran_wort` und `wortbank` prüfen.
     Beibehalten bei `satzbau`, `reihenfolge`, `paare`, `zuordnen`. Anzeige und Auswertung müssen dieselbe Funktion nutzen. Neuer Test: Über 1.000 Schlüssel liegt jede Stelle nahe bei 1/n.
   - *Stumme Aufgaben:* 4.105 von 34.465 Aufgaben zeigen „Audio folgt“, betroffen sind 1.644 von 2.189 Lektionen. Beim Zusammenstellen der Lektion weglassen (`istHoerTyp` ohne `hatAudio`, wie in `engine/einstufung.ts`), am Ende eine leise
     Zeile „2 Hörübungen kommen später dazu“. Bliebe eine Lektion leer, bleibt sie, wie sie ist. Inhaltsdateien nicht ändern.
4. **Übersicht für Imam und Bildung** (`$W/jb-b2.jpg`, `$W/jb-b1.jpg`, `$W/jb-bp.jpg`): Der Imam sieht „3 Vorgänge“ (Tickets) und eine einzige Platte, während 3.316 Freigaben offen sind.
   - Neuer Umschlag „Freigaben“ auf dem Pult mit der Zahl der Stücke, die diese Person prüfen darf; große Zahlen als „200+“. Für die Bildung der Umschlag „Voranmeldungen“.
   - `GRIFFE` in `Startwand.tsx` um Prüfen, Besondere Tage, Islamisches Wissen und Koran erweitern, damit der Imam vier Platten hat. Recht je Griff wie auf der Zielseite; keine Rolle bekommt neue Rechte.
   - Bildung: Zeile „Heute im Unterricht“ mit den Gruppen des Tages, sonst dem nächsten Unterrichtstag.
   - Übersicht und Seitenleiste nennen dieselbe Zahl: eine gemeinsame Zählung statt `KENNZAHL_MODULE` hier und `HANDLUNGS_MODULE` dort. `tests/unit` zu `sichtbareGriffe` anpassen.
5. **Anwesenheit am Telefon: ein Kind, eine Zeile** (`$W/jb-l1.jpg` Spalte 4): Je Kind stehen vier große Knöpfe in zwei Reihen; bei zehn Kindern sind das rund vier Schirme.
   - *Aufbau unter 40rem:* links Stern und Name, rechts vier Zeichen, je 48 × 48 px (Häkchen, Uhr, Brief, Strich). Jedes ist weiter ein Optionsfeld mit seinem Wort als Namen, die Legende steht einmal darüber. Der gewählte Stand
     erscheint zusätzlich als Wort unter dem Namen, nie nur als Farbe. Reicht die Breite nicht (360 px), rückt der Name in eine eigene Zeile darüber.
   - Klebender Balken unten, über der Daumenleiste: „8 von 10 eingetragen“, „Alle da“, „Anwesenheit speichern“. `useLeistenAbstand` wie bei den Editoren, `aria-disabled` statt `disabled`.
   - *Bewegung:* Der Stern des Kindes in der oberen Reihe leuchtet mit `--ease-feder` auf. *Reduziert:* Farbwechsel. Ab 40rem bleibt die heutige Fassung. `#anwesenheit-titel` bleibt.
6. **Eingänge und Freigaben: Die Entscheidung ist erreichbar** (`$W/jb-ap3.jpg` Spalte 3, `$W/jb-bp.jpg`): Der Status liegt am Telefon 5,2 Schirme tief, die Freigabe 7,5.
   - *Eingang:* klebender Balken nach dem Muster `SpeicherBalken` mit Status und „Status speichern“, bei Voranmeldungen dazu „Aufnehmen“ als Sprung zur Karte. Titel = Art und Kurs („Voranmeldung · Korankurs“), das Datum steht darunter.
   - *Freigabe:* Der Balken trägt „Voriges“, „Zur Entscheidung“, „Nächstes“. Er gibt nicht selbst frei: Religiöse Texte soll niemand freigeben, ohne unten angekommen zu sein. Das Siegel bleibt der Abschluss des Blatts.

Kleine Fehler nebenbei, alle in diesen Dateien: „bis So., 27.12..“ mit doppeltem Punkt und rechts abgeschnittene Tabelle (`unterricht/[gruppe]/lern-app`, `$W/jb-l1.jpg` Spalte 6); „öffentlich erscheint ein Platzhalter“ in
`medienwahl.json` stimmt nicht mehr, es erscheint eine Fliese. Nachstellen: Start und Konto widersprechen sich beim zweiten Faktor; der nächste Termin nennt ein abgemeldetes Kind; im Wortschatz steht „Gerade ist nichts dran“ über einem Knopf mit elf
Aufgaben; „Weiter lernen“ und „Hier geht es weiter: Einheit 1“ nennen verschiedene Ziele.

## Leitung

- **Während:** nur gemeinsame Dateien. Gemeldete Keyframes ins Register, `neu-uebersetzt.json`, LEITFADEN um die Regel „ein Bogen je Seite“ ergänzen, Klassennamen auf Eindeutigkeit prüfen.
- **Nach den Blöcken:** ein Vorführ-Bau. Prüfen bei 360, 390, 820, 1440, 1920 und 2560 px, Tag und Nacht, mit reduzierter Bewegung, auf Deutsch und Türkisch. Unit, Typen, axe, dann E2E zu Voranmeldung, Lektion, Hatim und Anmeldung.
  180 kB JavaScript je öffentliche Seite nachmessen. Erst danach Film und Aufnahmen (Nr. 26 unten) und genau ein Schub nach `main`.
- **Wenn die Zeit knapp wird:** in jedem Block von oben nach unten arbeiten und einen Punkt ganz fertig machen, bevor der nächste beginnt.

## Zurückgestellt

- **Stickerei „Ihr Platz“** neben `/mitglied-werden`, `/newsletter`, `/meldung` (`$W/jm-16.jpg`, `$W/jm-v1.jpg`): gute Idee, aber Block J ist voll. Zuerst zeigt die Schultasche, ob das Wachsen mit dem Formular trägt.
- **Lackdeckel für Nachrichten:** keine Probe vorhanden, und an den Blumen entscheidet sich alles. Neue Tulpen sind ausgeschlossen.
- **Schreibtisch auf `/islamisches-wissen`** (`$W/jm-v5.jpg`): Die Legende in I 4 löst den eigentlichen Mangel.
- **Eigene Enden für Bildung und Organisationen:** erst das Ende der Islam-Seiten ansehen.
- **`/lernen` direkt in die Kurse** (`$W/jw-w-lern3.jpg`), **Jahresrad auf `/vorstand`** (`$W/jn-rad.jpg`), **zwei Kanten in `/lern-app/de` ab 1920 px** (`$W/jn-la.jpg`), **Werkzeugleiste des Texteditors** (`$W/jb-leiste-r.png`), **Einstellungen und Medien**
  (`$W/jb-a3.jpg`): richtig, aber schwächer als alles oben.
- **Lehrplan-Planer beginnt bei heute** (`$W/jb-pl.jpg`): Nach dem Urteil kam e37eb1b5 dazu; zuerst neu ansehen.

## Verworfen

- „Was ansteht“ nach Datum sortieren: Das Eigene steht mit Absicht vor den Terminen der Gemeinde (`anstehend.ts`, schon in Welle 15 entschieden).
- „Alle Arten“ 5 gegen „6 Eingänge“: Ursache nicht belegt.
- Freigeben direkt aus einem klebenden Balken: siehe K 6.
- Lesebändchen in der Bühne der Startseite: verschiebt den Torweg, siehe H 4.
- Eine Anschrift oder Bankverbindung ergänzen: Beides muss die Gemeinde liefern.

# Sofort durch die Leitung

Nr. 1 bis 25 vor dem Start der Blöcke, Nr. 26 ganz am Ende. Reihenfolge = Gewicht.

**Seitenwechsel (`globals.css`, `SeitenUebergang.tsx`, `tor.css`, `morph.ts`)**

1. **Alte Seite scheint durch** (`$W/jf-e-news-t.jpg`, Probe `$W/jf-e-news-t-neu.jpg`): Bei Karte → Detail hat die neue Seite keinen Grund, bis etwa 510 ms liegen zwei Texte übereinander. `background: var(--color-papier)` an `::view-transition-new(seite)`
   im Block `html[data-uebergang='morph']`.
2. **Stillstand nach dem Tippen** (`$W/jf-frost.jpg`): Bis sich etwas bewegt, vergehen 470 bis 1.020 ms, bei schwachem Netz bis 1.540 ms.
   (a) `pointerdown` auf einen internen Verweis ruft `router.prefetch(ziel)`. (b) Der Verweis bekommt sofort `data-geht-hin` und die Fläche, die er unter dem Zeiger hat; ein Bild malen lassen, dann erst weiter. (c) Ist das Ziel nach 250 ms nicht da, bleibt die alte
   Seite bedienbar, ein goldener Faden wächst an der Unterkante der Leiste (`scale`), und `startViewTransition` beginnt erst mit dem Inhalt. Reduziert: nur (a) und (b).
3. **Bild des Termins verschwindet unterwegs** (`$W/jf-e-term-r.jpg`): Es fehlt etwa 430 bis 610 ms, weil `detail-karte` (Ebene 2) über `.morph` (1) liegt. Eigene Übergangsklasse mit Ebene 3 nur für das Bild des Termins (`morph.ts`, `Eintrittskarte.tsx`, `NaechsterTermin.tsx`, `TerminZeile.tsx`).
4. **Geister bei Verweisen ohne Karte** (`$W/jf-z-woche-t.jpg`, `$W/jf-e-start-r.jpg`, Probe `$W/jf-e-start-r-neu.jpg`): feste Übergangsnamen im `style` nur gelten lassen, wenn `data-uebergang` gesetzt ist:
   `html[data-richtung]:not([data-uebergang]) [data-seite] [style*='view-transition-name'] { view-transition-name: none !important }`.
5. **Zwei Korantexte durchscheinend übereinander** (`$W/jf-e-blatt-r.jpg`, `$W/jf-e-blatt-t.jpg`): Beim Wechsel von Sure zu Sure liegen 190 bis 360 ms lang Verse aufeinander. Eigener Übergang `blatt` für die Verweise in `QuranWeiter.tsx`, auch Cüz und Hadith-Bücher: Die neue Seite
   deckt die alte mit Fenster und Gegenbewegung zu, nichts wird durchscheinend, Stern und Name fliegen darüber.
6. **Tür „Weiter mit“ läuft träge an** (`$W/jf-e-tuer-r.jpg`, `$W/jf-e-tuer-t.jpg`): 170 bis 190 ms bis zum Beginn, nach 300 ms erst 4 % des Wegs. Etwa 800 ms mit `--ease-eintritt`; den Halt bei `--tor-schub: 1` bis 15 % streichen. Der Ausschnitt sitzt am Telefon 14 px unter der Schwelle: an ihr
   ausrichten. Danach die Maske durch Fenster und Gegenbewegung ersetzen; geht das nicht sauber, bleibt es beim Tempo.
7. **Kopf springt nach gerolltem Wechsel herein, Teile fliegen darüber** (`$W/jf-z-woche-t.jpg`): `data-kopf="kommt"` setzen, Kopf gleitet von oben (`--dauer-wechsel`, `--ease-eintritt`), `::view-transition-group(kopf)` auf Ebene 4.
8. **Weißer Blitz beim Zurückgehen** (`$W/jf-m2.jpg` Reihe 3): `SeitenUebergang.tsx` Zeile 70 beginnt bei Deckkraft 0,35. Auf 0,85 setzen, Weg von 1,5rem behalten.
9. **Nischenwand** (`$W/jf-nah1.jpg`, `/islamisches-wissen/faith` → Gottesdienst, 1440×900, gerollt): Die neue linke Nische steht schon am Endplatz und hängt unter dem Brett. Nachstellen, dann beheben (`wissen.css`, Abschnitt „Zum Nachbarn“).

**Kopf, Telefonmenü, Daumenleiste**

10. **Telefonmenü und Dialoge schließen hart** (`$W/jf-m2.jpg`, `$W/jf-x.jpg`): `animation … both` an `dialog[open]`, `dialog.schublade[open]` und `::backdrop` hält die Deckkraft fest. Auf `backwards` stellen, danach laufen die Türflügel in 220 ms zusammen (`MobilMenue.tsx`).
11. **Lupe auch am Telefon** (`$W/jw-w-fenster.jpg`): Das Suchfenster ist gut, unter 640 px aber nicht zu öffnen (`hidden … sm:inline-flex` in `Suchfenster.tsx`). Lupe mit `popoverTarget="suchfenster"` in den Kopf; dafür zeigt der Menüknopf dort nur sein Zeichen (Name bleibt für
    Leseprogramme). Die Zeile „Suche“ in der Schublade wird ein breites Feld, das dasselbe Fenster öffnet. In den Wegen (`SucheLeer.tsx`) „den Weg finden“ und „Deutsch, Türkisch oder Arabisch üben“ ergänzen.
12. **Daumenleiste** (`$W/jw-w-filmleiste.jpg`): Sie blendet beim Tippen aus und fehlt auf der neuen Seite bis 260 px Rollweg. Alte und neue Leiste bekommen denselben Übergangsnamen, die Kapsel gleitet mit `--ease-feder` ins neue Fach. Auf ihren vier Zielseiten steht sie von Anfang an, auf der Startseite
    wie bisher. Das Fach färbt sich schon beim Drücken. Liegt eine Lesestelle vor, hängt im Fach „Koran“ ein kleines goldenes Band.
13. **Schublade auf kleinen Telefonen** (`$W/jw-w-beleg-menue.jpg`): Bei 360×640 öffnet sich eine Gruppe unter dem Rand, kein Unterpunkt ist zu sehen. Beim Öffnen rollt der Gruppenkopf nach oben und haftet, die anderen klappen zu, Unterpunkte kommen im Abstand von 20 ms. Kopf der
    Schublade einzeilig: DE/TR/EN schmal, Nacht, Schließen.
14. **Hinweisfenster beim ersten Besuch** (`$W/jw-w-hinweis.jpg`): Statt eines Knopfs zwei gleich große Flügel „Auf Deutsch weiter“ und „Türkçe devam et“; beide bestätigen den Hinweis, der rechte öffnet `/tr`. Der Text des Hinweises bleibt.

**Fuß**

15. **Fuß lädt 18 bis 30 Seiten vor** (380 bis 540 kB): `prefetch={false}` für alle Verweise in `Footer.tsx` und `fuss/Netzwerk.tsx`. Nr. 2 lädt beim Drücken nach. Gemessen: `/vorstand` 2,9 → 0,0 % verlorene Bilder, `/projekte` 3,4 → 1,1 %.
16. **Schmaler Fuß in Lern-App und Konto** (`$W/jb-lek.jpg`, `$W/jb-k1.jpg`, `$W/jb-end-ende.png`): Unter jeder Arbeitsfläche hängen bis zu 920 px Website-Fuß. Schmale Fassung mit Kontakt, Datenschutz, Impressum, Barrierefreiheit, Tag und Nacht; während Üben, Wiederholen und Einstufung keiner. Dateien
    `Footer.tsx`, `lernapp/Rahmen.tsx`, `konto/KontoHuelle.tsx`; ADR 0050 fortschreiben.

**Nacht, Farben und einzelne Fehler**

17. **Goldene Bühnen blenden nachts** (`$W/jn-na.jpg`, `$W/jn-nb.jpg`, `$W/jn-kont.jpg`): Klasse `goldbuehne` in `nacht.css`: nachts dunkles Messing, Überschrift gold, Text cremefarben (4,5:1). Einsetzen in `projekte/Unterstuetzen`, `veranstaltungen/KalenderAbo`, `kontakt/{Besuch,Umschlag}`,
    `nachrichten/Ankuendigungen`, dem Schaufenster von `/webseite-fuer-moscheen`, `igmg/Kontakt`, `/bildung/korankurse`, `/elifbe`, `/fliesenwerkstatt`, `/muster`, `/gestaltung`. Der Briefumschlag auf `/kontakt` und die Karte auf `/ueber-uns` behalten Papier in Tagwerten.
18. **`/kalender` nachts und bei 820 px** (`$W/jn-fz.jpg`, `$W/jn-el.jpg`): Unter 48rem ist das erste Datum unsichtbar, die Tönung des Ramadan verschwindet, bei 820 px ist der Stern um 14 px beschnitten.
19. **Blattschnitt des Koranlesers nachts weiß** (`$W/jn-q.10.jpg`): `components/website/quran/quran.css`, `.buch-stapel`: `var(--color-weiss)` durch `var(--background-color-weiss)` ersetzen.
20. **`/praesentation`: Leiste deckt den unteren Rand ab** (`$W/jn-prae.6.jpg`, `$W/jn-praen.jpg`): Die Bühne endet über der Textleiste (Höhe abzüglich gemessener Leistenhöhe), Gebetszeiten dürfen nicht angeschnitten sein. `MARKE_SCHATTEN` in `Praesentation.tsx` nutzt `--color-tinte`; nachts mit den
    Tagwerten dunkel abdecken, etwa 60 %.
21. **`/bildung/korankurse`** (`$W/jm-16.jpg`, `$W/jm-c.jpg`): Bei 1280 und 1440 px läuft „Unsere Kursangebote“ in das Fensterlicht. `.mektep-licht` in `haus.css` (ab Zeile 1883) weiter rechts beginnen lassen oder unter die Überschrift setzen.
22. **Buntglas „Unsere neue Moschee“ zu blau** (`$W/jw-w-fensterblau.jpg`): Scheiben in `ornament/Revzen.tsx` auf `zypresse`, `salbei` und `gold`, Blau nur im Kern.
23. **`/kontakt`:** Der Brief nennt „www.igmg-wetzlar.de“ als Text ohne Verweis und meint damit die eigene Seite. Nachstellen; Zeile entfernen oder verlinken.
24. **Regeln und Register:** LEITFADEN-Regel „je Seite höchstens ein Bogen als Behälter“, neue Übergangsnamen und Keyframes in `tests/unit/bewegung-regeln.test.ts`, die fünf leeren CSS-Dateien in `globals.css`.
25. **Nach Nr. 1 bis 12 einmal messen** (`$W/jf-frost.cjs`, `$W/jf-zeit.cjs`, `$W/jf-netz.cjs`), damit die Blöcke auf einem bekannten Stand beginnen.

**Ganz am Ende der Welle**

26. **Film, Schaufenster, Tor-Downloads und Rundgang zeigen noch das alte Blau** (`$W/jn-film.jpg`, auch `$W/jn-nb.jpg` oben links): In `scripts/film/buehne.js` `kobalt` und `tuerkis` durch `zypresse`, `gruen-950` und `salbei` ersetzen (Zeilen 38, 39, 55), dann `scripts/film/{aufnehmen,film,schau-aufnehmen}.mjs`,
    `scripts/gestaltung/torbilder.mjs` und die Rundgang-Aufnahmen neu laufen lassen. Vorschaubild des Films ohne Text dort, wo die Bedienknöpfe liegen.

**Fehler in Dateien der Blöcke, nicht doppelt beheben:** Lage der richtigen Antwort (K 3), Kalenderknopf in der Vorführung (J 3), „Keine Treffer“ trotz Vorschlag (J 5), verschiedene Zahlen in Übersicht und Leiste (K 4), kleine Textfehler im Unterricht (Ende von Block K).