# Fliesenmuster berechnen

Eigene Umsetzung des Verfahrens „Polygone im Kontakt“ (E. H. Hankin, 1925): Eine Fläche wird lückenlos mit regelmäßigen und
gleichseitigen Vielecken belegt; aus jeder Kantenmitte laufen zwei Linien im Kontaktwinkel nach innen, wo sie sich treffen,
entsteht das Sternmuster. So sind viele seldschukische und osmanische Flechtmuster aufgebaut.

- `kern.mjs` – Geometrie (Vielecke, Winkel, Flächen, Pfade)
- `fuellen.mjs` – sucht lückenlose Belegungen einer Zelle mit Symmetrie
- `vorlagen-erzeugen.mjs` – rechnet die Vorlagen und prüft sie (Flächensumme, jede Kante genau zweimal)

`node scripts/ornament/vorlagen-erzeugen.mjs` schreibt alle zwölf Belegungen nach `scripts/ornament/vorlagen.json`. Die Website
nutzt davon sieben, fest abgelegt in `src/lib/ornament/vorlagen.json`; aus ihnen zeichnet `src/lib/ornament/geometrie.ts`
Fliesen, Gitter und Bänder. Muster mit Sechsstern im Blickpunkt sind bewusst nicht dabei (ADR 0055).
