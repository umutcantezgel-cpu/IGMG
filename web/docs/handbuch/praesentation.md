# Handbuch: Die Website stellt sich selbst vor

Für alle, die die Website in einem Videocall vorstellen. Die Website stellt sich selbst vor: Sie öffnet ihre Seiten nacheinander, scrollt dorthin, wo es etwas zu sehen gibt, hebt es hervor und erklärt es mit einer Stimme – auf **Deutsch** oder auf **Türkisch**. Sie müssen nur starten und den Bildschirm teilen.

**Stand:** 21.12.2026. Technik und Entscheidungen: `docs/adr/0053-selbstpraesentation.md`.

## 1. Die Adresse

- Deutsch: **`/praesentation`**, zum Beispiel https://igmg-wetzlarer.vercel.app/praesentation
- Türkische Startseite: **`/tr/praesentation`** (die Sprache der Vorstellung wählen Sie dort trotzdem selbst)

Die Seite steht nicht im Menü und erscheint nicht in Suchmaschinen.

**Direkt von der Startseite:** Auf der Testadresse meldet sich auf der Startseite unten rechts ein Assistent („Darf ich Ihnen die Website zeigen?“). Ein Klick auf **Deutsch** oder **Türkçe** startet die Vorstellung sofort mit Ton. Wer einen Link weitergeben will: `/praesentation?start=de` (oder `?start=tr`) öffnet die Vorstellung mit dieser Sprache; verlangt der Browser vorher einen Klick, ist die Sprache schon ausgewählt. Mit ✕ verschwindet der Assistent bis zum Schließen des Tabs.

## 2. Vor dem Videocall (5 Minuten)

1. Öffnen Sie die Adresse in **Google Chrome** oder **Microsoft Edge** am Computer. Nur diese Browser geben den Ton eines Tabs in Google Meet weiter.
2. Spielen Sie die ersten Sätze einmal kurz an und prüfen Sie die **Lautstärke**. Dann **Beenden** und **Sprache wählen** – die Vorstellung steht wieder am Anfang.
3. Schließen Sie andere Tabs mit Ton (Musik, Videos).

## 3. Im Videocall

1. **Bildschirm teilen** – und dabei **den Ton mitteilen**:
   - **Google Meet:** „Jetzt präsentieren“ → „Einen Tab“ → diesen Tab wählen → **„Tab-Audio teilen“** eingeschaltet lassen.
   - **Zoom:** „Bildschirm freigeben“ → unten **„Computerton freigeben“** ankreuzen.
   - **Microsoft Teams:** „Freigeben“ → **„Computersound einschließen“** einschalten.
2. Schalten Sie Ihr **eigenes Mikrofon stumm**, solange die Website spricht (sonst hören alle den Ton doppelt).
3. Wählen Sie **Deutsch** oder **Türkçe**. Die Vorstellung beginnt sofort.
4. Mit **F** (oder dem Vollbild-Knopf in der Steuerleiste unten in der Mitte) geht sie in den **Vollbildmodus**.

Die Steuerung erscheint, sobald Sie die Maus bewegen, und verschwindet nach zwei bis drei Sekunden wieder:

| Taste              | Knopf      | Wirkung                        |
| ------------------ | ---------- | ------------------------------ |
| Leertaste (oder K) | ⏸ / ▶      | anhalten und fortsetzen        |
| Pfeil rechts       | ⏭          | nächster Satz                  |
| Pfeil links        | ⏮          | voriger Satz                   |
| U                  | Untertitel | Untertitel ein- und ausblenden |
| F                  | Vollbild   | Vollbild ein und aus           |
| –                  | ✕          | beenden                        |

**Angehalten** können Sie selbst auf der Seite klicken und scrollen, etwa um eine Frage zu beantworten. Mit der Leertaste geht es dort weiter, wo die Stimme aufgehört hat. Haben Sie dabei eine andere Seite geöffnet (oder dieselbe neu), beginnt der unterbrochene Satz noch einmal – auf seiner eigenen Seite, auch wenn die geöffnete Seite noch lädt. Solange Sie in die Seite geklickt haben, scrollen die Pfeiltasten die Seite; Leertaste, K, F und U wirken weiter (nicht in einem Eingabefeld). Sobald es weitergeht – mit der Leertaste oder einem Knopf der Steuerung –, wirken die Pfeiltasten wieder für die Vorstellung.

Am Ende fordert die Stimme zu Fragen auf. Auf dem Abschlussbild können Sie die Vorstellung **noch einmal** zeigen, **die andere Sprache** wählen oder **zur Website** wechseln.

## 4. Was gezeigt wird

Auf der Testadresse rund fünf Minuten (Türkisch etwas länger), auf der echten Website ohne Verwaltung und „Mein Bereich“ rund vier – in dieser Reihenfolge: Startseite – Gebetszeiten (auch für den eigenen Ort) – Anzeige für den Bildschirm im Gebetsraum – Kalender – Koran und Hadith – Veranstaltungen – Elifbe (auf Türkisch „Elifba“) – Lern-App – Online-Anträge (Mitgliedschaft) – Verwaltung – Unterricht und Eltern – Handy und Datenschutz – Schluss.

Verwaltung und „Mein Bereich“ zeigt die Vorstellung **nur auf der Testadresse**: Dort meldet sie sich selbst mit den Testzugängen an (admin, lehrkraft, eltern) und sagt am Schluss, dass es die Testversion mit Beispieldaten ist. Mit der echten Datenbank fallen diese Teile weg.

## 5. Die Stimme

- Die Stimme ist **künstlich erzeugt** und keiner echten Person nachgebildet: „Jonas“ ist eine entworfene Stimme aus dem Stimmenkatalog unseres eigenen Sprachdienstes „Stimmwerk“. Das sagt die Stimme selbst im zweiten Satz, und unten steht immer „KI-Stimme“.
- **Deutsch** spricht Stimmwerk selbst. Für **Türkisch** hat Stimmwerk noch kein eigenes Sprachmodell: Die türkischen Sätze sind mit dem offenen Sprachmodell VoxCPM2 entstanden, das die Stimme „Jonas“ nachspricht. So klingen beide Sprachen nach derselben Stimme.
- Jede Tondatei trägt ein **unhörbares Wasserzeichen** und in ihren Angaben den Vermerk „KI-generiert“ – wie alles, was Stimmwerk erzeugt.
- Jeder Satz wurde nach der Aufnahme maschinell zurückgehört und mit dem Text verglichen. Anhören sollte ihn trotzdem ein Mensch – besonders auf Türkisch (offene Punkte M-121 und M-122 in `_lauf/MENSCHEN.md`).
- Die Sätze sind vorab aufgenommen. Die Vorstellung braucht keinen Dienst von außen und funktioniert auch, wenn der Sprachdienst gerade nicht läuft.

## 6. Wenn etwas nicht klappt

- **Kein Ton bei den anderen:** Beim Teilen wurde der Ton nicht mitgeteilt. Teilen beenden und neu teilen (Abschnitt 3).
- **Kein Ton bei Ihnen:** Lautstärke des Computers und des Tabs prüfen (Rechtsklick auf den Tab → „Website stummschalten“ darf nicht aktiv sein).
- **Eine Seite lädt lange:** Nach längerer Pause braucht die Testadresse beim ersten Aufruf etwa zwei Sekunden länger. Die Vorstellung wartet auf jede Seite höchstens 25 Sekunden und spricht dann weiter, auch wenn die Seite noch fehlt.
- **Ohne Ton geht es auch:** Fehlt der Ton, laufen die Untertitel im Sprechtempo weiter.

## 7. Texte ändern

Was die Stimme sagt, steht in `web/inhalte/praesentation/drehbuch.json` (Untertitel `text`, gesprochene Fassung `sprechtext`). Nach jeder Änderung muss der Satz neu vertont werden – das macht die Technik mit `web/scripts/praesentation/vertonen.py`. Ein Test schlägt fehl, solange Text und Ton nicht zusammenpassen.
