# Welle 29: Das Handbuch zieht ein

Im Repo liegen 13 Handbücher mit rund 22.500 Wörtern. Wer in der Gemeinde arbeitet, hat davon nie etwas gesehen, und an 59 Stellen steht
„[Bildschirmfoto folgt]“. Ziel: Wer auf einer Seite der Verwaltung oder in „Mein Bereich“ nicht weiterweiß, zieht am Band und hat das passende
Kapitel mit einem echten Bild vor sich. Wer in Ruhe lesen will, nimmt den Band aus dem Regal.

## Bild und Handwerk

- **Regal:** In osmanischen Bibliotheken lagen die Bücher flach übereinander, der Titel stand auf dem unteren Schnitt. So liegen unsere Bände: in
  Nischen gestapelt, Titel auf dem Schnitt, je Bereich eine Einbandfarbe aus den Grün-Stufen und Weiß; Gold nur an Schließe und Titelfeld. Kein zweites
  Bukhari-Regal (`website/hadith`), kein Kursbuch: Dort stehen die Bücher, hier liegen sie.
- **Band am Blatt:** Im Seitenkopf hängt ein schmales Stoffband „So geht das“. Ein Tipp zieht das Blatt mit genau diesem Kapitel heraus. Es sperrt
  nichts: Man arbeitet weiter, während es offen liegt, und geht man auf die nächste Seite, blättert es dort hin. Auf breiten Bildschirmen liegt es neben
  der Arbeit, am Telefon kommt es von unten und lässt sich klein ziehen.
- **Das Handbuch zeigt mit dem Finger:** Steht man auf der Seite, von der das Kapitel spricht, trägt das Blatt den Knopf „Zeig es mir“. Dann wandern die
  Sternchen 1, 2, 3 aus dem Blatt auf die echten Knöpfe und Felder der Seite. Tippt man einen Schritt im Blatt an, rollt die Seite zu seiner Stelle. Das ist
  der Moment dieser Welle.
- **Bilder mit Ziffern:** Eingeklebte Aufnahmen aus der Vorführung, darauf Sternchen 1, 2, 3 an den Stellen, die der Schritt meint. Die Ziffern liegen
  als HTML über dem Bild, nicht im Bild.
- Bewegung nach ADR 0055 „Flüssig“ (WAAPI nur `translate`, `opacity`, `clip-path`; höchstens 350 ms; reduzierte Bewegung sofort).

## Vertrag zwischen den Blöcken

1. **Quelle bleibt `web/docs/handbuch/*.md`.** `web/scripts/handbuch/bauen.mjs` macht daraus `web/src/lib/handbuch/buecher.generated.json`
   (eingecheckt, deterministisch; ein Unit-Test baut neu und vergleicht). Eigener kleiner Parser ohne neues Paket.
2. **Erlaubtes Markdown:** `#` Titel, `##` Kapitel, `###` Abschnitt, Absätze, Listen (`-`, `1.`, eine Ebene geschachtelt), Tabellen, `>` Hinweis,
   `**fett**`, `` `Taste oder Adresse` ``, `[Text](Ziel)`. Alles andere lässt der Bau scheitern, mit Datei und Zeile.
3. **Anker:** `## 3. Neuigkeit schreiben {#neuigkeit-schreiben}`. Jedes Kapitel und jeder Abschnitt trägt einen festen Anker in Kleinbuchstaben ohne
   Umlaute, eindeutig je Band. Anker werden später nicht mehr umbenannt.
4. **Bilder:** Eine eigene Zeile `![Was zu sehen ist](bild:neuigkeit-schreiben)`. Der Bau kennt nur Kennungen aus der Bilderliste. Fehlt die Aufnahme noch,
   zeigt die Seite an der Stelle nichts (nie eine Marke „folgt“).
5. **Bilderliste** `web/scripts/handbuch/bilder/<band>.mjs`, je Band eine Datei:
   `export default { 'neuigkeit-schreiben': { konto: 'admin', pfad: '/verwaltung/neuigkeiten/neu', breite: 1280, schritt: async (page) => {…},
   ausschnitt: 'main form', marken: ['[name="titel"]', …] } }`. `breite` 390 oder 1280. `ausschnitt` und `marken` sind Selektoren (gern über Rolle und
   Name: `role=button[name="Speichern"]`). Höchstens fünf Marken; ihre Nummern sind die Schrittnummern der Liste, die über dem Bild steht.
   **Marken haben genau zwei Formen**, weil die Seite sie auch selbst sucht („Zeig es mir“): einfaches CSS für `querySelector` (gern `[name=…]`,
   `#id`, `data-…`, `aria-…`; keine Playwright-Sonderformen wie `:has-text`) oder `role=<rolle>[name="…"]` mit dem sichtbaren Namen.
6. **Aufnehmen** `web/scripts/handbuch/aufnehmen.mjs [Basis] [Kennung …]` schreibt `web/public/handbuch/<kennung>.webp` (doppelte Dichte, höchstens
   90 kB) und `web/src/lib/handbuch/aufnahmen.generated.json` mit Breite, Höhe, Lage der Marken in Prozent, dazu `pfad` und die Marken selbst (`ziele`)
   für „Zeig es mir“.
7. **Nur für uns:** Zwischen `<!-- intern -->` und `<!-- /intern -->` steht, was Betrieb und Entwicklung brauchen (Dateipfade, Schalter, M-Nummern). Der Bau
   lässt es weg. `server.md` und `praesentation.md` kommen gar nicht ins Regal.
8. **Kopf jeder Datei** (YAML-ähnlich, nur diese Schlüssel): `band`, `bereich` (`verwaltung` | `mein-bereich` | `beide`), `fuer` (Rollen, kommagetrennt),
   `kurz` (ein Satz, höchstens 90 Zeichen), `stand` (JJJJ-MM-TT).
9. **Orte** `web/src/lib/handbuch/orte.ts`: Pfadmuster → Band und Anker. Ein Test verlangt für jedes Modul der Verwaltung und jeden Bereich von „Mein
   Bereich“ einen Eintrag, und dass jeder Anker existiert.
10. **Übersetzungen** liegen in `web/docs/handbuch/{tr,en}/<band>.md`, haben dieselben Anker und Bildkennungen in derselben Reihenfolge und den
    Kopfschlüssel `entwurf: ja`. Der Bau schreibt sie nach `buecher.tr.generated.json` und `buecher.en.generated.json`. Die Seite sagt offen, dass es ein
    Entwurf ist.
11. **Adressen im Text** (`/verwaltung/…`, `/mein-bereich/…`) werden zu Links, wenn die Person die Seite öffnen darf, sonst zu ruhigem Text.

## Blöcke

- **A – Das Buch** (Bau, Regal `/verwaltung/hilfe`, Band `/verwaltung/hilfe/[band]`, Band am Blatt in `VerwaltungsKopf`, Suche im Regal und in der
  Sprungwand, Druck als Heft).
- **B – Texte der Verwaltung** (`redaktion`, `bildung`, `ehrenamt`, `kinderschutz`): Jeden Schritt am Bildschirm nachgehen, Text auf den heutigen Stand
  bringen, kürzen, Anker und Bilderliste.
- **C – Texte für „Mein Bereich“ und Lern-App** (`eltern`, `lehrkraefte`, `imam`, `lernapp-*`): ebenso.
- **D – Mein Bereich** (`/mein-bereich/hilfe`, Band im Bereichskopf, Fassungen tr und en für Eltern und Lernende als Entwurf).
- Danach Aufnahmen am fertigen Bau, dann ein frischer Leser.

## Regeln für die Texte

- Kurze Sätze, Anrede wie im Band (Redaktion, Bildung, Lehrkräfte, Lernende „du“; Eltern, Imam „Sie“). Knöpfe in „Anführungszeichen“, genau wie am Bildschirm.
- Ein Kapitel beantwortet eine Frage. Erst die Schritte, dann das Bild, dann „Gut zu wissen“ mit höchstens drei Punkten.
- Nichts Religiöses erklären, keine Verse, keine Gebete (ADR 0030). Keine erfundenen Angaben über die Gemeinde: Was fehlt, bleibt in eckigen Klammern.
- Keine echten Personendaten; Bilder nur aus der Vorführung mit Beispielkonten.
