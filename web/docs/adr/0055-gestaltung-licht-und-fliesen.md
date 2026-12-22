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

## Bausteine, die daraus entstanden sind

| Baustein | Was er tut | Wo |
|---|---|---|
| Seitenkopf, Detailkopf | Himmel aus Fliesen hinter dem Titel; am Telefon liegt er als Fries darunter, nie hinter Text | `website/Seitenkopf.tsx`, `DetailKopf.tsx` |
| Register, Tafel, Leitsatz | Zeilenlisten mit 2-px-Linien, Glasurplatten, große Leitsätze statt Karten | `website/` |
| Weiter mit | Glasur des Bereichs vor dem Fuß, führt zur nächsten sinnvollen Seite | `website/WeiterMit.tsx` |
| Klappfelder | Menüs am Desktop über die ganze Breite: links Glasur und Muster des Bereichs, rechts die Ziele | `website/kopf/KopfMenues.tsx`, `Klappglasur.tsx` |
| Türflügel | Telefonmenü öffnet sich wie eine zweiflügelige Tür (Kündekâri) | `website/ornament/Tuerfluegel.tsx` |
| Daumenleiste | Am Telefon unten: nächste Gebetszeit und die vier häufigsten Wege | Klasse `daumenleiste` |
| Jahresbild | Alle Gebetszeiten eines Jahres als ein Bild, mit Regler für jeden Tag | `website/gebetszeiten/jahr/`, `lib/gebetszeiten/jahr.ts` |
| Takvim | Abreißkalender: je Tag ein Blatt mit Hidschri-Datum, Kasım/Hızır-Zählung und Gebetszeiten; abreißen per Knopf oder Ziehen | `website/kalender/takvim/`, `lib/kalender/takvim.ts` |
| Lichterschrift (Mahya) | Grüße aus Lampen an Seilen, wie sie an Festtagen zwischen Minaretten hängen | `lib/ornament/lichtschrift.ts`, `website/lichtschrift/` |
| Festband | An Kandil, zum Ramadan und an Bayram hängt der Gruß auf der Startseite, sonst nichts | `lib/kalender/festgruss.ts`, `Festband` |
| Grußkarte | Eigener Gruß als Lichterschrift, als Bild zum Verschicken; alles im Browser, nichts wird gespeichert | `/grusskarte` |
| Fliesenwerkstatt | Sternmuster selbst legen und ausmalen, für Kinder und Unterricht | `/fliesenwerkstatt` |

Festband: Die Tage kommen aus dem Kalender der Gemeinde (bestätigte Einträge zuerst, sonst berechnet mit „vorläufig“). Kandil
hängt zwei Tage vorher, Ramadan drei, Bayram einen; Server und Browser prüfen beide das Datum in Wetzlar, weil die Seite
statisch ist. Religiöse Grußformeln ja, Verse und Gottesnamen nein – auch nicht als Lichterschrift.

## Bewegung

Erlaubte Bewegungen stehen im Register `tests/unit/bewegung-regeln.test.ts`. Neu gegenüber dem Bestand: `fluegel-auf`
(Türflügel), `ausrollen` (Klappfelder), Lampen der Lichterschrift beim Heranrollen (`.lampe`, `.lichterband`), Übergang von
Seite zu Seite (`seite-bleibt`, `seite-fliesen`). Mit `prefers-reduced-motion` bleibt höchstens eine Überblendung.

## Grenzen

- Keine Koranverse und keine Gottesnamen als Schmuck, keine Figuren, keine Kuppel-, Halbmond- oder Minarett-Symbole. Kein
  Muster hinter Koran-Text; Koran-Text steht immer in `--font-quran`.
- Muster prämierter Seiten werden verstanden und umgedeutet. Kein fremder Code, keine fremden Bilder, kein Nachbau.
- WCAG 2.2 AA: Text ≥ 4,5:1 in allen sechs Abschnitten (im Verlauf bis 78 % der Höhe ≥ 8:1, leiser Text ≥ 6:1, gerechnet).
  Bewegung nur mit reduzierter Variante. Öffentliche Seiten bleiben statisch, höchstens 180 kB JavaScript je Seite.
- Keine erfundenen Angaben über die Gemeinde; Fliesen sind erkennbar Schmuck, keine Bilder der Moschee.

## Folgen

- Neue Glasuren und Muster eines Bereichs an zwei Stellen gleich halten: `WeiterMit` und `kopf/KopfMenues`.
- Schrift-, Farb- und Maßwerte sind in Mail, Vorschaubildern und Styleguide gespiegelt (Tests `token-spiegel`,
  `styleguide-tokens`). Quellenseiten nennen Kufam und die abgeleitete Fassung.
- Neuer Schmuck kommt aus `components/website/ornament/`, nicht aus einzelnen Seiten.
- Stand der Umsetzung je Welle: `_lauf/redesign/PLAN.md`.
