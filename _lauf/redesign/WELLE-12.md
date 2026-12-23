# Welle 12 – Durchs Tor, das Faltblatt und die Lern-App

Vorher lesen: `LEITFADEN.md`, ADR 0055 (Bausteine) und 0056 (Nachtfassung). Aufbauen auf dem Bestand, Rapid Prototyping: bauen,
ansehen, nachschärfen. Kein tsc, kein Bau, keine ganze Testsuite, keine Commits (macht die Leitung). Jede Datei gehört genau
einem Block.

## A Das Tor (Leitung)
Taçkapı auf der Startbühne (`start/Portal.tsx`): Fliesenband, Muqarnas-Nische, Kündekâri-Flügel, die beim Rollen aufgehen; im
Licht der Gebetszeit. Am Telefon steht es unter den Wegen, ab 768 px neben dem Text. Die Tür führt in den Gebetsraum
(`/moschee-entdecken`).

## B Faltblatt aus der Druckwerkstatt
Neues Druckstück „Faltblatt“ in `verwaltung/druckwerkstatt`: A4 quer, zweimal gefaltet (Wickelfalz, sechs Seiten DIN lang), zwei
Druckseiten. Für den Tisch am Eingang, den Tag der offenen Tür, die Nachbarn.
1. **Titelseite** mit dem Tor (Zeichnung aus `start/Portal.tsx`, im Druck geschlossen oder offen), Name, Ort.
2. **Innen** ein durchgehendes Bild oder Muster über drei Seiten, darüber die Inhalte: Willkommen, was es hier gibt, wie man uns
   erreicht. Vorbelegt aus der Datenbank bzw. den bestehenden Abfragen (Öffnungszeiten, Anschrift, nächste Termine, Kurse),
   jedes Feld änderbar. Sprachen: Deutsch, Türkisch oder beide.
3. **Rückseite** mit QR-Code zur Website und Anschrift; die eingeklappte Seite lädt ein („Zum ersten Mal in einer Moschee?“ nur
   mit Texten, die auf `/moschee-entdecken` oder in den Seiteninhalten schon stehen).
4. Falzmarken außerhalb des Beschnitts, die eingeklappte Seite 2 mm schmaler (100 + 98,5 + 98,5 mm), Hinweis zum Falzen am
   Bildschirm. Vorschau als gefaltetes Blatt, das man mit einem Knopf auf- und zuklappt (3D nur mit CSS, reduziert ohne).

## C Lern-App: vom Kurs zur Werkstatt
`/lern-app/<ui>`: Startseite, Kursseite, Lektionsspieler, Abschluss, Einstufung, Wortschatz, Statistik. Jury-Runde: ansehen, die
fünf schwächsten Stellen finden, aufwerten. Mitlaufen müssen Arabisch von rechts nach links, Nachtfassung, Ruhe in der Lektion.
