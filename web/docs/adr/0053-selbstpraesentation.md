# ADR 0053: Die Website stellt sich selbst vor (Selbstpräsentation mit eigener Stimme)

Datum: 20.12.2026, Nachtrag 21.12.2026 (Nr. 9, Assistent) · Status: angenommen · Bezug: ADR 0012 (CSP), ADR 0045 (Stimmen der Lern-App), ADR 0051 (Rundgang),
ADR 0052 (Vorführung mit Testzugang)

## Anlass

Auftrag des Nutzers: Die Website soll sich in einem Videocall selbst vorstellen – wahlweise auf Deutsch oder Türkisch,
mit „den Sprachmodellen, die wir entwickelt haben“ (Stimmwerk, Repository Sprache-und-Wort), mit natürlicher Stimme,
„nicht wie ein Roboter“.

Nachtrag 21.12.2026: Wer direkt auf die Website kommt, soll dort einen Assistenten finden, der die Führung übernimmt –
die Website stellt sich damit auch ohne Videocall selbst vor (Nr. 9).

## Entscheidung

1. **Eigene Seite `/praesentation`** (`/tr/praesentation`, `/en/praesentation`), nicht im Menü, `noindex, nofollow`.
   Startbild mit Sprachwahl (Deutsch, Türkçe; Dauer je Sprache), Hinweisen für den Videocall (Ton des Tabs mitteilen) und
   der Kennzeichnung der künstlichen Stimme. Statisch gebaut (`ensureStatic = 'navigation'`), Texte fertig vom Server
   (`messages/bereiche/praesentation.json`), kein next-intl im Browser. Der Pfad ist in allen Sprachen derselbe (nicht
   `/tr/sunum`): Es ist eine Werkzeugseite ohne Suchmaschinen und ohne Menüeintrag, und eine einzige Adresse lässt sich
   im Videocall leicht ansagen.
2. **Die echten Seiten im Rahmen.** Ein `<iframe>` gleicher Herkunft zeigt die laufende Website. Die Regie
   (`src/components/praesentation/regie.ts`, ohne React) spielt das Drehbuch Satz für Satz ab: Seite laden, Links folgen,
   zum Ziel scrollen, es hervorheben (Rahmen mit Abdunklung des Rests), sprechen, Untertitel zeigen. Einem Link folgt sie
   sichtbar (Mauszeiger fährt hin, Klickwelle) und lädt dann seine Adresse in den Rahmen – kein künstlicher Klick, weil
   die clientseitige Navigation von Next.js kein `load` meldet. Die Telefonansicht (390 px breit) zeigt dieselbe Seite im
   Telefonrahmen. Vor und zurück springt man satzweise; ein Satz ohne eigene Seite wird still vom letzten Satz mit Seite
   (oder mit Anmeldung in derselben Szene) aus erreicht (`startpunkt`). Angehalten darf man selbst in der Seite klicken.
   Hat man dabei eine andere Seite geöffnet oder nur angefangen, sie zu öffnen – Link der Website (clientseitig oder als
   neues Dokument), Formular, dieselbe Seite neu, auch bevor die Seite der Regie fertig war –, beginnt Fortsetzen den
   Satz neu auf seiner eigenen Seite; ein Wechsel, der noch unterwegs ist, wird dabei abgelöst. Dafür hört die Regie nur
   angehalten im Rahmen mit (Klick auf einen Link zu einer anderen Seite, `beforeunload`) und vergleicht Dokumente statt
   nur Adressen. Ein Klick auf einen Link, der die Seite nicht verlässt (Anker, `mailto:`, `tel:`, `webcal:` wie
   „Abonnieren“), zählt nicht, auch wenn Chromium dafür `beforeunload` meldet. Als eigene Seite gilt, was die Regie
   angefordert hat; bei der Anmeldung leitet der Server weiter (303), dort zählt das Ziel des Testkontos (`/verwaltung`
   bzw. `/mein-bereich`). Kommt die eigene Seite erst nach der Wartezeit (25 s), lädt die Regie sie nicht noch einmal;
   nur eine Anmeldung, deren Ziel angehalten erst nach 25 s kam, wiederholt Fortsetzen. Fortsetzen und Springen holen den Tastaturfokus aus dem
   Rahmen zurück, damit die Pfeiltasten wieder wirken.
3. **Drehbuch als Daten** (`inhalte/praesentation/drehbuch.json`): 13 Szenen, 37 Sätze (28 ohne Vorführung), je Satz
   Untertitel (`text`) und auf Deutsch und Türkisch, wo nötig eine gesprochene Fassung (`sprechtext`: Zahlen
   ausgeschrieben, Lautschrift für Wörter, die das Modell sonst falsch spricht, etwa „Tadschwid“, „Hodscha“, „Ştimverk“),
   dazu Seite je Sprache, Ziel, Links, Ansicht und Anmeldung. Es beschreibt nur, was es gibt – keine Fakten über die
   Gemeinde, die nicht auf der Website stehen.
4. **Verwaltung und „Mein Bereich“ nur in der Vorführung.** Die Szenen „Verwaltung“ und „Unterricht“ (`nurVorfuehrung`)
   melden sich mit den Testzugängen an (`/api/vorfuehrung/anmelden?als=admin|lehrkraft|eltern`, ADR 0052). Mit
   `DATABASE_URL` gibt es keinen Testzugang; dann entfallen die Szenen, und die Vorstellung zeigt nur öffentliche Seiten.
   Dasselbe Kennzeichen gibt es je Satz: „Was Sie gesehen haben, ist die Testversion mit Beispieldaten“ (`schluss-test`)
   sagt die Stimme nur in der Vorführung, und nur dort nennt das Startbild die Testversion. Ein Unit-Test sorgt dafür, dass
   Sätze über Testversion oder Beispieldaten nur so gekennzeichnet vorkommen.
5. **Einbetten nur durch die Website selbst.** In allen CSPs `frame-ancestors 'self'` statt `'none'`, dazu
   `X-Frame-Options: SAMEORIGIN` statt `DENY` (`src/lib/sicherheit/header.ts`). Fremde Seiten können die Website weiter
   nicht einbetten (Clickjacking bleibt ausgeschlossen); gleiche Herkunft hätte ohnehin vollen Zugriff, das Risiko ändert
   sich nicht.
6. **Stimmen vorab erzeugt, kein Dienst zur Laufzeit.** Je Satz eine MP3 unter `public/praesentation/<sprache>/<id>.mp3`
   (mono, 44,1 kHz, 64 kbit/s, Lautheit −18 LUFS). Keine Anfrage an Dritte (K-14), keine Sprachsynthese im Browser, kein
   laufender Sprachdienst nötig.
   - **Deutsch:** Stimmwerk, HD-Engine `tts_qwen3` (Qwen3-TTS-12Hz-0.6B-Base, Apache-2.0), Katalogstimme **„Jonas“** –
     über den Adapter des Stimmwerk-Workers geladen (eingefrorener Anker, bf16). Wasserzeichen und Kennzeichnung bildet
     `vertonen.py ausgeben` wie im Dienst nach; die Lautheit gleicht es anders an: `loudnorm` auf −18 LUFS (Spitze
     −1,5 dBTP) statt der festen Verstärkung des Dienstes auf −16 LUFS mit Limiter.
   - **Türkisch:** Stimmwerk spricht nur Deutsch und Englisch. Chatterbox war für Türkisch zu schwach (ADR 0045: Rück-WER
     rund 30 %, abgebrochene Enden, Fehler bei I/İ). Gewählt: **VoxCPM2** (openbmb, Apache-2.0, 2 Mrd. Parameter,
     30 Sprachen, Revision `7936080b41163874f38610f46f438e2c0757f9fd`). Es klont dieselbe Katalogstimme „Jonas“
     sprachübergreifend aus ihrem deutschen Anker: **eine Stimme in beiden Sprachen.**
   - **Qualität:** je Satz eine oder mehrere Fassungen (feste Samen; bei Fehlern weitere), Rückerkennung mit Whisper large-v3-turbo; es gewinnt die
     Fassung mit der kleinsten **Zeichenfehlerrate** (ohne Leerzeichen und Satzzeichen, Ziffern als Zahlwörter, gegen
     Untertitel und Sprechfassung, Türkisch mit türkischer Kleinschreibung), danach Wortfehlerrate und Samen. Die
     Wortfehlerrate allein bestrafte Bindestriche und getrennt geschriebene Zahlen. Grenze für die Tonspur: 5 %
     Zeichenfehler. Ränder gekürzt, Lautheit angeglichen.
   - **Aussprache:** Whisper erkennt ein falsch gesprochenes türkisches „c“ (als k statt dsch) oft trotzdem richtig. Für
     die türkischen Sätze lief deshalb zusätzlich eine Lauterkennung (wav2vec2 XLSR-53, espeak-Lautschrift, Apache-2.0).
     Sie zeigte das „c“ als k an zwei Stellen, beide am Satzanfang: im großen „C“ von „Camideki“ und in „Tecvid“. Die
     Sätze sind deshalb umformuliert: „Namaz salonundaki ekran“ statt „Camideki ekran“, „tecvid“ klein mitten im Satz.
   - **Werkzeug:** `scripts/praesentation/vertonen.py` (`erzeugen`, `pruefen`, `ausgeben`); Modelle und Zwischenstände
     liegen außerhalb des Repositorys (`~/.cache/stimmwerk`). `inhalte/praesentation/ton.json` hält je Satz Datei, Dauer,
     Prüfsumme, Samen, Wort- und Zeichenfehlerrate, die erkannte Fassung, das Wasserzeichen und den Hash der
     Sprechfassung. Der Unit-Test `praesentation.test.ts` schlägt fehl, sobald ein Text geändert, aber nicht neu vertont
     ist, oder eine Datei mehr als 5 % Zeichenfehler hat.
7. **Kennzeichnung (KI), wie in Stimmwerk (K-010).** Die Stimme sagt im zweiten Satz selbst, dass sie künstlich erzeugt
   ist; das Startbild sagt es; unten steht während der ganzen Vorstellung „KI-Stimme“ / „Yapay ses“. Jede MP3 trägt
   - das **Wasserzeichen** von Stimmwerk (AudioSeal von Meta, MIT; dieselben ONNX-Modelle und derselbe Aufbau der Nutzlast
     wie im Dienst: Hash der Instanz `igmg-wetzlar-praesentation`, Engine-Klasse – Deutsch 1 für Qwen3, Türkisch 0, weil
     VoxCPM2 in Stimmwerk keine eigene Klasse hat –, Version 1),
     nach der MP3-Kodierung zurückgelesen; `ausgeben` bricht ab, wenn es nicht erkannt wird;
   - die **ID3-Angaben** `AI_GENERATED=1`, `GENERATOR` und `AI_NOTICE` (Art. 50 KI-VO, Deutsch und Englisch).

   `ton.json` hält `stimme.ki_erzeugt` und je Datei Erkennungswert und Nutzlast des Wasserzeichens. Die Katalogstimmen
   sind synthetisch entworfen und keiner echten Person nachgebildet.

8. **Ohne Ton weiter.** Fehlt eine Datei oder verweigert der Browser die Wiedergabe, laufen die Untertitel so lange
   weiter, wie der Satz dauert (Länge der Tondatei; ohne Datei geschätzt). Der Ton wird beim Klick auf die Sprache freigeschaltet (Safari).

9. **Assistent auf der Startseite (Nachtrag 21.12.2026).** Nur in der Vorführung (Testzugang, ADR 0052) meldet sich auf
   der Startseite (`/`, `/tr`, `/en`) knapp eine Sekunde nach dem Laden unten rechts eine Karte: „Darf ich Ihnen die
   Website zeigen?“, kurz was die Vorstellung zeigt, beide Sprachen mit Dauer, Hinweis auf die KI-Stimme
   (`components/website/start/Assistent.tsx`, Texte vom Server über `StartAssistent.tsx`, `praesentation.assistent.*`).
   Ein Klick öffnet `/praesentation?start=de` bzw. `?start=tr` (in der Sprache der Seite). Die Karte ist kein Dialog:
   Sie nimmt keinen Fokus und sperrt nichts; Escape oder ✕ schließt sie, danach bleibt sie in diesem Tab weg
   (`sessionStorage`, kein Cookie, K-01). Sie erscheint nicht im Rahmen der Präsentation (eingebettet nie) und erst nach
   dem Konzept-Hinweis. Mit Datenbank gibt es sie nicht: Im echten Betrieb bleibt die Startseite, wie sie ist.
   **Direktstart:** Mit `?start=de|tr` spielt die Präsentation den ersten Satz bei Lautstärke 0 an. Erlaubt der Browser
   den Ton ohne weiteren Klick (Chrome nach dem Klick auf der Startseite), beginnt die Vorstellung sofort; sonst steht
   das Startbild mit der gewählten Sprache im Fokus und der Bitte um einen Klick (`praesentation.start.klick`) – stumm
   startet sie so nie. Danach steht `?start` nicht mehr in der Adresse (Neuladen zeigt die Auswahl).

## Grenzen

- Die türkischen Texte (Untertitel, Sprechfassung, Oberfläche) sind neu übersetzt, zweimal von KI-Agenten gegengelesen
  und von keinem Menschen geprüft (K-02, `messages/neu-uebersetzt.json`, MENSCHEN M-121). Ebenso die Aussprache von
  Begriffen wie „Assalamu alaikum“, „Elifbe“ / „Elifba“ (so heißen die Seiten), „Tajwid“ / „tecvid“, „Hoca“ und „IGMG“
  in beiden Sprachen (M-122).
- VoxCPM2 ist kein Teil von Stimmwerk; Türkisch in Stimmwerk selbst wäre ein eigener Schritt dort.
- Den Ton eines Tabs geben Google Meet nur aus Chrome und Edge weiter; Zoom und Teams teilen den Computerton.
- Die Seiten im Rahmen laden so schnell wie die Website selbst; eine frische Instanz der Testadresse braucht beim ersten
  Zugriff rund 2 s zusätzlich (ADR 0052). Die Regie wartet höchstens 25 s je Seite und spricht dann weiter, auch wenn die
  Seite noch fehlt.
- Ändert sich eine gezeigte Seite (Kennung eines Abschnitts), findet die Regie ihr Ziel nicht mehr und spricht ohne
  Hervorhebung weiter. Der E2E-Test `tests/e2e/praesentation.spec.ts` prüft die Ziele der öffentlichen Seiten; die Ziele
  in Verwaltung und „Mein Bereich“ gibt es nur in der Vorführung und sind im Durchlauf mit dem Vorführbau belegt
  (Bericht).
- Hält man genau zwischen der Übernahme und dem `load` einer Seite an, die die Regie selbst lädt, und klickt in dieser
  Zeit darin auf einen Link, bemerkt die Regie das nicht (sie hört erst ab `load` im neuen Dokument mit); der Satz kann
  dann auf der geöffneten Seite weiterlaufen. Ein Sprung zurück und wieder vor lädt die richtige Seite.
- Direktstart (Nr. 9): Ob ein Browser nach dem Seitenwechsel Ton ohne Klick abspielt, entscheidet er selbst. Belegt ist
  Chromium: nach dem Klick auf der Startseite sofort mit Ton; ein frisch geöffneter Link mit `?start` (ohne Klick auf
  der Website davor) bekam in den Tests meist das Startbild, manchmal den sofortigen Start. Safari verlangt
  voraussichtlich einen Klick auf dem Startbild.
- Der Telefonrahmen (390 × 844 px, Ecken 36 px, Gehäuse 10 px) nimmt die Maße eines Geräts, nicht der Website: Sie
  stehen als benannte Konstanten in `Praesentation.tsx` und nicht in den Tokens (`globals.css`).

## Verworfen

- **Ein aufgenommenes Video:** veraltet mit jeder Änderung der Website, die Sprache ließe sich nicht wählen, und es zeigt
  nicht die echte Seite.
- **Sprachsynthese zur Laufzeit** (Stimmwerk als Dienst oder im Browser): braucht einen Server mit Rechenleistung oder
  Modelle im Gigabyte-Bereich im Browser – für eine Vorstellung unnötig.
- **Die Browser-Stimme (Web Speech API):** klingt je Gerät anders und deutlich künstlicher, Türkisch fehlt oft.
