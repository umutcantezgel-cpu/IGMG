# Welle 19: Die Website antwortet

Grundlage: `MUSTERKATALOG-3.md`. Vierzehn Aufträge in sechs Blöcken, deren Dateien sich nicht überschneiden. Leitgedanke: Was bisher schön dasteht, reagiert jetzt
auf den, der davor steht – auf seine Sprache, seinen Finger, seinen Stand, seine Uhrzeit.

## Regeln für diese Welle

- LEITFADEN, ADR 0055 und ADR 0056 gelten ganz. Beim Rollen und Seitenwechsel nur `translate`, `scale`, `rotate`, `transform`, `opacity`.
- Endzustand in der Grundregel; ohne `animation-timeline`, bei reduzierter Bewegung und im Druck ist jedes Bild fertig.
- Vorhandene Keyframes und Tokens zuerst. Neue Keyframe-Namen meldet der Block, die Leitung trägt sie in `tests/unit/bewegung-regeln.test.ts` ein.
- Texte in de, tr, en (Lern-App: de, tr, ar; Verwaltung: de). Neue tr/en-Schlüssel in `messages/neu-uebersetzt.json`, neue tr/ar-Schlüssel der Lern-App in
  `messages/lernapp/entwurf.json`. Diese beiden Dateien und jede `index.ts` fasst nur die Leitung an: Der Block meldet seine Schlüssel.
- Nichts über die Gemeinde erfinden, keine religiösen Aussagen formulieren, arabische Schrift nur aus vorhandenen Daten.
- Anker, `id`, `data-*` und Überschriften bleiben; an ihnen hängen Selbstpräsentation und Tests.
- Kein Bau, kein eigener Server, kein `git commit`.

## Block A: Sprache, Koran, Programm

### A1 Zwei Sprachen, eine Seite

**Warum:** Deutsch und Türkisch sind der Alltag der Gemeinde. Heute lädt ein Sprachwechsel die Seite ohne eigene Behandlung neu und man verliert die Stelle. Gibt es noch nicht: SeitenUebergang.tsx kennt nur tor, blatt, morph und himmel. Wirkt auf jeder öffentlichen Seite und ist in der Vorführung sofort zu sehen.

**Ablauf:** Ruhe: Sprachwahl sieht aus wie bisher. Bewegung: Klick auf eine Sprache setzt data-uebergang='sprache'; Rahmen, Himmel und Bilder bleiben stehen, höchstens etwa 12 sichtbare Überschriften rollen in ihrem Fenster (overflow: clip und Gegenbewegung) aus und in der neuen Sprache ein, Fließtext blendet nur über. Der Ort bleibt: oberste sichtbare Abschnitts-id merken, ersatzweise die Nummer des Abschnitts, dann ohne Sprung an den Anfang wechseln. Findet sich der Abschnitt nicht, beginnt die Seite oben. Zeigerkontakt: Klick und Eingabetaste gleich; Strg- oder Mittelklick öffnet weiter einen neuen Tab. Telefon: gleicher Ablauf aus dem Menü (Gruppe in MobilMenue.tsx ab Zeile 180), das Menü schließt zuerst. Nacht: keine eigenen Farben, Licht bleibt stehen. Reduzierte Bewegung oder ohne View Transitions: sofortiger Wechsel, der Ort bleibt trotzdem. lang der Seite und Ansage für Screenreader wechseln mit, der Fokus liegt danach auf der Sprachwahl.

**Gelungen, wenn:** Mitten auf einer langen Seite DE nach TR nach DE: derselbe Abschnitt steht jedes Mal wieder oben im Bild. Nichts außer Text bewegt sich. Seiten mit anderem Pfadnamen je Sprache funktionieren. Die Startseite bleibt unter 180 kB (Zuwachs höchstens 0,5 kB, vorher und nachher messen). Die vorhandenen Übergänge tor, blatt, morph und himmel laufen unverändert.

**Vorbild:** Au-rel.io (https://tympanus.net/codrops/2026/11/09/au-rel-io/)

**Dateien:** `src/components/website/SeitenUebergang.tsx` · `src/components/website/kopf/Sprachwahl.tsx` · `src/components/website/kopf/MobilMenue.tsx` · `src/app/gestaltung/sprachwechsel.css (neu, legt die Leitung leer an)`

### A2 Die Suren ordnen sich neu

**Warum:** Die Skyline aus 114 Pfeilern im Kopf von /quran steht schon, ist aber stumm. Dieselben Pfeiler in drei Ordnungen (Koran, Länge, Offenbarungsfolge) zeigen etwas, das man sonst nur liest. Die Offenbarungsfolge steht schon in der Datenbank (quran_sure), fehlt aber in der Abfrage (surenFelder, SureKurz).

**Ablauf:** Ruhe: Skyline in Koranreihenfolge wie heute, darunter drei Radioknöpfe als Pillen (mindestens 48 px). Bewegung: Auswahl schiebt jeden Pfeiler per translate an seinen neuen Platz, 700 ms, leichter Versatz über --i. Die Plätze je Ordnung kommen als Zahlen vom Server, geschaltet wird nur mit :has(:checked) am Bauteil, kein JavaScript. Achtung: Die Reihe läuft von rechts nach links, das Vorzeichen des Weges entsprechend; Schrittweite aus Pfeilerbreite plus gap. Der Auftritt 'wachsen' darf den Weg nicht überschreiben. Zeigerkontakt: Das Namensschild über dem Pfeiler bleibt, auch in neuer Ordnung am richtigen Rand. Telefon: gleiche Bewegung bei 7rem Höhe, Pillen brechen um. Nacht: Farben weiter aus --licht-*. Reduzierte Bewegung: Die Pfeiler springen. Die Pfeiler bleiben aria-hidden, ein Satz je Ordnung sagt in Worten, was zu sehen ist; Quelle der Folge (Tanzil) nennen. Den Satz liest der Imam vor der Freigabe.

**Gelungen, wenn:** Nach 'Länge' fallen die Pfeiler lückenlos von rechts nach links ab, nach 'Koran' steht das alte Bild genau wieder da. Kein zusätzliches JavaScript. #suren-titel und ol[data-sure] unverändert. Mit Tastatur bedienbar, kein seitliches Rollen am Telefon.

**Vorbild:** Kononenko Architectural Bureau (https://tympanus.net/codrops/2026/09/18/kononenko-architectural-bureau/)

**Dateien:** `src/components/website/quran/SurenSkyline.tsx` · `src/components/website/quran/quran.css` · `src/app/[locale]/(website)/quran/page.tsx` · `src/server/queries/quran.ts` · `messages/bereiche/quran.json`

### A12 Zeltwand für das Programm

**Warum:** Das Programm einer Veranstaltung ist heute eine schlichte Liste neben der Eintrittskarte. Osmanische Prunkzelte hatten innen Bogenfelder aus Stoff: ein Feld je Programmpunkt. Dazu sagt die Karte am Tag selbst 'heute', 'läuft gerade' oder 'ist vorbei'. Einschränkung: In den Skripten wurden keine Beispieltermine mit Programm gefunden, die Leitung braucht dafür Prüfdaten.

**Ablauf:** Ruhe: Ab drei Programmpunkten stehen Bogenfelder in Grün-Stufen nebeneinander, jedes mit Uhrzeit groß und Text; darunter bleibt es bei der Liste. Bewegung: Beim Hereinrollen klappt die glatte grüne Außenseite je Feld per scale weg (view(), Versatz von Feld zu Feld), der fertige Zustand steht in der Grundregel. Zeigerkontakt: keiner nötig, die Felder sind keine Knöpfe. Am Tag selbst ist das laufende Feld hell und trägt das Wort 'läuft gerade'. Telefon: Felder untereinander, volle Breite; Texte über 90 Zeichen bekommen ein Feld ohne Bogen. Nacht: dunkle Grün-Stufen, laufendes Feld in Lampenlicht. Reduzierte Bewegung: Felder stehen offen. Die Karte hat bereits einen Nischenbogen: Damit es bei einem Bogen je Seite bleibt, wird die Feldform dort als gerader Zinnensaum gelöst, wenn beide im selben Bild stehen.

**Gelungen, wenn:** Mit 0, 2, 3 und 8 Punkten sieht der Abschnitt richtig aus. Es bleibt eine ol mit id ev-programm, vorgelesen in richtiger Reihenfolge. Lange Texte laufen nicht aus dem Feld. Zustandswort stimmt um Mitternacht und in Berliner Zeit, auch bei Terminen ohne Ende.

**Vorbild:** Osmanisches Rundzelt, Deutsches Historisches Museum (https://www.dhm.de/archiv/restauratoren/zelt/tgbtxt.htm)

**Dateien:** `src/app/[locale]/(website)/veranstaltungen/[slug]/page.tsx` · `src/components/website/veranstaltungen/Zeltwand.tsx (neu)` · `src/components/website/veranstaltungen/Eintrittskarte.tsx` · `src/app/gestaltung/zelt.css (neu, legt die Leitung leer an)` · `messages/bereiche/zelt.json (neu; index.ts trägt die Leitung ein, damit messages/de|tr|en.json frei bleibt)`

## Block B: Gebetszeiten und Jahr

### B3 Den Tag mit dem Finger drehen

**Warum:** Das Licht der sechs Gebetszeiten ist die eigene Idee dieser Website, doch wer sie besucht, sieht nur ein Licht. Hier zieht man den Stern durch den Tag und die ganze Seite geht mit. Der Baukasten reicht: useLicht nimmt eine Zeit entgegen, Tagesbahnen eine Minute.

**Ablauf:** Ruhe: Der Stern sitzt auf der laufenden Bahn wie heute. Bewegung: Ein echtes input type=range über der Bahn; beim Ziehen folgt der Stern sofort, der Himmel wechselt nur an den Grenzen der sechs Zeiten, nicht bei jedem Pixel. Während der Vorschau stehen das Wort 'Vorschau', die gezogene Uhrzeit und ein Knopf 'Jetzt' da; nach etwa 20 Sekunden ohne Berührung gleitet der Stern zurück. Nächstes Gebet und Restzeit rechnen immer mit der echten Uhr. Zeigerkontakt: Griff mindestens 48 px, Pfeiltasten in 10-Minuten-Schritten, aria-valuetext mit Uhrzeit und Gebetsname. Telefon: touch-action: pan-y, damit senkrechtes Rollen frei bleibt. Nacht: html[data-nacht] hat Vorrang vor dem Himmel, Stern und Uhrzeit wandern trotzdem. Reduzierte Bewegung: harter Lichtwechsel, kein Gleiten zurück. useLicht.ts nicht ändern (Leiste und Anzeige nutzen es mit): nur die übergebene Zeit tauschen und prüfen, dass die Leiste nicht dagegen arbeitet. TagesbogenLive gehört der Startseite und bleibt unberührt.

**Gelungen, wenn:** Man zieht vom Morgen in die Nacht und sieht sechs verschiedene Himmel. Während der Vorschau ändert sich das nächste Gebet nicht. Nach 'Jetzt' ist alles wie vorher. Kein Flackern zwischen Leiste und Seite. #gz-naechstes bleibt. Zuwachs etwa 1 kB.

**Vorbild:** Portfolio Brandon Yasin (https://tympanus.net/codrops/2026/11/04/brandon-yasin-portfolio/)

**Dateien:** `src/components/website/gebetszeiten/GebetszeitenSeite.tsx` · `src/components/website/gebetszeiten/Tagesbahnen.tsx` · `src/app/[locale]/(website)/gebetszeiten/page.tsx` · `src/app/gestaltung/tageslauf.css (neu, legt die Leitung leer an)` · `messages/bereiche/gebetszeiten.json`

### B7 Vom einen Stern zur ganzen Wand

**Warum:** Die Jahreswand auf /unser-jahr ist schön, beginnt aber sofort mit 365 Fliesen. Mit dem Stern von heute zu beginnen und dann zurückzutreten erklärt ohne Worte, was man sieht: Ein Tag ist eine Fliese. Verschmilzt mit 'Das Jahr setzt sich zusammen', weil die Glasur beim Rollen schon einbrennt.

**Ablauf:** Ruhe: Oben steht groß der Stern des heutigen Tages mit Datum, islamischem Datum und Titel der Seite; der bisherige Seitenkopf entfällt, h1 bleibt. Bewegung: Beim Rollen (view-timeline, höchstens eine Bildschirmhöhe Weg) wird der Stern kleiner und landet an seinem Platz in der Wand, daneben erscheinen erst die Tage der Woche, dann die Wand. Nur scale, translate und opacity; der Ursprung kommt aus --s und --r des heutigen Tages. Zeigerkontakt: Der große Stern ist ein Link zum heutigen Tag in der Wand; Fliesen behalten ihr Schild. Telefon: Die vier Wandstücke stehen untereinander; dort endet die Fahrt beim Stück mit 'heute', der Rest folgt normal. Nacht: Wand ist schon dunkel, der Stern trägt Lampenlicht. Reduzierte Bewegung oder ohne view-timeline: erst Stern, dann Wand, beide still. Den großen Stern als eigenes kleines SVG zeichnen, nicht die ganze Wand vergrößern (Speicher auf älteren iPhones).

**Gelungen, wenn:** Der Stern landet genau auf der Fliese von heute, geprüft am 1. Januar, im Sommer und am 31. Dezember sowie bei 375, 768 und 1440 px. Zurückrollen läuft rückwärts gleich. Kein Sprung im Aufbau, Plakatdruck unverändert, kein JavaScript dazu.

**Vorbild:** Getty presents Mesopotamia (https://webbyawards.com/crafted-with-code/getty-presents-mesopotamia)

**Dateien:** `src/app/[locale]/(website)/unser-jahr/page.tsx` · `src/components/website/jahr/Jahreswand.tsx` · `src/components/website/jahr/Tagesstern.tsx (neu)` · `src/app/gestaltung/jahresblick.css (neu, legt die Leitung leer an)` · `messages/bereiche/unser-jahr.json`

## Block C: Moschee entdecken, Buchstaben, Klassenwand

### C5 Aus der Zeichnung wird Glasur

**Warum:** Der gezeichnete Gebetsraum auf /moschee-entdecken hat zwölf Stationen, aber kein Gedächtnis: Man sieht nicht, was man schon besucht hat. Der Raum als Vorzeichnung, die sich mit jedem Besuch füllt, macht aus der Führung etwas zum Fertigwerden, gerade für Kinder und Schulklassen.

**Ablauf:** Ruhe: Beim ersten Besuch steht der Raum als feiner Umriss in Grün auf Papier, besuchte Dinge sind farbig. Bewegung: Wählt man eine Station, fährt die Kamera wie bisher hin, danach füllt sich dieses Ding in etwa 700 ms (Farbfassung blendet über den Umriss) und führt dann seine vorhandene Bewegung aus. Zeigerkontakt: Die Sterne bleiben, besuchte tragen ein Häkchen und das Wort 'besucht'; Knopf 'Neu beginnen'. Sind alle zwölf da, leuchtet der Raum einmal ganz. Telefon: gleicher Ablauf im Ausschnitt. Nacht: Umriss hell auf Dunkelgrün, das vorhandene raum-nacht liegt darüber. Reduzierte Bewegung: Farbe ist sofort da. Technik: Die Gruppen haben bereits data-ding; Umriss über CSS (fill und stroke je Gruppe), nicht durch ein zweites Raumbild (641 Zeilen SVG). Stand in localStorage, geschrieben von der vorhandenen Insel Raetsel, die schon auf change hört. Ohne JavaScript, ohne Speicher und im Druck: alles farbig wie heute.

**Gelungen, wenn:** Drei Stationen besuchen, neu laden: genau diese drei sind farbig, ohne Aufblitzen des falschen Standes. Umrisse haben 3:1 zum Grund. Das Arbeitsblatt druckt unverändert. Das Raumband auf der Startseite bleibt farbig. Flüssig auf einem älteren Telefon.

**Vorbild:** Sketching the Impossible (https://tympanus.net/codrops/2026/06/11/sketching-the-impossible-a-3d-portfolio-built-without-a-single-3d-model/)

**Dateien:** `src/components/website/moschee/Raum.tsx` · `src/components/website/moschee/Raumbild.tsx` · `src/components/website/moschee/Raetsel.tsx` · `src/components/website/moschee/Glasurstand.tsx (neu, nur falls Raetsel zu groß wird)` · `src/app/gestaltung/raum.css` · `src/app/[locale]/(website)/moschee-entdecken/page.tsx` · `messages/bereiche/raum.json`

### C10 Buchstaben geben sich die Hand

**Warum:** Die größte Hürde beim Lesenlernen ist, dass ein Buchstabe am Anfang, in der Mitte und am Ende anders aussieht. Auf /elifbe/buchstaben steht das nur als Tabelle im Abschnitt #formen. Die Bewegung zeigt es in drei Sekunden.

**Ablauf:** Ruhe: Über der Tabelle stehen drei gleiche Buchstaben (Be) groß und einzeln, darunter fertig verbunden mit den Wörtern Anfang, Mitte, Ende. Bewegung: Beim Hereinrollen rücken die drei von rechts nach links zusammen und gehen in Anfangs-, Mittel- und Endform über (translate und opacity über view(), Maße in em). Der verbundene Zustand steht in der Grundregel. Zeigerkontakt: keiner nötig. Telefon: Schriftgröße nach Breite, kein seitliches Rollen. Nacht: Schrift hell auf Grün. Reduzierte Bewegung oder ohne view(): beide Zustände nebeneinander mit Pfeil. Formen kommen aus formen(b) in lib/elifbe/alphabet.ts, nichts wird von Hand gezeichnet. Bewegte Kopien sind aria-hidden, ein Satz erklärt das Bild. Es ist eine Buchstabenübung, kein Wort. Eine Lehrkraft liest gegen.

**Gelungen, wenn:** Am Ende der Bewegung schließen die Verbindungsstriche ohne Lücke oder Doppelstrich, in Chromium, Firefox und WebKit. Ein Kind kann danach sagen, welche Form am Anfang steht. Kein JavaScript dazu, die Tabelle bleibt.

**Vorbild:** A Drift (Scroll-Driven Ghost Trails) (https://tympanus.net/codrops/2026/10/13/scroll-driven-ghost-trails/)

**Dateien:** `src/app/[locale]/(website)/elifbe/buchstaben/page.tsx` · `src/components/website/elifbe/Verbinden.tsx (neu)` · `src/app/gestaltung/verbinden.css (neu, legt die Leitung leer an)` · `messages/bereiche/elifbe.json`

### C13 Ein Bild, viele Hände: die Klassenwand

**Warum:** Das Ausmalbuch druckt heute einzelne Blätter. Eine Klasse oder ein Gemeindefest kann damit eine ganze Wand malen: Jedes Kind bekommt ein Blatt, zusammen wird es ein Bild. Das führt vom Bildschirm in den Raum der Gemeinde.

**Ablauf:** Ruhe: In der Fliesenwerkstatt steht unter dem Ausmalbuch 'Klassenwand' mit Auswahl 12, 24 oder 48 Blätter und einer Vorschau der ganzen Wand. Bewegung: Beim Wechsel der Größe fahren die Blätter mit kleinem Abstand auseinander und wieder zusammen (translate, 500 ms). Zeigerkontakt: Berührt man ein Blatt der Vorschau, hebt es sich leicht und zeigt seine Nummer; der Druckknopf nennt die Zahl ('24 Blätter drucken'). Telefon: Vorschau in voller Breite, Auswahl als drei Pillen. Nacht: Vorschau bleibt weißes Papier. Reduzierte Bewegung: harter Wechsel. Druck: je Blatt A4 mit Nummer, Schnittmarken, 5 mm Überlappung und kleinem Lageplan. Jedes Blatt ist ein viewBox-Ausschnitt desselben Musters per use. Keine Namen der Kinder, nichts geht an den Server.

**Gelungen, wenn:** PDF mit 24 Seiten: Vier benachbarte Blätter passen nach dem Schneiden ohne Versatz aneinander. Genau so viele Seiten wie auf dem Knopf, keine leere. Der Druck von 48 Blättern bleibt flüssig, das einzelne Malblatt druckt wie bisher. Seite unter 180 kB.

**Vorbild:** CulturalxCollabs, Museum für Islamische Kunst Berlin (https://islamic-art.smb.museum/story/fragment-journeys)

**Dateien:** `src/components/website/werkstatt/Ausmalbuch.tsx` · `src/components/website/werkstatt/Klassenwand.tsx (neu)` · `src/lib/ornament/ausmalbuch.ts` · `src/app/gestaltung/werkstatt.css (nur eigener Abschnitt am Ende)` · `src/app/[locale]/(website)/fliesenwerkstatt/page.tsx` · `messages/bereiche/werkstatt.json`

## Block D: Verwaltung

### D4 Freitag nach Asr: Termin aus einem Satz

**Warum:** Ehrenamtliche bekommen Termine als Chatnachricht und denken in Gebetszeiten, das Formular will Datum und Uhrzeit. Eine Zeile, die 'Fr nach Asr' oder 'Cuma ikindiden sonra' versteht, und ein Zettel, in den man die Nachricht einfügt, nehmen die größte Hürde der Verwaltung. Verschmilzt zwei Ideen.

**Ablauf:** Ruhe: Über dem Formular eine große Zeile 'Wann ist es?' mit drei Beispielen, daneben 'Nachricht einfügen'. Bewegung: Beim Tippen dreht sich ein Kalenderblatt auf den erkannten Tag und zeigt die Uhrzeit; 'nach Asr' bietet +0, +10 und +20 Minuten an. 'Übernehmen' setzt die Werte, sie gleiten in die Felder. Beim Einfügen einer Nachricht füllen sich Titel, Datum, Zeit, Ort und Beschreibung und tragen 'bitte prüfen', bis man das Feld bestätigt oder ändert. Zeigerkontakt: Eingabetaste übernimmt nur den Zeitpunkt und sendet nie das Formular. Telefon: Zeile in voller Breite, Blatt darunter. Nacht: vorhandene Verwaltungsfarben. Reduzierte Bewegung: kein Flug, die Felder leuchten nur auf. Regeln: reine Funktion ohne Netz und ohne Sprachmodell; Unklares wird gefragt, nie geraten; Telefonnummern werden nicht übernommen und ein Hinweis nennt das; Gebetszeiten aus ladeGebetszeitenFenster() (45 Tage), danach 'noch keine Zeit bekannt'; bei Serien steht dabei, dass die feste Uhrzeit des ersten Termins gilt; berechnete Zeiten heißen vorläufig; nie direkt veröffentlichen.

**Gelungen, wenn:** Unit-Tests mit mindestens 40 Sätzen in Deutsch und Türkisch, darunter 'Sa 10–12', '30 Min. vor Maghrib', Zeitumstellung, Jahreswechsel und Unsinn, der leer bleibt. Eine übliche Chatnachricht wird in unter 30 Sekunden zu einem fertigen Entwurf. Das Formular ohne die Zeile verhält sich wie vorher, die Vorschau zieht mit.

**Vorbild:** Things 3 (https://culturedcode.com/things/features/)

**Dateien:** `src/components/verwaltung/veranstaltungen/VeranstaltungsFormular.tsx` · `src/components/verwaltung/veranstaltungen/Zeitzeile.tsx (neu)` · `src/components/verwaltung/veranstaltungen/Nachrichtzettel.tsx (neu)` · `src/lib/termine/lesen.ts (neu)` · `tests/unit/termine-lesen.test.ts (neu)` · `src/app/[locale]/verwaltung/(geschuetzt)/veranstaltungen/neu/page.tsx` · `src/app/[locale]/verwaltung/(geschuetzt)/veranstaltungen/[id]/page.tsx` · `src/app/gestaltung/zeitzeile.css (neu, lädt die Verwaltung selbst)` · `messages/verwaltung/zeitzeile.json (neu; index.ts trägt die Leitung ein)`

### D9 Kafes: Gitter vor vertraulichen Angaben

**Warum:** IBAN und Gesundheitsangaben bleiben nach dem Anzeigen offen stehen, auch wenn im Videocall der Bildschirm geteilt wird oder jemand über die Schulter schaut. Ein Holzgitter, das von selbst wieder zugeht, schützt und ist zugleich ein Element aus der Baukunst.

**Ablauf:** Ruhe: Vor IBAN und Gesundheit steht ein grünes Holzgitter mit dem Wort 'Anzeigen'; der Wert steht nicht im Dokument, solange er nicht geholt wurde. Bewegung: Auf Knopfdruck gleiten zwei Flügel in 260 ms auf (translate in einem Fenster mit overflow: clip). Nach 30 Sekunden schließt das Gitter; vorher sagt es Bescheid und lässt sich verlängern oder offen halten (WCAG 2.2.1). Zeigerkontakt: echter Knopf mit aria-expanded, Escape schließt; bloßes Überfahren öffnet nie. In der Schülertabelle ein Schalter 'Gitter zu', der vertrauliche Spalten für Beamer und Videocall mit visibility: hidden verdeckt und dessen Stand auf dem Gerät bleibt. Telefon: Knopf in voller Breite über dem Feld. Nacht: Gitter in dunklem Grün mit hellen Stegen. Reduzierte Bewegung: sofort auf und zu. Rechte, Server-Aktion zeigeIban und Protokoll bleiben, wie sie sind; das erneute Öffnen eines schon geholten Wertes darf das Protokoll nicht umgehen, darum wird der Wert beim Schließen verworfen.

**Gelungen, wenn:** Geschlossen findet weder die Seitensuche noch ein Screenreader den Wert. Jede Anzeige der vollen IBAN steht im Protokoll, auch die zweite. Konten ohne das Recht lernende.bankdaten.lesen sehen keinen Knopf. Mit 'Gitter zu' bleibt die Tabelle per Tastatur bedienbar und die Spaltenbreiten springen nicht.

**Vorbild:** Maschrabiyya, Victoria and Albert Museum (https://collections.vam.ac.uk/item/O370902)

**Dateien:** `src/components/verwaltung/lernen/Kafes.tsx (neu)` · `src/components/verwaltung/lernen/IbanAnzeigen.tsx` · `src/components/verwaltung/lernen/SchuelerTabelle.tsx` · `src/components/verwaltung/lernen/SchuelerZeile.tsx` · `src/app/[locale]/verwaltung/(geschuetzt)/lernende/[id]/page.tsx` · `src/app/gestaltung/verwaltung.css` · `messages/verwaltung/schuelertabelle.json`

## Block E: Voranmeldung und Mein Bereich

### E6 Am Ende liegt das Papierformular da

**Warum:** Die Voranmeldung hat sechs Schritte, aber vor dem Absenden keine Übersicht. Eltern kennen das Papier: Hier liegt es ausgefüllt vor ihnen, sie lesen es durch und ändern gezielt. Das senkt Fehler bei Telefonnummern und IBAN.

**Ablauf:** Ruhe: Auf dem letzten Schritt steht über den Einwilligungen ein weißes Blatt mit Angaben als dl, gegliedert in Kurs, Kind, Adresse, Eltern, Gesundheit und Beitrag. Bewegung: Das Blatt gleitet einmal von unten ein (280 ms); nach dem Absenden gleitet es in die Schultasche der Erfolgsseite. Zeigerkontakt: Je Gruppe ein Knopf 'Ändern' (mindestens 48 px), der als Absendeknopf mit Schrittnummer zum Schritt springt; 'Weiter' führt von dort direkt zurück aufs Blatt. IBAN gekürzt auf die letzten vier Stellen, Gesundheitsangabe erst auf Tipp (details). Telefon: eine Spalte, Beschriftung über dem Wert. Nacht: Blatt als helle Papierfläche nach den vorhandenen Formularregeln. Reduzierte Bewegung: steht sofort. Druck: ein sauberes A4-Blatt. Alles bleibt ohne JavaScript nutzbar: wizardSchritt bekommt eine geprüfte Richtung 'zu Schritt n' und ein Merkfeld für die Rückkehr. Wortlaut der Einwilligungen nicht anfassen (Prüfsumme). Mitgliedsantrag erst in einer zweiten Stufe.

**Gelungen, wenn:** Mit vier und mit sechs Schritten: 'Ändern' bei Adresse, Hausnummer ändern, 'Weiter' führt zurück aufs Blatt, alle übrigen Angaben sind noch da, bereits gesetzte Haken ebenso. Läuft auch mit abgeschaltetem JavaScript. Eine erfundene Schrittnummer richtet nichts an (Unit-Test für wizard.ts). Mitgliedsantrag und andere Formulare unverändert.

**Vorbild:** GOV.UK Check answers (https://design-system.service.gov.uk/patterns/check-answers/)

**Dateien:** `src/components/website/formulare/VoranmeldungFormular.tsx` · `src/components/website/formulare/Schultasche.tsx` · `src/components/website/formulare/Angabenblatt.tsx (neu)` · `src/components/formular/FormWizard.tsx` · `src/lib/formulare/wizard.ts` · `src/server/actions/formulare/voranmeldung.tsx` · `src/app/gestaltung/formular.css` · `messages/bereiche/voranmeldung.json` · `messages/bereiche/formulare.json`

### E8 Der Tag rückt vor

**Warum:** 'Was ansteht' in Mein Bereich zeigt Uhrzeiten, merkt aber nicht, dass der Unterricht gerade läuft oder vorbei ist. Eltern brauchen vorher 'Mein Kind fehlt heute', die Lehrkraft braucht 'Anwesenheit öffnen'. Die richtige Handlung im richtigen Moment spart Wege.

**Ablauf:** Ruhe: Die oberste Zeile ist etwas größer als die übrigen und nennt ihren Zustand als Wort: beginnt um, läuft, vorbei. Bewegung: Kurz vor Beginn erscheinen Ort und Knopf; läuft es, füllt sich unter der Zeile eine Linie per scale im Minutentakt; danach steht nur, was wirklich eingetragen ist, und die nächste Zeile rückt nach oben (translate, 280 ms). Zeigerkontakt: Zeile bleibt Link, der Knopf ist ein eigenes Ziel daneben (keine verschachtelten Links, mindestens 48 px). Telefon: Knopf in voller Breite unter der Zeile. Nacht: vorhandene Flächen, Linie in Lampe. Reduzierte Bewegung: Zustand und Linie springen. Der Server liefert Beginn, Ende und die erlaubten Handlungen je Rolle, useJetzt wählt nur aus; vor der Hydrierung steht die heutige Zeile. Kinderbühne: nur Bild und Wort, keine Knöpfe für Abmeldungen. Zeitzone Europe/Berlin.

**Gelungen, wenn:** Mit gestellter Uhr 30 Minuten vorher, mittendrin und danach zeigt die Zeile drei richtige Zustände für Eltern, Lehrkraft und Kind. Kein Knopf ohne das nötige Recht. Seite offen lassen: Der Wechsel kommt von selbst. Termine ohne Ende behaupten nie 'läuft'. Kein Sprung beim Laden.

**Vorbild:** Airbnb App-Redesign (https://www.itsnicethat.com/articles/airbnb-app-redesign-140525)

**Dateien:** `src/components/mein-bereich/anstehend.ts` · `src/components/mein-bereich/Hausbuehne.tsx` · `src/components/mein-bereich/Kinderbuehne.tsx` · `src/components/mein-bereich/TagesZeile.tsx (neu)` · `src/app/gestaltung/bereich.css` · `messages/bereiche/mein-bereich.json`

## Block F: Lernen

### F11 Stell es hin

**Warum:** Die Lern-App hat viele Wort- und Satzaufgaben, aber keine, in der man einen Satz durch Handeln versteht. Drei Dinge auf ein Wandbord zu stellen ('Das Buch steht links neben der Lampe.') übt Ortswörter ohne Tippen. Die Zeichnungen liegen in ornament/Dinge.tsx bereit. Auf /lernen ist es ein Vorgeschmack, der zur Lern-App führt.

**Ablauf:** Ruhe: Wandbord mit drei leeren Plätzen, darunter drei Dinge und groß der Satz. Bewegung: Ding antippen (es hebt sich), Platz antippen, es gleitet dorthin und setzt auf. Stimmt alles, geht das Licht über dem Bord an und der Weg zur Lern-App erscheint. Steht etwas falsch, wackelt es kurz und das passende Wort im Satz wird unterstrichen; keine Uhr, keine Punkte. Zeigerkontakt: Antippen ist der Hauptweg, Ziehen nur zusätzlich; Plätze sind benannte Knöpfe ('Platz links, leer'), Ergebnis kommt als Statusmeldung. Telefon: Bord in voller Breite, Plätze mindestens 48 px. Nacht: Bord dunkel, Licht wird besonders deutlich. Reduzierte Bewegung: Dinge springen, statt Wackeln nur die Unterstreichung. In arabischer Oberfläche bleiben links und rechts, wie sie sind (dir=ltr am Bord). Stufe 1 ist nur /lernen, als Insel, die erst beim Näherrollen lädt. Stufe 2 als Aufgabentyp über lader.ts nur nach eigener Entscheidung, weil Schema, Bewertung und von Menschen geprüfte Sätze nötig sind.

**Gelungen, wenn:** Nur mit Tastatur und nur mit Screenreader lösbar. Ein Kind versteht die Aufgabe ohne Erklärung. Zwei bis drei Sätze je Sprache, von Menschen gelesen. /lernen bleibt unter 180 kB (die jetzige Größe vorher messen), ohne JavaScript steht statt der Übung der Verweis auf die Lern-App.

**Vorbild:** Is This Seat Taken? (https://store.steampowered.com/app/3035120/)

**Dateien:** `src/app/[locale]/(website)/lernen/page.tsx` · `src/components/website/lernen/Hinstellen.tsx (neu)` · `src/app/gestaltung/hinstellen.css (neu, legt die Leitung leer an)` · `messages/bereiche/lernen.json`

### F14 Gestreiftes Glas beim Laden

**Warum:** Die Sprachprüfung lädt rund 95 MB und Einheiten lassen sich offline speichern. Heute zeigt das eine schmale Leiste oder ein Ring. Bei so langen Wartezeiten muss man sehen, ob noch etwas ankommt. Osmanisches Streifenglas gibt dafür ein ruhiges, eigenes Bild.

**Ablauf:** Ruhe: Ein schlichtes Glasgefäß mit weißen und grünen Streifen, leer, daneben Megabyte geladen und gesamt. Bewegung: Der Stand steigt mit den echten Bytes (scale, Ursprung unten), die Streifen laufen nur, solange Daten ankommen. Stockt es einige Sekunden, stehen sie still und ein Text sagt es, mit 'Abbrechen' und 'Nochmal versuchen', wo es sie schon gibt. Fertig: Das Glas leuchtet einmal auf. Zeigerkontakt: keiner am Glas. Telefon: Glas etwa 96 px hoch neben dem Text. Nacht: Streifen hell auf Dunkelgrün. Reduzierte Bewegung: Streifen stehen, der Stand springt, der Text trägt alles. Streifen mindestens 6 px breit, damit nichts flimmert. Echte progressbar mit Wert und Text wie bisher. In der Offline-Liste bleibt der kleine Ring je Zeile, das Glas steht nur beim laufenden Laden groß. Der Handwerksname erscheint nicht als Vogel und nicht als Bild davon.

**Gelungen, wenn:** Mit gedrosseltem Netz steigt das Glas gleichmäßig, bei getrenntem Netz stehen die Streifen still und der Text sagt es. Abbruch und Ladefehler enden weiter nicht in einer Sackgasse (vorhandene Prüfungen in typen-b.spec.ts). Der Spieler bleibt im Budget von 210 kB, das Glas liegt im nachgeladenen Teil.

**Vorbild:** Çeşm-i bülbül, osmanisches Streifenglas (https://dergipark.org.tr/en/download/article-file/564269)

**Dateien:** `src/components/lernapp/Ladeglas.tsx (neu)` · `src/components/lernapp/sprechen/Sprechen.tsx` · `src/components/lernapp/OfflineEinheit.tsx` · `src/app/gestaltung/lernapp.css` · `messages/lernapp/de.json` · `messages/lernapp/tr.json` · `messages/lernapp/ar.json`
