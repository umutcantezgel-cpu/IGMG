# Welle 8 – Breite: Übungen, Tablet und Großbild, Sprachen

Vorher lesen: `LEITFADEN.md` (Regeln der Gestaltung, Grenzen, Werkzeuge) und ADR 0055. Aufbauen, nichts neu anfangen: Was gut
aussieht, bleibt. Rapid Prototyping: ansehen, umbauen, wieder ansehen – keine Testrunden, kein tsc, kein Bau, keine Commits
(macht die Leitung). Eine Datei gehört in dieser Welle genau einem Block; fremde Dateien nur melden.

## A Übungen der Lern-App
Alle Aufgabentypen des Spielers (`src/components/lernapp/aufgaben/*`, `sprechen/`, `schreiben/`, `tastatur/`), Einstufung,
Wiederholen, Abschluss, Fortschritt, Wortschatz, Tipps, Einstellungen, Gruppe – Telefon und Rechner. Maß ist die ruhige Ansicht
der Lektion (`html[data-lektion]`, `.spieler`, `.uebung-knopf` in `gestaltung/lernapp.css`): eine Aufgabe passt auf einen
Bildschirm, der Knopf liegt am Daumen, nichts springt. Jeder Typ bekommt ein eigenes Bild aus der Welt der Werkstatt
(Knüpfstuhl, Webkante, Fliese, Setzkasten, Papier), ohne dass die Aufgabe schwerer zu lesen ist. Grenzen: Spieler-Budget
(Stand 202–207 von 210 KB gzip, darum fast nur CSS), Texte aus `messages/lernapp/`, de/tr/ar mit `rtl`, axe sauber, keine
Bewertung verändern, keine Inhalte verändern. CSS: `gestaltung/lernapp.css`.

## B Tablet (820 × 1180, 1024 × 768) und Großbild (1920 × 1080, 2560 × 1440)
Alle öffentlichen Seiten, Mein Bereich und die wichtigsten Seiten der Verwaltung. Dazwischen hat noch niemand hingesehen: leere
Spalten, zu lange Zeilen, verlorene kleine Bilder, abgeschnittene Bühnen, Fassungen, die am Tablet nur das Telefon strecken.
Tablet soll sich wie ein Buch anfühlen (zwei Spalten, wo es trägt), Großbild wie eine Wand (Fläche nutzen, Bild größer, nicht
Text). CSS: `gestaltung/{start,haus,lesen,formular,astrolab,werkstatt,bereich}.css` und die Bauteile dazu.

## C Türkisch, Englisch, Arabisch
Alle öffentlichen Seiten, Formulare, Mein Bereich auf `/tr` und `/en`, die Lern-App auf tr und ar – Telefon und Rechner. Gesucht:
deutsche Reste in Bildern und Texten, Überläufe, schlechte Umbrüche und Trennungen, falsche Datums- und Zahlenformate,
Anführungszeichen, `lang`-Angaben, Großschreibung mit türkischem i (İ/ı), Schriften mit fehlenden Zeichen. Fehlende
Übersetzungen ergänzen (in `messages/`, neue Schlüssel in `neu-uebersetzt.json` unter `tr` UND `en`), nichts über die Gemeinde
erfinden. Der Bestand der Gemeindetexte bleibt wörtlich. Änderungen an Bauteilen nur, wo die Sprache es verlangt.
