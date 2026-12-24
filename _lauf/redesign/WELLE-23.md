# Welle 23: Die Lern-App zeigt erst, fragt dann und behält, was man webt

Drei Juroren haben am fertigen Bau von Welle 22 echte Lektionen gespielt (ein Kind am Telefon, eine Erwachsene am Rechner mit türkischer Oberfläche, ein Vater auf Arabisch und eine
Jugendliche nachts). Die Leitung hat die Befunde am Bau und im Code nachgeprüft. Pfade ab `web/`.

## Urteil

Die Hülle der Lern-App hat Preisniveau: Teppich, Buchstabenschrank, Setzkasten, Prüfen-Moment und Zwischenhalt. Sie verliert dort, wo gelernt wird. Am fertigen Bau und im Code nachgeprüft:

BESTÄTIGT
- Die Bühne rutscht. 390×664: Dokument 768 px hoch, ab Aufgabe 8 steht scrollY bei 104 und bleibt dort. 1440×900: nach „Paare“ bleiben 144 px stehen. Ursache ist focus() ohne preventScroll, dazu min-h-svh unter einem 56-px-Kopf.
- Das Zeichenfeld beim Nachspuren endet unter dem Bildrand (Dokument 896 bei 664), und Wischen auf dem Feld rollt nicht.
- Die Zifferntasten wählen ohne Fokus in 8 von 8 Wahlaufgaben nichts.
- Eine Lektion hat beim Wiederholen dieselbe Reihenfolge der Antworten.
- Verbtabelle: „nähten“ statt „nähtet“ gilt als „fast richtig – das zählt“.
- Fortschritt zeigt „A1: 0 von 97“, obwohl eine B1-Lektion geschafft ist (Werkschau.tsx Z. 46 übergibt `weiter` nicht).
- Die Begründung im Wissenskurs liegt am Telefon unter dem Blatt.
- Nachts sieht das gesperrte „Prüfen“ aus wie das offene.
- „günaydın“ wird bei großer Schrift abgeschnitten, „Dschīm“ bricht um, das Yā läuft durch den Rahmen.
- Im arabischen Wortschatz steht das Wort links und die Übersetzung rechts.
- Die Buchstaben werden gefragt, bevor sie gezeigt wurden.
- Am Ende der Lektion verschwindet das selbst gewebte Band hinter einem fast leeren Kursteppich.

IRRTÜMER UND KORREKTUREN
- Der Koran-Kurs verlinkt „Wiederholen“ schon heute nicht. Sein Hinweis steht oben, sagt aber nicht, dass es noch keine Übungen gibt.
- „Richtige Buchstaben aus den Ereignissen ablesen“ geht nicht, weil `schrift_ar` keine Karten hat. Ersatz: Buchstaben aus geschafften Lektionen ableiten.
- Artikel fehlen nicht im Inhalt (2273 sind da). Der Ladeweg gibt sie nur nicht weiter.

DIE GROSSE GESTE (Block D): Was man in der Lektion webt, bleibt sichtbar. Das eigene Band wächst am Ende zum Webstuhl, der Kamm schlägt an, dann legt es sich als Streifen in den Teppich der Einheit.

ABSPRACHE FÜR ALLE VIER BLÖCKE
Zuerst die Nähte anlegen, jede als leere, typrichtige Datei:
1. B: `aufgaben/Buchstabenschau.tsx` (default, Props `{ id, titelRef, ziele, texte, sprache, ziffern, onWeiter }`) und `lib/lernapp/aufgaben/schau.ts` (`schauVor(aufgaben, index): ziele[]`). A bindet beides ein.
2. D: `Fertigband.tsx` (Props `{ anzahl }`). A setzt es als erstes Kind in den `fertig`-Zweig.
3. D: Feld `artikel?: 'der' | 'die' | 'das'` am Paket-Eintrag. C zeigt es an.
4. A hängt das Mischsalz als `~<zahl>` an `schluessel`. B entscheidet die Fragerichtung aus dem Teil vor `~`.

Geteilte Dateien nach Abschnitt, nur gezielte Ersetzungen, nie die ganze Datei neu schreiben:
- `src/app/gestaltung/lernapp.css`: A hat Z. 1205–1487 (Gewebtes in den Übungen, Blatt, Lade, „Eine Lektion läuft“, Zwischenhalt). D hat Z. 1488–1927 („Lektion geschafft“ bis „Licht der Ampel“). C hat den Rest, Neues in `lernseiten.css`.
- `messages/lernapp/{de,tr,ar}.json`: A hat `spieler`, `einstufung`. B hat `aufgaben`, `aufgaben2`, `sprechen`, `melden`. C hat `start`, `heute`, `kurse`, `lernpfad`, `koranpfad`, `wiederholen`, `fortschritt`, `wortschatz`, `serie`, `einstellungen`, `ansichten`. D hat `ueben`, `abschluss`.
- `components/lernapp/typen.ts`: A hat `spieler` und die Props, B die Textblöcke der Aufgaben, D `abschluss`.
- `tests/unit/bewegung-regeln.test.ts`: nur D trägt neue Keyframes ein. A, B und C kommen mit Übergängen und vorhandenen Keyframes aus.

Jeder Block zieht die Tests seiner Dateien nach. Die Übungsseite bleibt unter 210 kB JavaScript (Buchstabenschau und Fertigband als eigene Chunks).

## Block A: Die Bühne steht still: Rollen, Blatt, Tasten, Einstufung

Dateien:
- `web/src/components/lernapp/Spieler.tsx`
- `web/src/components/lernapp/Rueckmeldung.tsx`
- `web/src/components/lernapp/Einstufung.tsx`
- `web/src/components/lernapp/Stufentor.tsx`
- `web/src/components/lernapp/inseln/EinstufungInsel.tsx`
- web/src/components/lernapp/aufgaben/tasten.ts (neu)
- web/src/components/lernapp/typen.ts (nur Block `spieler`, Props, Optionen)
- `web/src/lib/lernapp/engine/einstufung.ts`
- `web/src/lib/lernapp/engine/sitzung.ts`
- `web/src/app/lern-app/[ui]/[kurs]/einstufung/page.tsx`
- `web/src/app/gestaltung/nacht.css`
- web/src/app/gestaltung/lernapp.css (nur Z. 1205–1487)
- web/messages/lernapp/{de,tr,ar}.json (nur `spieler`, `einstufung`)
- web/docs/adr/0043-*.md (nur Nr. 6)
- `web/tests/unit/lernapp/{sitzung,einstufung,spieler,fokus-regeln}.test.*`
- `web/tests/e2e/lernapp/{lektion,tastatur,wiederholen-einstufung}.spec.ts`

### A1 · Jede Aufgabe beginnt oben, nichts rutscht

- **Was:** `Spieler.tsx` (Fokus-Effekt) und `Einstufung.tsx`: bei jeder neuen Aufgabe zuerst `window.scrollTo(0, 0)`, dann `titel.current?.focus({ preventScroll: true })`; heute rollt nur der Zwischenhalt nach oben. `lernapp.css`, Abschnitt „Eine Lektion läuft“: Unter `data-lektion` am Telefon zählen Kopf (3.5rem), Bühne und Innenabstand von `main` zusammen genau 100svh. Also `.uebung-buehne` auf `calc(100svh - 3.5rem)` statt `min-h-svh` und kein unterer Abstand an `main`; am Rechner dieselbe Rechnung mit der dortigen Kopfhöhe. Kein `overflow: hidden`: Bei großer Schrift darf die Seite wachsen. In Spieler.tsx außerdem die zwei Nähte setzen: Buchstabenschau per `lazy` vor der Aufgabe, wenn `schauVor` etwas liefert (nicht bei Wiederholungen, je Stelle einmal, zählt nicht im Band, kein Ereignis), und `<Fertigband anzahl={s.aufgaben.length} />` als erstes Kind im `fertig`-Zweig.
- **Warum:** Gemessen: 390×664 hat 104 px Überstand, ab Aufgabe 8 ist das Band weggerollt. Bei 1440×900 bleiben nach „Paare“ 144 px stehen. Das wirkt wie ein Wackeln der ganzen App.
- **Abnahme:** Bei 390×844, 390×664 und 1440×900 eine Lektion durchspielen: scrollY ist zu Beginn jeder Aufgabe 0, das gewebte Band ist sichtbar, bei Wahlaufgaben ist das Dokument genau so hoch wie der Schirm. Bei 200 % Schrift bleibt alles erreichbar. Der Screenreader-Fokus liegt weiter auf der Überschrift.

### A2 · Das Blatt gibt den Grund frei, und nachts ist „gesperrt“ sichtbar

- **Was:** `Rueckmeldung.tsx`, `zeigePlatten`: Steht eine `.erklaerung` da (Wissenskurs), hat sie Vorrang vor den Platten. Ihre ersten zwei bis drei Zeilen rollen über die Blattkante, und das Blatt bekommt einen Textknopf „Begründung lesen“, der ganz dorthin rollt (Text in `spieler`, de/tr/ar). Weicht eine geschriebene oder gelegte Antwort ab, wird in der Lösung das abweichende Wort unterstrichen, nicht nur gefärbt. `nacht.css` Z. 211: Die Regel für `.bg-gruen-950` gilt nur mit `:not(:disabled)`; das gesperrte „Prüfen“ bleibt still, „Weiter“ auf dem grünen Blatt ist nachts hell. `spieler.fertigText` spricht von „Fragen“ statt „Aufgaben“ (tr „soru“, ar „سؤال“), weil Tipps dort nicht mitzählen, in „Aufgabe 21 von 21“ aber schon.
- **Warum:** Die Begründung ist der Kern des Wissenskurses und liegt am Telefon vollständig unter dem Blatt. Nachts überschreibt die Knopfregel den gesperrten Zustand.
- **Abnahme:** 390×844, Wissenskurs, Fallfrage beantworten: Der Anfang der Begründung steht über dem Blatt, ein Tipp auf „Begründung lesen“ zeigt sie ganz. Nacht: Vor der Wahl ist „Prüfen“ matt, danach klar heller. Kontrast von „Weiter“ auf dem Blatt mindestens 4,5:1. Satzbau falsch gelegt: Das abweichende Wort ist unterstrichen.

### A3 · Ziffern gelten sofort, Wiederholungen sind neu gemischt

- **Was:** Neu `aufgaben/tasten.ts`: ein Horcher auf der Ebene der Aufgabe, benutzt von `Spieler.tsx` und `Einstufung.tsx`. Ziffern 1–6 klicken die passende Platte, solange genau eine Auswahlgruppe da ist, kein Textfeld den Fokus hat und keine Zusatztaste gedrückt ist. Bei genau einem Textfeld springt der erste Buchstabe hinein. Der vorhandene `onKeyDown` auf `.antwortreihe` bleibt; doppelte Auslösung über `defaultPrevented` ausschließen. Ab dem zweiten Versuch und bei schon geschafften Lektionen bekommt die ANGEZEIGTE Aufgabe einen `schluessel` mit Salz (`~<zahl>`, je Lerntag gleich). Bewertung, Ereignisse, Melden und gemerkter Stand behalten den echten. Nicht bei `sprechen`, `schreiben` und `grammatik_tipp`. In der Zusatzrunde steht „Noch einmal zum Üben: 2 von 7“ statt nur „Noch einmal zum Üben“.
- **Warum:** Die Platten tragen Ziffern, aber in 8 von 8 Aufgaben tat die Taste nichts, weil der Fokus auf der Überschrift liegt. Gleiche Reihenfolge beim Wiederholen prüft das Gedächtnis für Plätze, nicht für Wörter. In der Zusatzrunde fehlt das Ende.
- **Abnahme:** 1440×900, neue Wahlaufgabe, nichts anklicken, „2“ drücken: Platte 2 ist gewählt, Enter prüft. Eine geschaffte Lektion am nächsten Lerntag: andere Reihenfolge. Nach dem Neuladen am selben Tag: gleiche Reihenfolge wie zuvor. Die Zusatzrunde zählt sichtbar herunter.

### A4 · Die Einstufung urteilt nicht nach zwei Fragen

- **Was:** `engine/einstufung.ts`: mindestens drei Aufgaben je Stufe statt zwei (`EINSTUFUNG_MINDESTENS`), davon wenn möglich eine ohne Auswahl (Wortbank, Lücke, Schreiben). Dazu ein Knopf „Weiß ich nicht“, der als falsch zählt und ohne rotes Blatt weitergeht. Text der Startseite: „höchstens {n} Fragen, oft weniger“ statt „Rund {n}“. `inseln/EinstufungInsel.tsx`: Das Ergebnis nennt je geprüfter Stufe „{richtig} von {gesamt}“ und bietet gleichwertig „Lieber leichter beginnen“ (eine Stufe darunter). ADR 0043 Nr. 6 fortschreiben, `einstufung.test.ts` anpassen.
- **Warum:** Zwei geratene Treffer reichen heute für den Aufstieg. Wer falsch eingestuft wird, verliert die Lust an der ersten Lektion.
- **Abnahme:** Test mit drei richtigen A1-Antworten und dreimal „Weiß ich nicht“ in A2: Der Vorschlag lautet nicht B1. Beide Stufen stehen mit ihren Zahlen da, der zweite Weg führt in die leichtere Stufe. Keine Zeitgrenze, kein Tadel.

## Block B: Buchstaben, Tafeln, Antworten: groß, ganz, erst gezeigt

Dateien:
- web/src/components/lernapp/aufgaben/*.tsx, optionsstil.ts, lader.ts, schreibmarke.ts (alles außer tasten.ts)
- web/src/components/lernapp/aufgaben/Buchstabenschau.tsx (neu)
- `web/src/components/lernapp/uebungskopf.ts`
- `web/src/components/lernapp/Beispieltafel.tsx`
- `web/src/components/lernapp/MeldenDialog.tsx`
- web/src/components/lernapp/typen.ts (nur Textblöcke der Aufgaben)
- web/src/lib/lernapp/aufgaben/schau.ts (neu)
- `web/src/lib/lernapp/aufgaben/auswertung/{formen,schrift_ar}.ts`
- `web/src/app/gestaltung/aufgabe.css`
- web/messages/lernapp/{de,tr,ar}.json (nur `aufgaben`, `aufgaben2`, `sprechen`, `melden`)
- `web/tests/unit/lernapp/{aufgaben-komponenten,aufgaben-wissen-komponenten,aufgaben-l2,typen-b,melden}.test.*`
- `web/tests/e2e/lernapp/{typen-a,typen-b,typen-wissen,melden}.spec.ts`

### B1 · Nachspuren passt aufs Telefon, der Punkt gehört dazu

- **Was:** `aufgaben/Nachspuren.tsx`, `aufgabe.css` (`.spurpaar`, `.spurfeld`, Z. 686–750): Das Feld bekommt die Höhe, die nach Kopf, Band, Frage und Knopf übrig bleibt (bei Höhe unter 48rem aus `100svh` gerechnet, heute `52svh`), bleibt quadratisch und steht ganz im Bild. Die Vorbildtafel schrumpft dort auf eine schmale Zeile. Der Satz „Der Schreibweg ist ein Vorschlag …“ rückt unter das Feld, „Fast – spure den Zug noch einmal …“ tritt an die Stelle der Anweisung statt darunter. „Ich habe ihn auf Papier geschrieben“ bleibt ohne Rollen sichtbar. Hat der Buchstabe Punkte (`glyphe.punkte`), folgt nach den Zügen „Setz den Punkt“: blasse Stelle, Trefferfläche mindestens 48 px, ein Tipp setzt ihn golden. Per Tastatur ist die Stelle ein Knopf.
- **Warum:** Gemessen bei 390×664: Das Feld endet unterhalb des Bildrands, und auf dem Feld kann man nicht rollen, weil jeder Finger zeichnet. Die Punkte machen aus Bā, Tā und Thā verschiedene Buchstaben, erscheinen heute aber von allein.
- **Abnahme:** 390×664 und 390×844: Bei be, cim, ayin, he, lam und kef liegen alle Züge, das Feld und der Papier-Knopf ganz im Schirm bei scrollY 0. Mit dem Finger Bā spuren und den Punkt setzen, danach kommt das Richtig-Blatt. Mit Tastatur und mit reduzierter Bewegung ist beides möglich.

### B2 · Das Zeichen ist der Star, nichts wird abgeschnitten

- **Was:** `aufgabe.css` (`.buchstabenzeile`, Z. 491 und Z. 562–582), `SchriftAr.tsx`: Der Buchstabe füllt 55–60 % der Tafelhöhe, optisch mittig nach dem Maß der Glyphe (`lib/elifbe/glyphen.json`, `box`). Zeichen auf Antwortplatten bleiben innerhalb des Goldrahmens (Yā, Mīm, Ḥā reichen tief). Namen auf Platten stehen einzeilig, Größe nach Plattenbreite (`cqi`), nie mitten im Wort getrennt. `optionsstil.ts` `tafelschrift`: Größe nach Wortlänge UND Tafelbreite (Container-Einheit mit Obergrenze) statt nur nach Zeichenzahl. Paare und Stimmt/Stimmt nicht stehen untereinander, wenn die Spalte zu schmal wird. `MeldenDialog.tsx` ohne seitlichen Überlauf.
- **Warum:** Auf der größten Fläche des Schirms steht ein winziges Zeichen. „günaydın“ verliert bei 150 % Schrift beide Enden, „Dschīm“ bricht in „Dschī-m“.
- **Abnahme:** 360, 390 und 768 px breit, Schrift 100/125/150/200 %: kein abgeschnittenes Wort, kein waagerechtes Rollen, „Dschīm“ in einer Zeile, das Yā berührt den Rahmen nicht. Das Lernzeichen ist aus einem Meter Abstand lesbar.

### B3 · Erst zeigen, dann fragen: die Buchstabenschau

- **Was:** `lib/lernapp/aufgaben/schau.ts`: `schauVor` liefert vor der ersten `erkennen`-Aufgabe einer Gruppe die Buchstaben, die in dieser Lektion neu erkannt werden sollen (bis zum nächsten Grammatik-Tipp), höchstens fünf je Blatt, sechs als 3 und 3, unter zwei keine Schau. `aufgaben/Buchstabenschau.tsx`: diese Buchstaben als große Platten in der Art des Setzkastens, Zeichen und darunter der Name aus `aufgaben2.schriftAr.namen`. Ein Tipp zeigt den Schreibweg (`website/elifbe/Schreibweg.tsx`, B-17) auf der Tafel, unten „Weiter“. Nach falscher Wahl steht im Richtig/Falsch der Platten neben dem Namen auch das Zeichen. Etwa jede zweite `erkennen`-Aufgabe fragt andersherum: Name auf der Tafel, Zeichen auf den Platten. Die Richtung kommt fest aus dem `schluessel` vor `~`, nur aus `ziel` und `ablenker`, samt Anweisung in `uebungskopf.ts`.
- **Warum:** Kinder raten heute fünf Buchstabennamen, die sie nie gesehen haben, und die erste Rückmeldung ist „Noch nicht ganz“. Alle Bausteine liegen im Haus. Neue Lerninhalte entstehen nicht, nur Zeichen, Namen und der vorhandene Schreibweg.
- **Abnahme:** Arabisch-Vorkurs Lektion 1, 390×844: Nach dem ersten Tipp stehen Bā, Tā, Thā, Nūn und Yā groß da, ein Tipp auf Bā schreibt ihn vor, „Weiter“ führt zur ersten Frage. Das Band zählt die Schau nicht. In der Lektion kommen beide Fragerichtungen vor. In Lektion 8 gibt es für die einzelne Hamza keine Schau. Bei reduzierter Bewegung steht der Schreibweg fertig mit Zugpfeilen da.

### B4 · Falsche Endungen zählen nicht, das Blatt nennt nur, was abweicht

- **Was:** `lib/lernapp/aufgaben/auswertung/formen.ts`: In `pruefeZellen` selbst die Lösungen aller Zellen der Tabelle als Lexikon in den Abgleich geben. Dann ist „nähten“ in der Zeile „ihr“ kein Tippfehler von „nähtet“, sondern eine andere Form. Nicht erst in `bewerteFormen`, weil `Formen.tsx` `pruefeZellen` ohne Kontext aufruft und sich Zelle und Blatt sonst widersprechen. Die Lösung im Blatt nennt nur die abweichenden Zellen mit ihrer Person („ihr: nähtet“). `Formen.tsx` ab 64rem: Tafel links, Tabelle rechts. `aufgabe.css`: Paare am Rechner niedriger, damit sechs Paare ohne Rollen passen.
- **Warum:** Bestätigt: Die App lobt eine falsche Verbform mit „das zählt“. Das ist der schwerste Fachfehler dieser Runde. Dazu zeigt das Blatt alle sechs Formen in einer Zeile, und niemand sieht, welche falsch war.
- **Abnahme:** Türkisch, Deutsch B1 e01 l01, „ihr nähten“: Blatt „Noch nicht ganz“, die Zelle ist markiert, die Lösung nennt nur „ihr: nähtet“. Ein echter Tippfehler ohne Zwilling in der Tabelle („nähtest“ als „nähtset“) bleibt „fast richtig“. Unit-Fall für beides. 1440×900: Paare und Tabelle ganz im Bild.

### B5 · Zuordnen ohne Wand, Wörter an der richtigen Kante

- **Was:** `aufgaben/Zuordnen.tsx`: Ab vier Kategorien am Telefon ein Eintrag nach dem anderen (Eintrag groß, Kategorien als Platten, „2 von 5“, zurück möglich). Vor „Prüfen“ eine kurze Übersicht, jede Zeile antippbar zum Ändern. Am Rechner bleibt die Ansicht wie heute. `Beispieltafel.tsx`: In der arabischen Oberfläche steht die Bedeutung an derselben Kante wie das Beispiel. `tr.json`: Kennzeichnung der richtigen Antwort „doğru cevap“ statt „doğru“, Aufnahmeknopf „Kayda başla“ statt „Kaydet“ (das heißt „Speichern“).
- **Warum:** Fünf Einträge mal fünf Kategorien sind am Telefon 25 Knöpfe und mehrere Schirmhöhen. Neben „Stimmt nicht“ liest sich „doğru“ als Antwort statt als Kennzeichnung.
- **Abnahme:** 390×844, Zuordnen mit fünf Kategorien: ein Eintrag je Schirm ohne Rollen, Übersicht, Ändern, Prüfen. Danach steht je Eintrag in Worten, wohin er gehört. Screenreader: je Eintrag eine Radiogruppe mit Legende. Arabische Tipps: Beispiel und Bedeutung bündig.

## Block C: Die Seiten halten Wort: Fortschritt, Koran, Sammlung, Wiederholen, Wortschatz

Dateien:
- `web/src/components/lernapp/teppich/{Werkschau,KursTeppich}.tsx`
- `web/src/components/lernapp/inseln/{FortschrittInsel,HeuteInsel,KoranPfadInsel,LernpfadInsel,WiederholenInsel,WortschatzInsel,EinstellungenFormular}.tsx`
- `web/src/components/lernapp/{Serie,Buchstabenschrank,Setzkasten,KursKarte,Sprachkurse,Leerfeld,AbgeschlosseneStufen}.tsx`
- `web/src/lib/lernapp/oberflaeche/{fortschritt,wortschatz,wiederholung,kursverzeichnis,stand}.ts`
- `web/src/app/lern-app/[ui]/page.tsx`
- `web/src/app/lern-app/[ui]/{fortschritt,wortschatz,einstellungen}/page.tsx`
- `web/src/app/lern-app/[ui]/[kurs]/page.tsx`
- `web/src/app/lern-app/[ui]/[kurs]/wiederholen/page.tsx`
- web/src/app/gestaltung/lernseiten.css (neu)
- web/src/app/gestaltung/lernapp.css (alles außer Z. 1205–1927)
- web/messages/lernapp/{de,tr,ar}.json (nur `start`, `heute`, `kurse`, `lernpfad`, `koranpfad`, `wiederholen`, `fortschritt`, `wortschatz`, `serie`, `einstellungen`, `ansichten`)
- `web/tests/unit/lernapp/{oberflaeche,wortschatz,serie,koran-pfad,ansichten-l4,lernpfad-stufen}.test.*`
- `web/tests/e2e/lernapp/{lernpfad,koran,wortschatz,spielelemente}.spec.ts`

### C1 · Fortschritt zeigt, was wirklich geschafft ist

- **Was:** `teppich/Werkschau.tsx` Z. 46: `abschnitte` bekommt wie in `LernpfadInsel.tsx` die gemerkte Stelle (`liesWeiter`) als viertes Argument, und jede Stufe mit mindestens einer geschafften Lektion erscheint, die zuletzt geübte zuerst. `FortschrittInsel.tsx` und `oberflaeche/fortschritt.ts`: Eine Kachel erscheint erst ab 1. Wer nur Buchstaben gelernt hat, sieht „n Buchstaben kennengelernt“ statt einer roten 0. `HeuteInsel.tsx`: „2 Lektionen heute – Tagesziel erreicht“ statt „2 von 1“. Einzahl und Mehrzahl der Lerntage, arabische Ziffern in den Einstellungen, Lampennamen in `Serie.tsx` auf Arabisch ohne Überlappen. Der goldene Startbalken nennt Kurs und Titel der Lektion.
- **Warum:** Nach einer fertigen B1-Lektion stand „Almanca A1 – 0 / 97“ da. Wer das sieht, glaubt, die Arbeit sei verloren.
- **Abnahme:** Eine Lektion in Deutsch B1 (Oberfläche tr) schaffen und Fortschritt öffnen: B1 mit „1 von …“ steht oben, A1 nur, wenn dort etwas geschafft ist. Nur der Arabisch-Vorkurs geübt: keine 0-Kachel. Arabisch bei 390 und 768 px: Alle sieben Tagesnamen lesbar, keiner überdeckt einen anderen.

### C2 · Der Koran-Kurs sagt ehrlich, was er schon kann

- **Was:** `[kurs]/page.tsx`, `KoranPfadInsel.tsx`, `KursKarte.tsx`, `Startbalken` in `teppich/KursTeppich.tsx`: In de und tr steht oben ein goldener Startbalken „Zuerst die Buchstaben“ zur nächsten offenen Lektion des Arabisch-Vorkurses, daneben leise das Elifbe der Website. Auf Arabisch fehlt er. Der vorhandene Satz „Die Übungen erscheinen, sobald …“ rückt vom Ende nach oben und kurz auf die Kurskarte. Einheiten ohne geprüfte Bedeutung liegen je Stufe in einer zugeklappten Reihe. „Bedeutung folgt“ steht einmal über der Liste statt unter jedem Wort. Auf der Startseite der Lern-App führt ein Weg zum Elifbe. Kein Muster hinter Korantext, keine eigene Bedeutung.
- **Warum:** 26-mal „Bedeutung folgt“ und Dutzende Tore, hinter denen noch nichts zu üben ist, wirken wie ein leeres Haus. Der Vorkurs, der wirklich trägt, ist von hier aus nicht zu finden.
- **Abnahme:** 390×844, Koran-Arabisch: Im ersten Schirm stehen der ehrliche Satz und ein Weg, der sofort in eine spielbare Lektion führt. „Bedeutung folgt“ erscheint je Liste genau einmal. Die Seite ist deutlich kürzer als heute. Quellenangaben unverändert.

### C3 · Der Buchstabenschrank wird zur eigenen Sammlung

- **Was:** `Buchstabenschrank.tsx`, `Setzkasten.tsx`, `oberflaeche/wortschatz.ts`: Aus geschafften Lektionen (Speicher `lektionen`) und den `schrift_ar`-Zielen im Paket der Einheit ableiten, welche Buchstaben vorkamen. Ihre Schubladen stehen einen Spalt offen und tragen einen goldenen Knopf. Ein Tipp öffnet Zeichen, Namen und Schreibweg; die übrigen bleiben geschlossen, ohne Schloss und ohne Zählvorwurf. Der Wortschatz sagt für den Vorkurs „9 Buchstaben kennengelernt“ mit Weg zum Schrank statt „Noch keine Wörter“. Text immer „kennengelernt“, nie „gekonnt“.
- **Warum:** Der Schrank ist gelobt, zeigt aber allen dasselbe. Als eigene Sammlung wird er zum Grund, wiederzukommen. Pro Buchstabe speichert die App nichts, deshalb die ehrliche Ableitung aus Lektionen statt eines erfundenen Könnens.
- **Abnahme:** Nach Vorkurs-Lektion 1 sind genau deren Buchstaben offen (Alif, Bā, Tā, Thā …), nach Lektion 2 kommen die nächsten dazu. Ohne Lernstand sieht der Schrank aus wie heute. Tastatur: Jede offene Schublade ist ein Knopf mit dem Namen des Buchstabens.

### C4 · Wiederholen hat auch ohne Karten etwas zu bieten

- **Was:** `WiederholenInsel.tsx`, `oberflaeche/wiederholung.ts`: Hat der Kurs keine Karten (Wissenskurs, Schrift-Vorkurs) oder ist nichts fällig, stehen die geschafften Lektionen als „Noch einmal“ da, geordnet nach `besteQuote` aufsteigend, dann nach `zuletzt`. Höchstens fünf, die erste als Startbalken, Link auf `/ueben?l=…`. Keine Prozentzahl, kein „schwach“, nur Titel und „Noch einmal üben“. Ohne geschaffte Lektion bleibt der gelobte Leerstand.
- **Warum:** Im Wissenskurs und im Vorkurs sagt die Seite immer „nichts zu wiederholen“, obwohl gerade dort Wiederholen nötig ist. `LektionsStand` hat alles, was es dafür braucht.
- **Abnahme:** Zwei Vorkurs-Lektionen schaffen, eine mit Fehlern: Wiederholen zeigt beide, die mit Fehlern zuerst, und ein Tipp startet sie. In einem Kurs mit fälligen Karten bleibt alles wie heute.

### C5 · Wortschatz: Fälliges zuerst, arabisch bündig, mit Artikel

- **Was:** `WortschatzInsel.tsx`: `dir` und `lang` vom Block der `Zeile` an ein inneres `<bdi>` geben, damit das Wort in der arabischen Oberfläche rechts über seiner Übersetzung steht. „Heute dran“ als eigene Gruppe oben, das Abzeichen unter der Übersetzung statt neben dem Wort. Artikel (`artikel` am Eintrag, Naht 3) leise vor dem deutschen Nomen: „die Vergangenheit“. Fehlt das Feld, bleibt es beim Wort. Kein Farbcode je Geschlecht. Neues CSS nach `lernseiten.css`.
- **Warum:** In der arabischen Oberfläche klebt das Wort links und die Bedeutung rechts, man liest quer über die Seite. Deutsche Nomen ohne Artikel zu sammeln, bringt Lernenden das Falsche bei.
- **Abnahme:** Arabische Oberfläche, Türkischkurs, 390 und 1024 px: Wort und Übersetzung bündig an der rechten Kante. Türkische Oberfläche, Deutschkurs: „der Alltag“, „die Generation“, Verben ohne Artikel. Fällige Wörter stehen vor allen anderen. Suchen findet mit und ohne Artikel.

## Block D: Dein Band kommt in den Teppich: die große Geste am Ende der Lektion

Dateien:
- web/src/components/lernapp/Fertigband.tsx (neu)
- web/src/app/gestaltung/fertigband.css (neu)
- `web/src/components/lernapp/{Zwischenhalt,Fortschrittsleiste,Abschluss,AbschlussInhalt,Abzeichen,EntwurfHinweis,NaechsteRunde}.tsx`
- `web/src/components/lernapp/teppich/{Knuepfmoment,Knuepfbild}.tsx`
- `web/src/components/lernapp/teppich/muster.ts`
- `web/src/components/lernapp/inseln/UebenInsel.tsx`
- web/src/components/lernapp/typen.ts (nur `abschluss`)
- `web/src/app/lern-app/[ui]/[kurs]/ueben/page.tsx`
- `web/src/lib/lernapp/paket/{bauen,typen}.ts`
- `web/src/lib/lernapp/inhalt/pruefer/paketbau.ts`
- `web/src/server/queries/lernapp/pakete.ts`
- web/src/app/gestaltung/lernapp.css (nur Z. 1488–1927)
- web/messages/lernapp/{de,tr,ar}.json (nur `ueben`, `abschluss`)
- `web/tests/unit/bewegung-regeln.test.ts`
- `web/tests/unit/lernapp/{paketbau-gleich,paket-hash,paket-l2,bewegung-bausteine,spielelemente,wissen-vorschau}.test.*`
- `web/tests/e2e/lernapp/{wissen-vorschau,regression}.spec.ts`

### D1 · Vom Band zum Webstuhl zum Teppich

- **Was:** Neu `Fertigband.tsx` mit `gestaltung/fertigband.css`, dazu `Knuepfmoment.tsx`, `Knuepfbild.tsx`, `muster.ts`. Ablauf nach der letzten Aufgabe: (1) Das gewebte Band vom oberen Rand wächst wie beim Zwischenhalt über die ganze Breite, je Aufgabe ein Stück in seiner Wolle (`WOLLE`). (2) Der Kamm schlägt einmal an. (3) Das Band wird schmal und legt sich als glatt gewebter Kelimstreifen an die Arbeitskante im Teppich DIESER Einheit; daneben knüpft sich ihr Motiv eine Lektion weiter. (4) Erst dann geht die Lampe des Tages an. Der Teppich zeigt die Einheit groß: je Lektion ein Stück Motiv und ein Streifen, frühere liegen schon, künftige als Vorlage. Der ganze Kurs mit rund 100 Lektionen bleibt der Kursseite. Nur `translate`, `scale` und `opacity`, zusammen unter 2 s. „Weiter“ ist von Anfang an bedienbar und bricht die Bewegung ab. Lädt der Kursstand noch, bleibt der Webstuhl stehen, nichts springt. Bei reduzierter Bewegung steht das fertige Bild. Rechts-nach-links gespiegelt. Neue Keyframes im Register eintragen.
- **Warum:** Die Lektion lang webt man ein eigenes Band, und am Ende verschwindet es. An seiner Stelle steht ein fast leerer Kursteppich, in dem der eigene Beitrag ein Strich ist. Licht, Fliesen, Tor und Teppich gehören zusammen, wenn das eigene Stück wirklich im Teppich landet. Die Geste kommt nach dem Lernen und stört deshalb nicht.
- **Abnahme:** 390×844 und 1440×900, Tag und Nacht, de und ar: Das Band ist ohne Schnitt von der letzten Aufgabe bis in den Teppich zu verfolgen. Nach der zweiten Lektion derselben Einheit liegen zwei Streifen mit je so vielen Stücken, wie die Lektion Aufgaben hat. „Weiter“ reagiert sofort. Keine Layoutverschiebung (CLS 0). Mit reduzierter Bewegung steht das Endbild da.

### D2 · „In dieser Lektion“: was man mitnimmt

- **Was:** `AbschlussInhalt.tsx`, `UebenInsel.tsx`: Unter dem Ergebnis eine Reihe kleiner goldgerahmter Schilder mit den Wörtern der Lektion (aus `karten` der Aufgaben und `paket.eintraege`, deutsche Nomen mit Artikel) und ihrer Übersetzung, im Vorkurs mit den Buchstaben und ihren Namen, im Wissenskurs keine Reihe. Was im ersten Versuch falsch war (letzter `SitzungsStand` aus `onStand`), steht zuerst, ohne Kennzeichen und ohne Tadel. Höchstens acht, der Rest über „Alle im Wortschatz“.
- **Warum:** Der Abschluss nennt heute Punkte, aber nicht, was gelernt wurde. Ein Blick auf die eigenen Wörter ist die beste letzte Wiederholung.
- **Abnahme:** Lektion mit einem Fehler bei einem Wort beenden: Dieses Wort steht vorn. Der Vorkurs zeigt Zeichen und Namen. Bei 390×844 bleiben Ergebnis und „Weiter“ ohne Rollen sichtbar, die Schilder folgen darunter.

### D3 · Am Ende bleibt es ruhig

- **Was:** `lernapp.css` Z. 1488–1927: Am Telefon bleibt der Kopf der Website auch bei `.fertig` weg. Dazu im eigenen Abschnitt `html[data-lektion] body > [data-website-rahmen]:not(main ~ *)` unter 48rem ausblenden; die Regeln mit `:not(:has(.fertig))` in A und B bleiben unberührt. Rückweg und „Zum Lernpfad“ genügen. XP als kleine zweite Zeile unter dem Ergebnis. Tagesziel und Abzeichen groß nur, wenn sie gerade neu erreicht wurden, sonst eine Zeile.
- **Warum:** Im Augenblick des Schaffens schiebt sich heute der ganze Kopf der Website herein, und drei Zahlenblöcke wetteifern mit dem Teppich.
- **Abnahme:** 390×664 und 390×844: Zwischen letzter Aufgabe und Abschluss springt oben nichts. Teppich, Ergebnis und „Weiter“ stehen im ersten Schirm. Die zweite Lektion am selben Tag zeigt das Tagesziel nur als Zeile.

### D4 · Der Entwurf-Hinweis bleibt wahr und wird leiser

- **Was:** `EntwurfHinweis.tsx`, `UebenInsel.tsx`, `ueben/page.tsx`: In der ersten Aufgabe und am Ende der Lektion steht der volle Kasten. Dazwischen bleibt eine Zeile „Entwurf zur Prüfung“ als `details`, aufgeklappt mit dem vollen, unveränderten Wortlaut. Der Zustand kommt aus `onStand` bzw. `z.stand`, auch nach dem Neuladen. Nachts Nachtgrün mit goldener Kante statt heller Fläche. `data-wissen-entwurf` und die Texte bleiben. Auf der Kurs- und der Wiederholen-Seite ändert sich nichts.
- **Warum:** Der Kasten nimmt am Telefon bei jeder Aufgabe ein Viertel des Schirms. Der Hinweis muss immer erreichbar sein, aber nicht zwanzigmal gleich groß.
- **Abnahme:** 390×844, Wissenskurs: Aufgabe 1 mit vollem Kasten, Aufgabe 2 mit einer Zeile, aufklappbar per Tipp und Tastatur, am Ende wieder voll. `wissen-vorschau.spec.ts` findet den Hinweis bei jeder Aufgabe. Nachts blendet nichts.

### D5 · Artikel kommen mit ins Paket

- **Was:** `server/queries/lernapp/pakete.ts` (ab Z. 226): `merkmale` des Lemmas in den `BauEintrag` geben; die Zeile ist schon vollständig geladen. `paket/bauen.ts` (`zielInhalt`): `artikel` nur bei der, die oder das an den Eintrag schreiben. `paket/typen.ts`: optionales Feld in `EintragHerkunftSchema`. `inhalt/pruefer/paketbau.ts` gleich halten. Prüfen, dass Pakete ohne Artikel (tr, ar) byte-gleich bleiben. Zuerst bauen, C5 und D2 hängen daran.
- **Warum:** 2273 Artikel sind gepflegt und enden auf halbem Weg. Ohne dieses Feld kann keine Seite der Lern-App „die Vergangenheit“ zeigen.
- **Abnahme:** Ein deutsches Paket enthält `artikel` bei Nomen und keines bei Verben. `paketbau-gleich`, `paket-hash` und `paket-l2` sind grün. Ein Gerät mit altem Paket lädt das neue und behält den Lernstand. Der Paket-Hash deutscher Einheiten ändert sich, das ist gewollt und gehört in den Bericht.

## Bewusst gelassen

- Bedeutung des gewählten Ablenkers im Blatt und Grammatik-Tipp zum Aufklappen während der Aufgabe: hilfreich, braucht aber neue Daten in jedem Paket. Eigene Runde, nicht neben D5.
- Eigene Speicherung je Buchstabe („sitzt schon“): ändert Ereignisse, Abgleich und Sicherung. C3 leitet ehrlich „kennengelernt“ aus geschafften Lektionen ab.
- Wiederholungskarten (FSRS) für den Wissenskurs und den Schrift-Vorkurs: Inhalts- und Planungsentscheidung. C4 bietet bis dahin geschaffte Lektionen noch einmal an.
- Bedeutungen im Koran-Kurs freigeben, ergänzen oder umschreiben: Das ist Sache der Gelehrten. Wir zeigen nur ehrlicher, was es schon gibt.
- Ton und neue Hörübungen im Vorkurs: Es fehlen geprüfte Aufnahmen, eine Computerstimme kommt für Koran und Buchstaben nicht in Frage.
- Unvollständige Musterantworten („Örnek cevap“) in B1 e01, e11 und e14: Fehler im Inhalt, nicht in der Oberfläche. Gehört auf die Liste der Redaktion.
- Artikel schon auf der Tafel vor dem Prüfen und Farben je Geschlecht: Das eine verrät Lösungen, das andere trüge Bedeutung nur über Farbe und bräche die ruhige Farbwelt.
- Zeichen und Namen als Paare-Aufgabe oder Nachspuren als Strafrunde nach Fehlern: ändert Zählung, Ereignisse und Lektionslänge. Die Buchstabenschau löst das Problem an der Wurzel.
- XP in „Punkte“ umbenennen: steht auf fünf Seiten in drei Sprachen und in vielen Tests, der Gewinn ist klein. Am Ende der Lektion wird die Zahl nur leiser.
- Tor-Auftakt oder neues Muster vor jeder Lektion: Lernende sollen sofort anfangen. Das Tor hat seinen Platz bei der Einstufung, die Geste gehört ans Ende.
- Klänge, Konfetti, Vibration, Ranglisten, Serien-Warnungen: Druck und Lärm statt Würde.
- Umbau von Elifbe-Auftakt, Prüfen-Moment, Lektionsweg, Setzkasten, Zwischenhalt, Weitermachen nach dem Neuladen und dem Blatt „Stimmt alles?“: gelobt und unberührt. Der Zwischenhalt bleibt sichtbar gleich, D greift nur auf seine Bauweise zurück.
- Zählung oben ohne Tipps („Aufgabe 14 von 18“): Band, Zwischenhalt und gemerkter Stand zählen Stücke, ein Umbau träfe alle drei. A2 löst den Widerspruch mit dem Wort „Fragen“ am Ende.
