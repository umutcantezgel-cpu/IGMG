# Welle 6: Ausbau der Gestaltungsidentität (23. bis 27.12.2026)

Auftrag (22.12., am 23.12. bekräftigt): die Gestaltungsidentität grundlegend aufwerten und ausbauen, auf der bestehenden Seite
aufbauen, viel schaffen, wenig prüfen. Wellen 0 bis 5 haben jede Seite umgebaut; Welle 6 gibt jedem Bereich eigene große
Momente und hebt, was noch nach Baukasten aussieht.

Es gilt `LEITFADEN.md`, dazu:

- **Maßstab:** Würde diese Ansicht für sich allein auf einer Preisseite stehen? Wenn nicht, ist sie noch nicht fertig. Eine große
  Idee je Seite, die nur zu diesem Inhalt passt, statt noch einer schönen Platte.
- **Herkunft:** Jede neue Form hat ein echtes Vorbild (Buchkunst, Holz, Fliese, Teppich, Kalender, Handschrift, Astrolab, Bogen,
  Kesme, Ebru, Miniaturrahmen ohne Figuren). Vorbild im Kommentar in einem Halbsatz nennen. Beispiel für den Anspruch: `/muster`
  mit der Holztür (`components/website/muster/`) und das Telefonmenü mit Türflügeln.
- **Muster prämierter Seiten** werden verstanden und umgedeutet (Rollsteuerung, haftende Bühnen, große Schrift, Bruch von Rastern,
  Vorschau am Zeiger, Zahlen als Bild). Kein fremder Code, keine fremden Bilder.
- **CSS:** Eigene Klassen und Keyframes nur in `web/src/app/gestaltung/<bereich>.css` (schon eingebunden). Rollsteuerung hinter
  `@supports ((animation-timeline: view()) and (animation-range: entry))` und `prefers-reduced-motion: no-preference`; ohne beides steht das fertige Bild da.
- **Texte:** eigene Sprachdatei des Bereichs. Neue tr/en-Schlüssel am Ende im Bericht nennen (für `neu-uebersetzt.json`).
- Datei-Grenzen je Auftrag einhalten; was in fremden Dateien fehlt, kommt in den Bericht.
