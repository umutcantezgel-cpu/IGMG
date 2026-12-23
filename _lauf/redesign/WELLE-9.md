# Welle 9 – Jury: das Schwächste finden und stark machen

Vorher lesen: `LEITFADEN.md` (Regeln der Gestaltung, Grenzen, Werkzeuge) und ADR 0055. Aufbauen, nichts neu anfangen. Rapid
Prototyping: ansehen, das Schwächste zuerst umbauen, wieder ansehen – keine Testrunden, kein tsc, kein Bau, keine Commits (macht
die Leitung). Eine Datei gehört in dieser Welle genau einem Block; fremde Dateien nur melden. Maßstab ist eine Jury für
Webgestaltung: Eigenständigkeit, Typografie, Bildkraft, Rhythmus der Seite, Bedienung, Inhalt. Eine Seite, die nur „sauber“ ist, ist
nicht fertig: Sie braucht einen eigenen Gedanken aus der Welt der Moschee (Licht, Fliese, Holz, Buch, Schrift, Wasser, Metall), der
zu ihrem Inhalt passt – einen, nicht fünf.

## A Verwaltung: Tablet, Telefon und die Seiten, die noch niemand gesehen hat
1024 × 768 und 820 × 1180: Die Seitenleiste lässt zu wenig Platz. `/verwaltung` (Titel, Zähler, Kalenderblätter brechen mitten im
Wort, Gebetsleiste überlappt), `/verwaltung/lernende/tabelle` (Tafel „Gesamt 24“ abgeschnitten), `/verwaltung/seiteninhalte` (zwei
Spalten zu eng), `/verwaltung/lernende` (Status bricht um), `/verwaltung/veranstaltungen` („Donnerstag“ stößt an), Lehrplan-Planer
(am Telefon ≈ 5000 px lang; dort Wochen als Wischreihe oder Tagesansicht). Naheliegend: unter 1240 px eine schmale Leiste nur mit
Bild und kurzem Namen, aufklappbar. Noch nie angesehen: Rezitations-Werkstatt je Sure, Prüfoberfläche der Sprachprüfung,
`kinderschutz/[id]`, `freigaben/seite/[id]`, `besondere-tage/[id]`, `gemeinde-konten/[id]`, Reihenfolge im Wissen, versendete
Ausgabe des Newsletters, Aushang (Druck). „1 Issue“ im Entwicklungsserver klären: `/verwaltung/lehrplan/planer`,
`/verwaltung/gebetszeiten`, `lernapp/quellen`. CSS: `gestaltung/verwaltung.css`.

## B Öffentliche Seiten: Moschee, Organisationen, Formulare
`/ueber-uns` und Unterseiten, `/veranstaltungen` + Einzelseite, `/nachrichten` + Beitrag, `/galerie` und Medien, `/kontakt`,
`/spenden`, `/projekte`, `/mitglied-werden`, `/fuehrung` (Moscheeführung), `/igmg`, Organisationsseiten, `/suche`, `/muster`,
`/unser-jahr`, 404 und Fehlerseite, Rechtstexte, Fuß der Seite (auf jeder Seite sehr hoch: verdichten, ohne Inhalt zu verlieren).
1440 und 390. CSS: `gestaltung/{haus,formular,werkstatt}.css`.

## C Islam und Bildung: Wissen, Koran, Hadith, Gebet, Lernen
`/islam`, `/wissen` und Artikel, `/quran` (Übersicht, Cüz, Tajwid), `/hadith` (Sammlung, Buch, Hadith, Auswahl), `/gebetszeiten`,
`/kalender`, `/ramadan`, `/kandil`-Seiten, `/hadsch`, `/elifbe` (alle Unterseiten), `/bildung`, `/lernen`, `/astrolabium`; dazu die
Lern-App-Hülle am Rechner (Start, Lernpfad, Fortschritt, Wortschatz). 1440 und 390. Der Koran-Leser (`quran/[sure]`,
`quran-nacht.css`) ist gerade frisch: dort nur Fehler melden. CSS: `gestaltung/{lesen,start,lernapp,astrolab,fenster}.css`.
