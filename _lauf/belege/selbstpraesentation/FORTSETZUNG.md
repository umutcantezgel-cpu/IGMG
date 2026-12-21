# Fortsetzung: Selbstpräsentation (`/praesentation`)

Stand 21.12.2026. Alles Folgende ist auf `main` (Fast-Forward vom Zweig `claude/festive-shannon-e9yuf9`) und damit auf
der Testadresse https://igmg-wetzlarer.vercel.app/praesentation. Entscheidung: `web/docs/adr/0053-selbstpraesentation.md`,
Bericht: `BERICHT.md` (dieser Ordner), Anleitung: `web/docs/handbuch/praesentation.md`.

## Startprompt für die neue Sitzung

> Setze die Selbstpräsentation der IGMG-Website fort (`/praesentation`, ADR 0053). Lies zuerst
> `_lauf/belege/selbstpraesentation/FORTSETZUNG.md` und `BERICHT.md`, dann CLAUDE.md (Nachtrag 20.12.2026). Grenze: Ein
> Anlass oder Publikum der Vorstellung wird nirgends genannt (nicht in Texten, Doku oder Commits). Arbeite die offenen
> Punkte unten der Reihe nach ab, prüfe jede Änderung (Unit, eslint, `pnpm typen`), und lass am Ende die Änderungen
> unabhängig gegenprüfen. Erst live prüfen (Punkt 1), dann der Rest. Commits mit Pfadangabe, `main` nur per Fast-Forward.

## Offene Punkte

1. **Live prüfen** (Vercel baut `main` automatisch): `/praesentation` und `/tr/praesentation` laden; Startbild zeigt
   Deutsch ≈ 5 min, Türkçe ≈ 6 min ohne Hinweis „keine Tonspur“; `/praesentation/de/start-1.mp3` und
   `/praesentation/tr/start-1.mp3` antworten 200; einmal mit Ton in Chrome abspielen (beide Sprachen), Verwaltung und
   „Mein Bereich“ erscheinen (Testzugang); `/quellen` zeigt den Abschnitt „Stimme der Selbstpräsentation“ mit Einleitung.
2. **Regie (aus der dritten Gegenprüfung, noch nicht gegengeprüft):**
   - F1 (mittel): Ein `load` während der Pause gilt immer als eigener Seitenwechsel (`regie.ts`, `geladen`/`weiter` setzen
     `seiteBeiPause`). Klickt man angehalten auf einen Link, bevor die eigene Seite fertig ist, startet Fortsetzen nicht
     neu. Vorschlag: Seite nur übernehmen, wenn sie zu `ladeZiel` passt; Navigation im Rahmen während der Pause merken.
   - F2 (niedrig): Anmeldung leitet um (303 auf `/verwaltung` bzw. `/mein-bereich`), `ladeZiel` ist aber die API-Adresse;
     Fortsetzen startet dann unnötig neu.
   - R1 (niedrig): `onMouseDown preventDefault` an den Knöpfen lässt den Fokus im Rahmen; danach wirken die Pfeiltasten
     nicht. Vorschlag: beim Fortsetzen `rahmen.blur()`, wenn er den Fokus hat.
   - Tests schärfen: T1 (Fehlerseite: `console.error` darf nicht kommen, Schritt 0 muss laufen), T2 (echte verweigerte
     Wiedergabe mit `NotAllowedError` in der Ton-Attrappe), T3 (Anhalten während Zeigerfahrt und während des Scrollens).
3. **Doku (bestätigt):**
   - `/quellen` (quellen.json de/tr/en, Einträge qwen3-tts und voxcpm2) sagt „Je Satz mehrere Fassungen“ – stimmt nur
     für einen Teil; auf „eine oder mehrere“ ändern (tr/en in `neu-uebersetzt.json` sind schon vermerkt).
   - Ladezeit: ADR und Handbuch nennen „rund 2 s“ und „wartet, bis die Seite da ist“; die Regie wartet höchstens 25 s.
   - ADR Nr. 6: Lautheit ist nicht wie im Dienst (Dienst: feste Verstärkung auf −16 LUFS mit Limiter; hier loudnorm
     −18 LUFS). Satz berichtigen.
   - ADR Aussprache: „c vor Konsonanten als k“ passt nicht zur Abhilfe („tecvid“ klein); genauer beschreiben, was die
     Lautprüfung zeigte (großes C am Satzanfang, „Tecvid“ am Satzanfang).
   - ADR 0049 und ein weiteres ADR nennen noch `frame-ancestors 'none'`; Verweis auf ADR 0053 ergänzen.
4. **K-02 vollständig:** M-121 in `_lauf/MENSCHEN.md` um die englischen Texte `praesentation.*`, die tr/en-Texte unter
   `quellen.*` (Einleitung und Einträge der Stimme) und `praesentation.start.kiHinweis` ergänzen.
5. **Noch nicht belegt:** vollständige E2E-Suite mit Datenbank (`web/tests/e2e/LIESMICH.md`); türkischer Durchlauf im
   Browser; unterricht-2 an einem anderen Tag als dem Bautag.
6. **Nur Menschen:** M-121 (Türkisch prüfen), M-122 (Stimme und Aussprache abnehmen), M-123 (auch auf der echten Website).
7. **Stimmwerk (eigener Schritt dort):** VoxCPM2 als Türkisch-Engine aufnehmen (Adapter, Lizenz, Messungen). Am
   Repository Sprache-und-Wort wurde nichts geändert.

## Werkzeuge

- Vertonen: `source /home/user/Sprache-und-Wort/_werkstatt/werkzeuge/env.sh`; Deutsch erzeugen und **alle** `ausgeben` mit
  `Sprache-und-Wort/engines/tts_qwen3/worker-python`, Türkisch erzeugen und `pruefen` mit `$STIMMWERK_VENVS/voxcpm/bin/python`
  (`web/scripts/praesentation/vertonen.py erzeugen|pruefen|ausgeben --sprache de|tr [--nur …] [--fassungen n]`).
  Nie parallel zu Bau oder Browser-Tests laufen lassen (sonst rund zehnmal langsamer).
- Vorführbau lokal: `.env` beiseite, `VERCEL=1 VERCEL_ENV=production node scripts/vercel-bau.mjs`, dann
  `APP_URL=http://localhost:3200 VERCEL=1 VERCEL_ENV=production PORT=3200 node scripts/start-standalone.mjs`.
- Playwright: die vorinstallierte Version braucht `launchOptions.executablePath: '/opt/pw-browsers/chromium'`.
- Offene Frage an den Nutzer: Beim Bau meldete Next.js einen Sicherheitshinweis; ein Upgrade
  (`next upgrade --agent=security`) nur mit Zustimmung.
