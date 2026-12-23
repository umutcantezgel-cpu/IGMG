# Welle 7: Das Telefon als erste Bühne

Die meisten Menschen der Gemeinde öffnen die Seite am Telefon. Bisher ist die Telefonansicht oft die umgebrochene Fassung des
großen Bildschirms: alles untereinander, lange Wege, jede zweite Fläche gleich hoch. In dieser Welle wird bei 390 × 844 zuerst
entworfen. Der große Bildschirm bleibt, wie er ist (nur ansehen, dass nichts kippt).

## Worauf es ankommt

1. **Der erste Bildschirm** jeder Seite sagt Ort, Name und eine Sache, die man tun kann, und zeigt schon das Motiv der Seite.
   Kein halber Bildschirm Einleitung vor dem Inhalt.
2. **Rhythmus statt Stapel.** Auf dem Telefon wechseln sich ab: Fläche von Rand zu Rand, ruhiger Text, eine Reihe zum Wischen
   (`overflow-x-auto`, `snap-x snap-mandatory`, das nächste Stück ragt sichtbar herein, Tastatur und Screenreader erreichen
   alles), ein haftender Abschnittstitel, Flächen, die sich beim Rollen übereinanderschieben (`sticky`). Nie zwei gleiche
   Anordnungen direkt nacheinander.
3. **Kürzere Wege.** Seiten mit mehr als etwa zehn Bildschirmhöhen kürzen: Nebensachen in Aufklapper (`details`), Register als
   dichte Zeilen, Filter als Leiste zum Wischen statt Stapel. Nichts weglassen, was heute da ist.
4. **Daumen zuerst.** Hauptknöpfe über die volle Breite oder in der unteren Hälfte, Trefferflächen ≥ 48 px, Abstand zur
   Daumenleiste (`src/components/website/kopf/Daumenleiste…`) halten: am Seitenende und an haftenden Leisten nichts verdecken.
5. **Muster am Telefon groß.** Ausschnitt statt Verkleinerung: lieber ein Stern über die ganze Breite als zwanzig kleine.
   Linienfelder nicht unter 1,5 px und nie hinter Fließtext.
6. **Bewegung sparsam**, an das Rollen gebunden, CSS statt JavaScript, reduzierte Variante immer.

Regeln, Baukasten und Werkzeug: `LEITFADEN.md` (gilt weiter). Zusätzlich: Knöpfe und Marken mit Text tragen die Kartusche von
selbst (`rounded-pill` mit `px-4` bis `px-8`). Neue Keyframes nur in der eigenen Datei unter `web/src/app/gestaltung/`, im Bericht
in Dateireihenfolge nennen. Namen vorher in `globals.css` und den anderen Bereichsdateien suchen (nie doppelt).
