# Welle 21: Weglassen

Grundlage: Vier Jurymitglieder haben den fertigen Bau angesehen (Rechner, Telefon, Geschlossenheit, Anmeldebereiche), eine Regie hat ausgewählt.
Neue Schauseiten braucht die Website nicht mehr. Drei Schwächen ziehen sich durch: Dieselbe Auskunft steht zu oft da, das Größte steht oft dort,
wo der Inhalt fehlt, und innen beginnt die Arbeit unter dem ersten Bildschirm.

Pfade ohne Zusatz gelten ab `web/`.

## Leitsätze

- Erst die Auskunft, dann das Bild.
- Jede Sache steht einmal.
- Nichts versprechen, was fehlt.
- Ein Knopf, ein Textlink, drei Pfeile, ein Seitenende.

## Handschrift (gilt je Block in den eigenen Dateien)

- Hauptknopf auf Hell und Gold: `bg-gruen-950 text-weiss hover:bg-gruen-800 druck`, auf Dunkel Gold. Zwei Größen: 48 px mit 18 px Schrift, 56 px mit
  20 px. Heute stehen vier Füllungen nebeneinander (`bg-tinte`, `bg-gruen-700`, `bg-zypresse`, `bg-gruen-950`).
- Textlink auf Hell: `text-gruen-800 decoration-minze decoration-2 underline-offset-6` mit `ArrowRight`, auf Dunkel weiß mit Goldlinie.
- Pfeile: rechts = im Haus, runter = auf dieser Seite, `ExternalLink` = verlässt das Haus. `ArrowUpRight` entfällt.
- Ein Seitenende: Tür oder Einband bleibt und das Bord entfällt auf gebetszeiten, moschee-entdecken, unser-jahr, islamisches-wissen, lernen. Das Bord
  bleibt der Abschluss und „Weiter mit“ entfällt auf tesbih, astrolabium, fliesenwerkstatt, muster, ramadankalender.

## Entscheidungen der Leitung

- Die Kartusche (`.rounded-pill` mit `px-4` bis `px-8`) und das Gewicht der Überschriften in `globals.css` bleiben, wie sie sind: Der Eingriff träfe
  jede Seite, der Gewinn wäre klein.
- Zentrale Dateien ändert nur Block A (`messages/{de,tr,en}.json`) oder die Leitung am Ende (`globals.css`, `neu-uebersetzt.json`,
  `messages/lernapp/entwurf.json`, `tests/unit/bewegung-regeln.test.ts`). Für die Veranstaltungen gibt es dafür `messages/bereiche/terminliste.json`
  (Namensraum `terminliste`, Block B).
- Was früher gelobt wurde, bleibt: Fächerwand, Nischenwand, Schlüsselbrett, Kartei, Tor, Torweg, Reise, Brunnen-Zeichnung. Kleiner und an der richtigen
  Stelle ja, weg nein – außer der Auftrag sagt es ausdrücklich.


## Block A: Gerüst: Startseite, Menü, Suche, Seitenende

Dateien:
- `src/app/[locale]/(website)/page.tsx`
- `src/app/[locale]/(website)/suche/page.tsx`
- `src/app/[locale]/(website)/igmg/**`
- `src/app/[locale]/(website)/{alle-seiten,astrolabium,fliesenwerkstatt,muster,tesbih,ramadankalender,barrierefreiheit}/**`
- `src/components/website/start/*`
- `src/components/website/dachverband/*`
- `src/components/website/igmg/*`
- `src/components/website/kopf/*`
- `src/components/website/leiste/*`
- `src/components/website/suche/*`
- `src/components/website/weiter/*`
- `src/components/website/{WeiterMit,Seitenrahmen,Abschnittskopf,Registerzeile,PageHeader,Seitenkopf}.tsx`
- `src/components/ui/button.tsx`
- `src/lib/suche/*`
- `src/server/queries/nachrichten.ts`
- `src/app/globals.css`
- `src/app/gestaltung/{start,torweg,torerwacht,brunnen,kacheln,klappe,tor,kopfzeile,suche,suchseite,bord,igmg,nacht,ablegen}.css`
- `messages/{de,tr,en}.json`
- `messages/neu-uebersetzt.json`
- `messages/bereiche/{index.ts,suche.json,dachverband.json,igmg.json,bord.json}`
- `tests/unit/{bewegung-regeln,navigation,gestaltung-klassen,suche-sofort,suche-direkt,startseite-abschnitte,startseite-sicht}.test.ts`
- `tests/e2e/{startseite,dachverband,suche}.spec.ts`

### A1 Die Startseite schließt mit einer offenen Tür

**Ziel:** Heute endet sie mit gut zwei dunkelgrünen Schirmen zur IGMG, rechts zur Hälfte leer, und geht ohne Bruch in den dunklen Fuß über. Das Letzte vor dem Fuß soll eine Einladung der Gemeinde vor Ort sein.

**Umsetzung:** In DachverbandAbschnitt.tsx zeigt die Variante „startseite“ nur noch die Predigt-Tafel (HutbaKarte) und den Link „Mehr über die IGMG“, etwa einen halben Schirm hoch. Der Brunnen mit den Verbandsmeldungen entfällt hier; die Meldungen stehen schon auf /nachrichten. Brunnen.tsx und brunnen.css werden nur hier benutzt und können samt Registereintrag weg. Danach folgt fest in page.tsx, hinter den von der Redaktion sortierten Abschnitten (F-40) und so fest wie Ueberblick unter der Bühne, eine helle Goldfläche (goldbuehne) mit den vorhandenen Texten „Besucher willkommen“ und „Besuch vereinbaren“ aus kontakt.json. Ziel des Knopfs ist /kontakt#kontakt-besuch. Die Überschrift und die id des Dachverband-Abschnitts bleiben (Selbstpräsentation, E2E); dachverband.spec.ts auf den kürzeren Abschnitt anpassen.

**Gelungen, wenn:** Bei 1440x900 ist der IGMG-Teil höchstens einen halben Schirm hoch, und direkt vor dem Fuß steht eine helle Goldfläche mit genau einem Knopf. Die Startseite ist mindestens anderthalb Schirme kürzer.

### A2 Die Eröffnung einmal, nichts Altes als Neuigkeit

**Ziel:** Die neue Moschee steht zweimal groß untereinander, darunter folgen drei Meldungen vom Juli 2025 als „Neuigkeiten“.

**Umsetzung:** In page.tsx den Aufmacher auslassen, wenn der Abschnitt „Unsere neue Moschee“ sichtbar ist und dieselbe Nachricht erzählt. Für „weitere“ eine Altersgrenze von zwölf Monaten ergänzen, als kleine Funktion neben waehleAufmacher in server/queries/nachrichten.ts, mit Unit-Test. Bleibt nichts übrig, schrumpft der Abschnitt auf Titel und Link „Alle Neuigkeiten“; die Überschrift bleibt für die Selbstpräsentation stehen.

**Gelungen, wenn:** Das Bild der neuen Moschee kommt auf der Startseite einmal vor, und keine gezeigte Meldung ist älter als ein Jahr. Der Unit-Test deckt „alles alt“ und „eine neu“ ab.

### A3 Der erste Schirm atmet, am Telefon folgt Auskunft statt Uhr

**Ziel:** Am Rechner klemmt „Willkommen“ unter dem Kopf. Der Lichtfleck färbt den roten Teppich oliv und bleibt auch nachts stark. Am Telefon folgt auf das Tor noch einmal eine Riesenuhr.

**Umsetzung:** torweg.css (.torweg-raster, etwa Zeile 106 bis 114): padding-top clamp(6rem, 15svh, 10rem), h1 auf 13svh. start.css: Die Nachtregel mit --fleck 0.55 (Zeile 17 bis 21) wird von .lichtraum[data-woche] (Zeile 31 bis 38) wieder überschrieben. Das ist ein Fehler; die Nachtregel gehört dahinter und auf höchstens 0.15. Tags endet der Fleck an der Teppichborte. Am Telefon nach dem Tor statt der Riesenuhr die sechs kleinen Zeiten aus LeisteLive.tsx und zwei Wege: Gebetszeiten und Kontakt.

**Gelungen, wenn:** Bei 1440x900 liegt sichtbar Luft zwischen Kopfzeile und Titel. Der Teppich bleibt am Tag rot und ist nachts nicht angestrahlt. Bei 390x844 sieht man nach einem Wisch alle sechs Zeiten.

### A4 Telefonmenü: Kontakt und Termine auf die erste Ebene

**Ziel:** Kontakt ist heute der zehnte Punkt, versteckt im Fach „Moschee“. Darunter liegt leere Musterfläche, und das Lauteste ist „Anmelden“.

**Umsetzung:** MobilMenue.tsx: Auf der ersten Ebene stehen Startseite, Gebetszeiten, Veranstaltungen, Kontakt und Anfahrt, darunter die vier Fächer wie bisher. In den Fächern stehen diese Ziele nicht noch einmal. Unten in die leere Fläche kommt die vorhandene Zeile MoscheeOffen (src/components/website/gebetszeiten/MoscheeOffen.tsx, gehört Block B, nur benutzen). „Anmelden“ wird zum Umrissknopf. Trefferflächen bleiben mindestens 48 px; die Insel weiter ohne next-intl.

**Gelungen, wenn:** Bei 390x844 ist Kontakt ohne Aufklappen zu sehen und mit zwei Tipps erreicht (Menü, Kontakt). Kein Ziel kommt doppelt vor.

### A5 Die Suche lässt niemanden vor leerem Grün stehen

**Ziel:** „Parken“ und der Tippfehler „gebetszeten“ ergeben heute eine leere Fläche, und die Direktziele sind verschwunden, sobald man tippt.

**Umsetzung:** Sofortliste.tsx: Ohne Treffer die Direktziele wieder einblenden, mit der Zeile „Vielleicht eines davon“. lib/suche/sofort.ts: ab fünf Zeichen eine Abweichung (vertauscht, fehlend oder zu viel) erlauben, aber nur, wenn es sonst keinen Treffer gibt; Wortanfang ab vier Zeichen. suche.json: Stichworte Parken, Wudu/abdest/Waschung, namaz öğrenmek ergänzen. suche-sofort.test.ts um diese Fälle erweitern.

**Gelungen, wenn:** „Parken“ führt zu Kontakt und „gebetszeten“ zu den Gebetszeiten. Eine sinnlose Eingabe zeigt die Direktziele statt einer leeren Fläche. Bisherige Treffer behalten ihre Reihenfolge.

### A6 Jede Seite hat genau ein Ende

**Ziel:** Auf zehn Seiten stehen Bord und „Weiter mit“ hintereinander. Am Telefon ist die Tür mit h-80 fast einen halben Schirm hoch.

**Umsetzung:** WeiterMit.tsx: die Menge OHNE um tesbih, astrolabium, fliesenwerkstatt, muster, ramadankalender erweitern, dort ist das Bord der Abschluss. Auf den übrigen fünf Seiten nehmen B und C das Bord heraus. Zieltuer.tsx und Einband.tsx am Telefon quer: Tür etwa 130 px breit links, Titel rechts, zusammen etwa 200 px hoch. navigation.test.ts verlangt „Weiter mit“ von moschee-entdecken zu Kontakt, das bleibt.

**Gelungen, wenn:** Keine Seite zeigt Bord und Tür zugleich. Bei 390x844 ist der Abschluss höchstens etwa 200 px hoch, und der Titel steht lesbar neben der Tür.

### A7 Eine Handschrift: Knopf, Link, Pfeil, Überschrift

**Ziel:** Vier Knopffüllungen, mehrere Linkformen und ein Pfeil mit unklarer Bedeutung lassen fertige Seiten wie von verschiedenen Händen wirken.

**Umsetzung:** button.tsx: druck in die Grundform. Abschnittskopf.tsx gibt die Hausform des Textlinks vor; TEXTLINK in DachverbandAbschnitt.tsx daran angleichen. globals.css: h1 bis h3 auf Gewicht 700. Die Kartusche dort hängt an .rounded-pill mit px-4 bis px-8 (Zeile 1292 bis 1302); sie bekommt eine eigene Klasse, damit nicht jede runde Fläche zufällig eine Kartusche wird. In allen eigenen Dateien bg-tinte zu bg-gruen-950 und ArrowUpRight zu ArrowRight bzw. ExternalLink. Koran-Kachel in start.ueberblick: „Alle 114 Suren lesen – mit farbig markierten Tajwid-Regeln“, also ohne „mit Übersetzung“, in de, tr, en. Dieser Satz stimmt mit und ohne freigegebene Übersetzung.

**Gelungen, wenn:** Die Suche nach ArrowUpRight und nach bg-tinte an Hauptknöpfen ist in den Dateien des Blocks leer. Auf Startseite, Suche und IGMG sehen alle Hauptknöpfe gleich aus, auch nachts. Nach dem Gewichtswechsel bricht keine Überschrift bei 360 px unschön um.


## Block B: Moschee-Seiten: erst die Auskunft

Dateien:
- `src/app/[locale]/(website)/{gebetszeiten,veranstaltungen,kontakt,kalender,vorstand,ramadan,moschee-entdecken,projekte,ueber-uns,spenden,nachrichten,unser-jahr}/**`
- `src/components/website/{gebetszeiten,veranstaltungen,kontakt,kalender,vorstand,ramadan,moschee,projekte,ueber-uns,spenden,nachrichten,jahr}/**`
- `src/components/website/PersonCard.tsx`
- `src/app/gestaltung/{tageslauf,kontakt,besuch,kandil,jahr,jahresblick,vorstand,ramadan,raum,bau,ziegel,werte,reise,spende,gabe,aushang,woche,karte}.css`
- `messages/bereiche/{gebetszeiten,mein-ort,kontakt,kalender,vorstand,ramadan,raum,projekte,ueber-uns,spenden,nachrichten,unser-jahr,zelt}.json`
- `tests/e2e/{veranstaltungen,gebetszeiten-mein-ort,gebetszeiten-quelle}.spec.ts`
- `tests/e2e/welle-a/{gebetszeiten,kontakt}.spec.ts`
- `tests/unit/gebetszeiten*`

### B1 Alle sechs Gebetszeiten am Telefon auf einen Blick

**Ziel:** Die meistbesuchte Seite zeigt am Telefon dreimal 06:24 und nur zwei weitere Zeiten. Asr bis Isha liegen unter dem Falz, obwohl der Kommentar in Tagesbahnen.tsx selbst sechs auf dem ersten Bildschirm verspricht.

**Umsetzung:** GebetszeitenSeite.tsx, Tagesbahnen.tsx, tageslauf.css, nur unter md: Titel mit Ort in einer Zeile, darunter Heute/Morgen (Tageswahl), dann sechs kompakte Zeilen. Die nächste Zeit wächst in ihrer eigenen Zeile auf etwa 48 px, statt oben ein zweites Mal zu stehen. Schieber (Tageslauf) und Vollbild rücken darunter. Der Rechner bleibt, wie er ist. In gebetszeiten/page.tsx das Bord streichen (siehe A6). Die Kennung der nächsten Zeit und das LCP-Verhalten bleiben (gebetszeiten-naechstes-lcp.test.tsx).

**Gelungen, wenn:** Bei 360x740 und 390x844 stehen Imsak bis Isha ohne Scrollen über der Daumenleiste. Jede Uhrzeit kommt im ersten Schirm einmal vor.

### B2 Veranstaltungen: Wochenrhythmus statt fünf großer Tageszahlen

**Ziel:** Fünf wöchentliche Angebote stehen heute wie Einzeltermine mit Riesendatum. Die Filter bieten Kategorien ohne Treffer an, und der Aufmacher wiederholt einen Termin, der schon im Wochenteppich liegt.

**Umsetzung:** TerminRegister.tsx: zwei Gruppen. „Jede Woche“ wird nach Wochentag sortiert (Angaben wiederholung und regel aus server/queries/veranstaltungen.ts sind da), vorn steht der Wochentag statt der Zahl; darunter Einzeltermine nach Monaten wie bisher. VeranstaltungsFilter.tsx: nur Schalter mit Treffern, und den Filter erst, wenn er wirklich etwas trennt; kt und kgt zählen auch zu Frauen, gt und kgt auch zu Jugend. NaechsterTermin entfällt, wenn sein Termin im Wochenband liegt. Vergangene Termine in [slug]/page.tsx: kein „In den Kalender“, stattdessen die nächsten Termine. Deutsche Titel auf der türkischen Seite mit dem vorhandenen sprachHinweis kennzeichnen. veranstaltungen.spec.ts prüft „die sechs Kategorie-Schalter“ und den Leerzustand und muss mitziehen. Neue Schlüssel an Block A, sie liegen in messages/{de,tr,en}.json.

**Gelungen, wenn:** Man liest „Jede Woche: Dienstag, Donnerstag, Freitag, Samstag“ als zusammenhängenden Block, und kein wöchentlicher Termin trägt eine Tageszahl. Kein Filter führt ins Leere.

### B3 Kontakt: ehrlich und kurz

**Ziel:** Am Telefon kommt nach einem großen Umschlag ohne Anschrift ein Wegweiser mit acht Schildern über mehr als einen Schirm, dann stehen die Zeiten groß und doppelt.

**Umsetzung:** Umschlag.tsx: Fehlt die Adresse, ein sachlicher Satz auf der Anschriftlinie, zum Beispiel „Die genaue Anschrift steht noch nicht hier. Fragen Sie uns per E-Mail.“ Nichts erfinden, kein Straßenname. IchMoechte.tsx: am Telefon drei Schilder (Nachricht, Besuch, Gebetszeiten), der Rest in details. Das Schild „Weg“ und der Abschnitt Anfahrt erscheinen nur mit Anschrift oder Koordinaten; hatAnfahrt in Anfahrt.tsx entsprechend enger fassen. Oeffnungszeiten.tsx zeigt die Zeiten einmal. Anker #nachricht, #kontakt-besuch und #karte sowie alle Überschriften-ids mitnehmen.

**Gelungen, wenn:** Bei 390x844 ist die Seite etwa 6,5 Schirme lang, und das Formular ist mit einem Tipp erreichbar. Kein Schild führt zu einem Abschnitt, der nichts sagt. welle-a/kontakt.spec.ts läuft.

### B4 Kalender: Vorbehalt einmal erklären, nur das Nächste hervorheben

**Ziel:** In jeder Zeile steht „vorläufig“, dazu ein blauer Stern und dieselbe Laterne. So fällt der nächste besondere Tag nicht auf.

**Umsetzung:** kalender/page.tsx: oben ein Satz, dass die Daten vorläufig sind; in den Zeilen zeichnet nur noch Bestätigtes ein sichtbares Zeichen aus, die sr-only-Angabe bleibt. Die Laterne (Kandil.tsx) hängt nur am nächsten Tag (NaechsterTag.tsx). Vom Mondjahr bleibt der laufende Monat offen, die übrigen elf kommen in details „Alle zwölf Monate“. Das Kobalt der Sterne wird Grün.

**Gelungen, wenn:** „vorläufig“ ist auf der Seite einmal zu lesen, und genau eine Laterne leuchtet. Die Monatsliste ist zugeklappt und auch ohne JavaScript aufklappbar.

### B5 Moschee entdecken: Der Raum steht im ersten Schirm

**Ziel:** Der stärkste Moment der Seite beginnt unter Bogenkopf und Goldband, im ersten Schirm sieht man nur ein Drittel des Raums.

**Umsetzung:** moschee-entdecken/page.tsx: PageHeader ohne Bogenszene (ohne seite bzw. mit wand, wie auf islamisches-wissen), Titel und Untertitel in einer flachen Zeile. Das Rätselband, das heute über „oben“ in Raum.tsx kommt, wandert unter die Stationsleiste. Das Bord streichen, „Weiter mit“ zu Kontakt bleibt. Überschrift und ids bleiben für die Selbstpräsentation.

**Gelungen, wenn:** Bei 1440x900 sind mindestens drei Viertel des Raums mit der ersten Station ohne Scrollen zu sehen, bei 390x844 der Raum in voller Breite.

### B6 Ramadan und Vorstand sagen, was es gibt

**Ziel:** Ramadan hat ein weißes Loch mit einem einzigen Imsakiye-Satz und danach vier dunkle Bühnen in Folge. Der Vorstand verspricht zweimal „Menschen kennenlernen“ und zeigt nur Ämter.

**Umsetzung:** ramadan/page.tsx: den Imsakiye-Satz in den Kopf nehmen, das weiße Band entfernen, „In der Gemeinde“ auf hellen Grund stellen, damit die Folge dunkel, hell, dunkel entsteht. vorstand/page.tsx: Einleitung in der Art „Wer sich um was kümmert – und wie Sie uns erreichen“, nur solange keine Namen gepflegt sind; Chronik (Jahresrad.tsx, vorstand.css) auf etwa 2,5 Schirme kürzen. In vorstand.css liegen fremde, nicht festgeschriebene Änderungen, vorher klären. Keine Namen erfinden.

**Gelungen, wenn:** Auf Ramadan folgen höchstens zwei dunkle Bühnen aufeinander, und keine Fläche trägt nur einen Satz. Auf der Vorstandsseite verspricht kein Text Personen, die nicht da sind.

### B7 Leere Bühnen kürzen, Handschrift in diesen Seiten

**Ziel:** Projekte, Über uns und Spenden geben dem Rand mehr Fläche als dem Inhalt.

**Umsetzung:** Meilensteine.tsx: lg:min-h-[58svh] auf 38svh, md:pt-[28svh] auf 12svh; „6 von 6 Meilensteinen“ als leise Zeile. werte.css: am Telefon die Säulen früher einblenden (cover 6 bis 20 %, Mauer 16 bis 32 %), damit bei „Unsere Werte“ kein schwarzes leeres Feld steht. Spenden: Kurban, Zakat, Fitra und Nothilfe als laufender Satz statt als Register, das klickbar aussieht; die Sternplatte und am Telefon den Umschlag weglassen. unser-jahr: Bord streichen. In allen Dateien des Blocks die Hausregel für Knopf, Link und Pfeil anwenden; bg-tinte steht unter anderem in NaechsterTermin, KalenderAbo, VeranstaltungsFilter, TerminZeile, MeinOrt, NachrichtenFilter, Aufmacher, Unterstuetzen und in den Seiten kalender, nachrichten, nachrichten/[slug], veranstaltungen/[slug].

**Gelungen, wenn:** /projekte ist am Rechner mindestens zwei Schirme kürzer. Am Telefon ist bei „Unsere Werte“ in keiner Scrollposition ein leeres dunkles Feld zu sehen. In den Dateien des Blocks gibt es keinen Hauptknopf mit bg-tinte und kein ArrowUpRight mehr.


## Block C: Islam, Bildung, Formulare und Papier

Dateien:
- `src/app/[locale]/(website)/{islamisches-wissen,quran,hadith,bildung,lernen,elifbe,hadsch-umra,hatim,urkunde,newsletter,meldung,mitglied-werden,webseite-fuer-moscheen}/**`
- `src/components/website/{wissen,quran,hadith,korankurse,lernen,elifbe,hadsch-umra,hatim,urkunde,formulare,newsletter,moschee-anfrage}/**`
- `src/components/website/{NachOben,CourseCard}.tsx`
- `src/components/formular/*`
- `src/app/gestaltung/{wissen,thema,themen,klassentueren,kursraum,umra,formular,post,platz,modell,einband,elifbe}.css`
- `messages/bereiche/{wissen,quran,hadith,korankurse,lernen,elifbe,hadsch-umra,hatim,urkunde,newsletter,meldung,mitglied,voranmeldung,formulare,kontaktformular,moschee-anfrage}.json`
- `scripts/schau-aufnehmen.mjs`
- `public/bilder/schau/*`
- `tests/e2e/welle-a/islamisches-wissen.spec.ts`
- `tests/e2e/wissen-entwuerfe.spec.ts`

### C1 Islamisches Wissen zeigt zuerst, was fertig ist

**Ziel:** Heute tragen ausgerechnet die Themen mit Text die Marke „Entwurf“, die leeren haben kein Zeichen. Wer ein leeres Thema öffnet, sieht eine große Bühne, ein leeres Buch und noch einmal alle 16 Nischen.

**Umsetzung:** WissenInsel.tsx, WissenInhalte.tsx, Themennische.tsx: Themen mit Volltext als große Nischen, darunter eine Zeile „In Vorbereitung:“ mit den übrigen als Textlinks. „Empfohlene Artikel“ nur mit Volltext, die Legende entfällt. Der Hinweis „Entwurf zur Prüfung“ auf den Themenseiten selbst bleibt (L3-E22). [thema]/page.tsx ohne Text: „Hier geht es weiter“ zuerst, Bühne auf halbe Höhe, zweite Nischenwand und leeres Buch weg. Suchfeld: Platzhalter „Thema suchen“, grüne Lupe, gerade Kante. Bord streichen. islamisches-wissen.spec.ts ([data-weiter=„islam“]) und wissen-entwuerfe.spec.ts anpassen, ohne die Entwurfsprüfung aufzuweichen.

**Gelungen, wenn:** Im ersten Nischenfeld führt jede Nische zu einem Text. Eine leere Themenseite ist höchstens zwei Schirme lang und bietet im ersten Schirm einen Weg zu einem fertigen Thema. Der Platzhalter ist bei 390 px nicht abgeschnitten.

### C2 Der Koranbereich verspricht nur, was er zeigt

**Ziel:** Mehrere Stellen werben mit „mit Übersetzung“, in der Sure steht dann, dass keine freigegeben ist.

**Umsetzung:** quran.json (untertitel) und lernen.json (koranText) in allen drei Sprachen neutral fassen, also ohne „mit Übersetzung“. Der Satz stimmt dann auch nach einer Freigabe, eine Fallunterscheidung ist nicht nötig. A ändert start.ueberblick, D ändert mein-bereich.json. In der Sure den Hinweis keineUebersetzung auf eine Zeile kürzen. NachOben.tsx auf /quran so setzen, dass der Knopf keine Surennummer verdeckt. Schreibweise im Türkischen vereinheitlichen (Kur'an). Die letzten beiden Punkte stammen aus den Berichten, ich habe sie nicht selbst gesehen: vor dem Ändern prüfen. Am Korantext selbst nichts ändern.

**Gelungen, wenn:** Solange keine Ausgabe freigegeben ist, verspricht im gesamten Auftritt kein Text eine Übersetzung. Der Hinweis in der Sure ist eine Zeile.

### C3 Hadith: Das Buch öffnet sich schneller

**Ziel:** Vor den Büchern liegen rund zwei Schirme Buchdeckel mit den Zahlen 97 und 7.580, danach stehen dieselben Zahlen noch einmal im Text.

**Umsetzung:** einband.css wird nur von Doubluere.tsx benutzt: .doubluere von 260svh auf etwa 170svh, die Zeitpunkte der view-timeline entsprechend stauchen, sodass der Deckel direkt auf „Alle Bücher“ aufgeht. Zahlen einmal nennen, den Stand der Übersetzungen in einem Satz. Der Endzustand bleibt in der Grundregel, bei reduzierter Bewegung ändert sich nichts.

**Gelungen, wenn:** Nach etwa einem Schirm Scrollen ist die Bücherliste sichtbar, und jede Zahl steht einmal auf der Seite. Zwischen Deckel und Liste entsteht keine leere Strecke.

### C4 Kurse, Lernen, Hadsch: eine Liste statt drei

**Ziel:** Korankurse nennen dieselben Kurse mehrfach, Lernen bietet zu viele Wege auf einmal, und die Hadsch-Stationen brauchen am Telefon je weit über einen Schirm.

**Umsetzung:** bildung/korankurse/page.tsx: die Liste „Verfügbare Kurse“ streichen, die Buchständer bzw. Klassentüren dienen als Sprungmarken zu den Kursen, der Kontakt wird eine Zeile (die Dreifachliste habe ich nicht selbst gesehen, vorher am Bau nachsehen). lernen/page.tsx: „Ich möchte …“ auf drei Wege als Register, Bord streichen. umra.css: Stationen unter md von 130svh auf etwa 80svh; in Reise.tsx die Ziffer als eigene Rasterspalte statt absolut gesetzt. Alle Anker, auf die andere Seiten zeigen, bleiben.

**Gelungen, wenn:** Jeder Kurs kommt auf der Seite einmal als Eintrag vor. /lernen zeigt im zweiten Schirm genau drei Wege. Am Telefon steht je Hadsch-Station Ziffer, Titel und Text ohne Überdeckung in einem Schirm.

### C5 Papier bleibt Papier, der Testhinweis ist eine Zeile

**Ziel:** Nachts zerfallen die Newsletter-Umschläge in drei Dreiecke, der Meldungsbrief wird dunkel mit blauen Linien und die Urkunde dunkelgrün. Tags ist der Kasten zur Testversion das Lauteste auf jeder Formularseite.

**Umsetzung:** Zierden.tsx, Post.tsx, Meldezettel.tsx, post.css: gezeichnetes Papier mit fill-(--tag-weiss) und data-taglicht, wie es Umschlag.tsx im Kontakt schon macht; Linien in Salbei statt Kobalt. Urkundenblatt.tsx auf Tagwerte. FormularTestHinweis.tsx und VoranmeldungTestHinweis.tsx: eine Zeile mit kleinem Zeichen, Einzelheiten in details. Der Hinweis darf nicht entfallen (ADR 0052), und bei der Voranmeldung bleibt sichtbar, dass nur die Beispiel-IBAN gilt. In kontakt.css (Block B) nichts ändern, Post.tsx bindet sie nur ein.

**Gelungen, wenn:** Bei data-nacht sind Umschlag, Brief und Urkunde helle Blätter auf dunklem Grund mit lesbarer dunkler Schrift. Auf allen Formularseiten ist die Überschrift lauter als der Testhinweis.

### C6 Webseite für Moscheen mit heutigen Bildern, Handschrift

**Ziel:** Die Seite, die für das Ganze wirbt, zeigt Aufnahmen der alten blauen Fassung (Commit 4bb1eb31).

**Umsetzung:** scripts/schau-aufnehmen.mjs vorbereiten: dieselben sechs Motive neu, dazu je eine Telefonfassung, Einbindung per picture. Aufgenommen wird erst nach dem letzten Bau und nach D2, D3, weil Tabelle, Übersicht und Eltern sich noch ändern; nur Beispieldaten zeigen. Auf der Seite bleibt ein lauter Abschnitt, die übrigen werden leise. In allen Dateien des Blocks die Hausregel anwenden: bg-zypresse in VideoLink, wissen/stil.ts, BuchAnsicht, Murakka und den Seiten hadith, hatim, hadsch-umra; bg-tinte in UrkundenBand, Uebungen, korankurse, lernen; bg-gruen-700 in SendenKnopf.

**Gelungen, wenn:** Keine Aufnahme auf der Seite zeigt noch Blau als Fläche, und am Telefon sind die Bilder ohne Zoomen lesbar. In den Dateien des Blocks haben alle Hauptknöpfe dieselbe Füllung.


## Block D: Innen: Verwaltung, Mein Bereich, Lern-App

Dateien:
- `src/app/[locale]/verwaltung/**`
- `src/app/[locale]/(konto)/**`
- `src/app/lern-app/**`
- `src/components/{verwaltung,mein-bereich,unterricht,kinder,lernapp,chat,konto}/**`
- `src/components/website/push/*`
- `src/app/gestaltung/{verwaltung,bereich,unterricht,lernapp,aufgabe,listen,haustuer,kapitel}.css`
- `messages/verwaltung/*`
- `messages/lernapp/*`
- `messages/bereiche/{mein-bereich,kinder,konto,unterricht,chat,chat-fenster,benachrichtigungen}.json`
- `tests/e2e/verwaltung-eingaenge.spec.ts`

### D1 Lernende im Einzelnen: erst Eltern erreichen, dann verwalten

**Ziel:** Auf der Seite steht sichtbar der rohe Schlüssel verwaltung.lernende.spalte.status. Leere Felder füllen Zeilen mit „–“, und die Eltern muss man suchen.

**Umsetzung:** verwaltung/(geschuetzt)/lernende/[id]/page.tsx: t('spalte.status') durch das vorhandene t('detail.status') ersetzen. Dazu ein Unit-Test, der feste t()-Schlüssel der Verwaltung gegen messages/verwaltung prüft. Direkt unter der Namenskarte stehen die Eltern aus d.eltern mit Anrufen und Schreiben, in der Form der vorhandenen Kontaktgriffe aus dem Voranmeldeblatt. Leere Felder in einer Zeile „Noch leer: …“. Einladung und Einwilligungen in die vorhandene Klappe (components/verwaltung/Klappe.tsx). Rechteprüfungen bleiben unverändert, es erscheint keine Angabe, die das Konto bisher nicht sah.

**Gelungen, wenn:** Auf keiner Seite der Verwaltung ist ein Schlüsselname zu lesen, und der neue Test schlägt beim alten Stand an. Bei 390x844 sind Name und Elternkontakt im ersten Schirm.

### D2 Lernende als Namensregister

**Ziel:** Große laute Fliesen zeigen wenige Kinder je Schirm; gesucht wird aber ein Name.

**Umsetzung:** LernendeKartei.tsx und .kinderwand, .kinderkarte in listen.css: Karteikasten, Reiter, Suche und Gleiten bleiben, nur die Karte wird zur Zeile: 48-px-Fliese, Name groß, Alter und Gruppe in einer Zeile daneben, Zeichen rechts. Am Rechner zwei bis drei Spalten. Alphabetisch mit Intl.Collator('tr') sortieren, damit Ç, Ş und İ richtig stehen. Nicht mehr Angaben als bisher (Vorname mit Initial, Alter, Gruppe).

**Gelungen, wenn:** Bei 1440x900 sind mindestens doppelt so viele Namen ohne Scrollen sichtbar wie heute, bei 390x844 mindestens acht. Reiter, Suche und die Adresse mit ?gruppe= arbeiten wie zuvor, ohne JavaScript steht die ganze Liste da.

### D3 Eingänge ohne Vorzimmer

**Ziel:** Vor der Liste liegen eine Fächerwand und sechs Reiter. Im Eingang selbst ist „Status speichern“ lauter als die Nachricht.

**Umsetzung:** eingaenge/page.tsx und Faecherwand.tsx: nur Fächer mit neuen oder laufenden Eingängen, als flaches Band; Reiter Offen, Erledigt, Alle („offen“ gibt es im Filter schon, „abgelehnt“ bleibt über Alle und die Adresse erreichbar). eingaenge/[id]/page.tsx: die Nachricht und die Kontaktgriffe oben, Angaben und Einwilligungen darunter. Statusbalken.tsx: statt Auswahl und Speicherknopf zwei Griffe, „Antworten“ (mailto) und „Erledigt“; die übrigen Status in einem kleinen Menü. Achtung: „Erledigt“ startet die Löschfrist (ABGESCHLOSSEN in lib/eingaenge/arten.ts). Der Hinweis zur Frist bleibt sichtbar, und der Schritt lässt sich sofort zurücknehmen. Statusfarben überall über den Baustein Statusstern statt der Pille in der Tabelle: neu Gold, in Arbeit Umriss, erledigt Grün, abgelehnt Koralle. verwaltung-eingaenge.spec.ts anpassen.

**Gelungen, wenn:** Bei 1440x900 steht die erste Eingangszeile in der oberen Hälfte des Schirms, und im Eingang liest man die Nachricht vor jedem Knopf. Ein Eingang ist mit einem Tipp erledigt und mit einem weiteren wieder offen.

### D4 Ein Speicherknopf, der antwortet, und eine Knopffarbe

**Ziel:** Der Speicherknopf ist immer gleich laut, ob es etwas zu speichern gibt oder nicht. Innen ist die Hauptfüllung bg-gruen-700, außen bg-gruen-950.

**Umsetzung:** SpeicherBalken.tsx (Speicherknopf) und freigaben/Klebebalken.tsx: Umriss ohne Änderung, gefüllt mit Änderung (useUngespeichert ist schon da), nach dem Speichern zwei Sekunden Häkchen mit „Gespeichert“. Der Knopf bleibt dabei fokussierbar und auslösbar, die role=status-Ansage bleibt. Dasselbe Verhalten in LehrplanPlaner.tsx und AnwesenheitErfassen.tsx, dort danach ein Weg „Zur Gruppe“. bg-gruen-700 an Hauptknöpfen zu bg-gruen-950 in allen Dateien des Blocks: HifzEintragen, AnwesenheitErfassen, ChatFenster, mein-bereich/Bausteine, Sternabmeldung, FehlmeldungFormular, PushEinstellungen, components/lernapp/* und lern-app/[ui]/anmelden. ArrowUpRight in KursKarte, Werkzeugwand, Zeitenbuehne, Zeilenmenue, Sprungwand und Startwand nach der Pfeilregel ersetzen.

**Gelungen, wenn:** In jedem Editor sieht man ohne Lesen, ob etwas offen ist. Nach dem Speichern bleibt der Fokus auf dem Knopf. In den Dateien des Blocks steht kein Hauptknopf mit bg-gruen-700.

### D5 Lern-App: anfangen, bevor man bewundert

**Ziel:** Auf der Kursseite steht „Hier geht es weiter“ unter dem großen Teppich, am Rechner erst im zweiten Schirm. In der ersten Einheit stehen Beispielwörter wie ev, okul, çocuk ohne Bedeutung.

**Umsetzung:** Kursseite in app/lern-app/[ui]: den goldenen Startbalken mit Einheit und nächster Lektion über den Teppich setzen, Einstufungstest und Wiederholen daneben als leise Umrissknöpfe. GrammatikTipp.tsx: die weiße Beispielkarte durch die Tafel ersetzen, die TippsInsel.tsx schon als Beispieltafel hat (dafür in eine gemeinsame Datei unter components/lernapp ziehen), am Telefon vor dem Text; b.uebersetzung wird dort schon angezeigt, wenn sie geliefert wird. Bedeutungen nur übernehmen, wo dasselbe Wort im Wortschatz anderer Einheiten bereits geprüft vorliegt. Wie die Lektionsansicht das heute zeigt, habe ich nicht selbst gesehen; zuerst nachsehen. Inhaltsdateien unter web/inhalte/lernapp und ihren Prüfstatus nicht ändern.

**Gelungen, wenn:** Bei 1440x900 und 390x844 steht der goldene Startbalken im ersten Schirm der Kursseite. Tipps in der Übung und auf der Tipp-Seite sehen gleich aus. Wo eine geprüfte Bedeutung vorhanden ist, steht sie neben dem Wort.

### D6 Mein Bereich: Heute zuerst, nichts doppelt

**Ziel:** Eltern sehen am Telefon groß den 26.12., dann Kacheln, dann den schon vergangenen Termin von heute und erst danach den 24. und 25.12. Darunter folgen sechs Nischen, von denen mehrere schon in der Daumenleiste stehen. Ein Kind wird auf Türkisch gesiezt („Hoş geldiniz, Emre“).

**Umsetzung:** components/mein-bereich/tagesfolge.ts und Übersicht: streng nach Zeit ordnen, Vergangenes von heute als eine Zeile „Heute gewesen“ ans Ende, die Anwesenheit der Kinder bleibt darin lesbar. mein-bereich/Nischenwand.tsx: höchstens drei Ziele, die nicht in der Leiste stehen. Für Kinder eine eigene Begrüßung (untertitelKind gibt es schon): „Hoş geldin, {vorname}“ und im Deutschen Du. Koran-Nische ohne „mit Übersetzung“ (mein-bereich.json, siehe C2). Aus der Übung zurück zum Lernweg: Rückweg „Mein Lernweg“ in den Seiten von Mein Bereich setzen; die Elif-Be-Seite selbst gehört Block C, dort nur nach Absprache.

**Gelungen, wenn:** Bei 390x844 ist der erste große Termin immer der zeitlich nächste, und kein vergangener steht vor einem kommenden. Kein Ziel der Leiste taucht in der Nischenwand noch einmal auf. Die türkische Kinderansicht duzt durchgehend.


## Gestrichen

- Straße, Telefonnummer und Namen des Vorstands ergänzen: kann nur die Gemeinde liefern (M-010, _lauf/MENSCHEN.md). Die Seiten sagen bis dahin ehrlich, was fehlt (B3, B6).
- Fehlende türkische Übersetzungen und Bindestriche in den Titeln der Gemeinde: Inhalt der Gemeinde, als Liste an sie geben. An den Beispieltiteln in drizzle/seeds/daten/veranstaltungen.ts hängen außerdem vier Unit-Tests.
- Eine gemeinsame Datumsspalte über alle Listen: Umbau quer durch alle Blöcke, in zwei Tagen zu riskant.
- Brotkrumen aus einer einzigen Quelle: technische Ordnung, die niemand sieht.
- Alle Suchfelder und alle Reiter angleichen: vierzig Kleinigkeiten statt eines sichtbaren Gewinns. Nur das Suchfeld im Wissen wird gerichtet (C1), weil dort der Text abgeschnitten ist.
- Formularköpfe umbauen und die Reihenfolge der Fehlermeldungen ändern: betrifft das Verhalten und die Barrierefreiheit und braucht eine eigene Prüfung.
- Bogen aus den Nachrichten-Kacheln nehmen: berechtigt (Kopf, Aufmacher und drei Kacheln tragen Bögen), aber nur, wenn Block B Zeit übrig hat.
- „Gemeinde im Blick“ mit „< 5 Gruppen“: Schwelle zum Schutz kleiner Gruppen, kein sichtbarer Gewinn.
- Schülertabelle ohne obere Bänder, Schlüsselbrett hinter die Benutzerliste, Einstellungen nicht mit Löschfristen beginnen: richtig gesehen, aber nur wenige Konten sehen es. Nach dem 27.12.
- Freigaben mit einer statt vieler Zahlen und „Neuigkeit schreiben“ wie das Veranstaltungsformular: nachrangig gegenüber D1 bis D3. Das Formular habe ich nicht selbst gesehen.
- Zeitzeile mit Titelvorschlag, Browser-Titel, Sprungwand, Startklar und Audit: kein sichtbarer Gewinn für Besucher.
- Organisationsseiten (Familie, Werkstück am Telefon): gehören zu keinem Block und bleiben, wie sie sind.
- Quellen und Datenschutz kürzen: Rechtstexte und Quellenangaben sind Sache der Gemeinde und der Rechtsberatung.
- Ein gemeinsamer Kopf für alle Unterseiten von Mein Bereich: großer Umbau, D6 löst das eigentliche Problem der Reihenfolge.
- „cuma“ in der Suche: im heutigen Bau teilweise überholt, die Suche führt inzwischen zu den Gebetszeiten.
- Neue große Momente (weitere Bühnen, Bögen, Scrollszenen): Der LEITFADEN erlaubt je Seite eine große Geste, und die hat jede wichtige Seite schon.
