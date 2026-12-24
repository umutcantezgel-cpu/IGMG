# Welle 26: Bauplan

Stand: Do 24.12.2026, Ziel: Sa 26.12., danach nur noch prüfen und ausliefern (So 27.12.).
Alle Pfade ohne Vorsatz liegen in `/home/user/IGMG/web/`. Abkürzung: `(w)` = `src/app/[locale]/(website)`, `(k)` = `src/app/[locale]/(konto)`.

Aus 29 Vorschlägen sind acht Aufträge in vier Blöcken geworden. Auswahlregel: Der Besucher tut etwas, und die Sache antwortet sichtbar; heute endet der Weg dort im Leeren (404, stumme Meldung, verlorener Entwurf, durchsichtige Karte). Nur A2 ist reine Auskunft.

| Block | Auftrag 1 (Muss) | Auftrag 2 (danach) |
|---|---|---|
| A Karte und Reise | A1 Teppichfeld wird Eintrittskarte | A2 Reisejahr: jede Abflugzeile trägt ihre Bahn |
| B Buch und Buchstabe | B1 Das Band fällt ins Buch | B2 Üben, was eben dran war |
| C Werkstatt für andere Moscheen | C1 Am Rahmen ziehen | C2 Der Entwurf geht mit in die Anfrage |
| D Mein Bereich, der handelt | D1 Cüz wirklich übernehmen | D2 Lichterfeld: Wer ist da? |

Wird es knapp, fällt Auftrag 2 eines Blocks weg, nie die Abnahme von Auftrag 1. Streichreihenfolge: A2, C2, B2, D2.

---

## 0. Vorab und nur durch die Leitung

1. **„Kopf reißt nie ab“ ist erledigt** (Commit `4cfdb0e4`, ADR 0055 „Flüssig“ Nr. 40, Probe in `tests/e2e/zustandswechsel.spec.ts`). `globals.css` und
   `seitenwechsel.ts` bleiben bei der Leitung.
2. **Welle 25 zuerst committen.** Block A braucht `(w)/veranstaltungen/[slug]/page.tsx`, Block D `src/components/mein-bereich/eintraege.ts` samt Rahmen. Beide will der Teil P2 (Ehrenamt) noch anfassen. Bis dahin beginnen A mit A2 und D mit D2 oder mit der Seite und der Action von D1.
3. **Nur die Leitung ändert:** `globals.css`, `messages/neu-uebersetzt.json`, `scripts/beispielbetrieb.ts`, ADR 0055 (Fortschreibung), `_lauf/MENSCHEN.md` und das Keyframe-Register `BEREICHE` in `tests/unit/bewegung-regeln.test.ts`. Das Register verlangt je Datei genau die Namen in Dateireihenfolge:
   - `karte.css`: `['haus-abriss', 'karte-schiebt', 'karte-schiebt-quer']`
   - `abflug.css` (neu): `['abflug-zieht']`
   - `hatim.css` und `quran.css` liegen bei ihren Bausteinen, nicht in `src/app/gestaltung/`; dieses Register prüft sie nicht. Reduzierte Fassung trotzdem Pflicht.
4. **Beispiel-Hatim:** `scripts/beispielbetrieb.ts` legt „[Beispiel] Gemeinsame Hatim“ mit `oeffentlich: 'entwurf'` an. `uebernehmeCuz` antwortet darauf „geschlossen“. Damit D1 in der Vorführung zu sehen ist, muss sie dort `'veroeffentlicht'` sein (Titel trägt schon „[Beispiel]“).
5. **Freie Klassennamen** (in `src` und `tests` nicht vergeben): `karte-papier`, `abflugbahn*`, `buchband*`, `modell-griff*`, `entwurfsblatt*`, `steinzeichen*`, `lichterfeld*`.

### Gilt für jeden Auftrag
- Bewegung nur mit `translate`, `scale`, `rotate`, `opacity`; Dauern aus den Tokens (150, 320, 480, 640, 1200 ms), Kurven `--ease-eintritt`, `--ease-feder`, `--ease-austritt`. Nie zwei Texte durchscheinend übereinander. In der Seite kein `startViewTransition`, sondern `src/lib/gestaltung/spaeter.ts`.
- `prefers-reduced-motion`: gleicher Endzustand sofort. Ohne Skript und ohne View Transitions bleibt jeder Weg benutzbar.
- Trefferflächen mindestens 48 px. Ankernamen, `id`, `data-*` und Überschriften bleiben.
- Jeder Baustein lädt seine CSS-Datei selbst (`tests/unit/gestaltung-laden.test.ts`), Klassennamen eindeutig (`gestaltung-klassen.test.ts`).
- Abnahme je Auftrag: Film und Standbild bei 390, 820, 1440, 1920, dazu Nacht, reduzierte Bewegung und große Schrift; `pnpm typen`, `pnpm lint`, `pnpm test:unit`, die genannten E2E; axe ohne Befund; öffentliche Seiten statisch und höchstens 180 kB JavaScript (gzip), gemessen mit `pnpm messen` am Vorführbau der Leitung.
- Texte: tr und en unten sind Entwürfe und kommen über die Leitung in `messages/neu-uebersetzt.json`.

---

## Block A: Karte und Reise
**Kern:** Was man antippt, wird selbst zur Karte, und aus einer Liste von Daten wird ein Jahr, das man überblickt.

**Dateien (nur dieser Block):** `src/components/website/veranstaltungen/{Wochenband,TerminZeile,Wochenzeile,Eintrittskarte}.tsx`, `src/components/website/morph.ts`, `src/app/gestaltung/karte.css`, eine Zeile in `(w)/veranstaltungen/[slug]/page.tsx`; `src/components/website/hadsch-umra/Abfluege.tsx`, `src/lib/hadsch-umra/auswahl.ts`, neu `src/app/gestaltung/abflug.css`, `messages/bereiche/hadsch-umra.json`, `tests/unit/hadsch-umra.test.ts`.

### A1 Das Teppichfeld wird zur Eintrittskarte
**Heute (gefilmt, :3300, 390):** Der Tipp auf 18:30 im Teppich zeigt etwa 150 ms lang eine halb durchsichtige Karte über Fliesen und fremden Terminen. Grund: `globals.css` blendet `.detail-karte` mit `einblenden` ein. Das getippte Feld selbst wandert nicht mit.

**Was man sieht und tippt**
- Telefon: Ein Feld im Teppich oder das farbige Tagesfeld einer Zeile antippen. Das Feld fliegt deckend an seinen Platz und wächst dabei zum farbigen Abriss mit Tageszahl und Uhrzeit. Hinter seiner gelochten Kante schiebt sich das weiße Papier mit dem Titel hervor.
- Tablet: wie Telefon, aus dem breiteren Teppich.
- Rechner: Das Feld fliegt aus der Teppichspalte nach rechts an den Abriss, das Papier schiebt sich von der Naht nach links. Danach kippt der Abriss wie heute leicht (`haus-abriss`).
- Von Einstiegen ohne farbiges Feld (`NaechsterTermin`, `TerminBild`): Das Papier schiebt sich deckend herein, sonst wie heute.

**Bewegung:** Feld zum Abriss 400 ms (`.morph`). Papier 320 ms, ab 120 ms. Titel wie heute 150 + 150 ms. Zusammen höchstens 480 ms, bis alles lesbar steht. Reduziert: Seite wechselt ohne Weg.

**Technik**
1. Quelle: `data-morph="feld"` an `.woche-block` (`Wochenband.tsx`, um Z. 330), am farbigen Zahlfeld in `TerminZeile.tsx` (`BLATT[…]`) und in `Wochenzeile.tsx`. Ab 768 px haben die beiden Zeilen kein Farbfeld, dort die Marke per CSS aufheben oder das Paar im Film prüfen.
2. `morph.ts`: Art `'feld'` ergibt Klasse `morph feld` (in `morphStil` und `morphKlasse`).
3. Ziel: `Eintrittskarte.tsx` bekommt `feldStil` und setzt ihn auf `.karte-abriss`; die Seite übergibt `morphStil(\`v-${v.slug}-feld\`, 'feld')`.
4. Papier in `karte.css`, stärker als die Regel in `globals.css`: `html[data-uebergang='morph'] .detail-karte.karte-raster { view-transition-name: karte-papier }`. **Nicht inline:** `nurPaare` (`seitenwechsel.ts` Z. 162) nimmt jedem Inline-Namen ohne Partner den Namen, und das Papier hat keinen.
5. Regeln in `karte.css`: Gruppe `karte-papier` `animation: none; overflow: clip; z-index: 2`, neuer Schnappschuss `karte-schiebt` (`translate: 0 100%` nach 0), ab 64rem `karte-schiebt-quer` (`translate: 100% 0` nach 0). Gruppe `.feld` `overflow: clip; z-index: 3`; neuer Schnappschuss ab dem ersten Bild deckend, `object-fit: none; object-position: 0 0`, alter ohne Überblendung darunter.

**Texte:** keine.

**Grenzen:** `DetailKopf.tsx` nutzt `.detail-karte` ebenfalls (Nachrichten und andere) und bleibt unverändert; deshalb immer `.detail-karte.karte-raster`. `zelt.css` Z. 11 hängt an `.detail-karte:has(…)`: Klasse behalten. Der zweite Teil des Vorschlags (Abschnitt reißt nach der Anmeldung ab) entfällt: In den Beispieldaten gibt es keinen Termin mit `anmeldungAktiv`, niemand sähe es.

**Abnahme**
- Filme mit 40-ms-Raster aus Teppich, Register und Wochenzeile: in keinem Bild ist die Karte durchscheinend, kein Text ist gestreckt oder doppelt.
- Zurück zur Liste über „Zurück zu den Veranstaltungen“ ohne Aufblitzen.
- `tests/e2e/veranstaltungen.spec.ts`, `svg-programm.spec.ts`, `zustandswechsel.spec.ts`, `tests/unit/{wochenband,seitenwechsel}.test.ts` grün.

### A2 Reisejahr: jede Abflugzeile trägt ihre Bahn
**Heute (gesehen, 1440, und auf :3000 gezählt):** sechs kommende Abflüge in zwei Tabellen, zwölf Daten ohne Verhältnis zueinander. Hadsch 28.04.–20.05., 03.05.–24.05., 05.05.–27.05.2027; Umra 22.03.–02.04., 29.06.–08.07., 04.10.–17.10.2027. Stand 13.10.2026.

**Was man sieht**
- Die Tabelle bleibt die Tabelle; über beiden liegt eine gemeinsame Jahresachse vom laufenden Monat bis zum Monat der letzten Rückkehr. In jeder Zeile liegt darunter ihre Bahn vom Hinflug bis zum Rückflug, golden für Hadsch, minzgrün für Umra; ein feiner Strich zeigt heute. Man sieht sofort: drei Hadsch-Gruppen dicht beieinander, Umra übers Jahr verteilt.
- Neben den Daten steht, was sich rechnen lässt: „noch 125 Tage“ und „23 Reisetage“ (geprüft für Hinflug 28.04.2027 am 24.12.2026).
- Telefon: jede Karte mit eigener Bahn auf derselben Achse, Monate als Anfangsbuchstaben einmal über der Tabelle. Bei elf Monaten auf 358 px ist ein Monat etwa 32 px breit, eine Reise von 23 Tagen etwa 25 px: gut zu sehen, deshalb nichts zum Tippen.
- Tablet und Rechner: Bahn über die ganze Zeilenbreite, Monatsnamen ausgeschrieben; bei 1920 nicht breiter als `--container-inhalt`.

**Bewegung:** Beim Heranrollen zieht sich jede Bahn vom Hinflug her auf (`scale: 0 1` nach `1 1`, Ursprung links), 640 ms, je Zeile 60 ms später, einmal. Reduziert: steht.

**Technik:** reine Funktion `reisejahr(abfluege, heute)` in `auswahl.ts` (Monate, je Eintrag `von` und `bis` als Anteil 0 bis 1, Reisetage, Tage bis Abflug), genutzt in `Abfluege.tsx` als `--von` und `--bis`. Bahn und Achse `aria-hidden`, weil alle Daten in der Tabelle stehen; „noch … Tage“ und „… Reisetage“ sind echter Text. Vorbild für die Achse: `src/components/website/kalender/Monatsleiste.tsx` und `jahresleiste-*` in `jahr.css` (nur ansehen). Server-Baustein, kein JavaScript.

**Texte** (`hadschUmra.abfluege`)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `noch` | {tage, plural, =0 {heute} =1 {noch 1 Tag} other {noch # Tage}} | {tage, plural, =0 {bugün} other {# gün kaldı}} | {tage, plural, =0 {today} =1 {1 day to go} other {# days to go}} |
| `reisetage` | {tage} Reisetage | {tage} günlük yolculuk | {tage} days away |

**Grenzen:** kein Zulhidscha-Band (berechnetes Datum, neue Aussage zur Pilgerfahrt). Stand und „Verbindlich sind nur die Angaben bei IGMG Reisen.“ stehen unverändert direkt darunter. Kein Kalenderknopf: Die Daten sind nicht unsere. Keine Angabe zum fehlenden Abflughafen der März-Umra ergänzen. Ein Abflug: eine Bahn. Kein Abflug: heutiger Satz ohne Achse.

**Abnahme:** `tests/e2e/hadsch-umra.spec.ts` unverändert grün (Tabelle, `caption`, vier Spaltenköpfe, Zeilenkopf). Neue Fälle in `tests/unit/hadsch-umra.test.ts`: Jahreswechsel, Schaltjahr, ein Abflug, keiner, Abflug heute. Kein Querrollen bei 390 und 320.

---

## Block B: Buch und Buchstabe
**Kern:** Das Buch merkt sich sichtbar, wo man war, und die Übung weiß, was man eben gelernt hat.

**Dateien (nur dieser Block):** `src/components/website/quran/{QuranLeser,Wortkarte,Mushaf}.tsx`, neu `quran/Buchband.tsx`, `quran/quran.css`, `messages/bereiche/quran.json`; `src/components/website/elifbe/{UebenStart,Uebungen}.tsx`, `elifbe/uebenTypen.ts`, `(w)/elifbe/ueben/page.tsx`, `(w)/elifbe/lektion/[lektion]/LektionAnsicht.tsx`, `src/lib/elifbe/uebung.ts`, `messages/bereiche/elifbe.json`.

### B1 Das Band fällt ins Buch
**Heute (gelesen und im Vorschlag gefilmt):** „Lesezeichen bei Vers 7 setzen“ schreibt nur in den Gerätespeicher und meldet es in einem `sr-only`-Absatz. Das Wortfenster bleibt offen, am Vers ist nichts zu sehen.

**Was man sieht und tippt**
- Wort antippen, „Lesezeichen bei Vers 7 setzen“: Das Fenster schließt. Von der oberen Buchkante fällt ein goldenes Band am rechten Seitenrand herab bis zum Vers, schwingt einmal nach und bleibt hängen. Beim nächsten Öffnen der Sure hängt es schon da.
- Bei einem anderen Vers geht das alte Band erst nach oben hinaus, dann fällt das neue. Im Wortfenster desselben Verses heißt der Knopf „Lesezeichen entfernen“.
- Telefon: Band im Rand der Seite, etwa 12 px breit, nie über arabischem Text. Tablet und Rechner: am äußeren Rand der rechten Buchseite, etwa 18 px.

**Bewegung:** Altes Band 150 ms hinaus. Neues Band 480 ms herab (`--ease-eintritt`), dann 320 ms Nachschwingen (`rotate` 3° auf 0, Feder, Ursprung oben). Beim Laden keine Bewegung. Reduziert: hängt sofort.

**Technik**
1. **Grundform, trägt immer:** `data-lesezeichen` am `li.vers`, gesetzt von der Insel wie heute `data-ziel`. Der Zipfel (Bandende mit Kerbe) ist ein Pseudoelement am rechten Rand innerhalb des Verses. Er muss innen liegen: `.vers` hat `content-visibility: auto` und schneidet alles ab, was darüber hinausragt.
2. **Langes Band:** neues Element im `.buch` (`Mushaf.tsx`), `position: absolute; inset-block-start: 0; inset-block-end: anchor(--lesezeichen top)`, nur in `@supports (anchor-name: --a)`. So folgt es Schriftgröße, Lesemodus und Pult ohne Messen. Nicht erprobt: zuerst in wenigen Zeilen an Sure 2 prüfen. Trägt es nicht, bleibt die Grundform, und nur der Zipfel fällt.
3. Bewegung im Band: Hülle `overflow: clip`, darin das Band mit `translate: 0 -100%` nach 0.
4. `Buchband.tsx` als eigener Nachlade-Teil. `onLesezeichen` in `QuranLeser.tsx` schließt mit `schliesseWort()`, der Fokus geht zurück auf das Wort. `Wortkarte.tsx` bekommt `gesetzt`.
5. Speicher `igmg-quran-lesezeichen` bleibt im heutigen Format; Entfernen löscht den Schlüssel. Achtung: Er darf auch eine Liste sein (`src/lib/konto/lesezeichen.ts`), deshalb mit `leseLesezeichen` lesen. `storage`-Ereignisse mitnehmen.

**Texte** (`quranSeite.leser`; „setzen“ und „gesetzt“ gibt es schon)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `lesezeichenEntfernen` | Lesezeichen entfernen | Yer imini kaldır | Remove bookmark |
| `lesezeichenEntfernt` | Lesezeichen entfernt | Yer imi kaldırıldı | Bookmark removed |

**Grenzen:** Das Band ist Schmuck und nicht antippbar: Der Rand am Telefon ist 24 px breit, eine Fläche von 48 px läge auf dem Text. Der Heftfaden liegt links, der goldene Zielrand (`data-ziel`) rechts: Beide dürfen sich mit dem Band treffen, aber nicht flackern. Daumenleiste und „Mein Bereich“ bleiben unberührt. Kein Wort im arabischen Satz verschieben.

**Abnahme**
- Sure 1, 2 und 114, dazu ein Cüz: Band am richtigen Vers bei Schriftgröße 1 und 5, in allen drei Lesemodi, im Pult, nach Sprung mit dem Verslineal, nach dem Neuladen.
- Neuer E2E-Fall in `quran-leser.spec.ts`: setzen, Fenster zu, Fokus auf dem Wort, `data-lesezeichen` am Vers, entfernen, Schlüssel fort.
- `quran.spec.ts`, `quran-player.spec.ts`, `quran-offline.spec.ts`, `konten.spec.ts` (Lesezeichenliste), `tests/unit/{quran-leser,konto-regeln}.test.ts` grün. Kein Layoutsprung.

### B2 Üben, was eben dran war, dann die nächste Lektion
**Heute (gelesen):** „Jetzt üben“ am Ende jeder Lektion führt auf die allgemeine Auswahl (`LektionAnsicht.tsx` Z. 276). Die Silben dort stammen immer aus der Lektion `harakat`. Nach der Runde gibt es keinen Weg weiter.

**Was man sieht und tippt**
- Lektion 1, „Jetzt üben“: Es beginnt sofort eine Runde „Lesen“ nur mit den Silben dieser Lektion; darüber steht „Lektion 1 · Fatha (Üstün)“ in der Schreibweise der Lektionsseite.
- Nach acht Aufgaben steht auf der goldenen Fläche als Hauptknopf „Weiter mit Lektion 2“ mit deren Titel; „Noch eine Runde“ und „Andere Übung wählen“ sind zweitrangig. Nach Lektion 8 steht „Alle Lektionen“.
- Telefon: Die Aufgabe steht im ersten Bild. Tablet und Rechner: heutige Anordnung der Übung, nur Kopfzeile und Schluss sind neu.

**Bewegung:** Der Hauptknopf kommt 320 ms nach den Sternen mit `translate` 1rem und Deckkraft. Sonst nichts Neues.

**Technik**
1. Verweis `/elifbe/ueben#lektion-<slug>`. Im Behälter `#uebung` stehen acht leere Sprungziele mit diesen `id`, so rollt der Browser ohne Skript an die richtige Stelle.
2. `UebenStart.tsx`: `ausDemTor` erkennt `#lektion-(\d+)`, startet `arten: ['lesen']` mit dem Vorrat der Lektion. `zurueck` räumt auch diesen Anker auf.
3. Vorrat vom Server in `ueben/page.tsx` aus `buchstabenDer(l)` und `silbentafel(…, l.arten)` (`src/lib/elifbe/{lektionen,silben}.ts`). Nur Text und Umschrift der Seitensprache mitgeben: Über alle acht Lektionen sind es rund 400 Silben. HTML-Zuwachs messen; über 8 kB (gzip) stattdessen im nachgeladenen Teil berechnen.
4. `Uebungen.tsx` bekommt optional `danach: { href, titel }`. Der Fortschritt im Gerät bleibt unverändert, der Weg `#uebung` auch.

**Texte** (`elifbe.ueben`)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `lektionZeile` | Lektion {nr} · {titel} | {nr}. ders · {titel} | Lesson {nr} · {titel} |
| `weiterLektion` | Weiter mit Lektion {nr} | {nr}. derse geç | Continue with lesson {nr} |
| `alleLektionen` | Alle Lektionen | Tüm dersler | All lessons |

**Grenzen:** Keine neuen Silben, keine neuen Regeln. Reicht der Vorrat für die Antworten nicht, bleibt die Lektion beim heutigen Weg. Übungsblatt (Karalama) und Buchstabenschloss bleiben unberührt.

**Abnahme:** Unit-Test über alle acht Lektionen: genug verschiedene Silben für eine Runde, jede Aufgabe aus der Lektion. E2E: Lektion 1, üben, acht Aufgaben, Hauptknopf führt auf Lektion 2. `tests/e2e/elifbe.spec.ts` grün, vor allem „Noch eine Runde“ (Z. 76–84).

---

## Block C: Werkstatt für andere Moscheen
**Kern:** Eine andere Gemeinde zieht am Rahmen, sieht ihre eigene Seite sich ordnen und nimmt diesen Entwurf mit in die Anfrage.

**Dateien (nur dieser Block):** `src/components/website/moschee-anfrage/{Modell,Modellwerkstatt}.tsx`, neu `moschee-anfrage/Entwurfsblatt.tsx` und `moschee-anfrage/entwurfstand.ts`, `src/app/gestaltung/modell.css`, `(w)/webseite-fuer-moscheen/page.tsx`, `messages/bereiche/moschee-anfrage.json`.

### C1 Am Rahmen ziehen
**Heute (gesehen, 390 und 1440):** Der gezeichnete Browser zeigt immer die Rechneransicht. Bei 390 sind seine Menüpunkte winzig. Dass die Website auf jedem Gerät steht, ist nirgends zu erleben.

**Was man sieht und tippt**
- Rechner und Tablet: An der linken Kante des Browsers sitzt oben ein Holzgriff. Zieht man ihn nach innen, wird der Browser schmaler, seine rechte Kante bleibt stehen, und das Telefon davor bekommt Luft. An zwei Stellen ordnet sich die Seite neu: Das Tor rückt unter den Gruß, die Menüpunkte werden zum Menüzeichen, sechs Gebetszeiten stehen in zwei Reihen zu dreien. Neben dem Griff steht „Rechner“, „Tablet“ oder „Telefon“. Pfeiltasten gehen auch.
- Telefon: drei Knöpfe „Telefon“, „Tablet“, „Rechner“ unter dem Entwurf, je 48 px hoch. Start auf „Telefon“: So ist die Schrift im Entwurf sofort lesbar.
- 1920: gleiche Anordnung, nicht breiter als heute.

**Bewegung:** Beim Ziehen folgt der Rahmen dem Finger ohne Verzögerung. Beim Wechsel der Stufe gleiten Gruß, Tor und Zeiten in höchstens 320 ms an ihren neuen Platz. Am Telefon wechselt der Entwurf in einem Zug von 320 ms. Reduziert: Wechsel ohne Weg.

**Technik**
1. Griff: ein `input type="range"` mit `aria-valuetext` (Wort des Geräts) quer über den Browser gelegt; nur der Griff nimmt Zeiger an, `touch-action: pan-y`. Er setzt `--breite` am `.modell-schirm`. Der Entwurf bleibt `aria-hidden`, der Regler steht außerhalb davon.
2. Einheiten: Heute rechnet alles in `cqi` der `figure.modell`. Dafür `@property --modell-m { syntax: '<length>'; inherits: true; initial-value: 0px }`, auf `.modell-tisch` mit `1cqi` gesetzt, und im `.modell-schirm` jedes `n cqi` durch `calc(n * var(--modell-m))` ersetzen, auch `--e` des Portals. Erst danach `.modell-schirm { container: schirm / inline-size; contain: layout paint }` mit drei Stufen in `@container schirm`. Reihenfolge einhalten, sonst verkleinert sich alles, statt sich zu ordnen.
3. Gleiten der drei Teile über `gleite` aus `src/lib/gestaltung/spaeter.ts`.

**Texte** (`moscheeAnfrage.modell`)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `geraet` | Ansicht | Görünüm | View |
| `geraete.telefon` | Telefon | Telefon | Phone |
| `geraete.tablet` | Tablet | Tablet | Tablet |
| `geraete.rechner` | Rechner | Bilgisayar | Computer |
| `ziehen` | Breite ändern | Genişliği değiştir | Change width |

**Grenzen:** Im Text steht nichts über Kündekâri-Türen und arbeitendes Holz: Die Quelle war nur in Suchauszügen zu sehen. Erst mit gelesener Quelle, dann höchstens ein Satz. Name, Farbe und Himmel funktionieren wie bisher in jeder Stufe, auch mit 40 Zeichen Name.

**Abnahme:** Film des Ziehens bei 820 und 1440 ohne Ruckeln und ohne Bild, in dem Text abgeschnitten ist. Standbilder der drei Stufen mit kurzem und längstem Namen, sechs Himmeln, zwei Farbtönen. Ohne Zutun sieht der Entwurf ab 768 px aus wie heute (Bildvergleich). `tests/e2e/formular-moschee-anfrage.spec.ts` grün (axe, kein Querrollen bei 390).

### C2 Der eigene Entwurf geht mit in die Anfrage
**Heute (gesehen):** „Diesen Entwurf anfragen“ springt am Telefon von y 844 auf 7244. Dort steht ein leeres Formular; Name und Notiz sind zwar eingetragen, vom Entwurf ist nichts zu sehen, am Rechner nur eine graue Wand.

**Was man sieht und tippt**
- Telefon: Über „Schritt 1 von 3“ liegt ein Blatt mit dem eigenen Muster in der eigenen Farbe, dem Namen, „Grün, Himmel zu Aufgang“ und dem Verweis „Entwurf ändern“ zurück nach oben.
- Tablet: dasselbe Blatt in voller Breite über dem Formular. Rechner: Das Blatt steht links an der Stelle der grauen Wand.
- Wer ohne Entwurf ins Formular kommt, sieht alles wie heute.

**Bewegung:** Der Sprung geschieht sofort, kein langes Rollen. Danach fliegt das kleine Telefon mit dem Muster aus seiner alten Lage im Fenster auf das Blatt, 480 ms, nur `transform`. Reduziert: Blatt liegt da.

**Technik**
1. `entwurfstand.ts`: kleiner Speicher im Modul mit `useSyncExternalStore`, gespeist von `Modellwerkstatt`, gelesen von `Entwurfsblatt`. Nichts wird abgelegt oder gesendet, was das Formular nicht heute schon sendet.
2. Muster ohne zweite Zeichnung: `<use href="#modell-wand">`. Farbe: Die Selektoren `.modell-tisch` (`--v-…`) und `.modell[data-ton] .modell-farben` in `modell.css` um das Blatt erweitern.
3. `page.tsx`: Blatt vor das Formular, `FormularMosaik` nur ausblenden, solange ein Entwurf da ist. `FormularMosaik`, `Formularblatt` und `FormularInsel` sind gemeinsame Bausteine und bleiben unverändert. `insFormular` bleibt.
4. Rückweg über eine neue `id` an der Werkstatt. Nicht `entwurf` nennen, `#entwurf=…` ist die Adresse eines verschickten Entwurfs.

**Texte** (`moscheeAnfrage.modell`)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `ihrEntwurf` | Ihr Entwurf | Taslağınız | Your design |
| `entwurfZeile` | {farbe}, Himmel zu {himmel} | {farbe}, {himmel} göğü | {farbe}, sky at {himmel} |
| `aendern` | Entwurf ändern | Taslağı değiştir | Change design |

**Grenzen:** Felder, Feldnamen und Schritte bleiben. Text auf dem Blatt steht auf Weiß, nie auf der frei gewählten Farbe. Zählt der E2E genau ein Formular im `main`, bleibt es dabei.

**Abnahme:** Name ändern, anfragen, „Entwurf ändern“, Farbe ändern, wieder anfragen: Blatt und Notizfeld stimmen überein. Verschickter Link `#entwurf=…` füllt auch das Blatt. Ohne Skript erscheint kein leeres Blatt. Seite unter 180 kB.

---

## Block D: Mein Bereich, der handelt
**Kern:** Zwei Wege, die heute im Leeren oder im Kleinteiligen enden, werden zu einem einzigen Tipp mit sichtbarer Antwort.

**Dateien (nur dieser Block):** neu `(k)/mein-bereich/hatim/page.tsx`, neu `src/server/actions/hatim-cuz.ts`, neu `src/lib/hatim/steinzeichen.ts`, `src/components/website/hatim/*` samt `hatim.css`, `src/components/mein-bereich/{eintraege.ts,MeinBereichRahmen.tsx,Gegenstaende.tsx}` (erst nach Welle 25 P2), `messages/bereiche/{hatim,mein-bereich}.json`; `src/components/unterricht/AnwesenheitErfassen.tsx`, `src/app/gestaltung/unterricht.css`, `messages/bereiche/unterricht.json`.

### D1 Cüz wirklich übernehmen
**Heute (geprüft):** „Cüz übernehmen“ auf `/hatim` und `/hatim/[id]` führt auf `/mein-bereich/hatim`, und das antwortet auf :3000 mit 404. Die öffentliche Seite verspricht den Weg in drei Schritten. Der Dienst dahinter ist fertig und getestet (`src/lib/hatim/dienst.ts`: `uebernehmeCuz`, `markiereGelesen`, `gebeZurueck`, `meineCuz`), es fehlt nur die Seite.

**Was man sieht und tippt**
- Derselbe Perlmuttkasten mit 30 Betten wie öffentlich. Ein freies Bett antippen: „Cüz 7 übernehmen“. Danach ritzt sich ein kleines eigenes Zeichen ins Bett, und darunter stehen „Cüz 7 lesen“, „Gelesen“ und „Zurückgeben“. Nach „Gelesen“ liegt der Perlmuttstern im Bett, das Zeichen bleibt am Rand sichtbar.
- Telefon: Kasten 5 × 6, die gewählte Handlung als Blatt über der Leiste. Tablet und Rechner: Kasten 10 × 3, darunter „Ihre Cüz“ als Reihe mit den drei Handlungen.
- Mehrere laufende Hatims: untereinander, die mit eigenen Cüz zuerst. Keine laufende: heutiger Leertext mit Weg zum Koran-Leser.

**Bewegung:** Zeichen ritzt sich Strich für Strich, zusammen 400 ms (`stroke-dashoffset` an ruhender Zeichnung, wie `linie-zeichnet`). Perle legt sich mit dem vorhandenen Ablauf in höchstens 480 ms. Reduziert: sofort da.

**Technik**
1. Seite nach dem Muster der übrigen Seiten in `(k)/mein-bereich` (Schalter `hatim` und `konten`, sonst 404). Die Wege stehen schon in `src/i18n/routing.ts` Z. 146.
2. `hatim-cuz.ts`: drei Actions, je zod-Prüfung, `verlangeKontoRecht`, Dienst, danach `inhaltGeaendert(TAG.hatimVon(id))`. Die vier Antworten `ok`, `vergeben`, `geschlossen`, `grenze` bekommen je einen Satz. Als `form` gebaut, geht auch ohne Skript.
3. `eintraege.ts`: Schlüssel und Funktion `hatim`; `FAECHER = 5` bleibt, in `VORRANG` hinter `gruppe`. Nur zeigen, wenn der Schalter an ist.
4. **Zeichen aus einem festen Vorrat, nicht gewürfelt.** Zwölf von Hand gezeichnete offene Linienzüge aus drei bis fünf geraden Strichen; der Hash aus Konto und Hatim wählt eines. Freies Würfeln aus geraden Strichen kann Kreuze, Sechssterne, Runen oder verbotene Kennzeichen ergeben. Gleiche Zeichen bei zwei Leuten stören nicht, weil jeder nur das eigene sieht. Der Vorrat wird der Leitung als ein Bogen gezeigt, bevor er hineinkommt.

**Texte** (`hatim.bereich`; „Lesen“, „frei“, „übernommen“, „gelesen“ gibt es schon)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `titel` | Ihre Hatim | Hatminiz | Your khatm |
| `text` | Tippen Sie auf ein freies Bett, um den Cüz zu übernehmen. Bis zu drei gleichzeitig. | Cüz üstlenmek için boş bir yuvaya dokunun. Aynı anda en fazla üç cüz. | Tap an empty place to take on that juz. Up to three at a time. |
| `uebernehmen` | Cüz {nr} übernehmen | {nr}. cüzü üstlen | Take on juz {nr} |
| `gelesen` | Gelesen | Okudum | I have read it |
| `zurueckgeben` | Zurückgeben | Geri ver | Give back |
| `uebernommen` | Cüz {nr} gehört Ihnen. | {nr}. cüz sizin. | Juz {nr} is yours. |
| `vergeben` | Diesen Cüz hat gerade jemand anderes übernommen. | Bu cüzü az önce başka biri üstlendi. | Someone else has just taken this juz. |
| `grenze` | Sie lesen schon drei Cüz. Melden Sie zuerst einen als gelesen. | Zaten üç cüz okuyorsunuz. Önce birini okundu olarak bildirin. | You are already reading three juz. Mark one as read first. |
| `geschlossen` | Diese Hatim nimmt keine Übernahmen mehr an. | Bu hatimde artık cüz üstlenilemiyor. | This khatm is no longer open. |

**Grenzen:** Öffentliche Seiten bleiben statisch, ohne Zeichen und ohne Namen. Kein Satz über seldschukische Steinmetze, solange die genannte Quelle (doi.org/10.29135/std.1404193) nicht gelesen ist. In der Produktion ist der Schalter aus und bleibt es. **Wird D1 nicht fertig, nimmt die Leitung den toten Verweis aus `HatimKarte.tsx` Z. 69 und `(w)/hatim/[id]/page.tsx` Z. 90.** `kuer.spec.ts` Z. 170 prüft ihn und muss dann mit.

**Abnahme:** E2E: anmelden, übernehmen, Zahl auf `/hatim` ändert sich, gelesen melden, vierter Cüz ergibt den Satz zur Grenze. Zwei Konten gleichzeitig am selben Bett: eines bekommt „vergeben“. Fremde Cüz lassen sich weder melden noch zurückgeben. `tests/integration/hatim.test.ts`, `kuer.spec.ts` und die Unit-Tests zur Leiste grün. Unit-Test des Vorrats: zwölf Zeichen, offene Züge, keine Kreuzung.

### D2 Lichterfeld: Wer ist da?
**Heute (gesehen, 390 und 1440):** Je Kind eine Zeile mit vier Knöpfen, darüber eine Sternreihe, die nur Schmuck ist (`aria-hidden`). „Später“ ist blau.

**Was man sieht und tippt**
- Das Sternenfeld wird bedienbar: ein Achtstern je Kind mit Anfangsbuchstabe, darunter der Vorname. Alle leuchten golden, weil „Da“ heute vorbelegt ist. Wer fehlt, wird angetippt: Sein Licht geht aus, und das Kind erscheint darunter mit „Später“, „Entschuldigt“, „Fehlt“. Noch ein Tipp, und es leuchtet wieder. Von den Eltern abgemeldete Kinder stehen von Anfang an dunkel in dieser Liste. „Alle da“ läuft als Licht durch die Reihe.
- Telefon: vier Sterne je Reihe, etwa 83 px breit; 24 Kinder passen etwa auf einen Bildschirm. Darunter nur die Ausnahmen und der Knopf „Alle Kinder zeigen“.
- Tablet: sechs Sterne je Reihe, Ausnahmen darunter. Rechner: Feld links, rechts die ganze Liste wie heute.

**Bewegung:** Stern an und aus 320 ms (`scale` und Farbe, vorhanden in `.anwesenheit-stern`). „Alle da“ je Stern 30 ms später, zusammen höchstens 640 ms. Eine Ausnahme kommt mit 320 ms. Reduziert: nur Farbe.

**Technik**
1. `AnwesenheitErfassen.tsx`: Stern als `button` mit `aria-pressed` und Name „{name}: Da“. Er ruft das vorhandene `waehle(id, 'anwesend' | 'fehlt')`.
2. Die Feldgruppen mit vier Radios je Kind bleiben samt Namen. Unter 64rem sind Kinder mit „Da“ ausgeblendet, bis „Alle Kinder zeigen“ gedrückt ist; ab 64rem stehen alle da. So bleiben die beiden Abläufe im Projekt „desktop“ unverändert.
3. `FARBE.verspaetet`: Minze mit dunkler Schrift und Uhrzeichen statt `bg-info`.
4. Speichern, Zähler, Balken und `#anwesenheit-titel` unverändert. Es werden wie heute alle Kinder gesendet.

**Texte** (`anwesenheit.erfassen`)

| Schlüssel | de | tr (Entwurf) | en (Entwurf) |
|---|---|---|---|
| `antippen` | Tippen Sie an, wer nicht da ist. | Burada olmayanlara dokunun. | Tap anyone who is not here. |
| `alleZeigen` | Alle Kinder zeigen | Tüm çocukları göster | Show all children |

**Grenzen:** Die Vorbelegung „Da“ bleibt. Der Vorschlag wollte „offen“ als Anfang; das ändert die Arbeitsweise der Lehrkräfte und steht bei den Fragen. Kinderdaten nur auf dieser Seite, nichts im Gerät. Zwei Kinder mit gleichem Vornamen: erster Buchstabe des Nachnamens dazu. Der Stand steht nie nur in der Farbe: dunkler Stern kleiner, dazu das Wort in der Liste.

**Abnahme:** 1, 9 und 24 Kinder, längster Vorname bei 390 und 320, große Schrift. Tastatur durch das ganze Feld. `mein-bereich-lernen.spec.ts` (Z. 114–160) und `lernkette.spec.ts` (Z. 209–218) unverändert grün. Neuer Fall bei 390: zwei Kinder antippen, eines auf „Entschuldigt“, speichern, neu laden, Stand stimmt.

---

## Reihenfolge und Abnahme der Welle
1. Leitung: Kopf-Reparatur und Welle 25 abnehmen und committen. Block B und C können sofort beginnen, A mit A2, D mit D2.
2. Alle vier Blöcke bauen Auftrag 1 zu Ende, zeigen Film und Bögen, dann Auftrag 2.
3. Leitung: Register, Übersetzungsliste, Beispiel-Hatim, ein gemeinsamer Vorführbau, `pnpm messen`, die genannten E2E, danach einmal nach `main`.

Überschneidung geprüft: Keine Datei steht in zwei Blöcken. Gemeinsame Bausteine außerhalb der Listen (`FormularMosaik`, `Formularblatt`, `FormularInsel`, `DetailKopf`, `Daumenleiste`, `WeiterMit`, `seitenwechsel.ts`) werden nur genutzt.

---

## Nicht gebaut, mit Grund
Kennung = Reihenfolge in den vier Vorschlagslisten (V1 öffentliche Seiten, V2 Innenbereiche, V3 Wege, V4 neue Ideen).

**Gute Kandidaten für danach**
- **V1-1 Organisationen, Werkstück geht auf** (Wirkung 5, groß): vier verschiedene Öffnungen, viermal zu prüfen. Nur eine zu bauen, hieße drei Seiten ohne. Erster Kandidat nach dem 27.12.
- **V2-2 Hifz-Band:** dritter Schieberegler nach Verslineal und Freitagspause. Bei 286 Versen auf 358 px liegt ein Vers bei 1,25 px; ohne Lupe ungenau.
- **V2-5 Nächster Brief liegt da**, **V4-5 Rûznâme**, **V3-6 Klassentür geht mit:** gut, aber kleiner als die acht; V3-6 greift in gemeinsame Formulardateien.
- **V4-8 Noch einmal so (Termin als Vorlage):** nützlich und mit `formularWerte` klein zu bauen, es gibt heute kein Duplizieren. `verwaltung/(geschuetzt)/veranstaltungen/[id]/page.tsx` ist gerade in Arbeit der Welle 25.

**Doppelt sich mit Vorhandenem**
- **V3-1 Kopf reißt nie ab:** gebaut (Abschnitt 0).
- **V3-8 Münze im Brief:** gebaut (Commit `2fdc618b`): Der Spendenstein gibt den fertigen Brief mit ins Kontaktformular.
- **V4-2 Fehlt noch etwas:** `Tagesblatt.tsx` zeigt unter der Perforation schon die Termine, die auf Anwesenheit warten.
- **V1-2 Neuigkeiten als Schaukasten:** Schaukasten im Kopf und Aushang auf der Detailseite gibt es. Alle zehn Beiträge sind alt (vier vom Juli 2025, sechs von Februar und März 2024); Welle 22 C6 sagt: Altes nicht groß zeigen.
- **V4-6 Haşiye:** überschneidet sich mit der laufenden Arbeit an `/islamisches-wissen` (Welle 25 S).

**Zu wenig Wirkung für den Eingriff**
- **V1-4 Seitenende mit Live-Stand:** ein gemeinsamer Baustein auf fast allen Seiten, dazu laufende Daten auf statischen Seiten.
- **V1-5 Lernweg-Ranke:** Gerätedaten gäbe es nur für zwei von fünf Stationen, der Rest wäre geraten.
- **V1-6 Filter greift in den Teppich, V1-8 Briefmarken, V2-6 Karteikarte, V2-7 Zettelbrett, V4-7 Säule, V4-9 Cönk:** nett, je Wirkung 3.
- **V2-4 Gruppe nimmt Platz:** Umsetzen löst Abgaben von der Gruppe (`loeseAbgabenVonGruppe`); nichts für zwei Tage.
- **V3-5 Blatt wandert in die Tasche:** ändert `FormWizard` und `FormularInsel` und damit jedes Formular kurz vor der Auslieferung.

**Braucht erst eine Antwort der Gemeinde:** V1-7, V2-3, V2-8, V4-3 (siehe unten).

**Aus gewählten Vorschlägen gestrichen:** Abschnitt reißt nach der Anmeldung ab (kein Beispieltermin), Zulhidscha-Band, Kalenderknopf und aufklappbare Bordkarte bei den Abflügen, Band-Zeichen in der Daumenleiste, gewürfelte Zeichen, Start „offen“ bei der Anwesenheit, die Sätze zu Kündekâri und Steinmetzen.

---

## Fragen an die Gemeinde
1. **Bildungsleitung, Anwesenheit:** Soll die Liste mit „alle da“ beginnen (heute, so gebaut) oder mit „noch offen“? Offen ist ehrlicher, kostet volle Klassen aber einen Tipp mehr.
2. **Vorstand und Imam, Hatim:** Soll die gemeinsame Hatim in den echten Betrieb? Der Schalter ist in der Produktion aus, weil gespeichert wird, wer welchen Cüz liest.
3. **Vorstand, Vorführung:** Darf die Beispiel-Hatim auf der Testadresse öffentlich erscheinen, deutlich als „[Beispiel]“?
4. **Hadsch und Umra:** Welcher Abflughafen gilt für die Umra vom 22.03. bis 02.04.2027? Ist der Stand vom 13.10.2026 noch richtig?
5. **Neuigkeiten:** Gibt es zwei oder drei Meldungen aus den letzten Monaten? Ohne frische Meldungen lohnt sich der Schaukasten nicht.
6. **Kinderdaten, „die andere Tinte“ (V4-3):** Dürfen Lehrkräfte in die Schreibübung eines Kindes schreiben und dürfen beide Fassungen gespeichert werden? Es braucht Einwilligung, Löschfrist und die Rechtsberatung.
7. **Heft des Kindes (V2-3) und Tafel „Meine Gruppe“ (V2-8):** Welche Papiere brauchen Eltern dort zuerst, und dürfen Kinder den Lehrplan der Gruppe sehen?
8. **Meldung ohne Namen (V1-7):** Soll man ein Anliegen auch ohne Namen melden können?

---

## Nebenbefunde (gehören keinem Block)
- `/mein-bereich/benachrichtigungen` antwortet für Eltern auf :3000 mit 404 (aus der Innenbereich-Jury, nicht nachgeprüft).
- Fortschritt erfassen: Ein Tipp zu viel setzt „abgeschlossen“ zurück auf „offen“; bei 390 sind nur vier von acht Stufen zu sehen (aus der Jury).
- Moderation: Die offene Meldung steht ganz unten (aus der Jury).
- „Mein Bereich“ und „Kinder“ zeigen denselben Termin zweimal (aus der Jury).

## Was ich geprüft habe
- Im Browser: Weg vom Teppichfeld zum Termin auf :3300 bei 390 (Film). Bilder von Modellwerkstatt, Hadsch & Umra, Anwesenheit, Neuigkeiten, Organisationen, Lernen auf :3000. Statuscodes für `/hatim`, `/mein-bereich/hatim`, `/mein-bereich`, `/nachrichten`.
- Am Code: alle Dateien, Funktionen, Texte und Tests, die oben als vorhanden genannt sind.
- Nicht geprüft: Anker-Positionierung am Koranband (B1), Ersatz von `cqi` in `modell.css` (C1), die beiden genannten Fachquellen, Aufträge bei 820 und 1920.
