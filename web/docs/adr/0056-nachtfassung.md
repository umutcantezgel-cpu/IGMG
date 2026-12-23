# ADR 0056 – Nachtfassung der ganzen Website

- Status: angenommen (23.12.2026)
- Bezug: ADR 0055 (Gestaltung „Licht und Fliesen“), Kern K-004/K-005 (nur Tokens), K-01 (öffentliche Seiten statisch)

## Anlass

Die Website zeigt seit ADR 0055 den Himmel der laufenden Gebetszeit. Unter diesem Himmel blieb die Seite auch nachts weiß. Der
Koran-Leser hatte bereits eine Fassung mit goldener Schrift auf Indigo. Jetzt gilt sie für alles: öffentliche Seiten, Mein
Bereich, Lern-App und Verwaltung.

## Entscheidung

1. **Dieselbe Seite, andere Farben.** Grund ist ein tiefes Nachtgrün (aus `--color-gruen-950` gerechnet, bis 23.12.2026 Indigo), die Tinte ist hell, Links sind golden. Glasuren,
   Fliesen, Maße und Bewegungen bleiben. Vorbild ist der „Blaue Koran“. Seit dem 23.12.2026 nimmt die Nachtfassung auch den
   Nachthimmel (Licht `yatsi`), egal wie spät es ist: Ein taghelles Kopfbild über der dunklen Seite blendete.
2. **Nur Tokens.** `gestaltung/nacht.css` setzt die Farbtokens am `<body>` neu. Farben, die mal Fläche und mal Schrift sind, haben
   dafür eigene Namen (`--background-color-weiss`, `--text-color-gruen-700` …); am Tag zeigen sie auf dieselben Werte wie bisher.
   In CSS-Dateien gilt: Fläche `var(--background-color-weiss)`, Schrift `var(--text-color-kobalt)`.
   Gezeichnetes (SVG) behält nachts seine dunkle Tinte (`fill-tinte`, `stroke-tinte`), weil sie dort auf Farbe liegt; so bleiben
   auch QR-Codes scanbar. Eine Linie direkt auf dem Grund nimmt `stroke-current text-tinte`.
3. **Helle Inseln.** Auf Gold, hellem Türkis und Lampenlicht gilt der Tag weiter, samt dunkler Schrift. Papier bleibt Papier: Brief,
   Umschlag, Kalenderblatt und Druckvorschau tragen `data-taglicht`. Dunkle Flächen ohne weiße Schrift tragen `data-dunkel`.
   Fortschreibung 23.12.2026: Große Papierflächen, die sonst das halbe Fenster hell machen (Brief auf `/kontakt`, Seekarte auf
   `/hadsch-umra`, Rolle auf `/vorstand`), tragen `data-taglicht="papier"` und werden nachts zu dunklem Papier (`nacht.css`, Regel 4).
   Gold und Minze über die ganze Breite sind keine Inseln, sondern Bühnen: Sie nehmen die Klassen `goldbuehne` und `minzbuehne` statt
   `bg-gold` und `bg-minze`. Am Tag ändert das nichts, nachts werden daraus dunkles Messing mit goldener Überschrift und tiefes Grün.
   Bildschirmfotos auf der Seite sind nachts gedimmt (`--marke-daempfung`).
4. **Der Besucher wählt.** Voreingestellt ist der Tag. Im Kopf (am Telefon im Menü) schaltet ein Knopf um, im Fuß stehen „Tag“,
   „Nacht“ und „Nacht ab Isha“: Dann wird die Seite mit dem Nachtgebet dunkel und mit der Morgendämmerung wieder hell. Die Wahl
   liegt nur im Gerät (`localStorage`, `igmg-nacht`), es gibt keinen Cookie.
5. **Kein zusätzlicher Browser-Code von React.** Ein Skript aus `LichtDerZeit` setzt `data-nacht` vor dem ersten Zeichnen und
   bedient alle Schalter (`button[data-nachtwahl]`). Die Beschriftung wechselt per CSS (`nur-tags`, `nur-nachts`).
6. **Übergang B-37.** Die Nacht rollt hinter der Fliesenkante von oben über die Seite, der Tag geht von unten auf. Mit
   `prefers-reduced-motion` wechselt die Farbe sofort.
7. **Gedruckt wird immer der Tag** (`@media screen`).

## Nicht gewählt

- Automatisch nach der Einstellung des Betriebssystems: Wer die Website zum ersten Mal sieht, soll ihre Tagfassung sehen. Der
  Vorstand kann das später anders wollen.
- `dark:`-Klassen an jeder Stelle: über 3000 Stellen, zwei Wahrheiten.

## Folgen

- Neue Flächen und Schriften nehmen die Klassen wie bisher (`bg-weiss`, `text-tinte`); damit sind sie nachts richtig. Dunkle Schrift
  auf einer eigenen hellen Fläche in CSS nimmt `var(--tag-tinte)`.
- Kontraste gemessen am gemalten Untergrund (Schriftfarbe gegen die Pixel dahinter), weil axe Text über Verläufen und Mustern
  nur als „nicht entscheidbar“ meldet.
