# Musterkatalog 5: Muster aus der Recherche und der Begehung vom 24.12.2026

Ergänzt `MUSTERKATALOG.md` bis `MUSTERKATALOG-4.md`. Gesucht wurde in drei Feldern (viel besprochene Websites aus 2026, Handwerk und Museen, Dienste für bestimmte Lagen), dazu gingen vier Leser mit eigenen Aufgaben durch den fertigen Bau. Prinzipien sind umgedeutet, nichts ist übernommen. Die Beobachtungen stammen aus Fallstudien, die die Kundschafter gelesen haben; die Seiten selbst wurden nicht ausprobiert, und ein bestimmter Preis ist für keine belegt.

Maßstab der Auswahl: Hebt es den Eindruck, den man nach zehn Sekunden hat, und wird die Seite dabei nicht voller? Zuerst große, dingliche Momente, dann Hilfen, dann Reibung. Die beiden wichtigsten Muster liefen als Versuch im fertigen Bau, bevor sie hier stehen. Der Bauplan dazu ist `WELLE-33.md`; gebaut ist davon noch nichts.

## 1. Ausgewählt, nach Rang

### Der Tag am Tor
- **Gesehen:** Brandon Yasin, Portfolio: Die Seite folgt der Uhr, und die Uhr lässt sich drehen · https://tympanus.net/codrops/2026/11/04/brandon-yasin-portfolio/
- **Muster:** Eine Stimmung, die sonst nur wartet, lässt sich in die Hand nehmen. Man versteht den Ort, weil man ihn selbst durch den Tag schiebt.
- **Hier:** Auf der Startseite steht der Stern schon auf der Linie des Tages, direkt über dem Tor. Man zieht ihn, und das Tor geht durch Mittag, Abend und Nacht: Der Himmel wechselt, der Stein wird dunkel, in den Zellen der Nische gehen Lichter an, aus dem Türspalt fällt Licht auf die Stufen. Loslassen, und es ist wieder jetzt. Das Licht der Tageszeit gibt es seit Welle 0, aber wer nur mittags kommt, sieht es nie.
- **Technik:** Vorhandene Teile (`wechsleHimmel`, `lichtZu`, `data-licht`), ein Griff wie im Tageslauf der Gebetszeiten, die Rechnung lädt erst beim Anfassen. Im Versuch lief der Finger während des Himmelswechsels weiter; jeder Wechsel begann mit einem Halt um 150 ms, gemessen auf einem Rechner, auf dem gleichzeitig anderes lief.
- **Aufwand:** mittel

### Die Karte kommt heim
- **Gesehen:** Kononenko Architectural Bureau: Die große Ansicht wächst aus dem Bild und geht dorthin zurück · https://tympanus.net/codrops/2026/09/18/kononenko-architectural-bureau/
- **Muster:** Ein Ding hat einen Platz. Man verliert nie, woher man kam.
- **Hier:** Tippt man im Wochenteppich auf ein Feld, wird daraus die Eintrittskarte. Zurück war bisher ein Schnitt. Jetzt fliegt der farbige Abriss der Karte in genau das Feld, aus dem er kam, und das Feld leuchtet einmal nach.
- **Technik:** Beim Verlassen merkt ein festes Abbild seinen Platz, nach dem Wechsel gleitet es mit `translate` und `scale` auf das gefundene Feld. Der Versuch traf das Feld bei 390 und 1440 px, 34 bis 36 ms nach dem Wechsel, bei richtig wiederhergestelltem Rollstand.
- **Aufwand:** klein bis mittel

### Ein Satz, fünf Blätter
- **Gesehen:** eigene Begehung der Verwaltung: Ein Termin ist gespeichert, und darunter steht wieder die leere Frage „Wann ist es?“
- **Muster:** Wer etwas einträgt, soll sehen, was daraus geworden ist. Eine Arbeit, viele Orte.
- **Hier:** Nach dem Anlegen steht da „Der Termin steht.“, und darunter fächern sich die Blätter auf, die es jetzt schon gibt: die Karte auf der Website, die Anzeige im Foyer, der Aushang zum Drucken, das Bild zum Teilen, die Helfenden. Jedes ist die echte Ansicht und führt dorthin.
- **Technik:** Server-Bausteine aus dem Bestand (`Blatt`, `Plakat`, `Eintrittskarte` in klein), Fächer nur mit CSS. Ersetzt fünf Textlinks im Kopf.
- **Aufwand:** mittel

### Zu zweit
- **Gesehen:** eigene Begehung mit den Augen eines Kindes; Prinzip der Familien-Rundgänge aus Musterkatalog 4 („Ihre Führung“)
- **Muster:** Zwei Menschen, ein Gerät, eine Aufgabe, die nur gemeinsam geht.
- **Hier:** In den Übungen der Elifbe liegt das Telefon zwischen zwei Leuten. Oben, auf dem Kopf, liegen vier Buchstaben, unten vier Namen. Passen zwei zusammen, verschmelzen sie in der Mitte zu einem Stück Band. Nach acht Paaren ist das Band fertig. Niemand gewinnt gegen den anderen.
- **Technik:** Eigene Insel nach dem Tipp, Daten sind schon auf der Seite, `rotate: 180deg` für die obere Hälfte.
- **Aufwand:** mittel

### Die Karte zum Zeigen
- **Gesehen:** Drehschrank in den Häusern von Safranbolu, Kulturministerium der Türkei · https://www.ktb.gov.tr/EN-113772/safranbolu-houses.html
- **Muster:** Weitergeben mit einer Handbewegung.
- **Hier:** Neben „Teilen“ steht „Zeigen“. Die Karte des Termins dreht sich um, hinten steht groß der QR-Code. Das Gegenüber richtet die Kamera darauf und hat die Seite, ohne Nummer und ohne Gruppe. Am Rechner holt man sich den Termin so aufs eigene Telefon.
- **Technik:** Server-SVG mit `uqr` wie beim Spendencode, `popover`, Drehung in CSS. Kein Skript. Nicht auf der Seite zum Todesfall. Woher das Bild stammt und wozu der Schrank in den Häusern diente, steht nirgends auf der Website.
- **Aufwand:** klein

### Sofraya davet: andere an den Tisch bitten
- **Gesehen:** Meal Train, ein Tag, ein Essen, einer bringt es · https://www.mealtrain.com/articles/333-meal-train-101-everything-you-need-to-know-about-organizing-support
- **Muster:** Wer gerade zugesagt hat, ist der beste Mensch, um den Nächsten zu fragen.
- **Hier:** Nach „Ich bringe das mit“ liegt eine kleine Karte am Teller: „Noch 13 Teller sind leer.“ Ein Tipp öffnet den Teilen-Dialog mit einem fertigen Satz und dem Verweis auf die Tafel. Namen stehen nirgends.
- **Technik:** `TeilenKnopf` bekommt Text und Adresse; das Bild kommt aus der vorhandenen Vorschau des Verweises.
- **Aufwand:** klein

### Das Siegel schlägt
- **Gesehen:** eigene Begehung der Freigaben: Nach dem Siegeln springt die Seite nach oben, ein grüner Kasten, kein Stempel
- **Muster:** Eine Entscheidung mit Gewicht braucht einen Augenblick, in dem man sie sieht.
- **Hier:** Das Siegel fällt auf das Blatt, das Blatt gleitet vom Stapel, das nächste liegt schon da. Man bleibt am Pult.
- **Technik:** Nach dem Absenden kennt die Adresse das erledigte Blatt, der Rest ist CSS.
- **Aufwand:** klein bis mittel

### Das Blatt hört auf den Finger
- **Gesehen:** Clipo: Papier biegt sich, folgt und schnellt zurück · https://tympanus.net/codrops/2026/12/23/clipo/ – dazu Blätter von unten mit einfachen Mitteln · https://dev.to/viliket/native-like-bottom-sheets-on-the-web-the-power-of-modern-css-ld6
- **Muster:** Ein Griff ist ein Versprechen.
- **Hier:** Wortkarte und Tajwid-Leiste im Koran-Leser zeigen oben einen Griff, der nur gemalt ist. Er folgt jetzt dem Finger, federt zurück oder schließt.
- **Technik:** Dieselbe Rechnung wie im Hilfeblatt (6 px Schwelle, der Schwung zählt), als kleiner eigener Haken.
- **Aufwand:** klein

### Die Leiste kommt heim
- **Gesehen:** Loopsii: Die schwebende Navigation setzt sich am Seitenende als Schluss ab · https://tympanus.net/codrops/2026/11/28/loopsii/
- **Muster:** Was den ganzen Weg mitkam, soll ankommen und nicht verschwinden.
- **Hier:** Am Telefon blendet die Daumenleiste vor dem Ende aus, und der Fuß lässt Gebetszeiten und Termine weg, weil sie in der Leiste stehen. Ganz unten fehlen beide. Jetzt bekommt der Fuß unten eine Schwelle, die Leiste setzt sich darauf ab, ihr Schatten vergeht.
- **Technik:** Platz im Fuß statt eines zweiten Wächters; die Leiste bleibt `fixed`.
- **Aufwand:** klein

### Erst lesen, dann antworten
- **Gesehen:** eigene Begehung der Lern-App; das Prinzip „erst zeigen, dann fragen“ gilt seit Welle 23 für die Sprachkurse
- **Muster:** Fragen kann man nur, was jemand schon einmal gesehen hat.
- **Hier:** Der Wissenskurs fragt in der ersten Aufgabe nach einer Reihenfolge, die nirgends stand. Die Aussagen der Lektion liegen mit Quelle schon im Paket. Sie kommen als Blätter zum Wischen vor die erste Frage. Kein neuer Satz, der Entwurfsvermerk bleibt.
- **Technik:** `paket.wissen[…].aussagen`, `scroll-snap`.
- **Aufwand:** klein

## 2. Vorgemerkt, mit Grund

### Das goldene Wort geht mit
- **Gesehen:** au.rel.io · https://tympanus.net/codrops/2026/11/09/au-rel-io/
- **Muster:** Was man angetippt hat, bleibt in der Hand.
- **Hier:** Ein Tipp auf den Ausschnitt eines Suchtreffers führt an die Stelle im Text, das gesuchte Wort ist dort gold. Gut und nützlich, aber der Seitenwechsel bekommt in Welle 33 schon den Heimflug, und die Suche wird gerade an anderer Stelle geändert. Danach als Erstes.
- **Technik:** `CSS.highlights`, die Wörter vor und nach dem Treffer als Kennzeichen. Vorher prüfen, ob `#:~:text=` beim Wechsel im selben Dokument greift.
- **Aufwand:** mittel

### Das Foto aus dem Album
- **Gesehen:** Kononenko Architectural Bureau (siehe oben)
- **Muster:** Die große Ansicht löst sich aus vier Papierecken und kommt dorthin zurück.
- **Hier:** Bildergalerie und Bilder in Nachrichten. Es gibt noch keine freigegebenen Fotos der Gemeinde; ohne sie zeigt das Muster nur Platzhalter.
- **Technik:** `<dialog>` mit einrastender Reihe.
- **Aufwand:** mittel

### Derkenar: Der Rand sagt, was sich geändert hat
- **Gesehen:** Randvermerke osmanischer Schreiber · https://kureansiklopedi.com/detay/derkenar · Christine Woodhead, Osmanlı Araştırmaları 61 (2023) · https://dergipark.org.tr/tr/download/article-file/3217415
- **Muster:** Eine Änderung wird nicht überschrieben, sondern neben dem Alten vermerkt.
- **Hier:** Ein verschobener oder abgesagter Termin zeigt Alt und Neu statt „Seite nicht gefunden“. Echter Nutzen. Braucht neue Spalten in der Datenbank und eine Regel, wer den Vermerk schreibt.
- **Technik:** kleine Migration, `<s>` und `<ins>`, `STATUS:CANCELLED` in der Kalenderdatei.
- **Aufwand:** mittel

### Übungsblatt mit Schreiblinien
- **Gesehen:** Mıstar, die gespannte Schnur unter dem Papier · https://al-furqan.com/ruling-and-page-layout/
- **Muster:** Die Linie ist da und stört nicht.
- **Hier:** Ein Blatt zum Ausdrucken je Buchstabe. Karalama und die Druckwerkstatt decken das meiste schon ab.
- **Technik:** Druckseite aus den vorhandenen Glyphen.
- **Aufwand:** klein

### Urkunde mit den eigenen Buchstaben
- **Gesehen:** Schreiberurkunden mit den Übungen des Schülers · https://dergipark.org.tr/tr/download/article-file/2197259
- **Muster:** Die Urkunde zeigt die Arbeit, nicht nur das Lob.
- **Hier:** Auf der Urkunde stünden die selbst nachgespurten Buchstaben. Der übliche Name dieser Urkunden bezeichnet eine Lehrerlaubnis und darf hier nicht fallen; Text vorher mit einer Lehrkraft.
- **Technik:** Züge aus dem Übungsblatt im Speicher des Geräts.
- **Aufwand:** mittel

### E-Mail richtig daruntergeschrieben
- **Gesehen:** Der Meister schreibt die richtige Form unter die des Schülers · https://education.asianart.org/?p=342
- **Muster:** Verbessern statt anstreichen.
- **Hier:** Bei „gmial.com“ steht darunter „Meinten Sie gmail.com?“. Kleine Hilfe, kein Eindruck; bei der nächsten Arbeit an den Formularen mitnehmen.
- **Technik:** kurze Liste häufiger Anbieter im Browser.
- **Aufwand:** klein

### Dienste, die eine Entscheidung brauchen
- **Zettel für die Schule** (frei an Bayram, hessische Verordnung) · https://sts-ghrf-giessen.bildung.hessen.de/intern/Pruefungsvorbereitung/vo-gsv-2023.pdf: Der Wortlaut muss am Gesetz gelesen und von der Rechtsberatung bestätigt werden.
- **29 Iftar-Abende, jede Familie nimmt einen** · https://help.masjidal.com/?p=29168: Ob die Gemeinde so einlädt, entscheidet der Vorstand.
- **„Bitte rufen Sie mich an“** · https://design-system.service.gov.uk/patterns/phone-numbers/: neue personenbezogene Angabe, braucht Zweck, Frist und Text in der Datenschutzerklärung.
- **Die Seite kennt die Ferien** · https://www.gov.uk/bank-holidays, https://kultus.hessen.de/schulsystem/ferien/ferientermine: Ob der Unterricht in den Ferien ruht, weiß nur die Gemeinde.
- **Das Blatt am Kühlschrank** · https://d3hgrlq6yacptf.cloudfront.net/5f3ecfb22c3ee/content/pages/documents/how-to-produce-a-great-church-notice-sheet.pdf: Jahresblatt, Gebetszeiten und Aushänge lassen sich schon drucken. Ein viertes Blatt erst, wenn jemand danach fragt.

## 3. Gesehen und nicht gebaut

- **Am Telefon ist das Rollen der Zeiger** (au.rel.io): Ein Stern liefe in langen Listen neben der Zeile in der Bildmitte mit. Die Nummer der Sure steht aber in jeder Zeile. Es wäre Unruhe beim Lesen, keine Auskunft.
- **Die Lampe kommt zur Ruhe** (NOHO · https://tympanus.net/codrops/2026/10/15/noho-redesign/): ein eigener Schalter für weniger Bewegung. Die Einstellung des Geräts wirkt schon überall; ein zweiter Schalter macht den Fuß voller und müsste an über dreißig Stellen im Skript und in fünfzehn CSS-Dateien gelten. Wenn jemand danach fragt, gehört er auf `/barrierefreiheit`.
- **Bild aus gewebten Streifen** (Unwoven): Den Kilim aus Streifen und das Fotomosaik gibt es.
- **Schablonenscheibe** (bleibtgleich26 · https://tympanus.net/codrops/2026/09/23/bleibtgleich26-a-180-turn-from-brutalism-to-minimalism/): wäre die fünfte Drehscheibe.
- **Kordel statt „Nach oben“**, **weicher Halt für haftende Titel**: zu wenig Wirkung.
- **Buch zum Blättern mit Ton** (Studio375 · https://tympanus.net/codrops/2026/07/08/ten-years-away-designing-an-interactive-comic-for-studio375s-tenth-anniversary/), **echtes Falten und Feuer** (https://tympanus.net/codrops/2026/10/18/real-folds-real-fire/): brauchen WebGL oder Ton.
- **Kartenflug mit Vorhang** (Mersi · https://tympanus.net/codrops/2026/07/27/between-print-and-digital-the-making-of-mersis-website/): Vorhänge sind ausgeschlossen, das Bild wandert schon.
- **Vogelhäuser an Moscheewänden** (https://www.journal18.org/5689): tragen oft Kuppeln und Minarette.
- **Repetieruhr** (https://collections.vam.ac.uk/item/O77566/watch-markwick--markham): Ton ohne Zutun.
- **Moschee-Radio, Mitfahrbank, Kalender-Abo je Kind, Fitre-Rechner, „War diese Seite hilfreich?“**: Dienste Dritter, Kinderdaten in einer offenen Adresse oder eine religiöse Festlegung.

## 4. Berichtigt gegenüber Recherche und Begehung

- **Paare-Aufgabe der Lern-App:** „Ein Fehlversuch zählt die ganze Aufgabe falsch“ ist kein Fehler. Der Grund steht im Kopf von `lib/lernapp/aufgaben/paare.ts`. Die Regel bleibt.
- **Nachname beim Geschwisterkind:** Die Voranmeldung übernimmt nur, was von den Eltern kommt (`lib/formulare/geschwister.ts`, Positivliste). Angaben zum Kind fallen mit Absicht weg.
- **Teilen-Bild für die Tafel:** Der Verweis auf einen Termin bringt sein Bild schon mit. Ein eigenes Bild aus der Leinwand ist unnötig.
- **Leiste am Seitenende:** `position: sticky` ist nicht nötig. Ein freier Streifen im Fuß tut dasselbe und lässt die Regeln in `globals.css` in Ruhe.
- **Licht beim Ziehen:** Himmel nicht überblenden. In den Mischtönen zwischen hell und dunkel wäre die Schrift zu blass; der Bestand deckt deshalb Fliese für Fliese auf (`leiste/himmelswechsel.ts`).

## 5. Nicht erreichbar, nicht umgangen

awwwards.com (nicht geöffnet), cssdesignawards.com (Siegerseite ohne lesbaren Inhalt), archives.saltresearch.org, archives.collections.ed.ac.uk, journals.univie.ac.at, exhibitions.lib.cam.ac.uk, ancient-history-sites.com
