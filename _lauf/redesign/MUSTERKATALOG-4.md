# Musterkatalog 4: zweiundzwanzig Muster aus der Recherche vom 24.12.2026

Ergänzt `MUSTERKATALOG.md` (Nr. 1–18), `MUSTERKATALOG-2.md` (Nr. 19–33) und `MUSTERKATALOG-3.md`. Gesucht wurde in drei Feldern: ausgezeichnete Websites, Handwerk und Museen, Dienste, die Menschen in einer bestimmten Lage helfen. Prinzipien sind umgedeutet, nichts ist übernommen. Alle betroffenen Seiten wurden am laufenden Bau angesehen und im Code geprüft, ob es das Muster schon gibt.

Maßstab der Auswahl: Gibt es Besuchern oder der Gemeinde wirklich etwas, erzählt man es weiter, und wird die Seite dabei nicht voller? Fast jedes gewählte Muster ersetzt deshalb etwas Schwächeres.

## 1. Ausgewählt, nach Rang

### Aufs Pult legen
- **Gesehen:** Koranständer aus Jade, Los Angeles County Museum of Art · https://collections.lacma.org/object/6486
- **Muster:** Die Rahle hält das Buch offen, damit beide Hände frei sind und niemand es auf den Boden legen muss. Sie ist zwei Bretter, die sich ineinander aufklappen, und sie verschwindet hinter dem, was sie trägt.
- **Hier:** Beim Lesen auf dem Teppich geht das Telefon nach 30 Sekunden aus. Im Koran-Leser steht in der Klappe „Ansicht“ zuerst „Aufs Pult legen“: Unten klappen zwei schmale Bretter auf, alle Leisten verschwinden, die Schrift wird eine Stufe größer, der Bildschirm bleibt an. Eine Zeile „Bildschirm bleibt an · Zuklappen“ führt zurück an dieselbe Stelle. Danach auch für Hadith-Bücher und die Lesereihen der Elifbe; die Anzeige in der Moschee hält sich von selbst wach.
- **Technik:** Screen Wake Lock, neu angefordert, wenn der Tab wiederkommt, freigegeben nach 30 Minuten ohne Berührung. Bretter mit `rotate`, einmal 320 ms, hinter `motion-safe:`. Ohne Unterstützung steht der Schalter nicht da.
- **Aufwand:** klein

### Der Vers unter dem Daumen
- **Gesehen:** The Lookback, Better Off Studio (2026) · https://tympanus.net/codrops/2026/03/03/the-lookback-a-digital-capsule-for-better-off-studios-creative-past/
- **Muster:** Eine lange Strecke liegt als Reihe feiner Striche am Rand. Die Striche wachsen dem Zeiger entgegen, und ein Griff führt ohne Umweg an jede Stelle. Es wirkt, weil Länge, eigener Ort und Ziel in einem Bild stehen.
- **Hier:** Sure 2 ist am Telefon 92.211 px hoch, und es gibt keinen Weg zu Vers 255. Der Schmuckstern in der Leserleiste wird ein Knopf mit der Nummer des laufenden Verses. Er öffnet ein flaches Lineal, ein Strich je Vers, von rechts nach links wie der Text, ein goldener Stern an der Lesestelle. Loslassen springt, ein Knopf führt zurück. Nicht für die Hadith-Bücher, dort gibt es die Sprungleiste schon.
- **Technik:** Natives Schiebefeld mit gesprochenem Wert, der Sprung läuft über die Adresse und das vorhandene `folgeAdresse`. Gerechnet wird erst beim Loslassen. Blatt als `popover`, geladen erst nach dem Tipp.
- **Aufwand:** mittel

### Der Koffer mit den zehn Fragen
- **Gesehen:** StoryCorps, Great Questions · https://storycorps.org/participate/great-questions/ – dazu House of Memories, Museum Wales (nation.cymru)
- **Muster:** Eine gute Frage bringt mehr als ein leeres Aufnahmegerät. Dinge aus dem Alltag öffnen Erinnerungen, nach denen niemand gefragt hätte, und der Jüngere hält fest, was der Ältere erzählt.
- **Hier:** Eine eigene Seite mit einem offenen Koffer: Schlüssel, Brief, Telefon, Teppich, Teeglas und fünf weitere Dinge. Jedes trägt eine Frage in zwei Sprachen, groß genug, um sie gemeinsam zu lesen. Jahr, Ort und Stichworte bleiben auf dem Gerät. Daraus wird ein gefaltetes Heft für die Familie, und wer will, gibt es der Gemeinde. Der Zugang ersetzt am Ende von „Über uns“ den Aufruf „Werden Sie Teil unserer Geschichte“, der bisher nur zum Vorstand führte. Der Gemeinde fehlen Jahreszahlen ihrer Anfänge (M-118); die wissen die Älteren.
- **Technik:** Fragen fertig im HTML als `popover`, eine kleine Insel merkt im `localStorage`. Weitergabe über das Kontaktformular mit eigener Zustimmung, nichts davon in der Adresse. Vier neue Zeichnungen im Baukasten, benannte Druckseite.
- **Aufwand:** mittel

### Die leise Seite: wenn jemand stirbt
- **Gesehen:** GOV.UK, What to do when someone dies · https://www.gov.uk/when-someone-dies
- **Muster:** In einer schweren Stunde zählt die Reihenfolge, nicht die Fülle. Ein Schritt nach dem anderen, in einfachen Sätzen, und die Gestaltung nimmt sich ganz zurück.
- **Hier:** Die Suche nach „Todesfall“ oder „Cenaze“ endet heute in einem Absatz über einen Verein. Neu ist eine Seite ohne Fliesen, Himmel, Bewegung und Assistent: ein Satz Beileid, wen man anruft, dann drei Blätter „Jetzt“, „In den nächsten Tagen“, „Später“. Jede Frist mit amtlichem Link und Stand. An die Familie schicken, drucken. Zum religiösen Ablauf spricht der Imam, bis er selbst einen Text freigibt. Dass eine sonst prächtige Website hier still wird, ist die Gestaltung.
- **Technik:** Server-Text mit `details`, Teilen- und Druckknopf aus dem Bestand. Belegt: Hessen nennt seit Oktober 2025 „spätestens 10 Tage“ statt 96 Stunden (§ 16 Abs. 1 Friedhofs- und Bestattungsgesetz, GVBl. 2025 Nr. 64) · https://verkuendung.hessen.de/sites/verkuendung.hessen.de/files/veroeffentlichungsplattform_plugin/published/1114/GVBl_2025_Nr_64_Regelungstext.pdf. Noch am Gesetz zu lesen: ganzer § 16 und die Anzeigefrist nach § 28 PStG. Bis Vorstand und Imam gelesen haben, „Entwurf zur Prüfung“.
- **Aufwand:** mittel

### Freitag in der Mittagspause
- **Gesehen:** timeanddate, Meeting Planner · https://www.timeanddate.com/worldclock/meeting-help.html
- **Muster:** Zwei Zeitpläne übereinandergelegt, und man sieht, wo sie sich treffen. Es wirkt, weil niemand rechnen muss.
- **Hier:** Im „Jahr als ein Bild“ steht eine fünfte Marke „Freitage“. Sie zeigt 52 Freitage mit dem Beginn der Mittagszeit, darüber zieht man das Band „Meine Pause“. In den Daten der Vorführung beginnt sie an 21 Freitagen zwischen 12:15 und 12:45 und an 31 zwischen 13:15 und 13:38: Eine Pause von 12 bis 13 Uhr endet an 31 Freitagen zu früh. Das weiß kaum jemand genau, und wer es Schule oder Betrieb erklären will, druckt ein sachliches Blatt für das Gespräch.
- **Technik:** Reine Rechnung im Browser aus Tagen, die schon mitkommen; zwei native Schiebefelder, ein SVG, Form und Wort statt nur Farbe. Solange die Gemeinde keine Freitagszeit pflegt (M-073), heißt es „Beginn der Mittagszeit“. Keine Aussage zum Arbeitsrecht.
- **Aufwand:** mittel

### Ihre Führung
- **Gesehen:** JourneyMaker, Art Institute of Chicago (Bericht) · https://www.broadwayworld.com/chicago/article/The-Art-Institute-of-Chicago-Launches-New-Digital-Interactive-20160817
- **Muster:** Familien stellen sich vor dem Besuch ihren eigenen Rundgang zusammen und nehmen ihn als Heft mit. Wer gewählt hat, kommt mit Fragen statt mit Erwartungen.
- **Hier:** Unter dem gezeichneten Gebetsraum werden zwei Abschnitte einer: bis zu sechs Dinge wählen, sagen, wer kommt, eine von drei ruhigen Zeiten antippen. Der Brief an die Gemeinde schreibt sich dabei selbst, das Heft mit Schau-Fragen und kleinen Zählaufgaben kommt aus dem Drucker. Jede Zeit ist ein Vorschlag, die Zusage kommt vom Menschen. Das Arbeitsblatt mit zwölf Rätseln bleibt.
- **Technik:** Echte Formularfelder; ruhige Zeiten aus Öffnungszeiten, Gebetszeiten und Terminen gerechnet, ohne gepflegte Öffnungszeiten nur ein freies Wunschfeld. Der Text wandert im `sessionStorage` zum Kontaktformular, derselbe Baustein wie beim Koffer.
- **Aufwand:** mittel

### Das Buchstabenschloss
- **Gesehen:** Kombinationsschloss des al-Dschazari (1206) · https://aljazaribook.com/en/2019/01/24/combination-lock/ – dazu Kästchen mit Buchstabenscheiben des Muhammad ibn Hamid al-Asturlabi (um 1200, David-Sammlung)
- **Muster:** Vier Scheiben mit Buchstaben, und nur die richtige Stellung öffnet. Man dreht und denkt dabei.
- **Hier:** In den Elifbe-Lektionen mit mehreren Lesezeichen (4, 7, 8) stehen zwei Ringe: Buchstabe und Zeichen. Das Fenster zeigt die Silbe. „Stell ein: bu“, und der Riegel geht auf. Man merkt beim Drehen, was ein Zeichen mit dem Laut macht. Die Tafel mit 87 Feldern klappt darunter ein, Lektion 4 wird halb so lang.
- **Technik:** Zwei Gruppen Auswahlfelder mit `scroll-snap` und Pfeilknöpfen, Silben aus Codepunkten (`silben.ts`), nichts Arabisches getippt. Rückmeldung in ganzen Sätzen, kein Zeitdruck, keine Punkte.
- **Aufwand:** mittel

### Haus der Zeit: Geht Ihre Uhr richtig?
- **Gesehen:** Kaan Üçsu, Witnesses of the Time, Rubrica Contemporanea (2017) · https://ddd.uab.cat/pub/rubrica/rubrica_a2017v6n12/rubrica_a2017v6n12p43.pdf
- **Muster:** Im Muvakkithane neben der Moschee wurde die Zeit bestimmt, und wer vorbeikam, stellte seine Uhr danach. Ein Dienst an allen, im Vorübergehen.
- **Hier:** Restzeit und Anzeige rechnen mit der Uhr des Geräts; geht sie falsch, merkt es niemand. Im Fragenteil der Gebetszeiten steht als Erstes „Geht Ihre Uhr richtig?“: ein Zifferblatt mit zwei Zeigerpaaren und ein klarer Satz. Der Bildschirm in der Moschee gleicht sich selbst ab und sagt klein, wenn sein Gerät falsch geht.
- **Technik:** Eigene kleine Adresse ohne Zwischenspeicher (die Antwort der Anzeige ist zwischengespeichert und taugt nicht dafür), drei Messungen, die schnellste gilt, genau auf etwa eine Sekunde. Gefragt wird erst beim Aufklappen.
- **Aufwand:** klein

## 2. Vorgemerkt, mit Grund

### Zwischen den Zeilen
- **Gesehen:** Koran mit Übersetzung zwischen den Zeilen, Columbia University Libraries · https://online-exhibitions.library.columbia.edu/exhibits/show/quran/qurans
- **Muster:** Die Erklärung steht klein direkt unter dem Wort, nicht am Ende des Buches.
- **Hier:** Wörter wie Cüz, Hatim, Imsakiye, Teravih oder Fitre erklären sich auf Tipp unter sich selbst; ein Knopf zeigt alle. Nie zwischen Koranversen. Erster Nachrücker, sobald der Imam rund zwanzig Erklärungen gelesen hat.
- **Technik:** `ruby` und `rt` mit einem Knopf je Wort, Text aus einer Liste je Sprache.
- **Aufwand:** mittel

### Karalama: das Übungsblatt bleibt
- **Gesehen:** Sakıp Sabancı Museum, Ahmed Karahisarî · https://www.sakipsabancimuzesi.org/en/artist/55/519
- **Muster:** Schreibmeister übten Zeile über Zeile auf demselben Blatt, und das volle Blatt wurde selbst schön.
- **Hier:** Beim Nachspuren in der Elifbe verschwindet heute jeder Zug. Er bliebe als blasse Spur stehen, bis ein ganzes Blatt voll ist. Kommt nach dem Buchstabenschloss; Winkel und Strichfolge legt die Hoca fest.
- **Technik:** Punkte der Züge auf dem Gerät merken, als SVG-Pfade zeichnen, Bild zum Teilen oder Drucken.
- **Aufwand:** mittel

### Zähl mit dem Finger
- **Gesehen:** Imaginarium, National Gallery (Q42) · https://q42.nl/en/work/imaginarium-national-gallery
- **Muster:** Erst die Frage, dann die Erklärung. Wer gezählt hat, hat hingesehen.
- **Hier:** Im Gebetsraum die Stufen der Kanzel oder die Lampen antippen, bevor der Text kommt. Die Zählaufgaben stehen schon im Heft von „Ihre Führung“; im Raum erst, wenn die Kanzel am Telefon ihre Stufen einzeln zeigt.
- **Technik:** Auswahlfelder über der Zeichnung, neuer Kameraausschnitt.
- **Aufwand:** mittel

### Bohça: ein Gruß im Tuch
- **Gesehen:** Sadberk-Hanım-Museum · https://artsandculture.google.com/story/YAVhQFmG4X3nKw
- **Muster:** Das Tuch um das Geschenk ist ein Teil davon; das Aufschlagen der vier Ecken ist der Moment.
- **Hier:** Ein fester Gruß als Link, der sich in vier Ecken öffnet. Die Grußkarte gibt es schon als Bild; vorher klären, wer für Grüße unter der Adresse der Gemeinde einsteht.
- **Technik:** Vier Flächen mit `rotate`, Angaben hinter `#`, nie an den Server.
- **Aufwand:** mittel

### Zwölf ist, wenn die Sonne untergeht
- **Gesehen:** Kaan Üçsu, Witnesses of the Time (2017) · https://ddd.uab.cat/pub/rubrica/rubrica_a2017v6n12/rubrica_a2017v6n12p43.pdf
- **Muster:** In osmanischer Zeit begann die Zählung mit dem Sonnenuntergang. Zwei Tage liegen versetzt übereinander.
- **Hier:** Zwei Bänder auf /kalender erklären, warum der Ramadan am Abend beginnt. Der Imam muss es lesen, und die Seite ist schon dicht.
- **Technik:** Ein SVG aus vorhandenen Tageszeiten.
- **Aufwand:** klein

### Unsere Woche
- **Gesehen:** MIT Museum, in der Übersicht von Numiko · https://numiko.com/insights/best-museum-and-gallery-websites-2026
- **Muster:** Eine Antwort auf „Was ist wann?“, bevor man nach Kategorien fragt.
- **Hier:** Alle regelmäßigen Angebote als sieben Tage. Heute sind es fünf, dafür reichen Wochenzeile und Kalender-Abo.
- **Technik:** Server-Tabelle aus den Terminen.
- **Aufwand:** klein

### Der erste Samstag
- **Gesehen:** Walt Disney Family Museum, Social Narrative · https://waltdisney.org/visit/visitor-information/social-narrative-visiting-museum
- **Muster:** Schritt für Schritt vorher zeigen, was geschieht, nimmt die Angst vor dem ersten Mal.
- **Hier:** Eltern lesen mit ihrem Kind, wie der erste Unterrichtstag abläuft: ankommen, Schuhe, Raum, Pause. Hängt an Angaben der Lehrkräfte.
- **Technik:** Bildfolge aus dem Baukasten, druckbar, im eigenen Bereich mit Raum und Uhrzeit.
- **Aufwand:** mittel

### Wasserweg Ihrer Angaben
- **Gesehen:** Kulturministerium der Türkei, Brunnen in Istanbul · https://ktb.gov.tr/EN-117786/fountains-in-ottoman-istanbul.html
- **Muster:** Der Weg des Wassers von der Quelle über den Verteiler zum Brunnen ist sichtbar gebaut.
- **Hier:** Bei jedem Formular ein Bild: wohin Ihre Angaben fließen und wann sie versiegen. Erst, wenn Löschfristen beschlossen sind und die Rechtsberatung gelesen hat.
- **Technik:** Server-SVG aus der Liste der Formulare.
- **Aufwand:** mittel

### Zollstock
- **Gesehen:** Reisen für Alle, Deutsches Gartenbaumuseum Erfurt · https://gartenbaumuseum.de/media/pages/ihr-besuch/barrierefreie-angebote/da1e6c3b43-1738148508/kurzbericht_deutsches_gartenbaumuseum_pa-12098-2021_de.pdf
- **Muster:** Maße statt Versprechen: Türbreite, Schwelle, Weg vom Parkplatz.
- **Hier:** Auf /kontakt die Maße der Moschee an einem Zollstock. Ohne gemessene Werte nichts zeigen; eine Stunde Messen macht daraus ein kleines Stück.
- **Technik:** Felder in „Seiteninhalte“, Zeichnung vom Server.
- **Aufwand:** klein, nach dem Messen

### Werkzeugwand
- **Gesehen:** Julia Childs Küche, Places Journal · https://www.placesjournal.org/article/julia-childs-kitchens/
- **Muster:** An der Wand ist jedes Werkzeug umrissen; man sieht auf einen Blick, was fehlt.
- **Hier:** Offene Dienste im Ehrenamt als Umrisse, die sich füllen, wenn jemand zusagt. Tabellen gibt es, Verwaltung und Ansichten fehlen; eigene Welle nach dem 27.12.2026.
- **Technik:** `dienst` und `dienst_eintrag`, Recht `ehrenamt.bearbeiten`, keine Namen öffentlich.
- **Aufwand:** groß

### Vertauschte Schuhe
- **Gesehen:** Fundbüro von Transport for London · https://theworld.org/stories/2016/02/17/enter-wonder-emporium-londons-strange-temple-lost-property
- **Muster:** Verlorenes wird sorgsam beschrieben und findet so zurück.
- **Hier:** Nach dem Freitagsgebet steht ein falsches Paar im Regal. Zwei kurze Meldungen, und die Verwaltung bringt sie zusammen. Braucht jemanden, der es pflegt.
- **Technik:** Kleines Formular, Abgleich in der Verwaltung.
- **Aufwand:** mittel

### Das angetippte Wort wird die Überschrift
- **Gesehen:** Joffrey Spitzer, Portfolio (2026) · https://tympanus.net/codrops/2026/02/18/joffrey-spitzer-portfolio-a-minimalist-astro-gsap-build-with-reveals-flip-transitions-and-subtle-motion/
- **Muster:** Der Name, den man antippt, wandert an seinen Platz auf der neuen Seite.
- **Hier:** Aus dem Menü heraus. Der Seitenwechsel wurde gerade umgebaut und soll erst zur Ruhe kommen.
- **Technik:** View Transitions mit benanntem Element.
- **Aufwand:** mittel

## 3. Verworfen

### Die Zunge über dem Fach
- **Gesehen:** Ottografie, Exo Ape · https://www.exoape.com/work/ottografie
- **Muster:** Ein schmaler Streifen ragt aus dem Rand und lässt sich herausziehen.
- **Hier:** Wäre ein weiterer Weg zur Voranmeldung. Den gibt es schon mehrfach, und die Daumenleiste würde voller.
- **Technik:** `popover` am unteren Rand.
- **Aufwand:** klein

### Einmal vormachen
- **Gesehen:** DKTON (2026) · https://tympanus.net/codrops/2026/11/12/dkton/
- **Muster:** Die Seite führt ihre Bedienung einmal selbst vor.
- **Hier:** Der Altersregler zeigt seine geöffnete Tür schon ohne Vorführung. Bewegung ohne Zutun widerspricht den eigenen Regeln.
- **Technik:** Einmalige Fahrt eines Reglers.
- **Aufwand:** klein

## 4. Berichtigt gegenüber der Recherche

- Hadith-Bücher haben schon einen Weg zur Nummer („Zu Hadith springen“, Zehnerschritte). Das Lineal gilt nur für den Koran.
- `/api/anzeige` ist zwischengespeichert. Eine Serverzeit darin wäre alt, der Uhrvergleich braucht eine eigene Adresse.
- Zur Bestattung im Tuch wurde in Hessen nichts bestätigt; es steht deshalb nirgends.

## 5. Nicht erreichbar, nicht umgangen

awwwards.com, britishmuseum.org (Pressemitteilung), emerce.nl, risdmuseum.org, art.thewalters.org, curationist.org, loc.gov, mfa.org, mellonurbanism.harvard.edu, sas.upenn.edu, islamansiklopedisi.org.tr, metmuseum.org, archnet.org, istanbultarihi.ist, roots.gov.sg, artic.edu, accessable.co.uk, londonmuseum.org.uk, uk.icom.museum, wp.nyu.edu
