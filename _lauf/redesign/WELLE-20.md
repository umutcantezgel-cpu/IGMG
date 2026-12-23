# Welle 20: Vier Wege ohne Umweg

Grundlage: Vier Jurymitglieder sind Wege echter Menschen gegangen (Mutter am Telefon, Außenstehender am Rechner, Ältester mit großer Schrift
auf Türkisch, Leitung und Lehrkraft). Die Befunde sind am Code geprüft. Daraus: eine Vorabliste der Leitung und dreizehn Aufträge in fünf
Blöcken, deren Dateien sich nicht überschneiden. Leitgedanke: Wer mit einer Frage kommt, steht nach einem Schritt vor der Antwort.

Pfade ohne Zusatz gelten ab `web/`. „Neu“ heißt: Datei gibt es noch nicht.

## Regeln für diese Welle

- LEITFADEN, ADR 0055 und ADR 0056 gelten ganz: eine große Geste je Seite, höchstens ein Bogen je Seite, Grün trägt, Blau zeichnet.
- Bewegt werden nur `translate`, `rotate`, `scale`, `transform`, `opacity`. Der Endzustand steht in der Grundregel; ohne Skript, bei
  reduzierter Bewegung und im Druck ist jedes Bild fertig. Ziele mindestens 48 px, Kontrast 4,5:1.
- Vorhandene Keyframes und Tokens zuerst (`--ease-eintritt`, `--ease-feder`). Neue Keyframe-Namen meldet der Block.
- Nur die Leitung ändert: `src/app/globals.css`, `messages/{de,tr,en}.json`, `messages/neu-uebersetzt.json`,
  `messages/lernapp/entwurf.json`, jede `index.ts` und `tests/unit/bewegung-regeln.test.ts`. Der Block meldet seine Schlüssel. Neue
  CSS-Dateien legt die Leitung leer an und bindet sie ein.
- Öffentliche Seiten bleiben statisch und unter 180 kB JavaScript, der Spieler der Lern-App unter 210 kB. Vorher und nachher messen.
- Öffentliche Inseln im Browser importieren weder `next-intl` noch `@/lib/utils`, `@/i18n/routing`, `zod`.
- Nichts über die Gemeinde erfinden, keine religiösen Aussagen formulieren. Was fehlt, geht als Frage nach `_lauf/MENSCHEN.md`.
- Neue Einträge im Gerätespeicher beginnen mit `igmg-`. Der Block meldet Schlüssel, Inhalt und Zweck; die Leitung ergänzt
  `docs/recht/entwuerfe/datenschutz-v2-bausteine.md` (M-155) und die Liste in `tests/e2e/datenschutz.spec.ts`.
- Anker, `id`, `data-*` und Überschriften bleiben. Kein Bau, kein eigener Server, kein `git commit`.

**Ausgangsstand:** `8eefd08e`. Die Leitung hat dort schon Dateien aus den Blöcken berichtigt: `FormularInsel.tsx`, `formular.css` (A),
`kinder/page.tsx`, `kinder/[id]/page.tsx`, `FehlmeldungFormular.tsx`, `kinder.json`, `mein-bereich.json` (B), `Seitenrahmen.tsx`,
`start.css` (C), `public/sw.js` (D). Die Blöcke bauen darauf auf und drehen nichts zurück. Die fünf
neuen CSS-Dateien und die Variante `gross:` hat die Leitung schon angelegt.

## Vorabliste der Leitung

### Schon erledigt (nicht noch einmal anfassen)

- `503bed30`: alle Fehler des vierten Jurymitglieds, die Übersicht am großen Rechner, der Lesefilter des Vorstands, die Voranmeldung als
  ausgefülltes Blatt.
- `3e0c3f31`: vorbeier Unterricht als „Nächster Termin“ und im Abmeldeblatt, doppeltes „Abmelden“, rote Felder nach dem Ausfüllen, „Wird
  gesendet …“ bei „Weiter“, Lesezeit kurzer Beiträge, Hinweisfenster auf Englisch, Spendentext im Menü, Knopf auf `/barrierefreiheit`,
  Kontrast unter dem Fensterlicht, Menübilder in Grün, „Yalnızca meal“ ohne Übersetzung, Fehlerseite in der Nacht, Programmteile der
  Offline-Seite, Manifest je Sprache mit Schnellwegen, einheitliche Benennung.
- `8eefd08e`: widersprüchliche Sätze auf „Heute“ und im Wortschatz der Lern-App, abgebrochene Beispielmeldungen.

### Noch offen (klein, sofort)

Am Code bestätigt sind V1, V2, V5 und V7. V3, V4 und V6 hat die Jury gesehen oder gemessen; dort steht die Ursache noch nicht fest oder es
sind Bilder.

| Nr. | Fehler | Datei | Behebung |
|---|---|---|---|
| V1 | Farbproben des Tesbih stimmen nicht: Türkis zeigt Minze, Kobalt zeigt Dunkelgrün. | `src/components/website/tesbih/Tesbih.tsx` (`PROBE`) | Dieselben Töne wie die Perlen. Eine Probe ist ein kleines Zeichen, Blau ist dort erlaubt. |
| V2 | „Baştan“ löscht 71 Perlen sofort und steht neben „Geri“. | wie V1 | Abstand, dazu zehn Sekunden „Zurückholen“ an derselben Stelle. |
| V3 | Das Endstück der Kette ist am linken Rand abgeschnitten (nur im Bild der Jury gesehen, nicht am Code). | wie V1, `src/app/gestaltung/tesbih.css` | Endstück im Bild halten, geprüft bei 33, 71 und 99 auf 390 px. |
| V4 | Beim Wechsel zur Startseite steht rund 280 ms ein leerer weißer Streifen unter dem Kopf (gemessen von der Jury, Ursache am Code noch offen). | `src/components/website/SeitenUebergang.tsx`, `src/app/gestaltung/kopfzeile.css` | Hat nur die alte Seite die Zeile unter dem Kopf, geht sie mit der alten Seite. Die Leitung arbeitet gerade daran (offen im Baum, auch in `Seitenrahmen.tsx`): vor Block C und D einchecken. |
| V5 | Die Suche verlangt jedes Wort: „yasin suresi“ findet nichts. Für Kosten, Kindergarten und Trauerfall fehlt das Stichwort. | `src/lib/suche/sofort.ts`, `verzeichnis.ts`, `messages/bereiche/suche.json` | Füllwörter („suresi“, „Sure“, „wann ist“) weglassen, wenn sonst etwas übrig bleibt. Stichwörter: Kosten, Beitrag, Aidat, Kindergarten, Anasınıfı (Korankurse); Todesfall, Trauer, cenaze, vefat, taziye (Fach „Für den Alltag“ auf `/igmg`, dort steht der Verweis zur UKBA); Nikah, nikâh (Kontakt). |
| V6 | Alle sechs Schaufensterbilder zeigen die alte blaue Fassung. | `public/bilder/schau/*` | Neu aufnehmen, am besten nach der Welle zusammen mit dem Rundgang. |
| V7 | Der Vorstand findet auf der Startwand keinen Weg zu seinem Bericht. | `src/components/verwaltung/uebersicht/Startwand.tsx`, Texte der Übersicht | Handgriff „Gemeinde im Blick“ (Recht `leitung.lesen`) aufnehmen. Gedruckt wird der Bericht dort. |

Zu V5: „Ayetel Kürsi“ als Stichwort für Sure 2, Vers 255, erst mit dem Ja des Imams.

Zu prüfen bei den Offline-Programmteilen: Hängt Vercel `?dpl=…` an `/_next/static/…`, findet `caches.match(anfrage)` den Vorrat ohne diesen
Zusatz nicht. Dann dort mit `ignoreSearch: true` suchen; die Namen tragen ihren Inhalts-Hash.

## Block A: Unterricht finden und anmelden

### A1 Wie alt ist Ihr Kind?

**Für wen:** Eine Mutter mit einem geteilten Link. Sie will wissen: Gibt es etwas für mein Kind, und was kostet es?

**Befund am Code:** Stimmt. `/bildung/korankurse` zeigt nur die Kurse aus der Datenbank. Die drei Klassen mit Alter stehen erst im Formular
(`voranmeldung.json`), der Beitrag erst in dessen vorletztem Schritt. Die Startseite nennt Unterricht in keiner der sechs Platten.

**Was man sieht und tut:** Gleich unter dem Seitenkopf steht die Frage „Wie alt ist Ihr Kind?“. Ein Regler geht von 4 bis 16, die gewählte
Zahl steht groß daneben. Darunter stehen drei gerade Klassentüren in wachsender Größe. Zieht man, geht die passende Tür auf und innen wird
Licht; die anderen treten zurück. In der offenen Tür stehen Name der Klasse, der Kurztext, der Beitrag und „Für diese Klasse voranmelden“
(`?klasse=`). Auf der Startseite kommt als Abschluss der Wand eine siebte Platte über die volle Breite dazu: „Unterricht für Kinder“, mit
denselben drei Türen im Kleinen.

**Vorhandene Bausteine:** Regler wie `gebetszeiten/Tageslauf.tsx`, `Hausfluegel` (`konto/Tuerszene.tsx`), Klassentexte aus
`voranmeldung.json`, `KURSBEITRAG_CENT` und `euro()` (`lib/lernen/schueler.ts`, nur auf dem Server lesen und als Text weitergeben),
`plattenfaecher` in `Ueberblick.tsx`.

**Grenzen:** Die Türen haben einen geraden Sturz, keinen Bogen. Sie sind die eine Geste der Seite; das Klassenzimmer mit den Rahlen bekommt
keine neue Bewegung. Der Beitrag steht nur mit Schalter `anmeldung_beitrag` da, sonst fehlt die Zeile. Das Alter wählt nur aus, es sperrt
nichts; bei 4 steht „ab 4½ Jahren“, bei 5 noch der Kindergarten. Ohne JavaScript stehen alle drei Türen offen. Texte der Startplatte gehören
in `messages/*.json`: melden.

**Fertig, wenn:** Bei 390 px stehen Frage, Regler und offene Tür ohne Rollen im Bild. Von der Startseite bis zum Formular mit gewählter
Klasse sind es drei Tipps. Pfeiltasten bewegen den Regler, die Vorlesehilfe sagt Alter und Klasse. Startseite und Kursseite bleiben unter
180 kB.

**Dateien:** `src/app/[locale]/(website)/bildung/korankurse/page.tsx` · `src/components/website/korankurse/Klassentueren.tsx` (neu) ·
`src/components/website/korankurse/Altersregler.tsx` (neu) · `src/app/gestaltung/klassentueren.css` (neu, auch für die Startplatte) ·
`src/components/website/start/Ueberblick.tsx` · `src/components/website/start/Kachelbilder.tsx` · `messages/bereiche/korankurse.json`

### A2 Erst das Kind, dann die Klasse – und gleich das Geschwisterkind

**Für wen:** Eltern beim Ausfüllen, besonders mit zwei oder drei Kindern.

**Befund am Code:** Stimmt. Schritt 1 fragt Klasse, Geschlecht, Name und erst zuletzt das Geburtsdatum. Die Dankseite führt nur zur
Startseite und zu den Kursen; für das zweite Kind tippt man Adresse und Eltern neu.

**Was man sieht und tut:** Zuerst Name und Geburtsdatum, dann die drei Klassen. Steht das Datum, gleitet die passende Klasse nach oben und
bekommt ein goldenes Siegel „passt zu 8 Jahren“. Wer eine andere nimmt, liest einen freundlichen Satz und kommt trotzdem weiter. Auf der
Dankseite ist der erste Knopf „Geschwisterkind anmelden“: Adresse, Eltern und Beitrag stehen schon da, nur das Kind und seine Gesundheit
sind leer.

**Vorhandene Bausteine:** `lib/gestaltung/gleiten.ts`, `alterAm`, `KursWahl.tsx` als Muster für `?klasse=`, `Schultasche`, `Angabenblatt`,
`lib/formulare/wizard.ts` mit seinen Tests.

**Grenzen:** Die Angaben der Eltern leben nur in der offenen Seite, nie in `localStorage` oder in der Adresse. Einwilligungen und das
SEPA-Mandat werden nie übernommen, sie werden je Kind neu gegeben. Spamschutz und Ratenregel gelten für jede Anmeldung neu. `schueler.ts`
zieht `zod` nach sich: Die Altersrechnung für den Browser braucht eine eigene kleine Datei. Wortlaut und Prüfsumme der Einwilligungen
bleiben. Verschwindet das Geburtsdatum wieder, ist auch das Siegel weg.

**Fertig, wenn:** Zwei Kinder anmelden braucht beim zweiten nur noch Kind, Gesundheit und Einverständnis. Der Server prüft beide Anmeldungen
vollständig. Nach dem Neuladen der Seite ist nichts mehr da. Ohne JavaScript geht der alte Weg. Die Tests des Formularablaufs sind ergänzt
und grün.

**Dateien:** `src/components/website/formulare/VoranmeldungFormular.tsx` · `src/components/website/formulare/KlassenWahl.tsx` (neu) ·
`src/components/website/formulare/KursWahl.tsx` · `src/components/website/formulare/Schultasche.tsx` ·
`src/server/actions/formulare/voranmeldung.tsx` · `src/lib/formulare/wizard.ts` · `src/lib/lernen/klassenalter.ts` (neu) ·
`src/components/formular/FormularInsel.tsx` · `src/app/gestaltung/formular.css` · `messages/bereiche/voranmeldung.json` ·
`tests/unit/formular-wizard.test.ts`

## Block B: Familie in „Mein Bereich“

### B1 Das Samstagsbrett der Eltern

**Für wen:** Eltern abends am Telefon: Was macht mein Kind am Samstag, und hat die Lehrerin geschrieben?

**Befund am Code:** Stimmt. Die Startseite der Eltern nennt keine Nachricht. Der Hinweis „Neues“ erscheint nur, wenn etwas kommt, während
die Seite offen ist, und führt zu „Meine Kinder“ statt in den Kanal. `geplanteStufen()` kennt das Thema der Stunde, zeigt es aber nur
Lehrkräften. Nach der Schließzeit ist das Schreibfeld gesperrt.

**Was man sieht und tut:** Unter der obersten Zeile von „Was ansteht“ liegen zwei Fächer. Fach 1: „Dran ist: …“, wenn etwas eingeplant ist.
Fach 2: ein Umschlag „Neues im Elternkanal, heute 19:00“. Kam seit dem letzten Öffnen auf diesem Gerät etwas, rückt er einmal aus dem
Schlitz. Ein Tipp öffnet den Kanal selbst. In der Leiste der Eltern steht „Nachrichten“ statt „Gemerkt“. Ist der Kanal zu, darf man
vorschreiben: Der Text bleibt auf dem Gerät, der Knopf sagt „Senden geht ab 8 Uhr“.

**Vorhandene Bausteine:** `Briefkasten.tsx` (Umschlag), `Fach.tsx`, `TagesZeile.tsx`, `anstehend.ts`, `geplanteStufen()`, `kanaeleFuer()`,
`leseLage()`, `eintraege.ts` (`VORRANG`), `SperrBand.tsx`.

**Grenzen:** Der Server gibt je Elternkanal nur die Uhrzeit der letzten fremden Nachricht heraus: kein Inhalt, kein Name, keine Vorschau
(ADR 0034). Er liefert sie nur, wenn die Person den Kanal lesen darf. „Gesehen“ steht nur im Gerät; es entsteht keine Lesebestätigung. Die
Sendesperre bleibt auf dem Server, nichts wird von selbst gesendet. Vorschreiben gibt es nur für Erwachsene im Elternkanal, nie für Kinder.
Der Entwurf verschwindet beim Senden, beim Abmelden und nach zwei Tagen. Bei mehreren Kanälen steht je Gruppe ein Umschlag mit dem Namen der
Gruppe.

**Fertig, wenn:** Vom Öffnen der App bis in den Kanal ist es ein Tipp, ohne Rollen bei 390 px. Ohne Lehrplan, ohne Chat und ohne Nachricht
sieht die Seite aus wie heute, kein leeres Fach. Eine Prüfung belegt: Die Antwort des Servers enthält weder Text noch Namen. Lesezeichen
sind unter „Ihre Bereiche“ weiter da.

**Dateien:** `src/app/[locale]/(konto)/mein-bereich/page.tsx` · `src/components/mein-bereich/anstehend.ts` ·
`src/components/mein-bereich/tagesfolge.ts` · `src/components/mein-bereich/TagesZeile.tsx` · `src/components/mein-bereich/Elternbrett.tsx`
(neu) · `src/components/mein-bereich/Hausbuehne.tsx` · `src/components/mein-bereich/Briefkasten.tsx` ·
`src/components/mein-bereich/eintraege.ts` · `src/components/mein-bereich/BereichLeiste.tsx` ·
`src/components/mein-bereich/MeinBereichRahmen.tsx` · `src/components/chat/ChatFenster.tsx` · `src/components/chat/SperrBand.tsx` ·
`src/components/chat/entwurf.ts` (neu) · `src/app/[locale]/(konto)/mein-bereich/gruppen/[id]/chat/page.tsx` · `src/lib/chat/dienst.ts` ·
`src/app/gestaltung/bereich.css` · `messages/bereiche/mein-bereich.json` · `messages/bereiche/chat-fenster.json` ·
`tests/unit/mein-bereich-tagesfolge.test.ts`

### B2 Das leuchtende Tor geht auf

**Für wen:** Ein Kind, das üben will.

**Befund am Code:** Stimmt. Die laufende Station ist die größte und hellste Fläche der Seite, aber nur ein `<li>` mit einer Zahl. Einen Weg
zum Üben gibt es auf der Startseite des Kindes nur, wenn die Lehrkraft eine Aufgabe der Lern-App gegeben hat.

**Was man sieht und tut:** Unter der Zahl im Tor steht „Üben“. Beim Tippen gehen die Flügel auf und man geht hindurch zum Elifbe, an die
Stelle, an der man zuletzt war. Geschaffte Stationen drehen beim Antippen einmal ihren Stern und zeigen ihren Namen. In „Deine Bereiche“ ist
der erste Bogen „Üben“.

**Vorhandene Bausteine:** `Stationenwand.tsx`, `lichttuer`, `StufenStern`, `Hausfluegel`, Gang durch die Tür (`data-tor`, `tor.css`; in
`Nischenwand.tsx` schon benutzt), `lib/elifbe/uebung.ts` (Fortschritt im Gerät), `/elifbe/ueben`.

**Grenzen:** Station 3 ist nicht Lektion 3: keine feste Zuordnung, solange keine Lehrkraft sie bestätigt. Ziel je Kursart: `elifbe` führt
zum Üben, `kuran` und `hifz` zum Koran, `tecvid` und `ilmihal` bekommen kein erfundenes Ziel; dann bleibt das Tor ohne Verweis und ohne
„Üben“. Das Ziel steht schon im HTML, das Gerät macht es nur genauer. Die Liste bleibt eine Liste mit Stand als Text. Namen geschaffter
Stationen gehen auch mit der Tastatur auf.

**Fertig, wenn:** Ein Kind kommt mit einem Tipp vom Start in eine Übung und mit „Zurück“ wieder vor sein Tor. Das Tor hat einen Namen für
die Vorlesehilfe („Üben: Station 3, …“). Bei reduzierter Bewegung wechselt die Seite ohne Flügel.

**Dateien:** `src/components/mein-bereich/Stationenwand.tsx` · `src/components/mein-bereich/Lernwegbuehne.tsx` ·
`src/components/mein-bereich/Lernweg.tsx` · `src/components/mein-bereich/Uebungstor.tsx` (neu) ·
`src/components/mein-bereich/SchuelerStart.tsx` · `src/components/mein-bereich/Kinderbuehne.tsx` ·
`src/components/mein-bereich/Nischenwand.tsx` · dazu `mein-bereich/page.tsx`, `bereich.css`, `kinder.json` aus diesem Block

### B3 Zwei kranke Kinder, eine Abmeldung

**Für wen:** Eltern mit mehreren Kindern in derselben Stunde, abends vorher oder morgens.

**Befund am Code:** Stimmt. Die Sterne der Kinder sind Schmuck. „… fehlt heute“ gibt es nur am Tag selbst, je Kind ein Knopf, und jeder
führt auf eine andere Seite mit eigenem Formular.

**Was man sieht und tut:** In der nächsten Unterrichtsstunde sind die Sterne Schalter. Ein Tipp dreht den Stern um, er liegt als Umriss da:
„Emre fehlt“. Darunter klappt ein Streifen auf: vier Gründe und ein Knopf „Emre und Yunus für Samstag abmelden“. Danach steht „abgemeldet“
am Umriss.

**Vorhandene Bausteine:** `Sternmarke.tsx`, `meldeKindFehlend` (`server/actions/unterricht.ts`, ein Kind je Aufruf), die vier Gründe mit
Zeichen aus `FehlmeldungFormular.tsx`, die gemeinsame Aufklappbewegung, `istVorbei` aus `lib/lernen/termine.ts`.

**Grenzen:** Der Server prüft jedes Kind einzeln (`fehlmeldung.anlegen`). Klappt es nur bei einem, steht das klar da. Die Zeile ist ein
Verweis: Die Schalter liegen daneben, nicht darin. Ohne JavaScript führt der Stern wie heute auf die Kindseite. Zurücknehmen gibt es noch
nicht auf dem Server: Vor dem Senden dreht ein zweiter Tipp den Stern zurück, danach steht dort der Weg zur Lehrkraft. Eine eigene Rücknahme
wäre ein eigener Auftrag.

**Fertig, wenn:** Zwei Kinder sind mit vier Tipps abgemeldet, auch schon am Vorabend. Eine vorbeie Stunde bietet nie Abmelden an. Die
Lehrkraft sieht zwei einzelne Meldungen wie bisher.

**Dateien:** `src/components/mein-bereich/Sternmarke.tsx` · `src/components/mein-bereich/Sternabmeldung.tsx` (neu) ·
`src/components/kinder/FehlmeldungFormular.tsx` · `src/app/[locale]/(konto)/mein-bereich/kinder/page.tsx` ·
`src/app/[locale]/(konto)/mein-bereich/kinder/[id]/page.tsx` · `src/server/actions/unterricht.ts` · `messages/bereiche/kinder.json` · dazu
`TagesZeile.tsx`, `tagesfolge.ts`, `anstehend.ts`, `bereich.css` aus diesem Block

## Block C: Wer fremd ist, findet hinein

### C1 Ihr Besuch

**Für wen:** Jemand, der noch nie in einer Moschee war und sich fragt: Darf ich da rein, wie geht das?

**Befund am Code:** Stimmt. Die Antworten gibt es, aber verstreut: Anfahrt unten auf `/kontakt`, Türstand in der Mitte, der Satz zu den
Schuhen im gezeichneten Raum. „Besuch vereinbaren“ springt nur zu einem leeren Brief. „Moschee entdecken“ steht im Menü Bildung.

**Was man sieht und tut:** „Besuch in unserer Moschee“ rückt auf `/kontakt` direkt unter den Wegweiser und wird ein Weg mit vier Stationen
auf einem Boden: hinkommen, die Tür (offen oder zu, jetzt), Schuhe vor der Schwelle, Fragen und Führung. „Besuch vereinbaren“ schreibt den
Betreff in den Brief und setzt den Zeiger ins Namensfeld. Im Raum der Startseite steht neben „Hineingehen“ ein zweiter Weg „Selbst
vorbeikommen“. „Moschee entdecken“ steht im Menü Moschee.

**Vorhandene Bausteine:** `kontakt.besuchstext`, `anfahrtAuto`, `anfahrtOeffentlich`, `anfahrtFuss` und Öffnungszeiten aus dem Seiteninhalt,
`JetztGeoeffnet`, Satz der Station `tuer` in `raum.json`, `Dinge.tsx`, `goldbuehne`, `Text … platzhalter`.

**Grenzen:** Nur Sätze, die es schon gibt. Eine Station, deren Angabe noch ein Platzhalter ist, entfällt. Kleidung, Fotos und Zuschauen beim
Gebet stehen nirgends: nicht schreiben, sondern fragen. Kein neuer Bogen: Die Tür der Öffnungszeiten bleibt der eine auf der Seite. Ein
schon ausgefüllter Betreff wird nicht überschrieben. Ohne JavaScript springt der Knopf wie heute zum Brief. `#kontakt-besuch`, `#nachricht`
und `#karte` bleiben. Pflegt die Gemeinde ihr Menü selbst, gilt weiter ihr Menü. `RaumBand` steht auch auf `/webseite-fuer-moscheen`: Dort
erscheint der zweite Weg nicht.

**Fertig, wenn:** Von der Startseite sind es zwei Klicks bis zu allen vier Antworten. Der Türstand stimmt mit der Fußzeile überein. Nach
„Besuch vereinbaren“ steht der Betreff da und man tippt sofort seinen Namen. Weg, Seitenpfad und „Weiter mit“ von `/moschee-entdecken`
passen zum neuen Platz im Menü.

**Dateien:** `src/app/[locale]/(website)/kontakt/page.tsx` · `src/components/website/kontakt/Besuch.tsx` ·
`src/components/website/kontakt/Besuchsweg.tsx` (neu) · `src/components/website/kontakt/Brief.tsx` ·
`src/components/website/kontakt/BetreffSetzen.tsx` (neu) · `src/components/website/formulare/KontaktFormular.tsx` ·
`src/components/website/moschee/RaumBand.tsx` · `src/app/[locale]/(website)/moschee-entdecken/page.tsx` ·
`src/components/website/navigation.ts` · `src/app/gestaltung/besuch.css` (neu) · `messages/bereiche/kontakt.json` ·
`messages/bereiche/raum.json` · `tests/unit/navigation.test.ts`

### C2 Die Nische ist die Tür, das Buch hat ein Register

**Für wen:** Nachbarn, Schülerinnen, Interessierte: Was glauben die eigentlich?

**Befund am Code:** Stimmt. Eine Nische filtert nur und rollt nach unten; erst „Mehr erfahren“ öffnet das Thema. Themen ohne Text und ohne
Artikel zeigen Wand und Themenliste, sonst nichts. Der Einband am Ende führt von jedem Thema zum Tesbih, weil er dem Menü folgt.

**Was man sieht und tut:** Ein Klick auf die Nische, und man steht vor der Wand dieses Themas. Hat das Thema noch keinen Text, liegt dort
ein aufgeschlagenes Buch: links der Titel, rechts Lesezeichen mit echten Wegen. Das sind Seiten im Haus (Moschee: Gebetsraum; Koran: Leser;
Gottesdienst: Gebetszeiten), Seiten beim Dachverband und „Fragen Sie uns“. Der Einband am Ende trägt das nächste Thema. In der Übersicht
führt jede Artikelzeile weiter, auch eine ohne Text: dann zum Thema.

**Vorhandene Bausteine:** Flug der Nische in die Wand (`data-morph-karte="nische"`, `Nischenwand.tsx`), `netzwerkZiel()` und
`Verweisliste.tsx`, `Registerzeile`, `Einband.tsx`, `WeiterMit.tsx`, `THEMENNISCHE`.

**Grenzen:** Keine neuen religiösen Sätze, auch keine Kurzfassung. Verweise nach außen zeigen ihre Sprache und dass sie das Haus verlassen.
Hinweis und Marke „Entwurf“ (ADR 0047) bleiben, wo sie sind. Der Filter entfällt in der Übersicht, die Themenseite ist der Filter; die Suche
bleibt. Zeilen ohne Text bekommen weiter keine Lesezeit; ihr Verweis führt zum Buch des Themas, also nicht ins Leere. Die Leitung ergänzt
das in ADR 0055 (Abschnitt „Nischenwand“). Islam-Seiten enden weiter mit dem Buch, nicht mit einer Tür. Nach dem letzten Thema führt der
Einband zur Übersicht.

**Fertig, wenn:** Von `/islamisches-wissen` ist es ein Klick zu jedem Thema, ohne JavaScript ebenso. Kein Thema endet leer: Jedes hat
mindestens drei Wege weiter. Der Einband zeigt nie zweimal dasselbe Ziel wie `ThemaWeiter`. Das JavaScript der Übersicht wird nicht mehr.

**Dateien:** `src/app/[locale]/(website)/islamisches-wissen/page.tsx` · `src/app/[locale]/(website)/islamisches-wissen/[thema]/page.tsx` ·
`src/components/website/wissen/WissenInsel.tsx` · `src/components/website/wissen/Themennische.tsx` ·
`src/components/website/wissen/WissenInhalte.tsx` · `src/components/website/wissen/WissenKarten.tsx` ·
`src/components/website/wissen/ThemaWeiter.tsx` · `src/components/website/wissen/Themenbuch.tsx` (neu) ·
`src/components/website/wissen/themenwege.ts` (neu) · `src/components/website/WeiterMit.tsx` · `src/components/website/weiter/Einband.tsx` ·
`src/components/website/Seitenrahmen.tsx` · `src/app/gestaltung/wissen.css` · `messages/bereiche/wissen.json` ·
`tests/unit/wissen-anzeige.test.tsx`

### C3 Das Tor erwacht

**Für wen:** Alle, die zum ersten Mal kommen. Die ersten zwei Sekunden am Rechner sind heute ein Standbild.

**Befund am Code:** Stimmt. Das Tor bewegt sich nur beim Rollen; einen Auftritt gibt es nicht.

**Was man sieht und tut:** Der goldene Stern steigt an seinen Platz. In zwei, drei Ringen gehen die Fugen um ihn an. Reihe für Reihe
bekommen die Zellen der Nische von unten nach oben Licht. Zuletzt gehen die Flügel vom geschlossenen Zustand auf den heutigen Spalt, und
Licht fällt auf die Stufe. Zusammen höchstens 1,6 Sekunden, dann steht das Bild von heute. Man muss nichts tun und kann jederzeit rollen.

**Vorhandene Bausteine:** `Portal.tsx` (`REIHEN`, `portal-licht`, `Hausfluegel`), `Himmel` mit Sonne in `Buehne.tsx`, Merker wie
`konzepthinweis-merker.ts` mit kleinem Skript vor dem ersten Zeichnen.

**Grenzen:** Text, Stein und Zeile mit dem Gebet stehen vom ersten Bild an; nichts davon beginnt unsichtbar (LCP). Der Auftritt liegt auf
einer eigenen inneren Ebene, `portal-auf` und `torweg-fluegel` bleiben. Rollt jemand los, gewinnt das Rollen. Mit offenem Hinweisfenster
beginnt er erst nach dem Schließen. Einmal je Besuch, nicht beim Zurückkommen und nicht beim Gang über eine Tür. Kein `:has()` am `html`,
keine Masken auf wachsenden Ebenen. Nachts kommt dasselbe in Lampenlicht.

**Fertig, wenn:** LCP und Layoutsprung sind gemessen wie vorher (Sprung 0,000). Beim zweiten Aufruf steht alles sofort. Bei reduzierter
Bewegung und ohne Skript ist nichts anders als heute. Keine verlorenen Bilder bei vierfach gedrosseltem Prozessor. Zuwachs höchstens 0,3 kB.

**Dateien:** `src/components/website/start/Portal.tsx` · `src/components/website/start/Buehne.tsx` ·
`src/components/website/start/tor-merker.ts` (neu) · `src/components/website/KonzeptHinweisOeffner.tsx` · `src/app/gestaltung/torweg.css` ·
`src/app/gestaltung/start.css` · `src/app/gestaltung/torerwacht.css` (neu)

## Block D: Jeden Tag, mit großer Schrift, auch ohne Netz

### D1 Große Schrift ist eine eigene Fassung

**Für wen:** Ältere, die ihr Telefon auf 150 oder 200 % gestellt haben.

**Befund am Code:** Stimmt. Die Wortmarke bricht nicht um und die Kopfzeile schrumpft nicht: Ab etwa 130 % liegt der Menüknopf außerhalb des
Bildes. Die Zeilen der Tagesbahnen sind fest 3,5 rem hoch und schneiden die Beschreibung ab. Bei 200 % ist die Monatstabelle fast doppelt so
breit wie ihr Rahmen. Das verletzt WCAG 1.4.4 und 1.4.10.

**Was man sieht und tut:** Der Kopf zeigt Zeichen, Suche und Menü, ohne Wortmarke. Darunter steht das nächste Gebet über die volle Breite,
der Seitenpfad eine Zeile tiefer. Die sechs Zeiten dürfen zweizeilig werden: Name, darunter die Uhrzeit. Bei Suren steht der arabische Name
unter dem türkischen. Die Daumenleiste hat drei große Fächer: Gebetszeit, Koran, Menü.

**Vorhandene Bausteine:** Breitenabfragen in rem folgen der Schrift des Browsers; `DaumenleisteLive.tsx` nutzt das schon (`SCHMAL`). Die
Leitung legt in `globals.css` die Variante `gross:` an: `@media (width < 19rem)`. Sie trifft 390 px ab etwa 129 % und 360 px ab etwa 120 %,
320 px bei 100 % aber nicht.

**Grenzen:** Eine Stufe, keine einzelnen Flicken. Die Wortmarke bleibt für Vorlesehilfen. Was in der Daumenleiste entfällt, steht im Menü.
Bei 100 % ändert sich kein Pixel. In der Monatstabelle bleibt die Spalte mit dem Tag stehen, und man sieht, dass rechts mehr kommt.

**Fertig, wenn:** Bei 390 px und 200 % läuft keine von zwölf Seiten quer, und der Menüknopf ist im Bild: Start, Gebetszeiten, Koran, eine
Sure, Kalender, Tesbih, Veranstaltungen, Kontakt, Spenden, Korankurse, Suche, Offline. Keine Beschreibung ist abgeschnitten. Dafür gibt es
einen E2E-Fall. Findet der Fall Fehler in Dateien anderer Blöcke, meldet der Block sie der Leitung.

**Dateien:** `src/components/website/Header.tsx` · `src/app/gestaltung/kopfzeile.css` · `src/components/website/leiste/LeisteLive.tsx` ·
`src/components/website/leiste/DaumenleisteLive.tsx` · `src/components/website/gebetszeiten/Tagesbahnen.tsx` ·
`src/components/website/gebetszeiten/MonatsTabelle.tsx` · `src/components/website/quran/SurenKopf.tsx` ·
`src/components/website/kontakt/Umschlag.tsx` · `src/app/gestaltung/tageslauf.css` · `tests/e2e/grosse-schrift.spec.ts` (neu)

### D2 Nach dem letzten Gebet blättert der Tag um, donnerstags steht der Freitag da

**Für wen:** Wer abends den Wecker für den Morgen stellt. Und wer wissen will, wann freitags offen ist.

**Befund am Code:** Stimmt. Nach dem Nachtgebet nennt der Kopf „İmsak (yarın)“, die sechs Bahnen darunter zeigen weiter heute, alle mit
Haken. Die Zeiten von morgen liegen schon im Browser (45 Tage). Den Freitag nennt die Seite nur in der Tabelle.

**Was man sieht und tut:** Nach dem Nachtgebet ziehen die Bahnen von heute ab, darunter stehen die Zeiten von morgen: „Yarın · 24 Aralık“.
Über den Bahnen stehen zwei große Wörter, „Bugün | Yarın“, jederzeit antippbar. „Aylık“ öffnet beim heutigen Tag. Von Donnerstagabend bis
zum Ende der Freitagszeit trägt die Mittagsbahn den Namen Freitagsgebet, die Angabe aus den Öffnungszeiten und „Hutbeyi okuyun“.

**Vorhandene Bausteine:** `tage`, `naechstesGebet(…)` mit `morgen`, Bewegung `tagesbahn-abzug` und `--blatt`, `HutbaKarte.tsx` und
`netzwerkZiel('freitagspredigt')`, Zeichnung `kanzel` aus `Dinge.tsx`, Öffnungszeiten aus dem Seiteninhalt.

**Grenzen:** Uhrzeiten werden nie verändert, nur der Tag gewechselt; „Yarın“ steht immer dabei. Nächstes Gebet und Restzeit rechnen mit der
echten Uhr. Beim ersten Laden blättert nichts, es steht gleich richtig da. `#gz-naechstes` und die feste Breite der Uhrzeit bleiben. Die
Zeit der Mittagsbahn bleibt die berechnete; die Freitagsangabe steht daneben und heißt so, wie die Gemeinde sie gepflegt hat. Ohne gepflegte
Angabe bleibt die Zeile weg (M-073 ist offen). Leiste und Startseite zeigen wie bisher nur das nächste Gebet.

**Fertig, wenn:** Geprüft mit gestellter Uhr: vor und nach dem Nachtgebet, um Mitternacht, am letzten Tag des Fensters, donnerstags und
freitags, in Sommer- und Winterzeit. Nach dem Nachtgebet steht nirgends mehr eine Liste mit sechs Haken als Hauptbild. Mit der Tastatur geht
der Wechsel ebenso.

**Dateien:** `src/components/website/gebetszeiten/GebetszeitenSeite.tsx` · `src/components/website/gebetszeiten/Tageswahl.tsx` (neu) ·
`src/components/website/gebetszeiten/Freitagszeile.tsx` (neu) · `src/components/website/gebetszeiten/GebetszeitenTabs.tsx` ·
`src/app/[locale]/(website)/gebetszeiten/page.tsx` · `src/lib/gebetszeiten/freitag.ts` (neu) · `messages/bereiche/gebetszeiten.json` ·
`tests/unit/gebetszeiten-umblaettern.test.ts` (neu) · dazu `Tagesbahnen.tsx`, `MonatsTabelle.tsx`, `tageslauf.css` aus diesem Block

### D3 Die Moschee in der Tasche

**Für wen:** Wer die Seite wie eine App nutzt: unterwegs, im Keller, im Zug.

**Befund am Code:** Stimmt. Die Offline-Seite zeigt drei Knöpfe und keine Zeit, obwohl das Gerät sie hat. Tesbih und Kalender fehlen ohne
Netz ganz. Dass man die Seite auf das Telefon legen kann, steht nirgends.

**Was man sieht und tut:** Ohne Netz steht man vor einer Nische mit Lampe. Groß: das nächste Gebet und die Zeiten bis morgen. Darunter, was
wirklich da ist: „Weiterlesen“ bei einer gespeicherten Sure, Tesbih, Kalender. Kommt das Netz zurück, geht die Lampe an und die gewünschte
Seite öffnet sich. Auf der Seite der Gebetszeiten steht ein Streifen „Telefonunuza koyun“: das Tor als Symbol in einem gezeichneten Telefon,
bei Android ein echter Knopf, beim iPhone zwei gezeichnete Schritte.

**Vorhandene Bausteine:** `public/sw.js` (`VORHALTEN`), `Zustandsbuehne.tsx`, `Registerzeile`, `useJetzt`, `naechstesGebet`,
`igmg-quran-weiterlesen` und `igmg-quran-offline`, `Handy.tsx`, `lib/pwa/manifest.ts` der Leitung.

**Grenzen:** Suren kommen weiter nur in den Vorrat, wenn die Person „Offline speichern“ tippt (B-27); die Offline-Seite nennt nur solche.
Von selbst vorgehalten werden nur öffentliche Seiten ohne Personendaten. Nie Verwaltung, Mein Bereich, Formulare. Die vorgehaltenen Zeiten
tragen ihr Datum: Liegt heute nicht mehr darin, steht das da statt einer falschen Zeit. „Noch einmal versuchen“ ist ein einfacher Verweis
und braucht kein Programm. Kein Fenster, das zum Ablegen drängt; in der abgelegten Fassung verschwindet der Streifen. Der Bogen der Nische
ist der eine der Seite.

**Fertig, wenn:** Ohne Netz, frisch nach dem ersten Besuch: Offline-Seite in de, tr und en vollständig, mit Uhrzeit, Menü geht auf, keine
Fehlerseite in zehn Versuchen. Tesbih und Kalender öffnen nach einem Besuch. Kommt das Netz, ist man ohne Tipp auf der gewünschten Seite.
`tests/e2e` zum Vorrat bleibt grün.

**Dateien:** `public/sw.js` · `src/app/[locale]/(website)/offline/page.tsx` · `src/components/website/fehler/OfflineNische.tsx` (neu) ·
`src/components/website/fehler/ErneutLadenKnopf.tsx` · `src/components/website/leiste/AufsTelefon.tsx` (neu) ·
`src/components/website/werkstatt/Handy.tsx` · `src/app/gestaltung/offline.css` (neu) · `messages/bereiche/fehlerseiten.json` · dazu
`gebetszeiten/page.tsx`, `gebetszeiten.json` aus diesem Block

## Block E: Lehren und Lernen

### E1 Aufgabe geben: das Regal

**Für wen:** Eine Lehrkraft nach der Stunde: „Bis Samstag Lektion 3.“

**Befund am Code:** Stimmt. Ein Auswahlfeld enthält alle Einheiten aller Kurse. Die Lektionen heißen nur „Lektion 1, 2, 3“, obwohl
`lektionenVon()` ihre Art mitliefert. Man kann keine ansehen, und die Frist beginnt leer. Auf der Gruppenseite führt kein Weg vom nächsten
Termin hierher.

**Was man sieht und tut:** Ein Brett mit sechs Buchrücken, je Kurs einer. Ein Tipp zieht das Buch heraus, darunter liegen seine Einheiten
als Platten nach Stufe; die zuletzt aufgegebene ist markiert. Jede Lektion zeigt Nummer und Art, daneben „Ansehen“. „Fällig“ steht schon auf
dem nächsten Unterricht. Ziel, Bestenliste und Wochenstand sind eingeklappt. Auf der Gruppenseite hängt am Blatt des nächsten Termins
„Aufgabe geben“.

**Vorhandene Bausteine:** `hadith/Buecherregal.tsx` und `einband.ts` als Vorbild, `einheitenVon`, `lektionenVon`, `zuweisungsDetails`,
`Terminwochen.tsx`, gemeinsame Aufklappbewegung (`details`), Kursfarben der Lern-App.

**Grenzen:** Wege über Adressen (`?kurs=`, `?einheit=`), also auch ohne JavaScript. Aktion, Rechte und Grenzen auf dem Server bleiben, wie
sie sind (`lernappZuweisen`). Die Frist ist nur ein Vorschlag und lässt sich leeren. Fehlt ein Kurs, fehlt sein Buch. „Ansehen“ verändert
keinen Lernstand der Lehrkraft; geht das nicht ohne Eingriff in den Spieler, entfällt der Verweis und der Block meldet es. Rücken in
Grün-Stufen, Türkisch und Arabisch richtig gesetzt.

**Fertig, wenn:** Vom Blatt des nächsten Termins bis zur gegebenen Aufgabe sind es höchstens fünf Tipps, ohne Tippen von Text. Bei 390 px
steht das Regal ganz im Bild. Lehrkräfte ohne Recht sehen weiter 404.

**Dateien:** `src/app/[locale]/(konto)/mein-bereich/unterricht/[gruppe]/lern-app/page.tsx` ·
`src/app/[locale]/(konto)/mein-bereich/unterricht/[gruppe]/page.tsx` · `src/components/unterricht/Aufgabenregal.tsx` (neu) ·
`src/components/unterricht/Lektionswahl.tsx` (neu) · `src/components/unterricht/Terminwochen.tsx` · `src/lib/lernapp/gruppe/dienst.ts` ·
`src/app/gestaltung/aufgabenregal.css` (neu) · `messages/bereiche/unterricht.json`

### E2 Die Lektion wartet auf dich

**Für wen:** Wer am Telefon lernt, im Bus, mit wenig Zeit.

**Befund am Code:** Stimmt. Der Stand einer laufenden Lektion liegt nur im Speicher der offenen Seite: Neu laden heißt wieder Aufgabe 1 von
23. Eine Pause gibt es nicht. Am Ende einer Einheit mit einer Lektion steht ein fast leeres grünes Feld.

**Was man sieht und tut:** Etwa nach jeder achten Aufgabe kommt das Webband groß in die Mitte, das gewebte Stück schlägt einmal an: „8 von
23 – weiter oder später?“. Wer später sagt oder das Telefon weglegt, steht beim nächsten Mal genau an dieser Aufgabe. Am Ende einer kurzen
Einheit knüpft sich das fertige Feld dieses Kurses von der Mitte nach außen.

**Vorhandene Bausteine:** `engine/sitzung.ts` (reiner Zustand, gut zu sichern), `merkeWeiter` und der Gerätespeicher,
`Fortschrittsleiste.tsx`, `Knuepfmoment.tsx`, `Knuepfbild.tsx`, `muster.ts`.

**Grenzen:** Bewertungen werden schon jetzt sofort gespeichert: Beim Weitermachen darf keine Karte ein zweites Mal zählen und keine XP
doppelt kommen. Gesichert wird nur der Stand, nicht die Antworten, je Profil, eine Lektion, höchstens sieben Tage. Hat sich das Paket
geändert oder sind Hör- oder Sprechübungen jetzt anders eingestellt, beginnt die Lektion ohne Fehlermeldung neu. Der Stand bleibt auf dem
Gerät und geht nicht in den Abgleich. Kein Druck (ADR 0043): keine Zeitangabe, kein „fast geschafft“, „später“ ist so groß wie „weiter“.
Lektionen unter vierzehn Aufgaben haben keine Pause. Schriftrichtung `ar` beachten. Die Datenbank im Gerät behält ihre Version.

**Fertig, wenn:** Nach Aufgabe 11 neu geladen steht Aufgabe 12 da, auch ohne Netz. Unit-Tests belegen: keine doppelte Bewertung, keine
doppelten XP, Paketwechsel beginnt neu. Bei 390 px stehen am Ende Titel, Ergebnis und „Weiter“ im ersten Bild, das Feld nimmt höchstens 45 %
der Höhe. Spieler unter 210 kB.

**Dateien:** `src/components/lernapp/Spieler.tsx` · `src/components/lernapp/Zwischenhalt.tsx` (neu) ·
`src/components/lernapp/inseln/UebenInsel.tsx` · `src/components/lernapp/Fortschrittsleiste.tsx` ·
`src/components/lernapp/AbschlussInhalt.tsx` · `src/components/lernapp/teppich/Knuepfmoment.tsx` ·
`src/components/lernapp/teppich/Knuepfbild.tsx` · `src/components/lernapp/teppich/muster.ts` · `src/lib/lernapp/engine/sitzung.ts` ·
`src/lib/lernapp/oberflaeche/geraet.ts` · `src/lib/lernapp/oberflaeche/sitzungsstand.ts` (neu) · `src/app/gestaltung/lernapp.css` ·
`messages/lernapp/de.json` · `messages/lernapp/tr.json` · `messages/lernapp/ar.json` · `tests/unit/lernapp-sitzungsstand.test.ts` (neu)

## Reihenfolge

Die Blöcke laufen gleichzeitig. Wird die Zeit knapp, zuerst: D1, A1, B1, C1, D2, E2. Danach B2, C2, D3, E1, C3. Zuletzt A2 und B3.

Nach der Welle: gegenlesen lassen, volle Unit-Suite, betroffene E2E, dann Schaufenster (V6) und Rundgang neu aufnehmen. ADR 0055
fortschreiben (Nische als Tür, Stufe „große Schrift“, Auftritt des Tors).

## Fragen für `_lauf/MENSCHEN.md` (trägt die Leitung ein)

- Besuch: Was gilt für Kleidung? Darf man fotografieren? Darf man beim Gebet zusehen?
- Beiträge öffentlich zeigen: M-125 (Vorstand) gilt jetzt auch für die Kursseite, nicht nur für das Formular.
- Freitag: M-073 noch einmal mit der Frage, ob 12:00–14:30 Uhr die Öffnung oder die Gebetszeit meint.
- Imam: Darf „Ayetel Kürsi“ in der Suche zu Sure 2, Vers 255, führen?
- Lehrkraft: Welche Station des Lernwegs gehört zu welcher Elifbe-Lektion?
- Bildung: Sollen Eltern das geplante Thema der nächsten Stunde sehen? Annahme: ja, nur der Titel der Stufe.
- Redaktion: Die Kurztexte der Beiträge von 2024 brachen mitten im Satz ab. Wer liefert die ganzen Meldungen?

## Weggelassen

- Formularseiten (Meldung, Newsletter, Mitglied) neu bauen: viel Arbeit für selten besuchte Seiten, und die Wege dort funktionieren.
- Nachrichten als „Aushang“: guter Gedanke, aber die Beiträge sind Beispieltexte; erst echte Kurzmeldungen abwarten.
- Ziegelwand als Kopf von `/projekte`: reine Umstellung, niemand kommt dadurch schneller ans Ziel.
- Werkstück der Organisationen früher beginnen lassen: Das Werkstück gibt es seit Welle 17, der Unterschied wäre kaum zu merken.
- Erklärungen neben den Gebetsnamen auf der Startbühne: Sie stehen auf der Gebetszeitenseite, und neben dem Tor ist am Rechner kein Platz.
- Mehr Luft über dem Tor auf flachen Schirmen: ändert die gerechneten Stützstellen des Torwegs, dafür ist der Gewinn zu klein.
- Eintrittskarte kürzen, „Mehr von der KGT“ zuerst: sinnvoll, aber jeder Block hat schon genug; guter erster Auftrag für die nächste Welle.
- Band mit drei großen Zahlen für den Vorstand: doppelt, was „Gemeinde im Blick“ zeigt; der Handgriff dorthin (V7) genügt.
- Lernende als Karteikasten: Die Schülertabelle ist der tägliche Weg, eine zweite schöne Liste kürzt nichts ab.
- Planer mit Schuljahresband: großer Umbau mit Ziehen und Tastatur, den die Jury selbst als teuer einschätzt; braucht eine eigene Welle.
- Schülertabelle gleitet beim ersten Tippen nach oben: Eine Seite, die sich beim Arbeiten von selbst bewegt, stört mehr, als sie hilft.
- WhatsApp „Alles stimmt“: Einfügen, Funde und Prüfliste stehen seit Welle 19; ein Sammelhaken würde genau die Prüfung überspringen, die sie
  sichern soll.
- Suche als großer Umbau: Füllwörter und Stichwörter (V5) lösen die gefundenen Fälle.
- Tesbih aus neuem Material und Bildschirm wach halten: Geschmack; die drei Fehler stehen in V1 bis V3.
- Länge der Lektion auf der Kurskarte: Das Verzeichnis kennt nur Lektionen, keine Aufgaben; die erste Aufgabe zeigt „1/23“ sofort.
- Leseband für die Hadithe und „Kaldığınız yer“ auf der Startseite: Im Koran gibt es das Weiterlesen schon; für die Hadithe spart es zu wenig.
