# Welle 11 – Der Bildschirm im Foyer, der Buchdeckel und der Film

Vorher lesen: `LEITFADEN.md`, ADR 0055 (Bausteine) und 0056 (Nachtfassung). Aufbauen auf dem Bestand, Rapid Prototyping: bauen,
ansehen, nachschärfen. Kein tsc, kein Bau, keine ganze Testsuite, keine Commits (macht die Leitung). Jede Datei gehört genau
einem Block.

## A Foyer-Programm: der Bildschirm wird zum Aushängeschild
`/gebetszeiten/anzeige` (`components/website/anzeige`, `lib/anzeige`, `server/queries/anzeige.ts`, `app/api/anzeige`,
`verwaltung/anzeige`). Heute: sechs Bogenfenster und Uhr, Folien als mittig gesetzter Text ohne eigene Gestaltung.
1. **Folien als Plakate:** jede Art (Text, Bild, Vers, Hadith; Veranstaltung, Spende, Hinweis, soweit die Folienarten sie kennen)
   bekommt eine eigene Bühne aus dem Bestand (Aushang-Werkstatt `aushang/Blatt`, Serlevha, Fliese aus der Kennung, Glasuren).
   Lesbar aus acht Metern: wenig Text, große Schrift, eine Zahl oder ein Wort vorn. Hinter Koran- und Hadithtext nie ein Muster.
   Querformat 1920 × 1080 und 3840 × 2160, Hochformat 1080 × 1920.
2. **Programm ohne Handarbeit:** aus den veröffentlichten Terminen entstehen von selbst Folien („Heute“, „Diese Woche“, der
   nächste Termin groß mit Tag und Uhrzeit), dazu der nächste besondere Tag mit Tagen bis dahin und einmal je Runde ein QR-Code
   zur Website. Nur Daten der Datenbank bzw. bestehender Abfragen. In den Einstellungen der Verwaltung abschaltbar, wenn das ohne
   Migration geht (Einstellung liegt als JSON vor: Feld mit Vorgabe „an“ ergänzen).
3. **Uhr und nächstes Gebet bleiben immer sichtbar**; Ruhe im Gebetsfenster und Freitagsmodus bleiben, wie sie sind (B-25).
4. **Wechsel:** eine ruhige Fliesenblende (nur `transform`/`opacity`/`clip-path`), bei `prefers-reduced-motion` ein harter Wechsel.
   Alle Bildschirme rechnen weiter denselben Plan (`plan.ts`, synchron an der Uhrzeit). Läuft tagelang: keine wachsenden Timer.
5. Vorschau in der Verwaltung zeigt genau dieselbe Folie.

## B Durch den Buchdeckel: `/hadith` und die Mitte der Startseite
1. **Doublüre** (Katalog 2, Nr. 31) auf `/hadith`: Einband mit Şemse und Klappe, beim Rollen öffnet er sich, man tritt durch die
   Innenseite in die Sammlung. Ohne Browser-Code (`animation-timeline`), ohne die Fähigkeit und bei `prefers-reduced-motion` steht
   der Deckel offen. Kein zweites Buch: die Bücherwand bleibt, wo sie ist. Text der Sammlung nie auf Muster.
2. **Startseite, Mitte:** „Freitagspredigt und Aktionen der IGMG“ ist die textlastigste Stelle. Dieselben Inhalte, weniger
   gleichförmig: Predigt als Blatt, Aktionen als große Zeilen mit Datum vorn. Nichts kürzen, was eine Angabe trägt.
3. **`/igmg`:** der Abschnitt „Mehr bei der IGMG“ (14 gleiche Verweise) bekommt eine Ordnung, die man auf einen Blick versteht.

## C Film und Bilder zum Weitergeben (Leitung)
Ein kurzer Film ohne Ton aus der Gestaltung selbst (Quer- und Hochformat), dazu Standbilder.
