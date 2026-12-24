# Welle 33: Der Tag am Tor, und Dinge, die zurückkommen

**Stand: Plan, nichts davon ist gebaut.** Beginn erst, wenn die Schlussrunde (kleine Funde aus der Begehung, 24.12.2026) fertig und committet
ist. Sie ändert zum Teil dieselben Dateien; jeder liest seine Dateien davor neu. Pfade ab `web/`, wo nicht anders genannt. Zeilennummern Stand
24.12.2026, 12:50 Uhr. Muster und Quellen: `MUSTERKATALOG-5.md`.

**Bild:** Man fasst den Stern über dem Tor an und zieht den Tag. Das Tor geht mit. Und was man auf dieser Website in die Hand nimmt, kehrt an
seinen Platz zurück: die Eintrittskarte in den Teppich, das Blatt im Koran unter den Finger, die Leiste auf ihre Schwelle.

**Was belegt ist:** Zwei Versuche im fertigen Bau (Port 3000, Chromium). Tor: Der Stern lässt sich ziehen, Himmel, Schrift und Stein wechseln an
den Grenzen, der Finger läuft während des Wechsels weiter. Karte: Sie trifft das Feld im Teppich bei 390 und 1440 px. Alles andere unten ist am
Bild und im Code geprüft, aber nicht erprobt.

## Regeln für alle Blöcke

- `LEITFADEN.md` gilt ganz. Bewegt werden nur `translate`, `scale`, `rotate`, `opacity`, immer hinter `prefers-reduced-motion: no-preference`; der
  Endzustand steht in der Grundregel.
- Dauern und Kurven nur aus den Tokens: `--dauer-rueckmeldung` 150 ms, `--dauer-wechsel` 320 ms, `--dauer-geste` 480 ms, `--dauer-auftritt` 640 ms,
  `--dauer-moment` 1200 ms; `--ease-eintritt` erscheint, `--ease-feder` antwortet, `--ease-austritt` geht, `--ease-standard` wechselt.
- Öffentliche Seiten bleiben statisch und unter 180 kB JavaScript (heute 163 bis 178). Neues lädt erst nach dem Anfassen.
- Neue Klassen tragen eine eigene Vorsilbe (steht beim Punkt) und stehen in der Datei des Blocks; jeder Baustein lädt sie selbst.
- E2E, soweit ein Punkt sie berührt, zieht der Block selbst mit: A `formular-voranmeldung`, B `veranstaltungen` und `ehrenamt`, C `elifbe` und `lernapp/**`, D
  `verwaltung-veranstaltungen` und alles zu Freigaben, Übersicht und Planer.
- Nichts erfinden, keine Namen von Personen, keine religiösen Erklärungen. Trefferflächen mindestens 48 px. Jede Abnahme bei 390, 820, 1440 und einmal
  mit `html[data-nacht]`.

## Gemeinsame Stellen

| Datei | Wer |
| --- | --- |
| `messages/bereiche/index.ts` | **Hauptsitzung, vor dem Start:** legt `tag-am-tor.json`, `weitergeben.json` leer an (`{ "de": {}, "tr": {}, "en": {} }`) und trägt sie ein |
| `messages/verwaltung/index.ts` | **Hauptsitzung, vor dem Start:** ebenso `terminfaecher.json` |
| `messages/neu-uebersetzt.json` | nur Hauptsitzung, am Schluss mit `werkzeug/neue-texte.py` |
| `messages/{de,tr,en}.json` | niemand. Alle neuen Texte passen in die Bereichsdateien |
| `tests/unit/bewegung-regeln.test.ts` | jeder Block trägt nur seine Keyframes ein, direkt vor dem Schreiben neu lesen, kein Umsortieren |
| `src/app/globals.css`, `Seitenrahmen.tsx`, `routing.ts`, `module.ts` | niemand. Wer dort etwas braucht, schreibt es in seinen Bericht |
| `components/website/seitenwechsel.ts` | nur Block B |
| `components/website/leiste/**`, `Footer.tsx` | nur Block A |
| `app/gestaltung/verwaltung.css` | nur Block D |

---

## Block A: Tor, Leiste, Rückweg

**Dateien:** `components/website/start/Portal.tsx`, `components/website/start/Buehne.tsx`, neu `components/website/start/tagAmTor.ts`,
`components/website/leiste/{LeisteLive.tsx,leiste-daten.ts,useLicht.ts,Daumenleiste.tsx,DaumenleisteLive.tsx}`, `components/website/Footer.tsx`,
`app/gestaltung/{start,torweg,kopfzeile,gabe}.css`, neu `app/gestaltung/tag-am-tor.css` (Vorsilbe `tat-`), `messages/bereiche/tag-am-tor.json`,
`components/formular/FormularInsel.tsx`, neu `components/formular/schrittverlauf.ts`.
Nur lesen: `leiste/himmelswechsel.ts`, `lib/gebetszeiten/licht.ts`, `gebetszeiten/{Tageslauf.tsx,zeiten.ts}`, `quran/Pult.tsx`, `lib/formulare/wizard.ts`.

### A1 Der Tag am Tor (die große Geste der Welle)

Wo der Stern ist: am Telefon auf der Linie zwischen Name und Tor (`.leiste-auftakt .leiste-linie`, 358 × 2 px, 20 px über dem Tor), ab 768 px auf der
Gebetsleiste am unteren Rand der Bühne (`.leiste-tag`). Nur auf der Startseite (`teil="telefon"` und `teil="breit"`), sonst bleibt die Leiste, wie sie ist.

1. **Griff.** Über dem Stern liegt ein Feld von 48 × 48 px (`tat-griff`, `touch-action: pan-y`, `cursor: grab`), das mit dem Stern wandert. Der Stern
   bekommt `pointer-events: none`: Im ersten Versuch fing er den Finger selbst ab, und nichts geschah. Der Griff liegt halb über dem Knopf „Zeiten
   aufklappen“; der Knopf muss links und rechts davon weiter gehen. Das Verhalten wie in `Tageslauf.tsx`: Erst ab 5 px seitlich zieht er, senkrecht rollt die Seite,
   `setPointerCapture`. Für die Tasten dazu ein natives `<input type="range">` nach demselben Vorbild, sichtbar beim Fokus.
2. **Man sieht, dass er sich ziehen lässt.** Auf der Startseite ist der ruhende Stern 22 px groß statt 14, links und rechts steht je ein feiner Winkel
   (8 px, 60 % Deckung). Beim Zeigen und beim Anfassen wächst er auf rund 34 px (`scale`, 150 ms, `--ease-feder`), die Winkel vergehen. Kein Hinweistext,
   keine Bewegung ohne Zutun.
3. **Rechnen.** `tagAmTor.ts` lädt mit `import()` bei `pointerdown` oder Fokus. Es kehrt die Formel aus `LeisteLive` um: Anteil `a`, `f = a·6 − 0,5`,
   `i = ⌊f⌋` begrenzt auf 0…5, Minute `z[i] + (f − i)·(z[i+1] − z[i])`, hinter Isha mit `24·60 + z[0]`. Grenzen: Imsak und 23:59 Uhr.
4. **Zeile.** Während des Ziehens steht statt „Asr · 14:15 / 24 Min.“ der Satz „Vorschau 17:26“ und rechts der Name der laufenden Zeit („Maghrib“). Die
   Restzeit verschwindet; stünde sie weiter da, wäre sie falsch. Feste Breite durch die vorhandenen Platzhalter.
5. **Licht.** Ändert sich `lichtZu(…)`, wechselt `data-licht` über `wechsleHimmel()`. Läuft schon ein Wechsel, wird nur umgeschaltet. `useLicht` bekommt
   einen Halt (`halteLicht(true)`), sonst stellt die Minutenuhr das echte Licht wieder her. Ab 768 px folgt die Sonne im Himmel: Werte aus
   `lichtWerte(sonneZu(…))` an `.torweg-buehne`, nie an `<html>`, höchstens einmal je Bild.
6. **Stein.** `.portal-stein` und `.portal-fuge` wechseln mit `fill`/`stroke` 320 ms. Das ist die eine Ausnahme von „nur translate“, einmal je Wechsel.
7. **Lichter in der Nische.** Zu Maghrib, Isha und Imsak hängen kleine achtzackige Lampen in den Spitzen der sechs Zellenreihen (`REIHEN` in `Portal.tsx`,
   33 Stück, `--color-lampe`). Sechs eigene Zeichnungen, je Reihe eine, wie die vorhandenen `torwacht-schleier`. Sie gehen von unten nach
   oben an: `opacity` 320 ms, je Reihe 80 ms später. Beim Laden am Abend sind sie einfach da.
8. **Licht aus der Tür.** Unter den Stufen liegt nachts ein Keil Licht auf dem Boden (`tat-keil`, Trapez wie `.portal-schein`, 160 Einheiten hoch, nach unten
   auslaufend), Deckung `--auf · --lichtstaerke`. Im Versuch war genau das zu schwach: Nachts sah man vom Licht hinter der Tür fast nichts.
9. **Loslassen.** Zwei Sekunden bleibt der Tag stehen, dann gleitet der Stern in 1200 ms mit `--ease-feder` heim, der Himmel wechselt einmal zurück. Rollt man
   vorher oder tippt woanders hin, sofort.

**Texte** (`tagAmTor`): `regler` „Den Tag ansehen“ / „Günü gez“ / „Look through the day“ · `vorschau` „Vorschau {zeit}“ / „Önizleme {zeit}“ / „Preview
{zeit}“ · `wert` „{zeit}, {gebet}“ (für `aria-valuetext`).

- **390:** Linie und Tor stehen zusammen im ersten Bild, der Finger verdeckt das Tor nicht. **820:** Tor rechts, Leiste unten, gleicher Griff.
  **1440:** Die Sonne wandert dazu über den Himmel.
- **Nachtfassung:** Der Himmel bleibt Nacht, nur Stern und Zeile gehen mit.
- **Reduzierte Bewegung:** Ziehen geht, das Licht schaltet hart um, der Stern springt heim, Lampen sofort. **Ohne JavaScript:** Es gibt keinen Griff, das Tor steht im
  Licht der Seite.
- **Bleibt:** `?licht=`, Auftritt (`torerwacht.css`), Gang durchs Tor beim Rollen, `data-tor`, `#leiste-alle`, die Selbstvorstellung.
- **Zeigen:** Startseite am Telefon, Stern langsam von Mittag bis Isha ziehen. `film3300.cjs` über die Grenze Asr → Maghrib. Jeder Wechsel begann im Versuch mit
  einem Halt von rund 150 ms (Rechner war nebenbei ausgelastet). Ist er am freien Rechner länger als 80 ms, während des Ziehens hart umschalten und nur beim
  Heimgleiten aufdecken.

### A2 Die Leiste kommt heim

Heute: `DaumenleisteLive.tsx` `useSichtbar` blendet die Leiste 220 px vor dem Ende aus, `gabe.css:604` lässt im Fuß Gebetszeiten und Veranstaltungen weg, weil sie „in der
Leiste stehen“. Ganz unten fehlen beide Wege.

- `useSichtbar` verliert den Wächter für den Fuß. Der Fuß bekommt am Telefon mit `data-daumen` unten einen freien Streifen (Höhe der Leiste + 1,5rem +
  `env(safe-area-inset-bottom)`) in `gruen-950`, oben mit einer 2-px-Linie in Gold wie eine Türschwelle. Der Name am Horizont steht darüber und bleibt frei.
- Die Leiste bleibt `fixed`. Erreicht man das Ende, liegt sie genau auf dem Streifen; ein Beobachter setzt `data-heim`, und ihr Schatten vergeht
  (Schatten als `::before`, `opacity` 320 ms `--ease-standard`; die Grundregel in `globals.css` wird in `kopfzeile.css` nur für `box-shadow` überschrieben). Rollt man
  zurück, kommt der Schatten wieder.
- **820 und 1440:** nichts, dort gibt es keine Leiste. **Reduziert:** ohne Verlauf. **Ohne JavaScript:** keine Leiste; der Streifen und das Weglassen im Fuß gelten
  dann nicht (`@media (scripting: enabled)`).
- **Bleibt:** Übergangsnamen `daumenleiste`, `daumenfaecher`, `daumenkapsel`; Seiten mit Formularen ohne Leiste.
- **Zeigen:** `/ueber-uns` am Telefon bis ganz unten und ein Stück zurück.

### A3 Zurück heißt: ein Schritt zurück, nicht das Formular verlieren

Heute: Kein mehrstufiges Formular legt einen Eintrag im Verlauf an. Die Zurück-Taste des Telefons in Schritt 4 der Voranmeldung verlässt die Seite, und alles Geschriebene ist fort.

- `schrittverlauf.ts`, geladen mit dem ersten Feld wie `blatt.ts`: Nach jeder Antwort mit höherem Schritt (`input[name="schritt"]`) ein `history.pushState({ ...history.state }, '')` auf
  derselben Adresse, Vorbild `quran/Pult.tsx:47`. Bei `popstate` wird der vorhandene Knopf `button[name="richtung"][value="zurueck"]` abgesendet; der Server liefert den Schritt mit allen Werten.
- Der sichtbare Knopf „Zurück“ bleibt eine Absendung; danach nimmt `history.back()` den überzähligen Eintrag still weg. Nach dem Erfolg nichts mehr abfangen.
- Keine Warnfenster, kein Speichern im Gerät (Kinderdaten).
- **Alle Breiten** gleich. **Reduziert:** kein Unterschied. **Ohne JavaScript:** wie heute.
- **Bleibt:** Fokus auf `[data-fokus]`, wanderndes Blatt, Dankesseite, `geschwister`.
- **Zeigen:** Voranmeldung bis Schritt 3, zweimal die Zurück-Taste, alles steht noch da; ein drittes Mal verlässt die Seite. In Safari auf dem iPhone gegenprüfen, das geht hier nicht.

---

## Block B: Der Termin kommt mit

**Dateien:** `components/website/seitenwechsel.ts`, neu `components/website/heimflug.ts`, `app/gestaltung/karte.css` (Vorsilbe `heim-`),
`components/website/veranstaltungen/{Eintrittskarte,TeilenKnopf}.tsx`, neu `components/website/veranstaltungen/Zeigen.tsx`, neu `app/gestaltung/zeigen.css` (Vorsilbe
`zeigen-`), `app/[locale]/(website)/veranstaltungen/[slug]/page.tsx`, `components/mein-bereich/ehrenamt/{Tafel,Tisch}.tsx`, `app/gestaltung/tafel.css`,
`messages/bereiche/{tafel,weitergeben,kalender}.json`, `components/website/kalender/{MonatsKalender,NaechsterTag}.tsx`, `app/[locale]/(website)/kalender/page.tsx`,
`app/gestaltung/kandil.css`. Nur lesen: `spenden/GiroCode.tsx`, `veranstaltungen/{Wochenband,Wochenzeile,TerminZeile,NaechsterTermin}.tsx`, `morph.ts`.

### B1 Die Karte kommt heim

Kern des Versuchs, der bei 390 und 1440 px getroffen hat:

```js
navigation.addEventListener('navigate', (e) => {
  if (e.navigationType !== 'traverse' || e.hasUAVisualTransition) return;
  // 1. Abriss messen (.karte-abriss), klonen: position fixed, eigene Maße, aria-hidden, pointer-events none, transform-origin 0 0
  // 2. je Bild nachsehen, ob die sichtbare [data-seite] gewechselt hat (kam nach 34 bis 36 ms, Rollstand steht dann schon)
  // 3. Ziel: sichtbares [data-morph-karte="v-<slug>"] [data-morph="feld"], das im Fenster liegt
  // 4. klon.animate(translate + scale aufs Ziel, opacity 1 bis 70 %, dann 0), 480 ms, --ease-eintritt
});
```

- `heimflug.ts` lädt erst, wenn eine Seite mit `.karte-abriss` offen ist und der Hauptfaden ruht. `seitenwechsel.ts` ruft nur auf.
- **Nicht doppelt schieben:** `beobachteZurueck()` rückt die Liste zugleich um 1,5rem. Im Versuch landete die Karte dadurch am Telefon einen Hauch daneben. Fliegt eine
  Karte, fällt das Schieben weg, nur `opacity` bleibt.
- **Auch über den Verweis** „Zurück zu den Veranstaltungen“: Geht `gehe()` im Verlauf zurück und ist der Abriss im Bild, dann ohne View Transition `router.back()`, der Heimflug übernimmt.
- **Landung:** Das Feld leuchtet einmal nach (`::after` in `--color-lampe`, `opacity` 0,55 → 0, 640 ms `--ease-standard`).
- Kein Ziel im Fenster oder Abriss schon weggerollt: Das Abbild vergeht in 150 ms, das Feld leuchtet, wenn es zu sehen ist.
- Gilt für Wochenteppich, Listen, „Nächster Termin“ auf der Startseite und Organisationsseiten, weil alle `data-morph-karte` tragen.
- **820:** wie 1440 (Karte noch hochkant, Teppich breit). **Reduziert** und bei der Wischgeste des iPhones: nichts, der Browser macht es selbst. **Ohne JavaScript:** gewöhnlicher Rückweg.
- **Bleibt:** Hinweg (`benenneKarte`), Rollstand, Fokus. **Zeigen:** `/veranstaltungen`, Feld antippen, zurück.

### B2 Sofraya davet: andere an den Tisch bitten

- In `Tisch.tsx`: Hat man gerade zugesagt (`frisch`) und sind Teller frei, schiebt sich unter der Tischkarte eine kleine Karte hervor: „Noch 13 Teller sind leer.“ und ein Knopf „Andere
  einladen“ (56 px, Rahmen in Tinte). `translate: 0 -40%` → 0 und `opacity`, 480 ms `--ease-eintritt`, Ebene hinter der Tischkarte. Beim nächsten Laden steht sie ohne Bewegung da,
  solange man zugesagt hat. Je Tafel nur eine, bei der zuletzt zugesagten Speise.
- `TeilenKnopf` bekommt zwei neue, freiwillige Angaben `text` und `adresse`; ohne sie bleibt alles wie heute (Nachrichten, Todesfall). Ohne `navigator.share` landen Text und Adresse in der Zwischenablage.
- Adresse: Seite des Termins mit `#tafel`. Kein Name, keine Kennung der Person.
- **Texte** (`tafel`): `einladen` „Andere einladen“ / „Başkalarını davet et“ / „Invite others“ · `einladung` „{titel}, {tag}. Ich bringe {speise} mit. {n, plural, one {Ein Teller ist} other {#
  Teller sind}} noch leer. Was bringst du mit?“ / „{titel}, {tag}. Ben {speise} getiriyorum. {n} tabak hâlâ boş. Sen ne getirirsin?“ / „{titel}, {tag}. I am bringing {speise}. {n, plural, one {One
  plate is} other {# plates are}} still empty. What will you bring?“ Die Zahl kommt aus `nochFrei`. Türkische Fassung muttersprachlich lesen lassen.
- **390:** Karte in voller Breite des Platzes. **820/1440:** unter der eigenen Speise. **Reduziert:** steht da. **Ohne JavaScript:** Zusagen geht wie heute, die Einladung fehlt.
- **Bleibt:** `useZusage`, Fokusweg, Vertrag aus `WELLE-30.md` Nr. 4 (nie Namen). **Zeigen:** `/mein-bereich/ehrenamt` als Eltern, „Ich bringe das mit“.

### B3 Zeigen: Die Karte dreht sich um

- Neben „Teilen“ ein gleicher Knopf „Zeigen“ (`popovertarget`). Es öffnet sich ein Fenster über den ganzen Schirm, darin eine Karte mit zwei Seiten: vorn die Farbe der Organisation mit Tag und
  Uhrzeit, hinten Weiß mit QR-Code, Titel und Tag. Beim Öffnen dreht sie sich um die senkrechte Achse (`rotate: y 0` → `y 180deg`, `perspective: 60rem`, 640 ms `--ease-eintritt`,
  `@starting-style`), beim Schließen in 320 ms zurück.
- QR als Server-SVG wie `GiroCode.tsx` (`encode(…, { ecc: 'M', border: 4 })`), Adresse aus `oeffentlicheAdresse()` und der Seite in der Sprache des Besuchers. Schwarz auf Weiß auch nachts.
- **Texte** (`weitergeben`): `zeigen` „Zeigen“ / „Göster“ / „Show“ · `hinweis` „Mit der Kamera scannen: Der Termin öffnet sich auf dem anderen Telefon.“ / „Kamerayla okutun: Etkinlik
  öbür telefonda açılır.“ / „Scan with the camera and the event opens on the other phone.“ · `zurueck` „Zurückdrehen“ / „Geri çevir“ / „Turn back“ · `code` „QR-Code: {titel}“ / „Karekod: {titel}“ /
  „QR code: {titel}“.
- **390:** QR 300 px, die Karte füllt den Schirm bis auf 1rem Rand. **820:** Karte 30rem. **1440:** 32rem in der Mitte, Umfeld `gruen-950` mit 70 % Deckung.
- **Reduziert:** Die Rückseite ist sofort da. **Ohne JavaScript:** geht genauso, `popover` braucht keins.
- Nicht auf `/todesfall`, nicht bei vergangenen Terminen. Nirgends sagen, woher das Bild stammt. **Zeigen:** Terminseite am Telefon, „Zeigen“, mit einem zweiten Telefon scannen.

### B4 Große Schrift: Karte und Monatsblatt halten

Geprüft bei 200 % Schrift am Telefon: Auf der Eintrittskarte bricht der Titel mitten in „[Örne-k]“, der Monat steht Buchstabe unter Buchstabe, die Uhrzeit ist abgeschnitten. Im Monatsblatt laufen Wochentage
und Ziffern ineinander, der Titel ist rechts abgeschnitten.

- `[slug]/page.tsx` (Abriss-`dl`) und `Eintrittskarte.tsx`: mit `gross:` eine Spalte statt zwei, Tageszahl `gross:text-48`, Uhrzeit `gross:text-30`, Titel `gross:text-30`, Innenabstand `gross:p-4`.
- `MonatsKalender.tsx:72,108,114`: Wochentage und Ziffern `gross:text-16`, Hidschri-Tag im Raster `gross:hidden` (er steht in der Liste darunter), Titel `gross:text-24 wrap-anywhere`.
- Sonst ändert sich nichts: `gross` greift nur unter 19rem Breite. **Zeigen:** `/kalender` und eine Terminseite bei 390 px mit 200 % Schrift, kein Querlauf.

### B5 Der nächste besondere Tag im ersten Bild

Am Telefon steht die Lampe mit „noch 11 Tage“ erst im dritten Bild. Wer nur das wissen will, rollt an Monatsblatt, Zeichen und Jahresleiste vorbei.

- Im Kopf von `/kalender`, nur unter 48rem, unter dem Datum eine Zeile: Stern in Gold, Name des Tages, „noch 11 Tage“ (`naechster.noch` ohne Hervorhebung), als Verweis auf `#kalender-naechster`,
  48 px hoch, `data-nur-heute`. Dafür rückt das Monatsblatt um diese Zeile nach unten, sonst kommt nichts dazu.
- Die Lampe geht beim Ankommen über ihre vorhandene Bewegung am Rollstand an (`kandil-lauf`). Nichts Neues bauen.
- **820/1440:** unverändert, dort steht die Lampe weiter oben. **Reduziert:** Die Lampe brennt schon. **Ohne JavaScript:** gleich.
- **Bleibt:** `data-tag`, `STAND_SKRIPT`, Jahresblatt für den Druck. **Zeigen:** `/tr/takvim` bei 390 px.

---

## Block C: Kinder und Lernen

**Dateien:** `components/website/elifbe/{Uebungen,UebenStart,Fortschrittswand}.tsx`, `components/website/elifbe/uebenTypen.ts`, neu `components/website/elifbe/ZuZweit.tsx`, neu
`app/gestaltung/ueben.css` (Vorsilben `ueben-`, `zuzweit-`), `app/[locale]/(website)/elifbe/ueben/page.tsx`, `lib/elifbe/uebung.ts` mit Test, `messages/bereiche/elifbe.json`,
`components/lernapp/inseln/{UebenInsel,HeuteInsel}.tsx`, neu `components/lernapp/ErstLesen.tsx`, `app/gestaltung/lernapp.css`, `messages/lernapp/{de,tr,ar,entwurf}.json`,
`components/website/quran/{Wortkarte,TajwidLeiste}.tsx`, `components/website/quran/quran.css`, neu `lib/gestaltung/blattzug.ts`.
Nur lesen: `handbuch/Hilfeblatt.tsx`, `quran/Pult.tsx`, `elifbe/{Nachspuren,Blattansicht}.tsx`, `lib/lernapp/aufgaben/**`.

### C1 Üben auf einer festen Bühne

Heute springt die Seite bei jeder Antwort (gemessen bei 390 px: 698 → 768 → 698 → 845 → 698 → 730), die Antworten sind weiße Kästen mit Rand, und am Ende steht nur Text.

- **Bühne** `ueben-buehne`: am Telefon feste Höhe `calc(100svh - 5.5rem)` (die Daumenleiste bleibt frei), Zeilen: Kopf mit Sternen 3rem · Zeichenfläche `minmax(10rem, 1fr)` · Frage · Antworten 2 × 2, je
  mindestens 4,5rem · eine feste Zeile 4,5rem für Rückmeldung und „Weiter“. Beim Start einer Runde wird **einmal** an ihren Anfang gerollt, danach nie wieder. Beide `scrollIntoView` in
  `Uebungen.tsx` entfallen für die drei Auswahlübungen. Beim Nachspuren bleibt alles, wie es ist.
- **Antworten** als Fliesen: `gruen-800`, Schrift Weiß, ohne Rand. Richtig wird `gold` mit Tinte, falsch gewählt `fehler-toenung`, die übrigen treten auf 45 % Deckung zurück. Farbe nie allein: Der Satz steht daneben.
- **Der Buchstabe fliegt in seinen Stern:** Bei „richtig“ löst sich ein Abbild des großen Zeichens und gleitet in den Stern dieser Aufgabe (`translate`, `scale`, 480 ms `--ease-eintritt`). Der Stern füllt sich bei der
  Ankunft. Falsch: keine Bewegung.
- **Schluss:** Statt nur „Runde geschafft!“ steht dort die Wand mit den 29 Sternen (`Fortschrittswand` ohne den Knopf „Fortschritt löschen“). Die in dieser Runde neuen gehen nacheinander auf (`scale` 0,4 → 1, 320 ms
  `--ease-feder`, je 60 ms versetzt), darunter „Heute dazugekommen: Be, Te, Cim“. War keiner neu, fehlt der Satz. Dafür merkt `uebung.ts`, welche Buchstaben die Runde neu eingetragen hat (Unit-Test).
- **Text** `elifbe.ueben.dazu`: „Heute dazugekommen: {namen}“ / „Bugün eklenenler: {namen}“ / „New today: {namen}“.
- **820:** wie Telefon, Zeichen 16rem, Antworten 7rem hoch. **1440:** zwei Spalten wie heute, nur feste Höhe. **Reduziert:** Stern sofort voll, Wand sofort fertig. **Ohne JavaScript:** Hinweis wie heute.
- **Bleibt:** `ueben-frage`, `ueben-fertig`, Fokus auf „Weiter“ und Überschrift, `#uebung`, `#lektion-n`. **Zeigen:** `/elifbe/ueben`, „Alles gemischt“, eine ganze Runde am Telefon.

### C2 Zu zweit

- Auf der Auswahl eine weitere Platte „Zu zweit“ in `minze`, nur bei Geräten mit Fingerbedienung (`any-pointer: coarse`). Sie lädt `ZuZweit.tsx` nach dem Tipp in einem `<dialog>` über den ganzen Schirm.
- **Aufbau:** Der Schirm ist geteilt. Oben, um 180° gedreht, liegen vier Buchstaben, unten vier Namen (je 2 × 2 Fliesen, mindestens 64 px, `zypresse` und `gruen-800`). Dazwischen ein Band von 72 px, erst nur
  Kettfäden. Nach vier Paaren tauschen die Seiten: oben Namen, unten Buchstaben.
- **Ablauf:** Jede Seite tippt eine Fliese, sie hebt sich (`scale` 1,06, 150 ms `--ease-feder`). Passen sie zusammen, gleiten beide in die Mitte und werden dort ein Stück Band mit Achtstern (480 ms `--ease-eintritt`). Passen sie
  nicht, legen sich beide wieder hin, auf beiden Seiten steht „Schaut noch einmal.“ Kein Zähler je Person, keine Zeit, kein Verlierer.
- **Schluss** nach acht Paaren: Das Band zieht sich einmal über die Breite glatt (640 ms), darunter in beide Richtungen „Zusammen gewebt.“ und zwei Knöpfe. Richtige Paare zählen im Fortschritt des Geräts nicht mit; es sind
  zwei Menschen.
- **Texte** (`elifbe.ueben.zuZweit`): `titel` „Zu zweit“ / „İki kişi“ / „For two“ · `text` „Legt das Telefon zwischen euch. Eine Seite hat die Buchstaben, die andere die Namen.“ / „Telefonu aranıza koyun. Bir
  tarafta harfler, öbür tarafta isimler var.“ / „Put the phone between you. One side has the letters, the other has the names.“ · `nochmal` „Schaut noch einmal.“ / „Bir daha bakın.“ / „Look again.“ · `fertig` „Zusammen gewebt.“ / „Birlikte dokudunuz.“ / „Woven
  together.“ · `neu` „Noch ein Band“ / „Bir bant daha“ / „Another band“ · `ende` „Fertig“ / „Bitti“ / „Done“.
- **390:** Fliesen rund 170 × 150 px. **820:** rund 380 × 200 px, das Tablet auf dem Tisch ist der schönste Fall. **1440:** Platte nur mit Touch-Bildschirm.
- **Tastatur und Vorlesen:** Fliesen sind Knöpfe mit Namen, Ergebnis in einer Live-Region (einmal, nicht doppelt für beide Seiten). Zurück-Taste und Escape schließen (Vorbild `Pult.tsx`).
- **Reduziert:** Fliesen verschwinden, das Band hat sein Stück sofort. **Ohne JavaScript:** keine Platte. **Zeigen:** Telefon flach auf den Tisch, zwei Leute.

### C3 Erst lesen, dann antworten (Wissenskurs der Lern-App)

- In `UebenInsel.tsx`, nur wenn `paket.wissen?.[lektion]` Aussagen hat, die Lektion noch nicht geübt ist und kein Zwischenstand liegt: vor dem Spieler `ErstLesen`. Je Aussage ein Blatt mit Text, Quelle und, wo gesetzt, „strittig“, genau wie
  in `LernpfadInsel.tsx` ab Zeile 805. Kein neuer Satz über Religion. `EntwurfHinweis` bleibt voll darüber.
- Blätter zum Wischen mit Einrasten, das nächste schaut 14 % herein, darunter „3 von 12“ und der Knopf „Zu den Fragen“. Er geht von Anfang an. Danach blättern die Blätter gemeinsam zur Seite (`translate`, 320 ms `--ease-austritt`), die erste
  Aufgabe kommt (320 ms `--ease-eintritt`).
- Während der Aufgaben steht neben der knappen Entwurfszeile „Nachlesen“ und öffnet dieselben Blätter in einem Fenster. Der Spieler selbst wird nicht angefasst.
- **Texte** (`ueben.erstLesen`, de/tr/ar): „Erst lesen“ / „Önce oku“ / „اقرأ أولاً“ · „{nr} von {anzahl}“ / „{nr}/{anzahl}“ / „{nr} من {anzahl}“ · „Zu den Fragen“ / „Sorulara geç“ / „إلى الأسئلة“ · „Nachlesen“ / „Tekrar oku“ / „اقرأ مرة أخرى“; tr und ar in
  `entwurf.json` eintragen. Die Aussagen selbst sind deutsch (`lang="de" dir="ltr"`).
- **390:** ein Blatt, 86 % breit. **820:** zwei. **1440:** drei, ohne Wischen mit zwei Pfeilknöpfen. **Reduziert:** Wechsel ohne Weg. **Ohne JavaScript:** Die Lern-App braucht es ohnehin.
- **Bleibt:** `data-wissen-entwurf`, Fortschritt, Wiederholen, alle Sprachkurse. **Zeigen:** Wissenskurs, erste Lektion auf einem frischen Gerät.

### C4 Für heute reicht es

- `HeuteInsel.tsx`: Ist das Tagesziel erreicht (`anteil >= 1`), stehen heute trotzdem „Weiter lernen“ in Gold und alle fälligen Wiederholungen da, als wäre nichts geschafft. Neu: Zuerst groß der vorhandene Satz `zielErreicht` neben dem fertigen
  Band. „Weiter lernen“ wird ein Knopf mit Rahmen, die Wiederholungen klappen in eine Zeile (`details`, „3 Wiederholungen warten“).
- **Text** (`heute.warten`): „{n, plural, one {# Wiederholung wartet} other {# Wiederholungen warten}}“ / „{n} tekrar bekliyor“ / arabisch mit den Mehrzahlformen von `heute.faellig`.
- Keine Bewegung außer dem vorhandenen Webstuhl. **Alle Breiten** gleich. **Bleibt:** Serie, Tagesziel ändern, gemerkte Höhe (`merkeLernstand`). **Zeigen:** Tagesziel auf eine Lektion, eine Lektion spielen, zurück zum Start.

### C5 Das Blatt hört auf den Finger

- `blattzug.ts`: ein kleiner Haken nach `Hilfeblatt.tsx` `packe`/`ziehe`/`lasse` (6 px Schwelle, Schwung × 180), nur mit den Zuständen offen und zu. `Hilfeblatt.tsx` bleibt unverändert.
- `Wortkarte.tsx` und `TajwidLeiste.tsx`: Ziehen am Kopf des Blatts (Griff und Titelzeile, mindestens 48 px hoch, `touch-action: none`), nie am Text darunter. Das Blatt folgt mit `translate`, der Schleier wird im selben Maß heller (`opacity`). Unter
  einem Drittel der Höhe federt es zurück (320 ms `--ease-feder`), darüber oder mit Schwung geht es zu (`--ease-austritt`), der Fokus geht zum Wort zurück wie beim X.
- **390:** wie beschrieben. **820/1440:** Wo die Karte nicht von unten kommt, gibt es keinen Griff und kein Ziehen. **Reduziert:** Es folgt dem Finger und schließt ohne Nachlauf. **Ohne JavaScript:** entfällt.
- Kein Muster, keine Farbe am Korantext. **Bleibt:** X, Tipp daneben, Escape. **Zeigen:** `/quran`, Sure 1, ein Wort antippen, Blatt nach unten ziehen.

---

## Block D: Verwaltung

**Dateien:** `app/[locale]/verwaltung/(geschuetzt)/veranstaltungen/[id]/page.tsx`, neu `components/verwaltung/veranstaltungen/Terminfaecher.tsx`,
`components/verwaltung/veranstaltungen/VeranstaltungsFormular.tsx`, neu `lib/aushang/ausTermin.ts`, `app/[locale]/verwaltung/(geschuetzt)/aushang/page.tsx`, neu `app/gestaltung/terminfaecher.css`
(Vorsilbe `faecher-termin`), `messages/verwaltung/terminfaecher.json`; `app/[locale]/verwaltung/(geschuetzt)/freigaben/page.tsx`, `components/verwaltung/freigaben/{FreigabeEntscheidung,Pruefpult,Siegel}.tsx`,
`server/actions/freigaben.ts`, `messages/verwaltung/freigaben.json`; `app/[locale]/verwaltung/(geschuetzt)/page.tsx`, neu `components/verwaltung/uebersicht/Woche.tsx`,
`components/verwaltung/uebersicht/{Unterrichtszeile,Listen}.tsx`, `server/queries/verwaltung/uebersicht.ts`, `messages/verwaltung/uebersicht.json`; `components/verwaltung/lernen/{LehrplanPlaner,planerfliesen}.tsx`,
`messages/verwaltung/planer.json`; `app/gestaltung/verwaltung.css`.
Nur lesen: `aushang/Blatt.tsx`, `anzeige/Plakat.tsx`, `neuigkeiten/EsHaengt.tsx`, `lernen/Arkade.tsx`, `ehrenamt/Geraete.tsx`, `server/queries/verwaltung/ehrenamt.ts`.

### D1 Ein Satz, fünf Blätter

Heute: Nach dem Anlegen ein schmaler grüner Kasten, darunter wieder die leere Bühne „Wann ist es?“, und fünf Textlinks im Kopf.

- Mit `?angelegt=1` steht oben eine Bühne in `zypresse`: links groß „Der Termin steht.“ mit Tag und Uhrzeit, rechts der Fächer. Bis zu fünf Blätter, jedes die echte Ansicht in klein und ein Verweis:
  1. **Auf der Website:** Abriss der Eintrittskarte in der Farbe der Organisation → öffentliche Seite.
  2. **Im Foyer:** `Plakat` mit der Folie dieses Termins → `/verwaltung/anzeige`.
  3. **Aushang A4:** `Blatt` (Format `aushang`) → `/verwaltung/aushang?termin=…`.
  4. **Bild zum Teilen:** `Blatt` (Format `story`) → derselbe Weg mit `&format=story`; `aushang/page.tsx` liest diese Angabe neu mit (nur Werte aus `FORMATE`).
  5. **Wer hilft:** drei leere Geräte oder Teller → `/verwaltung/ehrenamt/neu?termin=…` oder „Tafel decken“.
- Was die Rolle nicht darf oder die Funktion nicht hergibt, fehlt; der Fächer richtet sich nach der Zahl. Beim Entwurf stehen die Blätter 1 und 2 als Umriss da mit „Erst nach dem Veröffentlichen“, ohne Verweis.
- **Bewegung:** Die Blätter liegen aufeinander und fächern auf: `rotate` von 0 auf −6° … 6°, `translate` an ihren Platz, 480 ms `--ease-feder`, je 60 ms versetzt. Zeiger oder Fokus hebt ein Blatt gerade (150 ms). Einmal, nur nach dem Anlegen.
- `ausTermin.ts`: Die Rechnung aus `aushang/page.tsx` ab Zeile 44 (Titel je Sprache, Tag, Zeit, Ort, Glasur) wird eine Funktion, beide Seiten nutzen sie. Es wird nichts gespeichert und kein PNG erzeugt.
- **Beim Bearbeiten** steht die Zeitzeile (`VeranstaltungsFormular.tsx:879`) zugeklappt als „Zeit neu beschreiben“; beim Anlegen bleibt sie die Bühne. Die Links im Kopf bleiben beim späteren Öffnen ohne `?angelegt`.
- **Texte** (`verwaltung.terminfaecher`): „Der Termin steht.“ · „Das gibt es jetzt schon davon:“ · „Auf der Website“ · „Im Foyer“ · „Aushang A4“ · „Bild zum Teilen“ · „Wer hilft mit?“ · „Erst nach dem Veröffentlichen“ · „Zeit neu beschreiben“.
- **390:** Reihe zum Wischen mit Einrasten, Blätter 70 % breit, ohne Drehung. **820:** drei oben, zwei unten, ±3°. **1440:** Fächer rechts neben dem Satz. **Reduziert:** liegt aufgefächert da. **Ohne JavaScript:** gleich, alles vom Server.
- **Bleibt:** Statusmeldung für Vorleser (`role="status"`), `t('angelegt')` für die E2E-Tests, alle Adressen. **Zeigen:** Als Redaktion „Neue Veranstaltung“, ein Satz, „Veranstaltung erstellen“.

### D2 Das Siegel schlägt

- `server/actions/freigaben.ts:248,281`: Die Weiterleitung trägt zusätzlich `&fertig=<typ:id>` (gleiche Prüfung der Form wie bei `weiter`) und endet auf `#pruefblatt`. Die Seite springt nicht mehr nach oben.
- `freigaben/page.tsx`: Mit `erledigt` und `fertig` liegt über dem nächsten Blatt für einen Augenblick das erledigte: ein leeres Blatt mit seiner Art („Seite“, „Hadith“ …, aus dem `typ`), `aria-hidden`. Kein Titel, kein Inhalt, keine neue Abfrage.
- **Bewegung, nur CSS:** Das Siegel fällt in 150 ms von `scale` 1,25 auf 1 bei −12° (`--ease-austritt`), das Blatt gibt 2 px nach; nach 480 ms gleitet beides in 320 ms vom Stapel (`translate: 60% -4%`, `rotate: 5deg`, `opacity` 0). Dann liegt das nächste frei.
  Zurückgewiesen: kein Siegel, das Blatt gleitet zur anderen Seite.
- Der vorhandene Satz `erledigt.freigeben` steht statt im grünen Kasten oben als ruhige Zeile direkt am Pult, `role="status"`, und bleibt stehen. Der nie erreichte Erfolgszweig in `FreigabeEntscheidung.tsx:49–62` entfällt.
- Das Pult im Ganzen, die Bindung an den gelesenen Stand (`stand`), „veraltet“ und die Vier-Augen-Regel bleiben unberührt.
- **390:** Blatt und Siegel in voller Breite, Siegel 7rem. **820/1440:** Siegel 11rem an der Stelle des Knopfs. **Reduziert:** kein erledigtes Blatt, nur die Zeile. **Ohne JavaScript:** Weiterleitung und CSS gehen genauso.
- **Zeigen:** `/verwaltung/freigaben` als Vorstand oder Imam, zwei Blätter nacheinander siegeln.

### D3 Die Woche auf der Übersicht

Heute: Eine Zeile „Heute im Unterricht“, darunter fünf Kalenderblätter. Dass am Samstag beim Aufbau noch zwei Hände fehlen, sieht man erst zwei Seiten tiefer.

- Neu `Woche.tsx`: sieben Bögen ab heute, Aufbau und Klassen der vorhandenen Arkade (`wochenarkade`, `data-licht-an`). In jedem Bogen, nach der Uhr geordnet: Unterricht, Veranstaltungen, Dienste und Tafeln, je Eintrag Uhrzeit und Titel als Verweis. Dienste zeigen die
  kleinen Geräte (`Geraetereihe`), fehlende Hände stehen in Gold: „2 fehlen“. Abgesagtes bleibt stehen, durchgestrichen und benannt.
- **Ersetzt** `Unterrichtszeile` und die Kalenderblätter in `Listen.tsx`; die Neuigkeiten bleiben dort. Die Übersicht wird kürzer, nicht länger.
- Daten: `ladeUebersicht`, `ladeUnterrichtstag` auf sieben Tage erweitert, dazu `ladeDienste` und `ladeTafelZeilen`, jede nur mit ihrem Recht und Schalter. Wer nur Unterricht sieht, bekommt nur Unterricht. Alle Abfragen in **einem** `Promise.all`.
- **Bewegung:** Der Bogen von heute hat Licht. Sonst nichts, das ist ein Arbeitsplatz.
- **Texte** (`uebersicht.woche`): „Die Woche“ · „Heute“ · „{n, plural, one {# fehlt} other {# fehlen}}“ · „In den nächsten sieben Tagen ist nichts eingetragen.“ Schlüssel, die danach niemand mehr nutzt, entfernen.
- **390:** nur Tage mit Inhalt untereinander (macht die Arkade schon). **820:** sieben Bögen, leere schmal. **1440:** ebenso, lange Titel brechen um, nichts wird abgeschnitten. **Ohne JavaScript:** gleich.
- **Bleibt:** Tagesbühne, Kennzahlen, `ImLot`, Startwand. **Zeigen:** `/verwaltung` als Administration, Redaktion und Bildung.

### D4 Der Planer passt auf einen Schirm

Heute ist jede Stufenkarte rund 200 px hoch (farbiges Feld, Titel in zwei Sprachen, Auswahl, Knopf); bei 1440 × 900 sieht man anderthalb von sechs Stufen und zieht ins Blinde.

- Stufen als flache Kacheln, 64 px hoch: Griff, Stern mit Nummer, Titel, rechts der Stand („offen“ oder „Mi, 30.12.“). „Einplanen in …“ mit Auswahl und Knopf steckt in einem `details` je Kachel; Ziehen, Tasten und die vorhandenen `id` bleiben.
- „Automatisch verteilen“: Die Nummernsterne fliegen aus ihren Kacheln zu den Terminen, 320 ms `--ease-eintritt`, je 60 ms versetzt, höchstens zwölf; `planerfliesen.tsx` hat die Glasuren. „Rückgängig“ bringt sie ohne Flug zurück.
- **390/820:** Kacheln untereinander statt breiter Karten zum Wischen, höchstens sechs sichtbar, dann rollen. **1440:** alle Stufen neben den ersten Terminen im Bild. **Reduziert:** Stand springt um. **Ohne JavaScript:** wie heute.
- **Text** (`planer.stufen.menue`): „Termin wählen“.
- **Bleibt:** Alt + Pfeil, Entf, Speicherleiste, `darfHinein`, `data-ablage`, `data-griff`. Der Fehler „öffnet gerollt“ ist Sache der Schlussrunde. **Zeigen:** `/verwaltung/lehrplan/planer`, Gruppe wählen, verteilen, eine Kachel ziehen.

---

## Reihenfolge und Abnahme

1. Hauptsitzung: Schlussrunde committen, die drei leeren Textdateien anlegen, Blöcke starten.
2. Reicht die Zeit nicht für alles, gilt diese Reihenfolge: **B1, A1, D1, C1**, dann D2, B2, B3, A2, C5, danach der Rest. Jeder Punkt ist für sich lieferbar.
3. Je Block: ansehen bei 390, 820, 1440 und nachts, einmal axe, Typen, eslint, betroffene Unit-Tests. Danach ein Film über A1, B1, C1 und D2.
4. Hauptsitzung: `neu-uebersetzt.json`, `pnpm sprachen:pruefen`, JavaScript je Seite, Vorführ-Bau lokal. Kein Vercel-Deployment ohne Freigabe (`CLAUDE.md`).

## Nicht in dieser Welle

- **Läuft in der Schlussrunde:** Klappfeld im Kopf beim Seitenwechsel, Rückweg über den Verlauf, Gebetszeiten am Telefon (Stern-Linie, große Uhr, Reiter), Glasur und Sterne in „Moschee entdecken“, Sprungziele, türkische Surennamen in der Suche, Etikett mit dem nächsten Termin
  auf den Organisationsseiten, Kinderansicht des Hatim, Weg zur Lern-App im Kinderbereich, Elternkanal, Aushang auf einer Seite, „Es hängt.“ beim Veröffentlichen, Planer öffnet oben, Ehrenamt neu.
- **Bewusst gelassen:** siehe `MUSTERKATALOG-5.md`, Abschnitte 2 bis 4.
