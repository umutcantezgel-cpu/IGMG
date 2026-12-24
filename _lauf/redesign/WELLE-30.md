# Welle 30 – Die gemeinsame Tafel (24.12.2026)

Vor einem gemeinsamen Essen fragt heute jemand in fünf WhatsApp-Gruppen, wer Suppe bringt. Hier deckt die Gemeinde den Tisch zusammen: Auf
einem langen Tuch stehen leere Teller. Wer „Ich bringe Suppe“ antippt, stellt seinen Teller hin. Alle sehen, was noch fehlt; niemand sieht,
wer was bringt.

**Bild:** die Sofra von oben (gleiche Welt wie die Iftar-Tafel auf `/ramadan`): kariertes Tuch mit Fransen, Kupfer, Schalen, Brot, Datteln.
Ein **leerer Teller ist ein freier Platz**, ein voller ist vergeben, der eigene trägt den goldenen Rand. Das Bild ist die Zahl; der Satz
daneben sagt dasselbe in Worten.

## Vertrag

1. **Daten:** Je Speise eine Zeile `dienst` mit `symbol` aus `SPEISEN` (`lib/ehrenamt/symbole.ts`), `veranstaltungId` gesetzt, eine
   gemeinsame `serie` je Tafel. Zusagen, Sperre, Grenze (12), Löschfrist, Datenexport und Mail bleiben die der Dienste. Migration 0027
   weitet nur die CHECK-Regel. Höchstens 12 Teller je Speise.
2. **Eine Tafel je Veranstaltung und Tag.** Bei Serien die für den nächsten Tag. Verschiebt sich der Termin, zieht die Tafel mit und wer
   zugesagt hat, bekommt Bescheid; kommt der Termin in den Papierkorb, fällt sie aus (auch mit Bescheid).
3. **Zeit:** Gezeigt werden Tag und Uhrzeit der Veranstaltung, nie die technische Zeit der Zeile.
4. **Nie Namen** in „Mein Bereich“ und öffentlich, nur Zahlen. Namen nur in der Verwaltung über den vorhandenen Weg mit Protokoll.
5. **Nichts erfinden:** Beispiele heißen `[Beispiel]`. Kein Satz über Allergene, Hygiene, Regeln oder religiöse Bedeutung; der Hinweis der
   Gemeinde ist ein freies Feld. Offene Fragen: `_lauf/MENSCHEN.md`.
6. **Lesen:** Texte stehen auf Papier (Tischkarten), nie auf dem Karo. Kein Muster hinter Schrift. Ein Teller mindestens 64 px, Knöpfe 56 px.
7. **Bewegung:** Der eigene Teller kommt vom Tischrand und setzt sich (`translate`, höchstens 480 ms, WAAPI-Regeln aus ADR 0055 „Flüssig“);
   beim Decken in der Verwaltung kommen Teller nacheinander. Ohne Bewegung: sofort da. Ohne Skript geht alles über Formulare.
8. **Zeichnungen** nur Server (`Speisenvorrat` mit `<symbol>`), wie der Gerätevorrat. Keine Menschen, keine Tiere, nichts Religiöses.
9. Schalter `ehrenamt` gilt mit. Öffentlich ist alles statisch.

## Blöcke

| Block | Inhalt |
| --- | --- |
| Leitung | Migration, `SPEISEN`, `lib/ehrenamt/tafel.ts`, Abfragen, Actions, Integrationstests, Beispiele der Vorführung |
| A | `Speisen.tsx` (acht Speisen von oben), Tuch, `gestaltung/tafel.css`; Tafel in „Mein Bereich“ › Mithelfen und auf der Seite des Termins, Zeile auf der Übersicht |
| B | Verwaltung: `/verwaltung/ehrenamt/tafel/[termin]` „Tafel decken“ mit Tellern zum Antippen, Tischliste zum Drucken, Zeile in der Liste, Weg vom Termin |
| Leser | geht den Weg als Verwaltung, Mitglied und Gast; 390, 820, 1440, Nacht, ohne Skript, Tastatur, axe |
