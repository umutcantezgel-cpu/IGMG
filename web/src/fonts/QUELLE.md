# Schriften

Kopiert aus den npm-Paketen @fontsource/atkinson-hyperlegible-next, @fontsource/source-serif-4, @fontsource/amiri, @fontsource/noto-sans-arabic (Version 5.3.1; @fontsource/source-serif-4 5.3.2) mit `pnpm schriften:kopieren`. Lizenz: SIL Open Font License 1.1 (siehe *-OFL.txt). ADR 0014; Noto Sans Arabic nur für die Oberfläche der Lern-App (ADR 0044).

- atkinson-hyperlegible-next-latin-400-normal.woff2
- atkinson-hyperlegible-next-latin-700-normal.woff2
- atkinson-hyperlegible-next-latin-ext-400-normal.woff2
- atkinson-hyperlegible-next-latin-ext-700-normal.woff2
- amiri-arabic-400-normal.woff2
- amiri-arabic-700-normal.woff2
- noto-sans-arabic-arabic-400-normal.woff2
- noto-sans-arabic-arabic-700-normal.woff2
- igmg-wetzlar-titel-latin-600-opsz.woff2, igmg-wetzlar-titel-latin-ext-600-opsz.woff2 – abgeleitet aus @fontsource-variable/source-serif-4 5.3.2 (`source-serif-4-{latin,latin-ext}-opsz-normal.woff2`): Gewicht 600 festgesetzt, Achse opsz erhalten, interner Name „IGMG Wetzlar Titel“ (OFL 1.1 Bedingung 3, reservierter Name „Source“). Seit ADR 0055 die Federschrift (`--font-feder`): Leitsätze, Zitate, Übersetzungen. Erzeugt mit `python3 scripts/schrift-titel.py`. Lizenz: source-serif-4-OFL.txt.
- igmg-wetzlar-kufi-latin-wght.woff2, igmg-wetzlar-kufi-arabic-wght.woff2 – abgeleitet aus Kufam (google/fonts `ofl/kufam/Kufam[wght].ttf`, Commit a2c0c955): Achse wght 400–900, Zeichenumfang de/tr/en/Umschrift bzw. arabische Schmuckwörter, großes V deutlicher, interner Name „IGMG Wetzlar Kufi“. Titelschrift seit ADR 0055. Erzeugt mit `python3 scripts/schrift-kufam.py <Kufam.ttf>`. Lizenz: igmg-wetzlar-kufi-OFL.txt.
