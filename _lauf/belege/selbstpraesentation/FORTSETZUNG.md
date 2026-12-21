# Fortsetzung: Selbstpräsentation (`/praesentation`)

Stand 21.12.2026 (zweite Sitzung). Alles Folgende ist auf `main` (Fast-Forward vom Zweig `claude/vibrant-mayer-cr1vm1`).
Entscheidung: `web/docs/adr/0053-selbstpraesentation.md` (Nr. 9: Assistent der Startseite), Bericht: `BERICHT.md`
(dieser Ordner, Abschnitt 7), Anleitung: `web/docs/handbuch/praesentation.md`.

## Startprompt für die neue Sitzung

> Setze die Selbstpräsentation der IGMG-Website fort (`/praesentation`, ADR 0053). Lies zuerst
> `_lauf/belege/selbstpraesentation/FORTSETZUNG.md` und `BERICHT.md` (Abschnitt 7), dann CLAUDE.md (Nachtrag
> 20.12.2026). Grenze: Ein Anlass oder Publikum der Vorstellung wird nirgends genannt (nicht in Texten, Doku oder
> Commits). Erst live prüfen (Punkt 1), dann der Rest. Commits mit Pfadangabe, `main` nur per Fast-Forward.

## Offene Punkte

1. **Live prüfen** (Vercel baut `main` automatisch; am 21.12.2026 lehnte Vercel neue Bauten für 24 Stunden ab, notfalls
   im Vercel-Dashboard neu bauen): Bau-Kennung `data-bau` auf `/lern-app/de` = neuer `main`; `/praesentation` und
   `/tr/praesentation` laden, Startbild Deutsch ≈ 5 min, Türkçe ≈ 6 min; `/praesentation/de/start-1.mp3` und
   `/praesentation/tr/start-1.mp3` antworten 200; Startseite `/` zeigt nach dem Konzept-Hinweis unten rechts den
   Assistenten, ein Klick auf „Deutsch“ startet die Vorstellung mit Ton (Chrome); `/quellen` zeigt „Stimme der
   Selbstpräsentation“.
2. **Bekannte Grenze der Regie (B2, niedrig):** Ein Klick genau zwischen Übernahme und `load` der Seite, die die Regie
   selbst lädt, wird nicht erkannt (Zuhörer erst ab `load`). Wenn nötig: angehalten bei jedem Dokumentwechsel neu
   anmelden (z. B. kurzes Abfragen von `contentDocument`), dabei die Prüfung „fremdes Dokument“ aus `rahmenGeladen`
   mitnehmen.
3. **Noch nicht belegt:** vollständige E2E-Suite mit Datenbank (`web/tests/e2e/LIESMICH.md`); unterricht-2 an einem
   anderen Tag als dem Bautag; Safari (Direktstart verlangt dort voraussichtlich einen Klick).
4. **Nur Menschen:** M-121 (Türkisch und Englisch prüfen, jetzt auch `praesentation.assistent.*` und
   `praesentation.start.klick`), M-122 (Stimme und Aussprache abnehmen), M-123 (auch auf der echten Website).
5. **Stimmwerk (eigener Schritt dort):** VoxCPM2 als Türkisch-Engine aufnehmen (Adapter, Lizenz, Messungen). Am
   Repository Sprache-und-Wort wurde nichts geändert.
6. **Next.js:** Beim Bau meldet Next.js 16.4.2 einen Sicherheitshinweis; ein Upgrade (`next upgrade --agent=security`)
   nur mit Zustimmung des Nutzers.

## Werkzeuge

- Vertonen: `source /home/user/Sprache-und-Wort/_werkstatt/werkzeuge/env.sh`; Deutsch erzeugen und **alle** `ausgeben` mit
  `Sprache-und-Wort/engines/tts_qwen3/worker-python`, Türkisch erzeugen und `pruefen` mit `$STIMMWERK_VENVS/voxcpm/bin/python`
  (`web/scripts/praesentation/vertonen.py erzeugen|pruefen|ausgeben --sprache de|tr [--nur …] [--fassungen n]`).
  Nie parallel zu Bau oder Browser-Tests laufen lassen (sonst rund zehnmal langsamer).
- Vorführbau lokal: `.env` beiseite, `VERCEL=1 VERCEL_ENV=production node scripts/vercel-bau.mjs`, dann
  `APP_URL=http://localhost:3200 VERCEL=1 VERCEL_ENV=production PORT=3200 node scripts/start-standalone.mjs`.
- Playwright: die vorinstallierte Version braucht `launchOptions.executablePath: '/opt/pw-browsers/chromium'`.
- E2E gegen einen lokalen Vorführbau: eigene Playwright-Konfiguration mit `baseURL` auf den Standalone-Server, ohne
  `webServer` (nicht eingecheckt); die Fälle „Seitenwechsel in der Pause“ laufen nur im Projekt `desktop`.
