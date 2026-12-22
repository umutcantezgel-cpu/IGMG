# 0055 – Gestaltung: Licht der Tageszeit und Fliesen

Stand: 22.12.2026 · Status: angenommen (Auftrag des Nutzers vom 22.12.2026)

## Anlass

Der Nutzer will die Gestaltungsidentität grundlegend aufwerten und ausbauen, mit islamischen Gestaltungselementen, auf der
bestehenden Seite aufbauend. Die früheren Gestaltungsregeln K-001 bis K-012 (`_archiv/lauf-gestaltung-2026-10/KERN.md`)
hielten Schmuck bewusst klein („Achtstern nur am Rand“, warmes Papier, Serifentitel). Dieser Auftrag löst sie ab, soweit sie
unten geändert sind. Bedienung, Inhalte, Adressen und Rechte bleiben unverändert.

## Entscheidung

1. **Licht.** `data-licht` am `<html>` nennt den laufenden Abschnitt des Gebetstages (`imsak`, `gunes`, `ogle`, `ikindi`,
   `aksam`, `yatsi`); gesetzt vor dem ersten Zeichnen aus den Zeiten für Wetzlar (`lib/gebetszeiten/licht.ts`,
   `LichtDerZeit`). Kopf, Gebetsleiste, Bühne, Seitenköpfe, Telefonmenü und Fuß nehmen ihre Farben nur aus `--licht-*`.
   Ohne Skript gilt der Mittag. `?licht=aksam` zeigt einen Abschnitt zur Ansicht.
2. **Himmel aus Fliesen.** Die Wiedererkennung: ein Stern-Kreuz-Verband (Achtstern und Kreuz, wie in Kubadabad), dessen
   Reihen in den Farben der Tageszeit gebrannt sind; die Sonne ist genau eine Fliese (`ornament/Himmel.tsx`). Der Rand des
   Verbands ist die Kante zum nächsten Abschnitt.
3. **Fliesen statt Platzhalter.** Jeder Inhalt ohne Foto bekommt eine Fliese, die aus seiner Kennung gerechnet wird
   (`ornament/Fliese.tsx`, `lib/ornament/`): gleiche Kennung, gleiche Fliese, kein Bildabruf.
4. **Farben.** Neutrale Töne von Creme zu Glasurweiß; dazu Glasuren Türkis, Kobalt, Koralle, Gold. Farbe trägt nie allein
   eine Bedeutung.
5. **Schrift.** Titel in „IGMG Wetzlar Kufi“ (aus Kufam, OFL; großes V deutlicher vom U unterschieden), Leitsätze, Zitate
   und Übersetzungen in der bisherigen Titelschrift (`--font-feder`), Fließtext bleibt Atkinson Hyperlegible Next.
6. **Aufbau.** Große Abschnittsköpfe, Glasurplatten, Zeilenlisten und die Bogenform statt gleichförmiger Kartenraster.

## Grenzen

- Keine Koranverse und keine Gottesnamen als Schmuck, keine Figuren, keine Kuppel-, Halbmond- oder Minarett-Symbole. Kein
  Muster hinter Koran-Text; Koran-Text steht immer in `--font-quran`.
- Muster prämierter Seiten werden verstanden und umgedeutet. Kein fremder Code, keine fremden Bilder, kein Nachbau.
- WCAG 2.2 AA: Text ≥ 4,5:1 in allen sechs Abschnitten (im Verlauf bis 78 % der Höhe ≥ 8:1, leiser Text ≥ 6:1, gerechnet).
  Bewegung nur mit reduzierter Variante. Öffentliche Seiten bleiben statisch, höchstens 180 kB JavaScript je Seite.
- Keine erfundenen Angaben über die Gemeinde; Fliesen sind erkennbar Schmuck, keine Bilder der Moschee.

## Folgen

- Schrift-, Farb- und Maßwerte sind in Mail, Vorschaubildern und Styleguide gespiegelt (Tests `token-spiegel`,
  `styleguide-tokens`). Quellenseiten nennen Kufam und die abgeleitete Fassung.
- Neuer Schmuck kommt aus `components/website/ornament/`, nicht aus einzelnen Seiten.
- Stand der Umsetzung je Welle: `_lauf/redesign/PLAN.md`.
