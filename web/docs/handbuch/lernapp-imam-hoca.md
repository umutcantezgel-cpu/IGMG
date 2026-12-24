---
band: lernapp-imam-hoca
bereich: verwaltung
fuer: religioese-pruefung
kurz: Aussagen, Fragen und Lektionen der Lern-App am eigenen Buch prüfen und freigeben.
stand: 2026-12-24
---

# Die Lern-App prüfen: für Imam und Hoca

Die Lern-App hat einen Kurs „Islamisches Wissen“ und einen Pfad „Koran-Arabisch verstehen“. Was dort steht, prüfen Sie. Dieser Band beschreibt
nur, wie Sie dabei mit der Website arbeiten. Er enthält keinen religiösen Inhalt.

Ein **Baustein** ist ein einzelnes Stück, das Sie prüfen: eine Aussage, eine Quizfrage, eine ganze Lektion oder eine Wortbedeutung.

<!-- intern -->

Schalter `lernapp_wissen_vorschau` (L3-E22): Solange er an ist, erscheinen ungeprüfte Lektionen gekennzeichnet als „Entwurf zur Prüfung“. Vor dem
öffentlichen Start ausschalten (`FUNKTION_LERNAPP_WISSEN_VORSCHAU=aus`) oder alles von zwei Personen prüfen lassen (LM-03). Offline gespeicherte
Entwürfe verlassen ein Gerät beim nächsten Öffnen des Lernpfads mit Netz.

Offene Entscheidungen (`_lernapp/MENSCHEN.md`): LM-03 Prüfung des Wissenskurses, zuerst Reinheit und Gebet, mindestens zwei Konten, für die
Koran-Bedeutungen drei. LM-04 Werke und Ausgaben bestätigen; bis dahin zeigt die Verwaltung nur die Fundstelle. LM-09 Liste erlaubter
Alltagsformeln; bis dahin gesperrt. LM-13 Koran-Bedeutungen verfassen, Standard zwei Freigaben. LM-16 Sammlung von Bittgebeten, Standard keine.
LM-17 Kennzeichnung „Für Kinder geeignet“ je Lektion. LM-20 Prüfvermerk mit oder ohne Namen, Standard ohne. LM-31 Lehrkraft für die
Wurzeltabelle. LM-32 und LM-33 ältere Übersetzungen und fehlende Ausgaben, zurückgestellt.

Umfang des Wissenskurses beim Entwurf: etwa 28 Einheiten mit rund 1.400 Aussagen, geschätzt 200 Stunden für beide Personen zusammen. Verfasst hat
sie ein KI-Lauf aus gelieferten Passagen der benannten Werke, mit Beleg je Aussage. Lernstände sehen Prüfende nie (Art. 9 DSGVO); im Stand der
Lehrkraft, im Gruppenziel und in Bestenlisten zählt der Wissenskurs nicht (Auflage M-1).

<!-- /intern -->

## 1. Was wartet auf meine Prüfung? {#warteschlange}

Öffnen Sie [Religiöse Prüfung](/verwaltung/lernapp/religioes). Unter „Zu prüfen“ steht alles, was noch keine zwei Freigaben hat.

1. Suchen Sie sich eine Lektion aus. Ihre Aussagen und Fragen tragen dieselbe Kennung und stehen meist direkt darunter.
2. Tippen Sie bei einem Baustein auf „Prüfen“.

![Die Liste „Zu prüfen“ mit einem Baustein, seinen Freigaben und dem Link „Prüfen“](bild:lernapp-religioes-liste)

**Gut zu wissen**

- „0/2“ heißt: Noch niemand hat freigegeben. Bei „1/2“ fehlt noch eine Person.
- Steht „Unsicher“ dabei, passt eine Quelle vielleicht nicht ganz. Diese Bausteine stehen oben. Schauen Sie dort besonders genau hin.
- Sprechen Sie sich zu zweit ab, wer mit welcher Einheit beginnt. Die Reihenfolge der Freigaben ist egal.

## 2. Wie prüfe ich einen Baustein? {#pruefen}

Lesen Sie zuerst den „Inhalt“. Daneben stehen die „Fundstellen“: Werk, Kapitel, Ausgabe, Band und Seite. Schlagen Sie jede Stelle in Ihrem
eigenen Buch nach. Danach geben Sie unten auf der Seite „Ihr Urteil“ ab.

1. Setzen Sie bei jedem Beleg das Häkchen, wenn die Quelle stimmt.
2. Wählen Sie ein Urteil.
3. Tippen Sie auf „Urteil speichern“.

![Der Bereich „Ihr Urteil“ mit den Häkchen für die Belege, den drei Urteilen und dem Knopf „Urteil speichern“](bild:lernapp-religioes-urteil)

**Gut zu wissen**

- „In Ordnung – freigeben“ geht nur, wenn alle Häkchen gesetzt sind.
- Sie sehen nicht, ob und wie die andere Person geurteilt hat. So prüfen beide unabhängig.
- Sie haben es sich anders überlegt? Öffnen Sie den Baustein noch einmal und speichern Sie ein neues Urteil.

### Welches Urteil passt? {#urteile}

| Ihr Urteil                                                      | Wann                                                       | Was dann passiert                                                                    |
| --------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| „In Ordnung – freigeben“                                        | Wortlaut und Quellen stimmen                               | Zählt als eine von zwei Freigaben                                                    |
| „Unsicher oder Änderungsvorschlag – Rückfrage an die Redaktion“ | Etwas soll anders formuliert oder anders belegt sein       | Schreiben Sie Ihren Vorschlag dazu. Die Redaktion ändert, danach prüfen beide erneut |
| „Ablehnen“                                                      | Der Baustein ist falsch, ohne Quelle oder gehört nicht her | Schreiben Sie eine Begründung dazu. Der Baustein bleibt verborgen                    |

### Warum kann ich den Text nicht selbst ändern? {#nicht-aendern}

Wer einen Text ändert, gilt als sein Verfasser und darf ihn nicht mehr freigeben. Schreiben Sie Ihre Fassung deshalb in das Feld „Rückfrage oder
Änderungsvorschlag“. Die Redaktion übernimmt sie, und Sie können den neuen Text prüfen.

## 3. Wann erscheint etwas in der App? {#sichtbar}

- Zwei verschiedene Personen mit der Rolle „Religiöse Prüfung“ haben den Baustein freigegeben.
- Keine der beiden hat ihn geschrieben oder geändert.
- Beide haben jeden Beleg am eigenen Buch geprüft.
- Seitdem hat sich nichts geändert. Schon ein anderes Wort setzt beide Freigaben zurück.

Eine Lektion ist erst geprüft, wenn alle ihre Bausteine geprüft sind. Die Administration kann keine Freigabe geben und keine ersetzen.

### Was heißt „Entwurf zur Prüfung“ in der App? {#entwurf}

Zurzeit zeigt die App auch Lektionen, die Sie noch nicht geprüft haben. Sie tragen dann den Hinweis „Entwurf zur Prüfung“. Dort steht auch, dass
es keine geprüfte Lehrmeinung ist. Das ist eine Vorschau auf Zeit, damit Sie die Lektionen so sehen, wie Lernende sie sehen.

### Etwas soll sofort aus der App {#einwand}

1. Öffnen Sie den Baustein in der [religiösen Prüfung](/verwaltung/lernapp/religioes). Ist er schon geprüft, steht er unter „Freigegeben“.
2. Wählen Sie „Ablehnen“ oder „Unsicher oder Änderungsvorschlag“ und schreiben Sie den Grund dazu.
3. Tippen Sie auf „Urteil speichern“.

Die ganze Lektion verschwindet sofort, auch als Entwurf. Hat jemand sie ohne Internet gespeichert, verschwindet sie dort, sobald das Gerät wieder
online ist.

### Was steht in der App über unsere Prüfung? {#pruefvermerk}

Über einer geprüften Lektion steht: „Nach hanefitischer Lehre; geprüft von zwei Gelehrten der Gemeinde am“ und das Datum. Ihre Namen stehen
nicht dort. Zu jeder Aussage können Lernende mit „Quelle zeigen“ nachsehen, woher sie kommt.

## 4. Die Wörter in „Koran-Arabisch verstehen“ {#koran-arabisch}

Die Bedeutungen der Wörter schreibt nur ein Mensch, kein Computer. Dieser Teil der App bleibt ohne Übungen, bis es sie gibt.

1. Schreiben Sie die Bedeutung unter [Koran & Hadith](/verwaltung/koran). Wie das geht, steht im Band [Imam und
   Hoca](/verwaltung/hilfe/imam#wortbedeutungen).
2. Zwei andere Personen prüfen sie in der religiösen Prüfung.

**Gut zu wissen**

- Wer die Bedeutungen schreibt, kann sie nicht freigeben. Dafür braucht die Gemeinde also drei Personen.
- Zu hören sind dort nur Rezitationen, die Sie freigegeben haben.

## 5. Grüße und Formeln in den Sprachkursen {#formeln}

Auch in den Sprachkursen kommen Wörter mit religiösem Bezug vor, zum Beispiel in einem Gruß. Die App erkennt sie und hält sie zurück. Welche
erlaubt sind, steht in einer Liste. Sie ist ein Baustein für sich.

1. Öffnen Sie in der [religiösen Prüfung](/verwaltung/lernapp/religioes) die Liste erlaubter Alltagsformeln.
2. Prüfen Sie die Liste als Ganzes und setzen Sie das Häkchen.
3. Wählen Sie Ihr Urteil und tippen Sie auf „Urteil speichern“.

Bis zwei Personen die Liste freigegeben haben, fehlen diese Wörter und Sätze in der App.

## 6. Was macht die Lern-App nie? {#nie}

- Keine künstliche Intelligenz schreibt oder übersetzt Koranverse, Hadithe, Bittgebete oder die Texte der genannten Werke. Sie schreibt auch keine
  Wortbedeutungen zum Koran und keine Texte zum Tajwid.
- Keine Computerstimme liest Koran, Hadithe, Bittgebete oder den Wissenskurs vor.
- Es gibt keine Fatwas und keine Antworten auf persönliche Fragen.
- Arabischer Text aus dem Koran und aus Hadithen kommt nur aus festen Quelldateien, nie aus einem Entwurf.
- Gibt es keine freigegebene Übersetzung, steht dort „Übersetzung folgt“.
- Sie sehen nie, wer was lernt. Sie prüfen nur Inhalte.

## 7. Es klappt etwas nicht {#hilfe}

| Was ist los?                                                          | Das hilft                                                                                             |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Ein Baustein steht wieder auf „0/2“                                   | Der Text wurde geändert. Prüfen Sie ihn noch einmal                                                   |
| Ich kann nicht freigeben                                              | Ist bei jedem Beleg ein Häkchen? Steht „Von Ihnen verfasst“ dabei, müssen zwei andere Personen prüfen |
| Band oder Seite passen nicht zu meiner Ausgabe                        | „Unsicher oder Änderungsvorschlag“ wählen und die richtige Stelle dazuschreiben                       |
| Die Aussage sagt mehr als die Quelle                                  | „Unsicher oder Änderungsvorschlag“ oder „Ablehnen“ wählen                                             |
| Unter [Freigaben](/verwaltung/freigaben) steht kein Knopf „Freigeben“ | Dort auf „In der religiösen Prüfung der Lern-App prüfen“ tippen. Freigegeben wird nur hier            |

Fehlt Ihnen ein Buch oder eine Ausgabe, sprechen Sie mit dem Vorstand. Wie Sie sich anmelden, steht im Band [Imam und Hoca](/verwaltung/hilfe/imam).
