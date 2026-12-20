# Handbuch: Die Website stellt sich selbst vor

Für alle, die die Website in einem Videocall vorstellen. Die Website stellt sich selbst vor: Sie öffnet ihre Seiten nacheinander, scrollt dorthin, wo es etwas zu sehen gibt, hebt es hervor und erklärt es mit einer Stimme – auf **Deutsch** oder auf **Türkisch**. Sie müssen nur starten und den Bildschirm teilen.

**Stand:** 20.12.2026. Technik und Entscheidungen: `docs/adr/0053-selbstpraesentation.md`.

## 1. Die Adresse

- Deutsch: **`/praesentation`**, zum Beispiel https://igmg-wetzlarer.vercel.app/praesentation
- Türkische Startseite: **`/tr/praesentation`** (die Sprache der Vorstellung wählen Sie dort trotzdem selbst)

Die Seite steht nicht im Menü und erscheint nicht in Suchmaschinen.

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
4. Mit **F** (oder dem Knopf unten rechts) geht sie in den **Vollbildmodus**.

Die Steuerung erscheint, sobald Sie die Maus bewegen, und verschwindet nach zwei bis drei Sekunden wieder:

| Taste | Knopf | Wirkung |
|---|---|---|
| Leertaste | ⏸ / ▶ | anhalten und fortsetzen |
| Pfeil rechts | ⏭ | nächster Satz |
| Pfeil links | ⏮ | voriger Satz |
| U | Untertitel | Untertitel ein- und ausblenden |
| F | Vollbild | Vollbild ein und aus |
| – | ✕ | beenden |

**Angehalten** können Sie selbst auf der Seite klicken und scrollen, etwa um eine Frage zu beantworten. Mit der Leertaste geht es dort weiter, wo die Stimme aufgehört hat.

Am Ende fordert die Stimme zu Fragen auf. Auf dem Abschlussbild können Sie die Vorstellung **noch einmal** zeigen, **die andere Sprache** wählen oder **zur Website** wechseln.

## 4. Was gezeigt wird

Rund sieben bis neun Minuten, in dieser Reihenfolge: Startseite – Gebetszeiten (auch für den eigenen Ort) – Anzeige für den Bildschirm in der Moschee – Kalender – Koran und Hadith – Veranstaltungen – Elifbâ – Lern-App – Formulare (Mitgliedschaft) – Verwaltung – Unterricht und Eltern – Ansicht auf dem Telefon – Schluss.

Verwaltung und „Mein Bereich“ zeigt die Vorstellung **nur auf der Testadresse**: Dort meldet sie sich selbst mit den Testzugängen an (admin, lehrkraft, eltern). Mit der echten Datenbank fallen diese beiden Teile weg.

## 5. Die Stimme

- Die Stimme ist **künstlich erzeugt**, mit unserem eigenen Sprachdienst „Stimmwerk“. Sie ist keiner echten Person nachgebildet. Das sagt die Stimme selbst im zweiten Satz, und unten steht immer „KI-Stimme“.
- Deutsch und Türkisch sprechen **dieselbe Stimme** („Jonas“ aus dem Stimmenkatalog).
- Die Sätze sind vorab aufgenommen. Die Vorstellung braucht keinen Dienst von außen und funktioniert auch, wenn der Sprachdienst gerade nicht läuft.

## 6. Wenn etwas nicht klappt

- **Kein Ton bei den anderen:** Beim Teilen wurde der Ton nicht mitgeteilt. Teilen beenden und neu teilen (Abschnitt 3).
- **Kein Ton bei Ihnen:** Lautstärke des Computers und des Tabs prüfen (Rechtsklick auf den Tab → „Website stummschalten“ darf nicht aktiv sein).
- **Eine Seite lädt lange:** Die Testadresse startet nach längerer Pause neu (etwa zwei Sekunden). Die Vorstellung wartet, bis die Seite da ist.
- **Ohne Ton geht es auch:** Fehlt der Ton, laufen die Untertitel im Sprechtempo weiter.

## 7. Texte ändern

Was die Stimme sagt, steht in `web/inhalte/praesentation/drehbuch.json` (Untertitel `text`, gesprochene Fassung `sprechtext`). Nach jeder Änderung muss der Satz neu vertont werden – das macht die Technik mit `web/scripts/praesentation/vertonen.py`. Ein Test schlägt fehl, solange Text und Ton nicht zusammenpassen.
