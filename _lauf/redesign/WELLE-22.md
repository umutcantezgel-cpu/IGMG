# Welle 22: Die Seite gibt zuerst Auskunft

Die Befunde der vier Juroren sind am Bild fast alle nachvollziehbar, die meisten auch im Quelltext belegt. Das Handwerk ist auf hohem Niveau. Was jetzt noch bremst, sind drei Dinge:
(1) Dieselbe Auskunft steht zwei- bis fünfmal da: Geschichte, Projekt-Status, Iftar, „Jetzt geöffnet“, Termine, Datum.
(2) Zu viele Titel sind gleich laut, und Schlussbänder reihen sich aneinander.
(3) Auf einigen Seiten steht der Schmuck vor der Antwort: Hadith, Korankurse am Telefon, Kontakt.
Die Welle lohnt also durch Weglassen und Umordnen plus eine einzige große Geste auf „Über uns“. Neue Flächen oder Muster braucht sie nicht.

Grenzen dieser Prüfung: Ich habe Bilder und Quelltext gelesen, aber nichts gebaut, gemessen oder getestet. Maße sind gerechnet und müssen beim Bauen am Bild bestätigt werden. Eine Rechnung der Jury stimmte nicht: 104 px große Titel passen neben dem Bogen nur bei kurzen Wörtern. „Veranstaltungen“ braucht rund 871 px; bei 1440 px Fensterbreite sind rund 896 px frei, bei 1240 px nur rund 792 px.

Der Iftar-Punkt ist von der Hauptsitzung begonnen (`start/FastenZeile.tsx`, Einbau in `start/Buehne.tsx`); Block A übernimmt ihn und macht ihn fertig.

Regeln für alle Blöcke:
- Neue Texte sind nicht nötig; alle genannten Schlüssel gibt es schon in de/tr/en.
- Niemand fasst globals.css, haus.css, nacht.css, formular.css oder messages/*.json an.
- Nur Block B trägt neue Keyframes ins Register ein.
- Kein Punkt braucht mehr als ein paar Zeilen zusätzliches JavaScript. Nur A1 berührt überhaupt Client-Code.
- IDs, data-*, Anker und Überschriftentexte bleiben, denn Selbstpräsentation und E2E hängen daran.

Pfade ohne Zusatz gelten ab `web/`.

## Block A: Startseite, Seitenkopf, Telefonwege

Dateien:
- `src/components/website/start/FastenZeile.tsx`
- `src/components/website/start/Buehne.tsx`
- `src/components/website/start/BuehneZeit.tsx`
- `src/components/website/start/StartAssistent.tsx`
- `src/components/website/leiste/LeisteLive.tsx`
- `src/app/gestaltung/torweg.css`
- `src/app/gestaltung/start.css`
- `src/app/gestaltung/gabe.css`
- `src/components/website/Seitenkopf.tsx`
- `src/components/website/Breadcrumbs.tsx`
- `src/components/website/dachverband/DachverbandAbschnitt.tsx`
- `src/components/website/dachverband/HutbaKarte.tsx`
- `src/components/website/formulare/Safteppich.tsx`
- `src/app/[locale]/(website)/mitglied-werden/page.tsx`
- `tests/e2e/erzaehlung.spec.ts`

### A1 Iftar-Zeit und Fastentage im Telefon-Kopf fertig machen (beschlossener Punkt)

**Warum:** Im Ramadan ist das die wichtigste Auskunft am Telefon. Der uncommittete Stand zeigt sie, aber doppelt: Nach Isha steht „Imsak · 05:32“ in der Leiste und direkt darunter noch einmal, zwischen Asr und Maghrib gilt das für Uhrzeit und Restzeit. Hinter dem Tor kommen Kopf, Sternreihe und Restzeit ein drittes Mal. Die beschlossene Reihe der Fastentage fehlt.

**Bauen:** Den vorhandenen Stand von FastenZeile.tsx und Buehne.tsx übernehmen, nicht neu schreiben.
(a) FastenZeile.tsx: Rechts neben dem goldenen Stern (size-10) zwei Zeilen. Oben der Text wie heute (24 px). Darunter eine Reihe aus so vielen kleinen Achtsternen, wie Object.keys(fasten.tage) Tage hat (29 oder 30): span aria-hidden, neue Klasse `fasten-punkte`, grid-template-columns: repeat(var(--n), minmax(0,1fr)), gap 2px; je Stern aspect-square sternform, höchstens 8 px. Vergangene Tage bg-licht-text, heute bg-gold, kommende bg-licht-text mit 25 % Deckkraft. Die Klasse kommt nach start.css; FastenZeile importiert start.css selbst. Nicht `fasten-reihe` nennen, weil torweg.css Z. 148–155 auf diesen Namen mit :has() reagiert. Zeilenhöhe bleibt min-h-13 (52 px); bei großer Schrift (Variante gross:) darf sie wachsen.
(b) Doppelung zur Leiste: Zeigt die Leiste gerade dasselbe Ziel (mit derselben Funktion rechnen wie LeisteLive, naechstesGebet aus lib/gebetszeiten/naechstes), dann bei Imsak statt der Uhrzeit fasten.texte.tag mit der Zahl zeigen („12. Tag des Ramadan“), bei Iftar nur „Iftar · 17:41“ ohne Restzeit. LeisteLive.tsx nur ändern, wenn dieses Ziel dort herausgereicht werden muss.
(c) BuehneZeit.tsx, nur bei art === 'fasten': Kopf („Bis zum Iftar“), .fasten-reihe und Restzeit max-md:hidden.
(d) Nach dem letzten Iftar des Monats nicht null zurückgeben, sondern das leere div mit min-h-13, damit an diesem Abend nichts springt.
390×844: Leiste, darunter Stern + „Iftar · 17:41 … 2 Std. 10 Min.“ + feine Sternreihe über die Breite, darunter beginnt das Tor noch im ersten Schirm. Auch bei 360×740 prüfen. 1440: unverändert, die Zeile ist md:hidden.
In erzaehlung.spec.ts für das Projekt telefon ergänzen: Im Ramadan ist die FastenZeile sichtbar, und die Reihe hat 29 oder 30 Sterne.

**Bleibt:** Der Link „Imsakiye und Ramadan“ in der Bühne bleibt auch am Telefon sichtbar und eindeutig (erzaehlung.spec.ts). Ebenso Datumszeile, Vorschau (fasten-vorschau), Rechnerfassung mit .fasten-reihe, Text zum Gebetsbeginn in der Leiste (hat Vorrang), die Liste „Gebetszeiten heute“ mit 6 Einträgen und das Verhalten außerhalb des Ramadan (nichts da).

### A2 Kurze Seitentitel stehen groß neben dem Bogen

**Warum:** Am Rechner ist jeder Seitentitel gleich groß (80 px). Kurze Titel wie „Veranstaltungen“, „Neuigkeiten“ oder „Gebetszeiten“ lassen links vom Bogen viel leere Fläche. Größer gesetzt bekommen diese Köpfe Spannung, ohne dass etwas dazukommt.

**Bauen:** Seitenkopf.tsx: Eine neue Bedingung `bogen && !titelZeichen && titel.length <= 15` setzt am h1 ein data-gross und style={{'--zeichen': titel.length}}.
gabe.css, im Block ab 77.5rem: `.kopf-spalte > h1[data-gross] { font-size: max(var(--text-display-1), min(var(--text-ziffer), calc((min(100vw, var(--container-inhalt)) - 4rem - var(--platz)) / (var(--zeichen) * 0.57)))); line-height: 1; padding-block-start: 0.06em; }`. Die Luft oben ist für Ü/Ö/Ä/İ. Steht der h1 durch die Tailwind-Klasse text-display-1 in einer stärkeren Schicht, die Größe über eine Variable am h1 lösen, nicht mit !important.
1440: „Veranstaltungen“ rund 104 px, einzeilig, Abstand zum Bogen mindestens 1.5rem. 1240: rund 92 px, einzeilig. 390: unverändert 40 px mit der heutigen data-lang-Regel (KURZ = 10).
Bei 1240, 1440 und 1920 in de, tr und en ansehen; kein Umbruch mitten im Wort, kein waagerechtes Rollen.

**Bleibt:** Titel über 15 Zeichen, Köpfe mit titelZeichen (Organisationen), Koran und Hadith, SeitenVorschau, Köpfe ohne Bogen, WeiterMit (80 px), KURZ und data-lang, höchstens ein lauter Kopf je Seite.

### A3 Startbühne am Rechner: ein Hauptknopf statt drei Wege

**Warum:** Neben dem Tor konkurrieren „Mitglied werden“, „Über uns“ und der Assistent. „Über uns“ steht im Menü direkt darüber. Bei niedrigen Fenstern klebt der Gruß am Namen der Gemeinde.

**Bauen:** Buehne.tsx: Den Knopf /ueber-uns (WEG_UMRISS, max-md:hidden) entfernen; WEG_UMRISS löschen, falls sonst ungenutzt. Es bleiben „Mitglied werden“ (WEG_HAUPT) und <StartAssistent/>.
torweg.css: In der Regel für niedrige Fenster (gap .5rem) zwischen Gruß und Namen fest 1rem Abstand; dafür die Lücke bei den Gebetszeilen sparen.
StartAssistent.tsx, AssistentStern (nur Telefon): -top-2.5 statt -top-4, inneres Feld size-8 statt size-10, Play size-3.5, damit der Stern neben dem Gruß sitzt statt darüber. Trefferfläche bleibt size-12.
1440×900: Gruß, Name, Zeit, ein goldener Knopf, daneben der unterstrichene Assistent; sonst nichts. 390: gleiche Anordnung wie heute, nur der Stern ist ruhiger.

**Bleibt:** popoverTarget="assistent", data-assistent, aria-Texte, das Ausblenden durch die Regie, die Klasse assistent-stern mit ihren :has()-Regeln, „Alle Gebetszeiten“ und „Nächstes Gebet“ in der Bühne, die Telefon-Knöpfe hinter dem Tor.

### A4 Predigttafel der Startseite in Salbei statt Rot

**Warum:** Die Predigttafel ist auf der Startseite eine zweite große rote Fläche neben dem Wochenteppich. Damit verliert der Teppich seine Wirkung, und Grün trägt den Abschnitt nicht.

**Bauen:** DachverbandAbschnitt.tsx Z. 140: glasur="koralle" an <HutbaKarte … knapp /> streichen; dann gilt die Vorgabe 'tuerkis', die im Quelltext bg-salbei setzt (grün, wie auf /islamisches-wissen). HutbaKarte.tsx: die ungenutzte Option 'koralle' aus Typ und Zuordnung entfernen, vorher per Suche sichern, dass sie sonst niemand nutzt.
1440 und 390: grüne Tafel auf tiefgrünem Gürtel, klar abgesetzt. Kontrast der Schrift und des Knopfs mit axe prüfen, auch in der Nachtfassung.

**Bleibt:** Texte, Links zur IGMG, Größe knapp, Aufbau der Tafel, /islamisches-wissen, Wochenteppich.

### A5 Telefonwege: Brotkrumen ohne abgeschnittenes Ende, „Ihr Platz“ am Schluss der Reihe

**Warum:** Auf Seiten der ersten Ebene steht am Telefon nur das Haus und ein abgeschnittener Seitenname, der direkt darunter groß als Titel folgt. Auf „Mitglied werden“ kommt noch „Zurück zur Startseite“ dazu, also dreimal derselbe Weg. Im Safteppich steht der leere eigene Platz am Telefon vor den Vorteilen, bevor man weiß, wofür.

**Bauen:** Breadcrumbs.tsx: Beim letzten Element ohne zurueck `max-md:sr-only`; in diesem Fall das Wort „Startseite“ neben dem Haus auch am Telefon sichtbar (statt hidden menu:inline). Mit zurueck bleibt alles wie heute.
mitglied-werden/page.tsx: Den Rückweg-Link (oben) `max-md:hidden`.
Safteppich.tsx: Das erste li („Ihr Platz“) bekommt `max-lg:order-last`, die Vorteile stehen dann zuerst, der eigene Platz schließt die Reihe. Nur anwenden, wenn darin kein fokussierbares Element liegt, dessen Reihenfolge sonst springt; sonst das li im Markup ans Ende setzen und ab lg mit lg:order-first nach vorn holen.
390: Zeile „Haus Startseite“, darunter sofort der Titel; der Saf wischt von Vorteil zu Vorteil und endet beim goldenen eigenen Platz. 1440: unverändert.

**Bleibt:** nav mit aria-label, aria-current="page" am letzten Element (auch wenn nur vorgelesen), Links der mittleren Ebenen (veranstaltungen.spec.ts Z. 185–188), Trefferflächen mindestens 48 px, Sprungziel #mitglied-anmeldung, fünf Spalten ab lg.

## Block B: Moschee-Seiten erzählen einmal

Dateien:
- `src/app/[locale]/(website)/ueber-uns/page.tsx`
- `src/components/website/ueber-uns/Zeitleiste.tsx`
- `src/components/website/ueber-uns/Reisebilder.tsx`
- `src/app/gestaltung/reise.css`
- `tests/unit/bewegung-regeln.test.ts`
- `src/app/[locale]/(website)/vorstand/page.tsx`
- `src/app/gestaltung/vorstand.css`
- `src/components/website/spenden/AufAnfrage.tsx`
- `src/app/[locale]/(website)/projekte/page.tsx`
- `src/components/website/projekte/Bauprojekt.tsx`
- `src/components/website/projekte/Unterstuetzen.tsx`
- `src/app/[locale]/(website)/moschee-entdecken/page.tsx`
- `src/app/gestaltung/raum.css`
- `src/components/website/organisation/HofTermine.tsx`
- `src/app/[locale]/(website)/webseite-fuer-moscheen/page.tsx`
- `src/components/website/formulare/FoerdermitgliedKasten.tsx`
- `src/app/gestaltung/modell.css`

### B1 Große Idee: Licht aus dem Keller

**Warum:** Die Geschichte der Gemeinde beginnt im Keller eines Hauses und endet im eigenen Haus. Die Fahrt durch die Arkade zeigt die Stationen schon, aber nichts verbindet sie. Ein Licht, das unten entzündet wird und jede Station erhellt, macht aus sechs Bildern eine Erzählung.

**Bauen:** Zeitleiste.tsx: In .arkade-buehne ein `<span aria-hidden className="reise-lichtlauf">` mit einem goldenen Achtstern (24 px, Telefon 18 px) und weichem Hof (radial-gradient aus vorhandenem Gold).
reise.css, alles auf der vorhandenen view-timeline --arkade: Das Licht startet an der Kellerlampe der ersten Szene unter der Bodenlinie, steigt von contain 0 % bis 8 % auf die Linie, wandert bis etwa 65vw (Telefon etwa 50vw, Tormitte) und geht von contain 88 % bis 100 % im vorhandenen Schein des Tores auf. Hinter ihm wird die goldene Kante des .arkade-boden hell: zweite Lage über der Kante, transform: scaleX() von links; davor bleibt sie gold-tief.
Reisebilder.tsx: In jeder Szene die erleuchteten Fenster (Fenster an, Bogenfenster, Kellerlampe) in eine `<g className="reise-an">` legen. Sie geht von opacity 0 auf 1, kurz bevor ihre Station mittig steht (Bereich aus den vorhandenen Variablen --i/(--n - 1)).
Nur translate, scale und opacity. Höchstens zwei neue Keyframes, Namen beginnend mit haus- oder reise-, eingetragen in bewegung-regeln.test.ts bei 'reise.css'. Alles in @supports (animation-timeline: view()) und prefers-reduced-motion: no-preference. Ohne Unterstützung oder mit reduzierter Bewegung: alle Fenster an, Linie hell, kein Läufer.
1440: Das Licht läuft unter den Bögen entlang, nie über Text. 390: gleiche Geste, kleiner, auf der Bodenlinie bei 30svh. Nachtfassung mit ansehen.

**Bleibt:** Kein JavaScript. Texte, Reihenfolge und mindestens fünf Stationen als ol > li in section[aria-labelledby="ueber-reise"] (erzaehlung.spec.ts, gemeinde-fakten.spec.ts), .arkade-text und Kontrast je Station (barrierefreiheit.spec.ts Z. 132–197), Himmelsfolge, Szenenbilder, Tor am Ende.

### B2 Über uns erzählt die Geschichte einmal

**Warum:** Die Seite erzählt zweimal hintereinander: erst Leitsatz und zwei Spalten Text, dann ein heller Zwischenstreifen mit neuer Überschrift, dann dieselbe Geschichte als Fahrt. Bis zur stärksten Szene rollt man über zwei laute Titel.

**Bauen:** ueber-uns/page.tsx umordnen:
1. Kopf.
2. section ueber-reise: h2 „Unsere Reise“ klein (text-24, wie eine Kennung), darunter der Leitsatz groß (text-display-1), dann direkt die Zeitleiste, ohne den hellen Streifen bg-licht-hauch und ohne Untertitel.
3. Zielwand mit ueber-gemeinschaft.
4. section ueber-geschichte: h2 geschichteTitel in text-display-2, zwei Absätze, der Rest in haus-mehr auch am Rechner, dann Dachverbandssatz und Quellenzeile.
5. Werte, 6. Aufruf.
Der Leitsatz steht nur noch einmal auf der Seite.
1440: Nach dem Kopf ein Satz über volle Breite, dann beginnt die Fahrt spätestens eine halbe Bildschirmhöhe später. 390: Kopf, Satz, Fahrt; der lange Text kommt erst danach und ist eingeklappt.
Zuerst bauen (vor Punkt 1), damit die Lichtfahrt an der endgültigen Stelle abgestimmt wird.

**Bleibt:** Alle IDs (ueber-reise, ueber-geschichte, ueber-gemeinschaft, ueber-werte), Überschriftentexte, sämtliche Texte und die Quelle, Link zur IGMG, Säulen der Werte, höchstens ein lauter Kopf.

### B3 Vorstand endet einmal, Titel der Vorsitzenden leiser

**Warum:** Nach der Rolle der Vorsitzenden folgen der untere Wulst, ein grünes Band „Dankbarkeit und Anerkennung“ mit goldenem Knopf und danach WeiterMit: drei Schlüsse hintereinander. Dazu ist „Unsere Vorsitzenden“ so laut wie der Seitentitel.

**Bauen:** vorstand/page.tsx: Die section vorstand-dank entfällt als Band. Ihr Inhalt wird Schluss der Rolle: in .silsile-rolle nach ol.amtsliste und vor .silsile-wulst ein mittiger Block (max-w 34rem) aus kleinem Achtstern, h2 id="vorstand-dank" in text-24 und dem Danktext in font-feder, rund 30 px (Telefon 24 px). Der Goldknopf zu /kontakt entfällt; WeiterMit und die E-Mail-Links der Ämter führen weiter.
h2 vorstand-vorsitz von text-display-1 auf text-display-2.
vorstand.css: Abstände für den Dankblock; prüfen, dass der Wulst nach dem Wegfall des Bandes sauber an WeiterMit grenzt (negativer Rand).
spenden/AufAnfrage.tsx Z. 49: h2 ebenfalls auf text-display-2.
1440 und 390: Die Rolle läuft aus mit einem gesetzten Dank wie eine Schlussformel, dann der Wulst, dann WeiterMit.

**Bleibt:** Texte dankTitel und dankText wörtlich, Regionen aktuellTitel und vorsitzTitel mit ihren h3 (inhaltsseiten.spec.ts), Reihenfolge der Amtszeiten, Medaillons, Kissen, Nachtfassung der Rolle (nacht.css nicht anfassen).

### B4 Projekte: „fertig“ einmal sagen

**Warum:** Im ersten Bildschirm sagen Pille, Haken im Stern, Titel („… ist eröffnet“) und die Jahreszahl in der Mauer dasselbe. Darunter folgt ein großer Abschnittstitel „Das Projekt“ über einem einzigen Satz. „Kontakt aufnehmen“ steht zweimal direkt untereinander.

**Bauen:** projekte/page.tsx Z. 39: Im Zustand fertiggestellt die StatusPille in `<span className="sr-only">` setzen. Sie bleibt genau einmal im Dokument und im ersten Bildschirm, ist aber nicht mehr zu sehen; Stern und Titel sagen es.
Bauprojekt.tsx: Gibt es keine Kennzahlen, h2 „Das Projekt“ sr-only, der Leitsatz direkt unter dem Titel in text-30 (Telefon text-24), Abstände halbieren (pt-6, unten pb-abschnitt-klein). Mit Kennzahlen bleibt alles wie heute.
Unterstuetzen.tsx: „Kontakt aufnehmen“ nur zeigen, wenn eine Bankverbindung da ist; ohne sie steht derselbe Link schon in #spendenkonto. Der Hauptknopf „Jetzt spenden“ bleibt.
1440 und 390: Mauer mit Jahr, Stern und Titel, ein Satz, dann sofort die Meilensteine.
Kein Test muss geändert werden: sicht-oeffentlich.spec.ts Z. 198–291 vorher lesen, danach gezielt laufen lassen. h2 „Das Projekt“ gilt als sr-only-Element für Playwright noch als sichtbar (1 px); schlägt das fehl, das h2 klein in text-20 zeigen, statt den Test zu lockern.

**Bleibt:** Stern mit Haken links vom Titel (mindestens 40 px), „Fertiggestellt“ genau einmal, Ziegelwand, Meilensteine samt „6 von 6“, Anker #meilensteine, #spenden, #spendenkonto, Link /kontakt in #spendenkonto und /spenden hinter „Jetzt spenden“.

### B5 Moschee entdecken: unten ein Hauptstück statt zwei gleicher Knöpfe

**Warum:** Am Ende stehen zwei gleich breite Spalten mit zwei gleich schweren Knöpfen (Blatt drucken, Besuch). Darunter wirken fünf Quellen in Textgröße 18 mit dicken schwarzen Linien wichtiger als der Inhalt.

**Bauen:** moschee-entdecken/page.tsx, section raum-blatt: Raster ab lg minmax(0,7fr) minmax(0,5fr). Links das Blatt mit DruckKnopf als einzigem gefüllten Knopf. Rechts „Besuch“ kleiner: Überschrift text-30, der Weg zu #kontakt-besuch als unterstrichener Textlink mit Pfeil (mindestens 48 px hoch).
section raum-quellen: Text text-16, Linien `border border-linie` statt border-t-2/border-b-2 border-tinte, ab lg zweispaltig, jede Zeile mindestens 48 px hoch.
Passende Regeln in raum.css.
1440: Das Blatt trägt den Abschluss, der Besuch steht daneben, die Quellen sind ein ruhiger Nachweis. 390: Blatt, Besuch, Quellen untereinander in dieser Reihenfolge.

**Bleibt:** Das Arbeitsblatt selbst und seine Druckfassung, alle fünf Quellen mit Link, der Hinweis am Ende, Rundgang durch den Raum, IDs.

### B6 Baukasten-Reste entfernen

**Warum:** Vier Stellen sehen noch nach Vorlage aus: Termintitel, die je Zeile anders eingerückt sind; Strichsymbole aus der Symbolbibliothek, obwohl es eigene Zeichnungen gibt; ein türkises Bankgebäude; runde Pillen im Modell statt der echten Knopfform.

**Bauen:** HofTermine.tsx: Raster `md:grid-cols-[13rem_minmax(0,1fr)_auto]` auf eine feste letzte Spalte (9rem, Inhalt rechtsbündig), damit alle Titel fluchten.
webseite-fuer-moscheen/page.tsx, FUNKTIONEN: Statt der Lucide-Symbole die Zeichnungen aus ornament/Dinge.tsx: prayer-times uhr, events kalender, news handschrift, education buch, donations sadakastein, contact brief. Nur die Zeichnung in einem festen Feld von 56 px (Telefon 44 px), nicht die ganze Dingbild-Wand. ArrowRight bleibt. Überfahren (bg-gruen-950) auf Kontrast prüfen.
FoerdermitgliedKasten.tsx Z. 23: Landmark in text-tuerkis durch das Ding `saeulen` ersetzen, mindestens aber text-gruen-700.
modell.css um Z. 396: radius-pill am Modellknopf durch die Form der echten Knöpfe ersetzen.
1440 und 390: gleiche Anordnung wie heute; nur Fluchten und Zeichen ändern sich.

**Bleibt:** Ziele und Texte der sechs Funktionen (moscheeAnfrage.anforderung), Zeilenhöhe mindestens 80 px, Telefonfassung von HofTermine, Verhalten des Modells.

## Block C: Auskunft zuerst

Dateien:
- `src/components/website/veranstaltungen/Wochenband.tsx`
- `src/components/website/veranstaltungen/TerminRegister.tsx`
- `src/components/website/veranstaltungen/gruppen.ts`
- `src/app/gestaltung/woche.css`
- `src/app/[locale]/(website)/veranstaltungen/page.tsx`
- `src/app/[locale]/(website)/hadith/page.tsx`
- `src/components/website/kontakt/Umschlag.tsx`
- `src/components/website/kontakt/Besuchsweg.tsx`
- `src/components/website/kontakt/Oeffnungszeiten.tsx`
- `src/app/gestaltung/kontakt.css`
- `src/components/website/korankurse/KursWeg.tsx`
- `src/app/[locale]/(website)/bildung/korankurse/page.tsx`
- `src/app/gestaltung/kursraum.css`
- `src/app/[locale]/(website)/kalender/page.tsx`
- `src/components/website/kalender/takvim/Abreissblock.tsx`
- `src/app/[locale]/(website)/nachrichten/page.tsx`
- `src/components/website/quran/QuranLeser.tsx`

### C1 Der Wochenteppich ist auch am Telefon ein Teppich

**Warum:** Am Rechner ist der Wochenteppich das stärkste Stück der Seite, am Telefon bleibt eine lange Liste mit Strichen, Skala und Zeilen für leere Tage. Auf /veranstaltungen nennt das Register direkt darunter dieselben Termine noch einmal. Der Kopf wiederholt nur, dass es Veranstaltungen gibt, statt den nächsten zu nennen.

**Bauen:** Wochenband.tsx + woche.css, nur unter 48rem: Vor der Liste ein `<div aria-hidden className="woche-bild">` aus sieben Nischen nebeneinander (je rund 45 px breit, gesamt 260–300 px hoch) mit dem gestuften Bogen des Teppichs, einer Lampe an Tagen mit Termin, den Terminen als Farbfeldern an ihrer Stunde (Achse aus wochenachse.ts) und der Tageszahl am Fuß; heute im hellen Lampenfeld. Reines HTML und CSS, außerhalb der ol. In der Liste darunter .woche-strich und .woche-skala ausblenden, leere Tage `max-md:sr-only`.
Neue Prop `nurBild`: auf /veranstaltungen gesetzt, dort ist die Liste am Telefon insgesamt `max-md:sr-only` (nicht hidden). Auf der Startseite nicht setzen; dort bleibt die Liste, sie ist die einzige Auskunft.
gruppen.ts: teileNachRhythmus(liste, abTag = 1) sortiert „Jede Woche“ ab dem übergebenen Wochentag; TerminRegister.tsx bekommt ihn als neue Prop von der Seite (heute aus heuteBerlin). Die Vorgabe Montag hält die Unit-Tests grün.
veranstaltungen/page.tsx: Statt untertitel über kinder der nächste Termin als Link zur Detailseite, z. B. „Samstag, 27. Dezember, 18:30–20:00 Uhr · Titel“ (terminDatum und uhrzeitText); ohne Termin bleibt der Untertitel.
1440 und Tablet: Teppich unverändert, Kopf mit nächstem Termin. 390: Kopf mit Termin, Teppichbild, Register ab heute.

**Bleibt:** svg-programm.spec.ts Z. 26–43 läuft auch am Telefon: Region mit Namen, ol mit genau 7 li, aria-current="date" am ersten, je Tag mit Terminen genau ein svg[aria-hidden] im li, sonst der Text „kein Termin“, keine laufende Bewegung. Dazu main h1, #kalender-abo, Filter, data-gleitet, die Reihenfolgeprüfung in veranstaltungen.spec.ts Z. 140–150 (vorher lesen, sie hängt an der Sortierung).

### C2 Hadith: erst die Bücher, dann das Vorsatzpapier

**Warum:** Nach dem Kopf kommt eine sehr hohe Schmuckfläche (Doublüre, 170svh) mit Kennzahlen, und erst danach das Regal mit den Wegen zu den Büchern. Wer lesen will, rollt zwei Bildschirme.

**Bauen:** hadith/page.tsx: section hadith-wege (Regal mit data-regal und Wege) direkt nach der Tafel, danach aside[aria-labelledby="hadith-fakten"] mit der Doubluere, dann Sammlung und #hadith-stand. Den Abstand oben mitnehmen (pt-abschnitt an das Regal) und die Übergänge der Flächen prüfen: Das Regal steht auf bg-gruen-950; stößt es an eine gleichfarbige Fläche, reicht eine Kante aus vorhandenem Bestand.
1440×900: Regal im ersten oder zweiten Bildschirm sichtbar. 390: erster Buchrücken spätestens nach einem Bildschirm.

**Bleibt:** Die Präsentation fährt erst hadith-fakten, dann #hadith-stand an; diese Reihenfolge bleibt gewahrt. Dazu IDs, data-regal, Rollbewegung der Doublüre, Stand- und Quellenangaben.

### C3 Kontakt: Anschrift und E-Mail im ersten Bildschirm, „Jetzt geöffnet“ einmal

**Warum:** Im Umschlag teilen sich Überschrift und 224 px hohe Marke eine Rasterzeile; dadurch entsteht links ein Loch, und die E-Mail, die eigentliche Antwort, steht erst als dritte Zeile. „Jetzt: …“ steht am Rechner zweimal in groß.

**Bauen:** Umschlag.tsx + kontakt.css: Raster mit zwei Spalten. Links übereinander h2, Ort und Anschriftzeile, rechts die Marke über alle diese Zeilen, darunter die E-Mail über die volle Breite in text-30 (Telefon text-20, wrap-anywhere). Das md:-mt-10 der ul entfällt.
Oeffnungszeiten.tsx Z. 52: „Jetzt: …“ ab md sr-only statt sichtbar; das Element JetztGeoeffnet bleibt im Abschnitt, weil .zeittuer:has([data-offen]) daran hängt. Dafür bekommt h2 „Öffnungszeiten“ ab md text-display-1. Sichtbar steht „Jetzt …“ nur noch in der Station „Tür“ des Besuchswegs (Besuchsweg.tsx, dort höchstens Größe anpassen).
Wird „Jetzt …“ dadurch zweimal vorgelesen, in Oeffnungszeiten aria-hidden setzen, nicht entfernen.
1440×900: Titel, Anschrift, Marke und E-Mail ohne Rollen. 390×844: Anschrift und E-Mail im ersten Schirm, die Marke klein rechts oben.

**Bleibt:** mailto-Link mit emailLabel, #kontakt-besuch, Kartenlink und Karte erst nach Klick, Brief und Formular, Zeittür samt Zustand offen/zu, „Ich möchte …“.

### C4 Korankurse am Telefon: der Kursweg wird Register der Bücher

**Warum:** Am Telefon stehen die Stationen des Kurswegs groß untereinander (Zeilen zu 6.5rem mit viel Polster), und direkt danach kommen dieselben Kurse als Wischreihe. Man liest alles zweimal und braucht mehr als einen Bildschirm.

**Bauen:** KursWeg.tsx + kursraum.css, nur unter 48rem: .mektep-teppich mit Polster 1rem; Plätze in drei Spalten statt untereinander, je kleine Rahle (rund 56 px), Nummer und Titel in text-16, mindestens 48 px Trefferfläche; Zielgruppe und Status max-md:sr-only. Gesamthöhe höchstens 200 px.
korankurse/page.tsx: Den Kursweg am Telefon unmittelbar über die Wischreihe der Bücher setzen, sodass ein Tipp auf #kurs-… sichtbar das Buch darunter anfährt.
Bei mehr als drei Kursen zweite Reihe. Lange türkische Titel bei 360 px prüfen; notfalls hyphens-auto, nicht kleiner als 16 px.
390: drei kleine Rahlen als Register, darunter das erste Buch noch angeschnitten im selben Schirm. 1440: unverändert.

**Bleibt:** Listenname wegLabel, Links #kurs-…, Animation hervortreten und Verhalten bei reduzierter Bewegung (svg-programm.spec.ts Z. 60–85), Darstellung ab 48rem, Altersregler, Voranmeldung.

### C5 Kalender: Zeichen erklären, wo man sie sieht, Datum einmal nennen

**Warum:** Die Legende steht ganz unten, weit weg vom Monatsblatt, dessen Zeichen sie erklärt. Die Registerzeilen zeigen Tag und Monat groß und gleich daneben das volle Datum noch einmal. Der Abreißblock hält eine Leerzeile frei, die an den meisten Tagen leer bleibt.

**Bauen:** kalender/page.tsx: Die Legende als kompakte, umbrechende Zeile (text-16) direkt unter das Monatsblatt. In den Registerzeilen das datumLang ersetzen: groß links Tag und Monat in einer festen Zahlspalte (rund 7rem), im Text Wochentag, Hidschri-Datum und Dauer. „Alle zwölf Monate“ vor das Register der besonderen Tage.
Abreissblock.tsx: Die Leerzeile min-h-14 nur, wenn der Tag einen Anlass hat; springt der Block sonst beim Blättern, stattdessen am Telefon die Höhe von h-150 auf h-136 senken und ab sm lassen.
1440: Monatsblatt, Legende, zwölf Monate, Register mit bündigen Zahlen. 390: Block und Monatsblatt früher sichtbar, Registerzeile höchstens zweizeilig.
Vor dem Kürzen das vollständige Datum für Screenreader behalten (<time dateTime> mit aria-label oder sr-only).

**Bleibt:** #kalender-besondere (Präsentation), #kalender-abo, Druckblatt, Unterscheidung bestätigt/vorläufig, Monatsleiste, Hidschri-Berechnung.

### C6 Altes und Fehlendes nicht groß zeigen

**Warum:** Die drei Kacheln der Neuigkeiten zeigen auch jahrealte Beiträge so groß wie frische. Im Koran-Leser steht am Rechner dauerhaft „Rezitation folgt“ in der haftenden Leiste, also ständig der Hinweis auf etwas, das es nicht gibt.

**Bauen:** nachrichten/page.tsx: `const frisch = nurFrische(uebrige, heute.datum); const kacheln = frisch.length >= 3 ? frisch.slice(0, 3) : [];`. Alles, was nicht in Kacheln steht, geht ins Register darunter, keine Meldung geht verloren.
QuranLeser.tsx um Z. 303–307: „Rezitation folgt“ aus der haftenden Leiste nehmen; im Klappfeld um Z. 428 das md:hidden entfernen, dort steht der Satz dann auf allen Breiten.
1440: ein Aufmacher und darunter gleich das Register, wenn es keine drei frischen Beiträge gibt; Leiste des Lesers nur mit Bedienung, die etwas tut. 390: Leser unverändert.
Vor dem Abschluss prüfen: svg-programm.spec.ts verlangt auf /nachrichten ein sichtbares `article span.rounded-pill svg[data-marke]`. Aufmacher.tsx trägt eine solche Marke; trifft der Selektor ohne Kacheln nichts, die Kacheln im Beispielbestand belassen statt den Test zu ändern.

**Bleibt:** Filter und Kategorien, Wahl des Aufmachers, alle Beiträge erreichbar, Tastatur und Zustände des Lesers, Text im Klappfeld.

## Block D: Mein Bereich und Verwaltung

Dateien:
- `src/app/[locale]/(konto)/mein-bereich/unterricht/page.tsx`
- `src/components/unterricht/Tagesblatt.tsx`
- `src/components/mein-bereich/Wochenband.tsx`
- `src/server/queries/mein-bereich/unterricht.ts`
- `src/app/[locale]/(konto)/mein-bereich/kinder/page.tsx`
- `src/components/mein-bereich/buendel.ts`
- `src/server/queries/mein-bereich/kinder.ts`
- `src/app/[locale]/verwaltung/(geschuetzt)/gemeinde-im-blick/page.tsx`
- `src/components/verwaltung/zahlen/Sternfeld.tsx`
- `src/components/verwaltung/uebersicht/Kennzahlen.tsx`
- `src/components/verwaltung/uebersicht/Unterrichtszeile.tsx`
- `src/components/verwaltung/shell/module.ts`
- `src/components/verwaltung/shell/Seitenleiste.tsx`
- `src/components/verwaltung/shell/Familienleiste.tsx`
- `src/app/gestaltung/verwaltung.css`
- `src/components/verwaltung/lernen/Klassenbuch.tsx`
- `src/components/verwaltung/lernen/SchuelerZeile.tsx`
- `src/app/gestaltung/listen.css`

### D1 Die Lehrkraft sieht Abmeldungen schon in der Übersicht

**Warum:** Eltern melden ihr Kind ab, aber die Lehrkraft erfährt es erst auf der einzelnen Gruppenseite. In „Heute“ und in den nächsten Tagen steht nichts davon. Das ist die nützlichste Verbesserung im ganzen Kontobereich, und die Daten sind schon da.

**Bauen:** server/queries/mein-bereich/unterricht.ts: Eine Abfrage für die Termine der eigenen Gruppen ergänzen, die je Termin die Namen der abgemeldeten Kinder liefert (Tabelle fehlmeldung, nur laufende Mitgliedschaft und aktive Lernende). Rechteprüfung und Einschränkung auf die eigene Leitung genau wie in gruppeFuerLeitung, das fehltAm schon liest; kein neuer Weg an Daten fremder Gruppen.
unterricht/page.tsx und Tagesblatt.tsx: In „Heute“ unter der Gruppe die Zeile „Abgemeldet: Zeynep, Ali“ (vorhandener Text unterricht.gruppe.abgemeldet, de/tr/en). Wochenband.tsx: dieselbe Zeile beim Termin der nächsten Tage. Tagesblatt und Wochenband bekommen dafür eine optionale Prop, andere Aufrufer bleiben unverändert.
Offene Meldungen (gruppen.meldungen) als eine Zeile im Tagesblatt mit Link zur Gruppe statt nur als Pille in der Liste unten.
1440 und 390: Text text-18 direkt unter dem Gruppennamen, mehrere Namen umbrechen; ohne Abmeldung keine Zeile.
Einen gezielten Integrationstest ergänzen: Eine fremde Lehrkraft sieht die Namen nicht.

**Bleibt:** #heute-titel und #anwesenheit-titel (Präsentation), Anwesenheit erfassen und ansehen, Gruppenseite, Datenschutz: nur Namen, kein Grund der Abmeldung.

### D2 Meine Kinder: Termine nach Tag, mit allen Kindern

**Warum:** Die Bündel richten sich nach dem nächsten Termin je Kind, und abgemeldete Tage werden übersprungen. So steht ein Tag nur bei einem Kind, obwohl das andere dieselbe Gruppe hat. Das wirkt wie ein Fehler. Am Telefon verdrängen die Bündel die Kinder aus dem ersten Bildschirm.

**Bauen:** server/queries/mein-bereich/kinder.ts: Den Typ KindKurz um ein Feld `termine` ergänzen (die nächsten Termine einschließlich abgemeldeter, je mit abgemeldet: boolean). naechster bleibt unverändert, weil mein-bereich-lernen.test.ts Z. 193–201 und die Kindseite daran hängen.
buendel.ts: Nach Tag, Uhrzeit und Gruppe bündeln und je Bündel alle Kinder dieser Gruppe nennen; abgemeldete mit dem Zusatz „abgemeldet“ (kinder.abmelden.abgemeldet), leiser gesetzt. Höchstens zwei Bündel.
kinder/page.tsx: Am Telefon Datum und Uhrzeit in eine Zeile, Polster knapp.
1440: zwei Bündel nebeneinander. 390×844: beide Bündel kompakt, das erste Kind beginnt noch im ersten Schirm.

**Bleibt:** Rechteprüfung kinderDerEltern, naechster, Kindseite mit eigener Berechnung, Abmelden selbst, Überschriften und Links zu den Kindern.

### D3 Gemeinde im Blick: kein leerer Kranz, kein Loch, kein Blau

**Warum:** Der Strahlenkranz der Anwesenheit bestimmt die Höhe der ganzen Zeile und reißt daneben ein Loch. Ohne genug Einträge ist er sogar leer und trotzdem das größte Ding im Bild. Die Lernenden sind ein großes Feld in Kobalt, obwohl Blau nur in kleinen Zeichen stehen soll.

**Bauen:** gemeinde-im-blick/page.tsx: Die Anwesenheit aus dem Subgrid der Sternfelder nehmen und als eigene Zeile darunter setzen, Kranz höchstens 9rem, Zahl und Satz daneben. Ohne Wert (weniger als 20 Einträge) kein Kranz, nur der vorhandene Satz.
Sternfeld.tsx: Strahlenkranz max-w-60 auf max-w-36.
UNTERRICHT: lernende von fill-kobalt auf fill-gruen-700; gruppen fill-salbei und unterrichtstermine fill-koralle bleiben. Reicht der Abstand zwischen beiden Grüntönen nicht, gruppen auf fill-minze mit Umriss.
1440: drei gleich hohe Sternfelder, darunter eine ruhige Zeile Anwesenheit. 390: untereinander, Kranz neben der Zahl statt darüber.
Druckfassung mitprüfen.

**Bleibt:** Verdeckung kleiner Werte als „< 5“, Quote erst ab 20 Einträgen, Zeiträume 30/90/365, Druck als Monatsbericht, Recht leitung.lesen, Anträge auf Schutzrollen oben.

### D4 „200+“ ist kein Alarm; „Heute im Unterricht“ bekommt Breite

**Warum:** Hunderte offene Freigaben sind ein Dauerauftrag. Die Übersicht behandelt sie schon so, aber die Leisten zählen sie weiter mit, und auf jeder Seite leuchtet eine goldene Pille „200+“. Damit bedeutet Gold nichts mehr. „Heute im Unterricht“ quetscht Gruppen in 176 px schmale Spalten.

**Bauen:** shell/module.ts: Die Regel aus Kennzahlen.tsx (istDauerauftrag: Freigaben über VIELE) dorthin ziehen und in Kennzahlen.tsx von dort nutzen. Seitenleiste.tsx: wartende() lässt Dauerauträge aus; der Eintrag selbst zeigt seine Zahl leise (text-16, ohne Goldfläche). Familienleiste.tsx nutzt dieselbe Funktion und zieht damit gleich.
verwaltung.css .unterrichtszeile (Z. 2053–2080) und Unterrichtszeile.tsx: ab 64rem volle Breite des Bretts, Zeitspalte minmax(9rem,12rem), Gruppen minmax(16rem,1fr).
1440: Goldpillen nur noch bei Vorgängen, die heute jemand erledigen kann; eine Unterrichtszeile mit lesbaren Gruppennamen ohne Umbruch nach jedem Wort. 390: Leiste ebenso, Unterrichtszeile unverändert untereinander.

**Bleibt:** zaehlerText und sein Test (verwaltung-startwand.test.ts Z. 67), Rechte und Sichtbarkeit je Rolle, Zählung in der Datenbank, die Seite Freigaben selbst; unter 200 Freigaben gilt weiter die Pille.

### D5 Schülertabelle: Namen passen, der Kopf wird flacher

**Warum:** Die Spalten der Eltern sind zu schmal, Namen werden abgeschnitten. Der Klassenbuch-Kopf ist hoch und schiebt die Tabelle nach unten. Seine Zahl trägt mit md:text-64 eine Klasse, die es nicht gibt, und die Gesamtzahl steht mehrfach da.

**Bauen:** SchuelerZeile.tsx, SPALTEN_BREITE: eltern1 und eltern2 von min-w-56 auf min-w-72.
Klassenbuch.tsx Z. 51: md:text-64 entfernen (nicht durch text-anzeige-64 ersetzen), es bleiben 48 px. Steht die Gesamtzahl unmittelbar daneben oder darunter noch einmal, die zweite Nennung nur vorlesen lassen.
listen.css .klassenbuch (Z. 296–383): ab 48rem Polster von .klassenbuch-blick von 1rem auf 0.625rem 1rem, .klassenbuch-zahl einzeilig; Ziel ist eine Kopfhöhe von höchstens 88 px.
1440×900: mindestens zwei Tabellenzeilen mehr im ersten Bildschirm, Elternnamen vollständig. 390: Aufbau unverändert, Zahl 48 px.

**Bleibt:** Tastaturraster und Bearbeiten im Feld, Filterzeile, Register der Klassen, Notizen, Import und Export, IBAN nur mit Recht, Tests schuelertabelle-tabelle, gitter-zu und schuelertabelle (Integration).

## Große Idee

„Licht aus dem Keller“ auf /ueber-uns (Block B, Punkt 1). In der Kellerlampe der ersten Szene geht ein goldener Achtstern an. Er steigt auf die Bodenlinie, läuft beim Rollen unter den Bögen mit, entzündet an jeder Station die Fenster und geht am Ende im Schein des eigenen Tores auf.

Sie trägt aus drei Gründen: Sie macht den ersten Satz der Gemeinde über sich selbst („begann im Keller eines Hauses“) zum Bild, statt Schmuck hinzuzufügen. Sie sitzt auf der vorhandenen Fahrt (--arkade) mit den vorhandenen Szenen und braucht kein JavaScript. Und ohne Unterstützung oder mit reduzierter Bewegung bleibt ein fertiges, erleuchtetes Bild stehen.

Voraussetzung ist Block B, Punkt 2: Erst wenn die Seite die Geschichte nur einmal erzählt, kommt die Fahrt früh genug. Deshalb Punkt 2 zuerst bauen. Weitere große Ideen in dieser Welle: keine.

## Gestrichen

- Daumenleiste merkt den Gebetsbeginn (große Idee): Nur eine große Geste ist erlaubt. Der Moment ist selten zu sehen, und die Leiste sagt den Gebetsbeginn schon.
- „Es hängt.“ (große Idee): Der Moment dauert Sekunden, kaum jemand sieht ihn, der Aufwand steht in keinem Verhältnis.
- „Der Seitenkopf antwortet“ als eigene große Idee: Der Kern ist richtig, geht aber in C1 (nächster Termin im Kopf der Veranstaltungen) und C3 (Kontakt) auf. Als System über alle Seiten wäre es ein Umbau ohne sichtbaren Mehrwert.
- Suche und Reiter auf /islamisches-wissen umbauen: Das erledigt sich mit den Inhalten. Die Suche findet auch Themen, und vier E2E-Tests hängen daran.
- Sonnenbogen am Telefon beschriften: Sechs Namen passen bei 360 px nicht lesbar, und die Tafel direkt daneben nennt alle Zeiten.
- Seiteninhalte, Eingänge und Texteditor-Leiste der Verwaltung umbauen: Verwaltungsalltag mit viel E2E-Bindung, hebt den Eindruck nicht.
- Kopf und Filterzeile der Schülertabelle neu bauen: Der Aufwand lohnt nicht. Übrig bleiben Spaltenbreiten, die tote Klasse und ein flacherer Kopf (D5).
- Arbeitsblatt als Browser-Aufnahme zeigen: Das wäre ein neues Bild, das jemand pflegen müsste, und es veraltet beim nächsten Umbau.
- „Alle Gebetszeiten“ aus der Startbühne entfernen: erzaehlung.spec.ts verlangt den Link dort, und in der Bühne ist er am Rechner der einzige Weg zu den Zeiten.
- Alle Seitentitel auf 104 px: Das passt nur bei kurzen Titeln. Übrig bleibt eine an Zeichenzahl und Platz gebundene Größe (A2).
- Predigttafel der Startseite in tiefem Grün: Sie hätte dieselbe Farbe wie der Gürtel und verschwände darin. Stattdessen Salbei (A4).
- Status und Achtstern im Kopf von /projekte ganz streichen: sicht-oeffentlich.spec.ts (PR-4, PF-6, PF-7) verlangt „Fertiggestellt“ genau einmal im ersten Bildschirm und den Stern vor dem Titel. Beides bleibt, die Pille wird nur vorgelesen (B4).
