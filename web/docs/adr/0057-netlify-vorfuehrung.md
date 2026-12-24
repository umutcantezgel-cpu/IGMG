# ADR 0057: Vorführung zusätzlich auf Netlify

Datum: 24.12.2026 · Status: angenommen · Bezug: ADR 0019 (Vercel), ADR 0052 (Vorführung mit Testzugang)

## Anlass

Jeder Bau auf Vercel kostet, deshalb ist dort seit dem 24.12.2026 alles gesperrt (`CLAUDE.md`). Der Nutzer will den neuesten Stand trotzdem
zeigen können: „erstelle einen netlify live link“. Das Netlify-Projekt hing schon am Repository, lieferte aber nur „Page not found“, weil
ihm die Bauanleitung fehlte.

## Entscheidung

1. **`netlify.toml` im Wurzelordner:** Bau in `web` mit `scripts/netlify-bau.mjs`, Auslieferung über den Next.js-Baustein von Netlify
   (`@netlify/plugin-nextjs`; er unterstützt Cache Components, Proxy und Turbopack).
2. **Nur die Vorführung.** Netlify baut wie Vercel ohne `DATABASE_URL`: eingebaute Datenbank, Beispieldaten, Testzugang, nicht für
   Suchmaschinen. Mit `DATABASE_URL` bricht das Skript ab. Die Funktionen laufen im kostenlosen Tarif in den USA (Ohio), dort gehören keine
   echten Personendaten hin. Der echte Betrieb bleibt bei ADR 0019.
3. **Variablen zur Laufzeit:** Netlify gibt Werte aus `netlify.toml` nicht an Funktionen weiter. Das Skript schreibt öffentliche Adresse, Stand
   und `VERCEL=1` deshalb nach `.env.production`; Next.js nimmt die Datei in den Bau mit. `VERCEL=1` heißt in der Anwendung „Plattform mit
   Funktionen“: Bilder ohne Umrechnung, keine Aufnahme in Suchmaschinen, Cache-Profile der Vorführung.
4. **Größe:** Eine Funktion darf ausgepackt 250 MB haben, Netlify legt alles in eine. Die Sprachdaten aus `.vercelignore` löscht das Skript
   deshalb vor dem Bau.
5. **Speicher im Bau:** Node bekommt dort 2 GB, zu wenig für die Typprüfung in `next build`. `NODE_OPTIONS` in `netlify.toml` gibt ihr 4 GB.
6. **Kopfzeilen für Dateien aus `public`:** Netlify liefert sie selbst aus, die Regeln aus `next.config.ts` erreichen sie nicht. Was sie
   brauchen (Einbettungsregel für den Worker der Sprechübung, Cache), steht deshalb noch einmal in `netlify.toml`.

## Kosten

Der kostenlose Tarif hat 300 Punkte im Monat und eine harte Grenze: Sind sie verbraucht, macht die Seite Pause, abgebucht wird nichts. Eine
Lieferung auf `main` kostet 15 Punkte, Vorschauen von Pull Requests kosten keine (gelesen am 24.12.2026). Also auch hier sammeln und selten
nach `main` bringen.

Stand 24.12.2026: Vom 21. bis 24. Dezember hat Netlify 18 Lieferungen von `main` gebaut, noch ohne Bauanleitung und mit leerem Ergebnis.
Seit dem Mittag des 24. überspringt es `main` („Deploy skipped“), vermutlich weil die Punkte des Monats verbraucht sind; sicher sagt es nur
„Usage & billing“ im Konto. Bis die Punkte neu beginnen, ist die Vorschau des offenen Pull Requests der Link zum Zeigen
(`deploy-preview-<Nummer>--…netlify.app`). Netlify hebt sie im kostenlosen Tarif 30 Tage auf.

## Folgen

- Adresse: Name des Projekts bei Netlify. Wer ihn dort ändert, baut danach einmal neu, sonst zeigen Vorschaubilder und Links auf die alte.
- Die zeitgesteuerten Aufgaben aus `vercel.json` laufen auf Netlify nicht. Die Vorführung braucht sie nicht.
- Der erste Aufruf nach einer Lieferung oder längerer Ruhe dauert bis zu 20 Sekunden, weil die Funktion erst ihre Datenbank auspackt. Danach
  kommen öffentliche Seiten in etwa 0,2 Sekunden aus dem Zwischenspeicher, die Verwaltung braucht 1 bis 2. Vor einer Vorführung einmal öffnen.
- An der Sperre für Vercel ändert sich nichts.
