# Welle 25: Hände, die mithelfen, und Seiten, die mehr zeigen

Pfade ab `web/`, wo nicht anders genannt. Grundlage: drei Baupläne und ein Blick auf 40 Ansichten bei 820 und 1920 px.

## Schon erledigt (Leitung)

- Tablet-Runde: Zwischen 768 und 1023 px gilt im Zweifel die Anordnung des Telefons, nur größer (Organisationen, Mein Bereich, Vorstand,
  Kontakt, Urkunde, Gebetszeiten-Reiter, Gruppen-Arkade, Kartei). **Jede Abnahme prüft auch 820 px.**
- Eine Freitagspredigt steht nur sieben Tage groß auf der Seite (`frischeHutba`).
- Kleine Bausteine auf jeder Seite tragen `'use no memo'` (ADR 0055 „Flüssig“ Nr. 36).

## Regeln für alle Blöcke

- Neue Texte in de, tr und en in `messages/bereiche/*.json` (Verwaltung nur deutsch); `messages/neu-uebersetzt.json` trägt die Hauptsitzung nach.
- Nichts erfinden: Beispiele heißen Beispiel. Keine selbst formulierten religiösen Texte.
- Öffentliche Seiten bleiben statisch und unter 180 kB JavaScript.

**Nicht gebaut:** der Gruß im Tuch (Bohça). Die Grußkarte zeigt den Gruß sofort als Bild im Chat; ein Link, der sich erst öffnen muss, kann das nur
schlechter, und verschickte Links hängen an einer Adresse, die noch nicht feststeht (M-142).

## Block P: Dienstwand (Ehrenamt)

P1 baut das Fundament und die Verwaltung (Abschnitte 1 bis 6, 9, 10, 12), P2 danach Mein Bereich und den öffentlichen Abschnitt (7, 8, 11).

Pfade gelten ab `web`. Grundlage ist nur gelesener Code: Es wurde nichts gebaut, gestartet oder getestet.

### 1. Kern

Jeder Platz eines Dienstes hängt als umrissenes Gerät an der Wand. Sagt jemand zu, läuft die Farbe von unten hinein. Offene Umrisse sind die Plätze, die noch fehlen.

Drei Teile:
1. **Verwaltung** `/verwaltung/ehrenamt`: anlegen, wiederholen, absagen, sehen wer kommt, Liste zum Aushängen drucken.
2. **Mein Bereich** `/mein-bereich/ehrenamt`: die Wand der nächsten fünf Wochen, ein Tipp zum Zusagen, einer zum Absagen.
3. **Öffentlich**: ein kurzer Abschnitt „Mithelfen“ auf zwei vorhandenen Seiten, nur mit Zahlen.

**Name:** `src/components/unterricht/Werkzeugwand.tsx` gibt es schon (Geräte einer Unterrichtsgruppe). Hier heißt alles **Dienstwand**, CSS-Klassen beginnen mit `dienst`, Code liegt in `src/lib/ehrenamt/`.

### 2. Was schon da ist

| Vorhanden | Wo |
|---|---|
| Tabellen `dienst`, `dienst_eintrag` | `src/lib/db/schema/gemeinde.ts` Z. 118–144 |
| Recht `ehrenamt.bearbeiten` (Redaktion, Administration) | `src/lib/rechte/matrix.ts` |
| Adresse in drei Sprachen (`/mein-bereich/ehrenamt`, `/hesabim/gonullu`, `/my-account/volunteering`) | `src/i18n/routing.ts` Z. 147, Seite fehlt |
| Zeichnungen: Teekanne `tee`, Topf `kessel`, `schluessel`, `werkzeug`, `tuer` | `src/components/website/ornament/Dinge.tsx` |
| CSS für „nur vorgezeichnet“ | `src/app/gestaltung/koffer.css` Z. 171–183 |
| Zeilensperre beim letzten Platz | `src/server/actions/formulare/veranstaltungsanmeldung.tsx` (`.for('update')`) |
| Verwaltungsmuster | Hatim: `verwaltung/(geschuetzt)/hatim/**`, `src/server/actions/hatim.ts`, `src/server/queries/verwaltung/hatim.ts`, `src/lib/validierung/hatim.ts` |

**Es fehlen:** Zeichnungen für Besen und Stuhl, ein Funktionsschalter, alle Seiten und Actions, ein Symbol je Dienst in der Datenbank.

### 3. Migration 0026 (nötig, klein, nur additiv)

Datei `drizzle/migrations/0026_ehrenamt_dienste.sql`, Schema in `gemeinde.ts` mitziehen, mit `pnpm db:generate` erzeugen. Vorher prüfen, ob 0026 noch frei ist.

Neue Spalten an `dienst`:

| Spalte | Typ | Zweck |
|---|---|---|
| `symbol` | `text not null default 'handwerk'` | Gerät an der Wand |
| `serie` | `uuid null` | gemeinsame Kennung einer Wiederholung |
| `abgesagt_am` | `timestamptz null` | Dienst fällt aus, Zusagen bleiben erhalten |
| `ohne_konto` | `smallint not null default 0` | mündlich vergebene Plätze, nur eine Zahl, nie ein Name |

CHECKs:
- `symbol in ('tee','kueche','putzen','aufbau','schluessel','empfang','handwerk')`
- `ende > beginn`
- `plaetze between 1 and 30`
- `ohne_konto between 0 and plaetze`

Indizes: `dienst(status, beginn)`, `dienst(veranstaltung_id)`, `dienst(serie)`, `dienst_eintrag(benutzer_id)`.

- `text` mit CHECK statt neuem Enum, weil neue Enum-Werte in derselben Migrationstransaktion nicht benutzbar sind (siehe 0024 und `tests/integration/migrationen.test.ts`).
- `dienst_eintrag` bleibt unverändert. Es kommt keine Tabelle hinzu, die Zahl 134 im Migrationstest bleibt.
- Kein Feld „Ort“: Treffpunkt und Aufgabe stehen in `beschreibung`.

**Symbole** in `src/lib/ehrenamt/symbole.ts` (rein, ohne Datenbank):

| Symbol | Ding | de | tr | en |
|---|---|---|---|---|
| tee | `tee` | Tee | Çay | Tea |
| kueche | `kessel` | Küche | Mutfak | Kitchen |
| putzen | `besen` (neu) | Putzen | Temizlik | Cleaning |
| aufbau | `stuhl` (neu) | Aufbauen | Kurulum | Setting up |
| schluessel | `schluessel` | Aufschließen | Kapı açma | Opening up |
| empfang | `tuer` | Empfang | Karşılama | Welcome |
| handwerk | `werkzeug` | Handwerk | Tamirat | Repairs |

**Neue Zeichnungen:** `src/components/website/ornament/dinge/arbeit.tsx` mit `besen` und `stuhl`, eingetragen in `DINGE` (Grund `bg-minze`). Fläche 200 × 200, steht auf der Unterkante, Hilfen aus `dinge/form.tsx` (`Schatten`, `Glanz`, `Linie`), höchstens 12 Formen. Prüfstein: Beide sind als reiner Umriss bei 72 px erkennbar. Besen = Stiel, Bund, breite Borsten, schräg angelehnt. Stuhl = einfacher Holzstuhl in Dreiviertelsicht, niemand sitzt darauf.

### 4. Der letzte Platz

Datei `src/lib/ehrenamt/dienst.ts` (`server-only`). Die Regel gilt für **alle** Wege, die Plätze verändern: erst die Zeile `dienst` sperren, dann in einer **eigenen** Anweisung zählen.

```ts
export type Zusage = 'ok' | 'schon' | 'voll' | 'vorbei' | 'abgesagt' | 'weg' | 'grenze';

export async function sageZu(dienstId: string, benutzerId: string, jetzt = new Date()): Promise<Zusage> {
  return db.transaction(async (tx) => {
    const [d] = await tx.select().from(dienst)
      .where(and(eq(dienst.id, dienstId), eq(dienst.status, 'veroeffentlicht'))).for('update');
    if (!d) return 'weg';
    if (d.abgesagtAm) return 'abgesagt';
    if (d.beginn <= jetzt) return 'vorbei';
    const eintraege = await tx.select({ b: dienstEintrag.benutzerId }).from(dienstEintrag)
      .where(eq(dienstEintrag.dienstId, dienstId));
    if (eintraege.some((e) => e.b === benutzerId)) return 'schon';
    if (eintraege.length + d.ohneKonto >= d.plaetze) return 'voll';
    if ((await zaehleOffeneZusagen(tx, benutzerId, jetzt)) >= HOECHSTENS) return 'grenze'; // 12
    await tx.insert(dienstEintrag).values({ dienstId, benutzerId }).onConflictDoNothing();
    return 'ok';
  });
}
```

- **Nicht** als Unterabfrage in der sperrenden Anweisung zählen: Unter READ COMMITTED sähe sie den alten Stand. Die zweite Anweisung sieht nach dem Warten den Eintrag des anderen.
- `sageAb(dienstId, benutzerId)`: gleiche Sperre, löscht nur den eigenen Eintrag und nur vor Beginn. Ergebnis `'ok' | 'vorbei' | 'weg'`.
- `aendereDienst(...)`: gleiche Sperre. `plaetze` darf nie unter Zusagen + `ohneKonto` fallen, sonst Fehler `wenigerAlsZugesagt`.
- Bei Reihen alle Zeilen in einer Anweisung sperren, sortiert nach `beginn, id`. Das verhindert gegenseitiges Warten.
- Die Grenze von 12 offenen Zusagen je Konto verhindert, dass jemand alles reserviert. Zwei gleichzeitige Zusagen zu verschiedenen Diensten können sie um eins überschreiten. Das ist hinnehmbar.
- Überschneidende Dienste werden nicht verhindert.

### 5. Schalter

Neuer Schalter `ehrenamt`:
- `src/lib/funktionen-regeln.ts`: in `FUNKTIONEN`, `MIT_PERSONENDATEN`, `IN_VORFUEHRUNG_AN`. Nicht in `IN_PRODUKTION_AN`.
- `src/lib/validierung/einstellungen.ts`: `ehrenamt: z.boolean().optional()`.
- `src/lib/startklar/gemeinde.ts`: `NAMEN.ehrenamt = 'Ehrenamt: Dienste und Zusagen'`, `VORAUSSETZUNG.ehrenamt = 'eigener Baustein im Datenschutzhinweis und Löschfristen (M-…)'`.
- **Keine** Voraussetzung `konten`. Ohne Konten plant die Verwaltung trotzdem, trägt mündliche Zusagen als Zahl ein, und öffentlich steht der Weg zum Kontakt. Mein Bereich verlangt `konten` ohnehin selbst.
- `ModulFunktion` in `module.ts` um `'ehrenamt'` erweitern, dazu `AUS` in `src/components/verwaltung/uebersicht/sichtbarkeit.ts` und `ladeSchalter` in `src/server/queries/verwaltung/uebersicht.ts`.

Schalter aus: Verwaltungsseiten und Mein-Bereich-Seite antworten mit 404, Actions lehnen ab, öffentlich steht nichts.

### 6. Verwaltung

#### Dateien
- `src/app/[locale]/verwaltung/(geschuetzt)/ehrenamt/page.tsx`, `neu/page.tsx`, `[id]/page.tsx`
- `src/components/verwaltung/ehrenamt/DienstFormular.tsx` (Client), `Dienstliste.tsx`, `Dienstblatt.tsx` (Druck)
- `src/server/actions/ehrenamt.ts`, `src/server/queries/verwaltung/ehrenamt.ts`
- `src/lib/validierung/ehrenamt.ts`, `src/lib/ehrenamt/reihe.ts` (rein)
- `messages/verwaltung/ehrenamt.json` und Eintrag in `messages/verwaltung/index.ts`

#### Modul
`module.ts`: `{ schluessel: 'ehrenamt', pfad: '/verwaltung/ehrenamt', recht: 'ehrenamt.bearbeiten', icon: 'ehrenamt', gebaut: true, fach: 'betrieb', funktion: 'ehrenamt', name: 'ehrenamt.modul' }`, bei den anderen Modulen des Fachs `betrieb` einreihen. Symbol `HandHelping` in `shell/symbole.ts`. In `messages/verwaltung/sprungwand.json` unter `auch`: `"ehrenamt": "Dienst Helfer Teedienst Putzen Küche Dienstplan Görev"`. In `leer/LeerBild.tsx`: `['ehrenamt', { ding: 'werkzeug', glasur: 'bg-minze text-gruen-700' }]`.

#### Liste
1. `VerwaltungsKopf` mit Titel „Ehrenamt“. Einleitung ist die Auskunft: „In den nächsten 14 Tagen fehlen 5 Helfende bei 3 Diensten.“ oder „In den nächsten 14 Tagen fehlt niemand.“ Knopf „Dienst anlegen“, daneben „Liste drucken“.
2. Kommende acht Wochen, je Kalenderwoche eine h2 („Diese Woche“, „Nächste Woche“, danach „5. bis 11. Januar“).
3. Je Dienst eine Zeile mit `Listenreihe`/`ListenKarte` (`src/components/verwaltung/TabellenRahmen.tsx`) in allen Breiten: links das Gerät mit Füllstand, Titel als Link, darunter Tag und Uhrzeit, „3 von 5“, Termin, „Entwurf“ oder „Fällt aus“. Goldene Kante nur, wenn in sieben Tagen noch jemand fehlt.
4. Klappe „Später“ und Klappe „Vergangen“ (letzte vier Wochen).

Leer: `ListenLeer` mit „Noch kein Dienst. Legen Sie den ersten an, zum Beispiel den Teedienst.“ und dem Knopf.

#### Formular
Bausteine: `Rahmen`/`eingabe` aus `Feld.tsx`, `formabschnitt`, `Formulargriff`, `useOffen` für Übersetzungen. Aufbau wie `HatimFormular.tsx`.

- **Was:** sieben Bildtasten (echte Radios, mindestens 48 px, Bild und Wort), Titel (de Pflicht, höchstens 80; tr und en aufklappbar), Beschreibung (höchstens 300, Hinweis „Was ist zu tun, wo trifft man sich? Bitte keine Namen und Telefonnummern.“).
- **Wann:** Tag, von, bis. Liegt „bis“ vor „von“, endet der Dienst am nächsten Tag; der Satz „endet am nächsten Tag“ steht dann da. Gleiche Zeiten sind ein Fehler.
- **Wie viele:** Plätze (1 bis 30), „Davon schon mündlich zugesagt“ (Zahl).
- **Gehört zu:** Auswahl kommender Veranstaltungen, „kein Termin“ ist Vorgabe. `/neu?termin=<id>` belegt Termin, Tag und Uhrzeit vor.
- **Wiederholen** (nur beim Anlegen): einmal, jede Woche, alle zwei Wochen, dazu „bis“. Höchstens 26 Dienste. Unter dem Feld steht „Das ergibt 12 Dienste, der letzte am 14. März.“
- **Sichtbar:** „Gleich zeigen“ (Vorgabe) oder „Erst als Entwurf“.

**Wiederholung sind einzelne Zeilen**, keine Regel. Jeder Tag braucht eigene Zusagen und kann einzeln ausfallen. `baueReihe({ datum, von, bis, abstand, letzter })` rechnet mit `tagPlus` (`src/lib/lernen/termine.ts`) und `zeitpunkt` (`src/lib/gebetszeiten/naechstes.ts`), so bleibt 10 Uhr auch nach der Zeitumstellung 10 Uhr.

Beim Bearbeiten einer Reihe: „Nur diesen Dienst“ (Vorgabe) oder „Diesen und alle folgenden“. Bei „folgende“ werden Titel, Bild, Beschreibung, Uhrzeit, Plätze und Sichtbarkeit übernommen, nie der Tag. Ein geänderter Tag ergibt den Feldfehler `tagNurEinzeln`. Scheitert ein Dienst der Reihe an `wenigerAlsZugesagt`, wird nichts gespeichert, der Fehler nennt den Tag.

#### Detailseite `[id]`
Zuerst der Stand („3 von 5, 2 fehlen noch“) mit der Wand dieses Dienstes, dann das Formular, dann:
- **Wer kommt:** Zahl sofort, Namen erst nach „Namen anzeigen“ (`?namen=1`) mit Audit `ehrenamt.namen_gelesen`. Je Name „Austragen“ mit Rückfrage, für Menschen, die angerufen haben. Mündliche Zusagen stehen als „2 ohne Konto“.
- **Fällt aus:** Knopf mit Rückfrage, bei Reihen auch „alle folgenden“. Danach „Doch nicht ausfallen lassen“.
- **Löschen:** nur Entwurf ohne Zusagen.

Auf `verwaltung/(geschuetzt)/veranstaltungen/[id]/page.tsx` kommt in die Aktionszeile ein Textlink „Helfende suchen“ zu `/verwaltung/ehrenamt/neu?termin=<id>`, nur mit Recht und Schalter.

#### Actions (`src/server/actions/ehrenamt.ts`)
`legeDienstAn`, `speichereDienst`, `setzeAusfall`, `trageAus`, `loescheDienst`. Reihenfolge überall: Schalter, dann `verlangeRecht('ehrenamt.bearbeiten')` (prüft Sitzung, zweiten Faktor und Recht), zod, Transaktion mit Sperre und `protokolliere(...)`, danach `inhaltGeaendert(TAG.dienste)` und `refresh()` oder `redirect`.

Audit in `src/lib/audit/index.ts`: neu `ehrenamt.namen_gelesen`, `ehrenamt.ausgetragen`; sonst die vorhandenen `inhalt.*` mit `zielTyp: 'dienst'`. Texte in `messages/verwaltung/audit.json`, Zuordnung in `src/server/queries/verwaltung/audit.ts`.

#### Nachricht an Zugesagte
Fällt ein kommender Dienst aus oder ändert sich seine Zeit, bekommt jede zugesagte Person genau eine Mail je Vorgang: neue Vorlage `konto-dienst` in `src/lib/mail/konto-vorlagen.ts` (`KONTO_MAIL_SCHLUESSEL`: `dienst`), Texte in `messages/bereiche/konto.json`. Geplant in derselben Transaktion mit `planeKontoMail`, versendet mit `after(() => versendeOffeneMails())`. Die Mail nennt weder Dienst noch Namen, nur den Link. Die Verwaltung liest danach „4 Personen bekommen eine E-Mail.“ In der Vorführung geht keine Mail hinaus (`.invalid`), dort steht „In der Vorführung geht keine E-Mail hinaus.“

#### Druck: die Liste an der Wand
`Dienstblatt` steht auf der Listenseite als `hidden print:block`, ausgelöst mit `src/components/website/gebetszeiten/DruckKnopf.tsx`. A4 hoch, nächste vier Wochen, nach Tagen: Uhrzeit, Dienst, je freiem Platz eine leere Linie zum Eintragen, je belegtem „vergeben“. **Keine Namen aus der Datenbank.** Nur Strich, keine Flächen. Fußzeile: „Eingetragen? Bitte im Büro Bescheid sagen, damit die Zahl auf der Website stimmt.“

### 7. Mein Bereich

#### Dateien
- `src/app/[locale]/(konto)/mein-bereich/ehrenamt/page.tsx` (`export const instant = false`, `await connection()`, `verlangeMeinBereich(locale)`, Schalter aus oder Kinderkonto: `notFound()`)
- `src/components/mein-bereich/ehrenamt/Dienstwand.tsx` (Server), `Dienstplatz.tsx` (Client, je Dienst)
- `src/server/queries/mein-bereich/ehrenamt.ts`, `src/server/actions/dienst.ts`
- `src/app/gestaltung/dienstwand.css`, geladen von `Dienstplatz.tsx` und `Mithelfen.tsx`
- `messages/bereiche/ehrenamt.json` und Eintrag in `messages/bereiche/index.ts`

#### Navigation
`eintraege.ts`: `BereichSchluessel` und `BereichFunktion` um `ehrenamt` erweitern, Eintrag vor `lesezeichen` mit `rollen: []`, `ohneKind: true`, `funktion: 'ehrenamt'`. In `VORRANG` **hinter** `konto`: Die Telefonleiste hat nur fünf Fächer, „Konto“ darf nicht herausfallen. `MeinBereichRahmen.tsx`: `BEREICH_ICON` und Funktionsliste in `bereichLage`. `Gegenstaende.tsx`: Gegenstand `ehrenamt` (Besen und Eimer, 120 × 120), Glasur `bg-minze text-gruen-800`. Texte `meinBereich.nav.ehrenamt` und `meinBereich.nav.kurz.ehrenamt`.

#### Aufbau
Dienste der nächsten 35 Tage, höchstens 40, nach Tagen (h2 „Samstag, 27. Dezember“). Je Dienst:
1. Die Reihe der Geräte an Haken, je Platz eines (4,5 rem, umbrechend). Bei mehr als sechs Plätzen ein großes Gerät, das bis zum Anteil gefüllt ist.
2. Titel (h3), Uhrzeit, Termin als Link, Beschreibung.
3. Der Stand als Satz: „2 Plätze frei“, „Alle da“ oder „Sie sind dabei“.
4. Ein Knopf (56 px): „Ich mache mit“ (grün gefüllt) oder „Doch nicht“ (Umriss). Der zugängliche Name nennt Dienst und Tag.

Reihenfolge der Plätze: zuerst andere und mündliche, dann der eigene mit kleinem Goldstern und dem Wort „Sie“, dann die leeren. **Namen anderer erscheinen nie.** Abgesagte Dienste sieht nur, wer zugesagt hatte: durchgestrichene Uhrzeit und „Fällt aus“.

#### Füllen: Technik
Bis zu 40 Dienste mit je sechs Plätzen wären als ganze Zeichnungen zu viel HTML. Deshalb stehen die Zeichnungen **einmal** je vorkommendem Symbol als `<symbol>` auf der Seite, in zwei Fassungen, und jeder Platz verweist mit `<use>` darauf (`<use>` wird schon in `src/components/website/moschee/Dingbild.tsx` benutzt):

```tsx
<svg width="0" height="0" className="absolute" aria-hidden>
  <symbol id="dienst-tee" viewBox="0 0 200 200">{formen}</symbol>
  <symbol id="dienst-tee-umriss" viewBox="0 0 200 200"><g className="dienst-umriss">{formen}</g></symbol>
</svg>
<span className="dienst-geraet" data-voll={voll || undefined}>
  <svg viewBox="0 0 200 200" aria-hidden><use href="#dienst-tee-umriss" /></svg>
  <svg viewBox="0 0 200 200" aria-hidden className="dienst-farbe"><use href="#dienst-tee" /></svg>
</span>
```

`formen` kommt aus `dingFormen(name)` in `Dinge.tsx`. Die Klasse `dienst-umriss` sitzt **im** Symbol, denn Auswahlen von außen greifen in `<use>` nicht. Die Regeln für `.dienst-umriss :is(path, circle, ellipse)` sind die aus `koffer.css` Z. 171–183. Das Verstecken des Vorrats über `width/height 0`, nicht über `display: none`.

```css
.dienst-farbe { position: absolute; inset: 0; clip-path: inset(100% 0 0 0); }
.dienst-geraet[data-voll] .dienst-farbe { clip-path: inset(0); }
@media (prefers-reduced-motion: no-preference) {
  .dienst-farbe { transition: clip-path 0.6s var(--ease-eintritt); }
}
```
Kein Keyframe, also kein Eintrag im Register von `bewegung-regeln.test.ts`. Für den Anteil ab sieben Plätzen setzt das Element `--stand` und nutzt `inset(calc(100% - var(--stand)) 0 0 0)`.

#### Zusagen: Ablauf
`src/server/actions/dienst.ts`, eine Action `schalteDienst(vorher, fd)` mit `dienstId` und `will = 'zu' | 'ab'`:
1. `verlangeKontenAktion()`, `funktionAn('ehrenamt')`, `verlangeKontoRecht()` (prüft Sitzung und Pflicht-Faktor), `istKind` lehnt ab.
2. zod, dann `sageZu` oder `sageAb`. Die Benutzerkennung kommt immer aus der Sitzung, nie aus dem Formular.
3. `inhaltGeaendert(TAG.dienste)`, `refresh()`, Rückgabe des Ergebnisses.

`Dienstplatz.tsx` nutzt `useActionState` und gibt die Action **direkt** an `<form action>`. So geht es auch ohne Skript. Sofortige Antwort ohne Zusatzzustand: Solange `laeuft`, zeigt die Reihe den gewünschten Stand. Sagt der Server „voll“, läuft die Farbe zurück, und der Satz „Der letzte Platz ist gerade vergeben.“ steht in `role="status"`. Verschwindet der Knopf, bekommt dieser Satz den Fokus.

Weniger als 24 Stunden vor Beginn steht nach dem Absagen: „Es ist bald so weit. Bitte sagen Sie auch in der Gemeinde Bescheid.“ mit Link zum Kontakt.

#### „Was ansteht“
`src/components/mein-bereich/anstehend.ts`: eigene Zusagen in `alleEigenen` einreihen (`schluessel: 'dienst-<id>'`, Zeitraum, `href` auf die Wand mit `#dienst-<id>`), ohne abgesagte. Nur bei eingeschaltetem Schalter und nicht für Kinder.

#### Wer kein Konto hat
- Öffentlich führt „Ohne Konto? Sagen Sie uns Bescheid.“ zu `/kontakt`.
- In der Moschee hängt die gedruckte Liste mit leeren Linien.
- Die Verwaltung trägt beides als Zahl bei „schon mündlich zugesagt“ ein. Die Wand füllt sich dadurch genauso.

### 8. Öffentlich

Ein Baustein `src/components/website/veranstaltungen/Mithelfen.tsx` (nur Server, kein neues JavaScript), zwei Stellen, jede Sache steht einmal:

| Seite | Zeigt | Platz |
|---|---|---|
| `/veranstaltungen/[slug]` | Dienste **dieses** Termins | rechte Spalte, nach `#anmeldung`, vor „Veranstalter“ |
| `/veranstaltungen` | Dienste **ohne** Termin, nächste 14 Tage | nach der Liste, vor `JahrVerweis` |

Inhalt: Überschrift „Mithelfen“, je Symbol ein Umriss mit Wort und Zahl („Tee: 3 Plätze frei“), darunter der Weg. Sind Konten an: Knopf „Mithelfen“ zur Anmeldung mit Rücksprung, dazu „Ohne Konto? …“. Sind Konten aus: nur der Weg zum Kontakt. Ist nichts frei, fehlt der ganze Abschnitt.

**Nur das feste Wort des Symbols erscheint, nie der eingegebene Titel.** So kann kein Name aus einem Titel öffentlich werden, und es gibt immer eine türkische Fassung.

`src/server/queries/ehrenamt.ts`: `ladeFreiePlaetze()` mit `'use cache: remote'`, `cacheLife('hours')`, `cacheTag(TAG.dienste)`, ohne Datenbank `[]`. Rückgabe nur `{ symbol, veranstaltungId, einmalig, beginn, frei }`. Bedingungen: veröffentlicht, nicht abgesagt, kommend, `frei > 0`, und die Veranstaltung ist entweder leer oder selbst öffentlich (veröffentlicht, nicht im Papierkorb).

Zuordnung in `src/lib/ehrenamt/oeffentlich.ts` (rein, getestet):
- einmalige Veranstaltung: alle kommenden Dienste (auch Aufbau am Vortag)
- wiederkehrende Veranstaltung: nur Dienste am selben Berliner Kalendertag wie das gezeigte Vorkommen
- gleiche Symbole werden zusammengezählt

`TAG.dienste = 'dienste'` in `src/lib/cache/tags.ts`, auch in `START_TAGS`.

Link zur Anmeldung: `vorfuehrung() ? '/verwaltung/anmelden' : pfadFuer({ pathname: '/anmelden', query: { weiter: pfadFuer('/mein-bereich/ehrenamt', sprache) } }, sprache)`. Wer schon angemeldet ist, landet direkt auf der Wand.

In der Vorführung steht neben der Überschrift „Beispiel“ / „Örnek“, damit niemand die Zahlen für echt hält.

### 9. Beispieldaten für die Vorführung

`scripts/beispielbetrieb.ts`, neue Funktion `beispieldienste(db, konten)`, aufgerufen am Ende von `beispielbetrieb`. Konten: die fünf übergebenen Kennungen, dazu `eltern@beispiel.invalid` und `lehrkraft@beispiel.invalid` per Abfrage. Keine neuen Personen. Den Kopfkommentar der Datei („nichts erscheint öffentlich“) anpassen.

| Titel de / tr | Symbol | Rhythmus | Plätze | Stand der ersten Woche |
|---|---|---|---|---|
| [Beispiel] Teedienst / [Örnek] Çay görevi | tee | wöchentlich, 12-mal | 4 | 2 Zusagen, davon Eltern-Konto |
| [Beispiel] Putzen / [Örnek] Temizlik | putzen | wöchentlich, 12-mal | 3 | leer |
| [Beispiel] Küche / [Örnek] Mutfak | kueche | alle zwei Wochen, 6-mal | 5 | voll, davon 2 ohne Konto |
| [Beispiel] Aufschließen / [Örnek] Kapı açma | schluessel | einmal | 1 | leer, für „letzter Platz“ |
| [Beispiel] Regal reparieren / [Örnek] Raf tamiri | handwerk | einmal | 2 | fällt aus, Eltern-Konto hatte zugesagt |
| [Beispiel] Stühle aufbauen / [Örnek] Sandalye dizme | aufbau | am nächsten veröffentlichten Termin | 8 | 3 Zusagen, zeigt den Füllstand |

Alle Zeiten relativ zum Bautag. Zwölf Wochen, weil die Testadresse zwischen zwei Auslieferungen altert (ADR 0052 Nr. 10).

### 10. Datenschutz und Löschen

- Auskunft: `exportiereKontodaten` in `src/server/queries/konto.ts` um `dienste` ergänzen (Titel, Beginn, eingetragen am). `dienst_eintrag` fehlt dort bisher.
- Löschlauf `src/lib/loeschen/gemeinde.ts`: `GEMEINDE_FRISTEN.dienstZusageTage = 90` (Zusagen nach dem Ende), `dienstMonate = 12` (Dienst selbst). Beides ist ein Vorschlag, bis der Vorstand entscheidet. Kontolöschung nimmt Zusagen schon heute mit (`on delete cascade`).
- Entwürfe fortschreiben: `docs/recht/entwuerfe/loeschkonzept.md` L-29, `verarbeitungsverzeichnis-ergaenzung.md` ab Z. 322, `datenschutz-v2-bausteine.md` Z. 282 (eigener Baustein).
- Eigene Zusagen stehen nicht im Audit-Log. `eingetragen_am` genügt.

### 11. Zustände

| Zustand | Verwaltung | Mein Bereich | Öffentlich |
|---|---|---|---|
| Leer | `ListenLeer` mit Knopf | „Zurzeit fehlt niemand. Neue Dienste stehen hier.“ | Abschnitt fehlt |
| Alles voll | „fehlt niemand“ | alle Geräte farbig, „Alle da“, kein Knopf | Abschnitt fehlt |
| Letzter Platz weg | entfällt | Satz, Farbe läuft zurück | Zahl nach dem nächsten Aufbau richtig |
| Fehler | `Meldung` und Feldfehler, Eingaben bleiben | „Das hat nicht geklappt. Bitte noch einmal.“ | Abfrage leer, Seite steht |
| Ohne Skript | Formulare gehen, Vorschau der Reihe fehlt | Zusagen und Absagen gehen mit Seitenaufbau | gleich |
| Reduzierte Bewegung | – | Farbe ist sofort da | – |
| Nacht | Tokens | Platte `minzbuehne`, `--futter: var(--minzgrund)`, `--strich: var(--color-tinte)`, `text-tinte` | Umrisse auf Seitengrund, `--futter: var(--color-papier)` oder Grund der Spalte |
| Druck | `Dienstblatt` | Liste ohne Knöpfe, Umriss und Satz, Tagwerte | Abschnitt ohne Knopf |

Den Token für den Seitengrund beim Bau in `globals.css` nachsehen.

### 12. Texte

`messages/bereiche/ehrenamt.json`, Namensraum `ehrenamt`. Englisch ist Pflicht für `pnpm sprachen:pruefen`.

| Schlüssel | de | tr | en |
|---|---|---|---|
| titel | Mithelfen | Gönüllü ol | Help out |
| nav / kurz | Dienste | Görevler | Tasks |
| einleitung | Jeder Umriss ist ein freier Platz. | Her boş çizim bir boş yer demek. | Each outline is an open place. |
| zusagen | Ich mache mit | Ben yaparım | I’ll help |
| absagen | Doch nicht | Vazgeçtim | Not after all |
| frei | {n, plural, one {1 Platz frei} other {# Plätze frei}} | {n} boş yer | {n, plural, one {1 place open} other {# places open}} |
| voll | Alle da | Kadro tamam | All set |
| dabei | Sie sind dabei | Siz de varsınız | You are in |
| sie | Sie | Siz | You |
| zurueck | Sie sind nicht mehr eingetragen. | Kaydınız silindi. | You are no longer signed up. |
| faelltAus | Fällt aus | İptal | Cancelled |
| geradeVoll | Der letzte Platz ist gerade vergeben. | Son yer az önce doldu. | The last place has just been taken. |
| vorbei | Dieser Dienst hat schon begonnen. | Bu görev başladı. | This task has already started. |
| grenze | Sie haben schon 12 Dienste übernommen. Das reicht erst einmal. | Zaten 12 görev aldınız. Şimdilik bu yeter. | You already have 12 tasks. That is plenty for now. |
| kurzVorher | Es ist bald so weit. Bitte sagen Sie auch in der Gemeinde Bescheid. | Az zaman kaldı. Lütfen cemiyete de haber verin. | It starts soon. Please tell the community as well. |
| leer | Zurzeit fehlt niemand. Neue Dienste stehen hier. | Şu anda eksik yok. Yeni görevler burada görünür. | Nobody is needed right now. New tasks appear here. |
| ohneKonto | Ohne Konto? Sagen Sie uns Bescheid. | Hesabınız yok mu? Bize haber verin. | No account? Let us know. |
| fehler | Das hat nicht geklappt. Bitte noch einmal. | Olmadı. Lütfen tekrar deneyin. | That did not work. Please try again. |
| beispiel | Beispiel | Örnek | Sample |

Mail `konto.mails.dienst`:
- de: Betreff „Ihr Dienst hat sich geändert“. Text „Ein Dienst, für den Sie zugesagt haben, fällt aus oder hat eine andere Zeit.“ Knopf „Dienste ansehen“. Hinweis „Diese E-Mail enthält keine Namen.“
- tr: Betreff „Göreviniz değişti“. Text „Katılacağınız bir görev iptal oldu veya saati değişti.“ Knopf „Görevlere bak“. Hinweis „Bu e-posta isim içermez.“
- en: Betreff „Your task has changed“. Text „A task you signed up for was cancelled or moved to another time.“ Knopf „See tasks“. Hinweis „This email contains no names.“

### 13. Reihenfolge beim Bauen

1. Migration, Schema, `symbole.ts`, `reihe.ts`, `dienst.ts`, Tests dazu
2. Schalter an allen Stellen (TypeScript zeigt fehlende `Record`-Einträge)
3. Zeichnungen Besen und Stuhl, `dienstwand.css`, Geräteprobe mit `<use>` in Chromium, WebKit und Firefox **vor** dem Rest
4. Verwaltung mit Druckliste und Mail
5. Mein Bereich und „Was ansteht“
6. Öffentlicher Abschnitt
7. Beispieldaten, Export, Löschlauf, Rechtsentwürfe
8. Handbuch `docs/handbuch/ehrenamt.md`, Fortschreibung in ADR 0055, Punkte in `_lauf/MENSCHEN.md`

Schritte 4 und 5 können zwei Leute parallel bauen, wenn 1 bis 3 stehen.

### 14. Tests

**Neu**
- `tests/unit/ehrenamt-reihe.test.ts`: Zeitumstellung, über Mitternacht, höchstens 26, Enddatum einschließlich
- `tests/unit/ehrenamt-oeffentlich.test.ts`: einmalig, Serie, Summen je Symbol, ohne Termin
- `tests/unit/ehrenamt-symbole.test.ts`: TS-Liste gleich CHECK in der Migration, jedes Symbol hat ein Ding und drei Texte
- `tests/integration/ehrenamt.test.ts` (Vorbild `hatim.test.ts`): alle Ergebnisse von `sageZu` und `sageAb`, Plätze verringern, Reihe ändern, Mail einmal je Person
- `tests/integration/ehrenamt-sperre-postgres.test.ts` (Vorbild `wartung-sperre-postgres.test.ts`, nur mit `TEST_PG_URL`): 20 gleichzeitige Zusagen auf einen Platz. PGlite hat nur eine Sitzung und kann das nicht zeigen.
- `tests/e2e/ehrenamt.spec.ts`: Telefon und Rechner, mit und ohne Skript, axe

**Anpassen**
- `tests/integration/verwaltung/rechte-matrix-gemeinde.test.ts` (`MODULE`, `TABELLEN`, Fälle je Action)
- `tests/integration/rechte-matrix-mitglieder.test.ts` (Liste aller Action-Dateien)
- `tests/unit/sprungwand.test.ts` verlangt den Text unter `auch`
- `funktionen`, `ohne-konten`, `loeschen-gemeinde`, `mein-bereich-anstehend`, `konto-export-lernende`

### 15. Abnahme

1. Zwanzig gleichzeitige Zusagen auf den letzten Platz ergeben genau einmal `ok` und einen Eintrag (PostgreSQL).
2. Eine Zusage zeigt das gefüllte Gerät, bevor die Antwort des Servers da ist, und bleibt nach dem Neuladen gefüllt.
3. Mit abgeschaltetem JavaScript lässt sich zusagen und wieder absagen.
4. Im HTML von Mein Bereich und der öffentlichen Seiten steht kein Name und keine Kennung anderer Personen.
5. Öffentlich erscheint kein eingegebener Titel, nur Symbolwort und Zahl.
6. Ist kein Platz frei, fehlt der Abschnitt „Mithelfen“ samt Überschrift.
7. Ein Dienst zu einer Veranstaltung im Papierkorb erscheint nirgends öffentlich.
8. `/veranstaltungen` und `/veranstaltungen/[slug]` laden kein zusätzliches JavaScript und bleiben unter 180 kB.
9. Ein Kinderkonto sieht den Bereich nicht, die Adresse antwortet mit 404, die Action lehnt ab.
10. Ein Konto ohne `ehrenamt.bearbeiten` wird von jeder Action der Verwaltung abgelehnt.
11. Namen erscheinen in der Verwaltung erst nach „Namen anzeigen“, und jeder Abruf steht im Protokoll.
12. Plätze lassen sich nicht unter die Zahl der Zusagen senken.
13. Eine wöchentliche Reihe über den 28. März 2027 behält ihre Uhrzeit.
14. Fällt ein Dienst aus, sieht die zugesagte Person „Fällt aus“, und es liegt genau eine Mail im Ausgang.
15. Die Telefonleiste zeigt höchstens fünf Fächer, „Konto“ ist dabei.
16. Bei 390 px gibt es kein seitliches Rollen, alle Knöpfe sind mindestens 48 px hoch.
17. Alle sieben Geräte sind als Umriss bei Tag und Nacht zu erkennen, Text hat mindestens 4,5:1.
18. Bei reduzierter Bewegung wechselt der Stand ohne Übergang.
19. Die gedruckte Liste zeigt je freiem Platz eine leere Linie und keinen Namen.
20. Schalter aus: Verwaltung und Mein Bereich 404, öffentlich nichts, Actions abgelehnt.

### 16. Bewusst nicht gebaut

- eigene öffentliche Seite für Dienste
- Namen anderer in Mein Bereich, auch nicht auf Wunsch
- Punkte, Bestenliste, Stundenzählung, Urkunden
- Tauschbörse, Chat, Warteliste
- Erinnerungen per Mail oder Push. „Was ansteht“ zeigt die eigenen Dienste.
- Wiederholungsregel je Dienst (RRULE), eigene Symbole hochladen, Ziehen und Ablegen
- Formular für Helfende ohne Konto: Das wäre eine neue Sammlung von Personendaten. Kontakt, Telefon und Liste genügen.
- Dienste für Kinder

**Risiken**

- Technik nicht erprobt: Das Füllen über <symbol> und <use> mit der Klasse im Symbol wurde nur am Code überlegt, nicht im Browser gesehen. Deshalb zuerst eine Probe in Chromium, WebKit und Firefox. Rückfall: eine ganze Zeichnung je Dienst mit Füllstand statt eines Geräts je Platz.
- Falsch gezählter letzter Platz: Wer in derselben Anweisung sperrt und zählt, sieht unter READ COMMITTED den alten Stand. Erst sperren, dann in einer zweiten Anweisung zählen. PGlite hat nur eine Sitzung und deckt den Fehler nicht auf, der Test braucht TEST_PG_URL.
- Migrationsnummer 0026 kann durch parallele Arbeit belegt sein. Vor dem Erzeugen Ordner und _journal.json prüfen.
- Gemeinsam genutzte Dateien (module.ts, eintraege.ts, tags.ts, konto.json, mein-bereich.json, die index.ts der Texte) ändern gerade auch andere. Klein ändern, mit Pfadangabe committen.
- Namensverwechslung: src/components/unterricht/Werkzeugwand.tsx gibt es schon und meint etwas anderes. Überall Dienstwand und Klassen mit dienst… verwenden.
- Die öffentliche Zahl kann kurz veralten: Sie erneuert sich nach jeder Änderung über TAG.dienste, sonst stündlich. Entscheidend bleibt die Prüfung beim Zusagen.
- Vorführung: Jede Instanz hat ihre eigene Datenbank. Eine Zusage kann nach einem Instanzwechsel verschwunden sein, und die öffentliche Zahl kann abweichen (ADR 0052 Nr. 3 und 10).
- Erfundene Zahlen wirken echt: Beispieldienste erscheinen auf der Testadresse öffentlich. Ohne das Wort Beispiel neben der Überschrift sähe es aus, als suche die Gemeinde wirklich Helfende.
- Produktion: Der Schalter ist aus, und solange Konten aus sind, kann niemand online zusagen. Dann bleiben Planung, Zahl, Kontakt und gedruckte Liste.
- Freitext: Jemand schreibt einen Namen oder eine Telefonnummer in Titel oder Beschreibung. Öffentlich erscheint nur das Symbolwort, in Mein Bereich wäre der Text aber sichtbar. Ein Hinweis steht am Feld.
- Telefonleiste mit fünf Fächern: Steht ehrenamt in VORRANG vor konto, verlieren Eltern, die auch unterrichten, den Weg zum Konto.
- Wiederkehrende Veranstaltung: Dienste am Vortag (Aufbau) erscheinen bei Serien nicht auf der Terminseite, nur am selben Kalendertag. Das ist gewollt, sollte aber im Handbuch stehen.
- Nachtfassung der Platte: Umrisse auf dunklem Minzgrund brauchen helle Striche. Zeichnungen mit dunklen Linien (Griff der Teekanne) im Browser prüfen.

**Für Menschen**

- Vorstand: Welche Dienste gibt es wirklich, wie viele Menschen braucht jeder, und wer pflegt die Liste? Bis dahin gibt es nur gekennzeichnete Beispiele.
- Vorstand: Sollen freie Plätze öffentlich auf der Website stehen oder nur für angemeldete Mitglieder?
- Vorstand und Datenschutzbeauftragte: Wie lange bleiben Zusagen gespeichert? Vorschlag: 90 Tage nach dem Dienst, der Dienst selbst 12 Monate.
- Datenschutzbeauftragte und Rechtsberatung: eigener Baustein Ehrenamt im Datenschutzhinweis, bevor der Schalter in der Produktion angeht. Dazu Rechtsgrundlage und Vertraulichkeit derer, die Namen sehen.
- Vorstand: Dürfen Jugendliche unter 16 Dienste übernehmen? Gebaut wird es ohne Kinderkonten.
- Vorstand: Wer trägt die Zusagen von der gedruckten Liste als Zahl in die Verwaltung ein, und wie oft?
- Muttersprachlich lesen: türkische und englische Texte der Dienstwand und der Mail, vor allem Ben yaparım, Vazgeçtim und Kadro tamam.

## Block Q: Karalama, das Übungsblatt der Elifbe

### A1. Was der Mensch erlebt

1. „Nachspuren“ öffnen. Unter dem Zeichenfeld liegt eine Zeile Papier: „Hier steht gleich dein erster Buchstabe.“
2. Beim Ziehen schreibt schon die Feder. Ein richtiger Zug **bleibt stehen**, in der eigenen Handschrift über der blassen Vorlage.
3. Ist der Buchstabe fertig, fliegt er klein in die Zeile, von rechts nach links.
4. Nach 8 Buchstaben ist die Runde zu Ende. Statt Sternen erscheint das ganze Blatt mit allen bisherigen Zeilen.
5. Nach rund 26 Buchstaben (gerechnet 18 bis 34, also drei bis vier Runden) ist das Blatt voll. Ein Rand in Tiefgrün mit goldener Doppellinie legt sich darum. Dann: als Bild sichern, drucken, neues Blatt.

### A2. Reihenfolge wegen der anderen Trupps

- Buchstabenschloss: ändert gerade `messages/bereiche/elifbe.json` (nur `lektion.*`) und das Register in `tests/unit/bewegung-regeln.test.ts`. **Erst nach dessen Commit** dort einfügen. Karalama berührt nur `ueben.*` und hängt einen Registereintrag an.
- Lern-App-Nachspuren (`src/components/lernapp/aufgaben/Nachspuren.tsx`, `aufgabe.css`): **nicht anfassen.** `src/lib/elifbe/karalama.ts` bleibt frei von React, next-intl und Alphabet, damit die Lern-App sie später nutzen kann. Anschlussstelle dort: Züge in `ende()` sammeln, bei `fertig('gezeichnet')` `legeAb()` rufen, Kästen und Punkte aller Buchstaben mitgeben. Nicht in dieser Runde.

### A3. Der Kern: neue Datei `src/lib/elifbe/karalama.ts`

Reine Rechnung, keine Importe. Diese Fassung ist gelaufen, nur noch typisieren:

```ts
/** An den Amiri-Umrissen gemessen; die Hoca bestätigt Winkel und Strichfolge (MN-07). Einheiten der Schrift, Winkel in Grad. */
export const FEDER = { breite: 70, winkel: 75, kante: 25 };
/** Blatt im Seitenverhältnis A4 */
export const BLATT = { b: 1240, h: 1754, links: 170, rechts: 1070, linie: 380, abstand: 214, zeilen: 6, mass: 0.33, luecke: 30 };
/** Die Feder wird trockener und taucht nach fünf Buchstaben neu ein. */
export const TINTE = [0.95, 0.87, 0.79, 0.71, 0.63];

/** Fingerspur → gleiche Schritte, dreimal gemittelt, ganze Zahlen [x,y,x,y,…] */
export function glaette(spur: Punkt[], schritt = 28): number[] {
  if (spur.length < 2) return spur.flat().map(Math.round);
  let a = spur[0]!, rest = 0;
  const p = [a];
  for (const b of spur.slice(1)) {
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (d > 0 && rest + d >= schritt) {
      const t = (schritt - rest) / d;
      a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      p.push(a);
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      rest = 0;
    }
    rest += d;
    a = b;
  }
  p.push(spur.at(-1)!);
  let q = p;
  for (let n = 0; n < 3; n++)
    q = q.map((m, i) => { const v = q[i - 1], w = q[i + 1];
      return v && w ? [(v[0] + 2 * m[0] + w[0]) / 4, (v[1] + 2 * m[1] + w[1]) / 4] : m; });
  return q.flat().map(Math.round);
}

/** Strich einer schrägen Feder: je Teilstück ein Viereck, alle mit gleicher Laufrichtung (sonst heben sich Überlappungen auf) */
export function rohrstrich(z: readonly number[]): string {
  const w = (FEDER.winkel * Math.PI) / 180;
  const nx = (Math.cos(w) * FEDER.breite) / 2, ny = (-Math.sin(w) * FEDER.breite) / 2;
  let d = '';
  for (let i = 0; i + 3 < z.length; i += 2) {
    const [x0, y0, x1, y1] = z.slice(i, i + 4) as [number, number, number, number];
    const s = (x1 - x0) * ny - (y1 - y0) * nx < 0 ? -1 : 1;
    const a = nx * s, b = ny * s;
    d += `M${[[x0 + a, y0 + b], [x1 + a, y1 + b], [x1 - a, y1 - b], [x0 - a, y0 - b]].map((p) => p.map(Math.round).join(' ')).join('L')}z`;
  }
  return d;
}
```

Zeichnen: `<path d={rohrstrich(z)} fill=Tinte stroke=Tinte strokeWidth={FEDER.kante} strokeLinejoin="round">`. Die Deckkraft gehört an die Gruppe des Buchstabens, nie an den einzelnen Pfad.

**`satz(folge, boxen)`** gibt je Buchstabe `{ zeile, tx, ty }` und dazu `voll` zurück:
- Breite = `(box[2]-box[0]) * mass`. Eine neue Zeile beginnt, wenn `x + luecke + breite > rechts - links`.
- `ty = linie + zeile * abstand`, `tx = rechterRand - box[2] * mass`; gesetzt mit `translate(tx ty) scale(mass)`.
- Eine abgeschlossene Zeile wird auf volle Breite verteilt. Die laufende Zeile behält die feste Lücke. So springt nie ein Buchstabe, den man gerade ansieht.
- `voll`, wenn die sechste Zeile läuft und der **breiteste** Buchstabe der Auswahl nicht mehr hineinpasst.

**Speicher:** Schlüssel `BLATT_SCHLUESSEL = 'igmg-elifbe-blatt'`, Form `{ version: 1, zeichen: [{ b: 'be', z: [[x,y,…]] }] }`. Ein volles Blatt hatte in der Probe 11,7 kB.
- `leseBlatt(roh, bekannte)`: nimmt nur bekannte Buchstaben und endliche Zahlen zwischen −2000 und 3000, höchstens 40 Zeichen, 4 Züge je Zeichen, 400 Zahlen je Zug. Alles andere ergibt ein leeres Blatt.
- `legeAb(blatt, slug, zuege)` gibt ein neues Blatt zurück, `leeresBlatt()` ein leeres.

### A4. Dateien

| Datei | Änderung |
|---|---|
| `src/lib/elifbe/karalama.ts` | neu, siehe A3 |
| `src/components/website/elifbe/Nachspuren.tsx` | neu: innere Funktion `Nachspuren` aus `Uebungen.tsx` herauslösen und umbauen (A5) |
| `src/components/website/elifbe/Uebungen.tsx` | hält den Zustand `blatt`, zeigt in reinen Nachspur-Runden den Streifen statt der Sternreihe, öffnet am Ende die Blattansicht |
| `src/components/website/elifbe/Blatt.tsx` | neu: zeichnet Blatt oder Streifen als SVG (A6) |
| `src/components/website/elifbe/Blattansicht.tsx` | neu, **eigener Lazy-Teil**: ganzes Blatt, sichern, drucken, neues Blatt (A7) |
| `src/components/website/elifbe/uebenTypen.ts` | `SpurGlyphe` bekommt `box`; neue Texte unter `texte.blatt` |
| `src/app/[locale]/(website)/elifbe/ueben/page.tsx` | `box: g.box` mitgeben (`g.box` ist dort schon da), neue Texte durchreichen. Seite bleibt statisch |
| `src/components/website/elifbe/Fortschrittswand.tsx` | „Fortschritt löschen“ (`vergessen()`) löscht auch das Blatt |
| `src/app/gestaltung/karalama.css` | neu. Klassen und Keyframes mit Vorsatz `karalama-`. `Nachspuren`, `Blatt` und `Blattansicht` importieren die Datei selbst |
| `tests/unit/bewegung-regeln.test.ts` | Registereintrag `karalama.css` |
| `tests/unit/elifbe-karalama.test.ts` | neu |
| `tests/e2e/elifbe.spec.ts` | neuer Block „Übungsblatt“ |
| `messages/bereiche/elifbe.json`, `messages/neu-uebersetzt.json` | Texte de/tr/en (A9) |
| `docs/recht/entwuerfe/datenschutz-v2-bausteine.md` | Baustein 12: Zeile `igmg-elifbe-blatt` |
| `docs/adr/0055-gestaltung-licht-und-fliesen.md`, `_lauf/MENSCHEN.md` | ein Absatz; Punkte aus A12 |

**Wiederverwenden, nicht neu bauen**
- `bewerteSpur` aus `src/lib/elifbe/uebung.ts`: unverändert, gleiche Toleranz.
- `alsPng(svg, b, h, name)` und `behalte(datei)` aus `src/components/website/werkstatt/teile.ts`: am Telefon Teilen-Feld, sonst Download.
- Muster `alsBild` in `src/components/website/lichtschrift/Grusskarte.tsx`: Kopie des SVG, `var(--…)` durch feste Farbwerte ersetzen.
- Muster `hebeHeraus` in `koffer/Kofferstand.tsx` für den Flug und die Rückfrage an Ort und Stelle.
- Druckregel `.druckblatt` mit `data-druckbild="band"` in `globals.css`.
- `.linie-zeichnet` (globals.css) für die Goldlinie, `fuelle` aus `uebenTypen.ts` für Platzhalter.

### A5. Nachspuren

- Statt der `polyline`: `rohrstrich(spur.flat())` als Pfad, während gezogen wird.
- Richtig: `glaette(spur)` in die Liste `eigene` legen. Sie bleibt in `gruen-950` über der weißen Vorlage stehen. Die Maske mit der idealen Tinte entfällt.
- Nicht richtig: wie heute, die Spur geht weg und `spurNochmal` erscheint. **Auf das Blatt kommt nur, was angenommen wurde.**
- Letzter Zug fertig: Punkte erscheinen als Tinte, `legeAb()`, Speichern, `fertig(true)`.
- Knopf **„Zug für mich zeichnen“** neben „Ohne Nachspuren weiter“. Er nimmt 40 Proben des idealen Wegs als Spur und zählt wie ein eigener Zug. Das ist der Weg für Tastatur und für alle, die nicht ziehen können (WCAG 2.5.7), und gleicht der Lern-App.
- „Ohne Nachspuren weiter“ schreibt nichts aufs Blatt.
- Zeichenfeld am Telefon auf `max-w-[min(35rem,50svh)]` begrenzen, damit die Zeile darunter ohne Rollen sichtbar ist.

### A6. Das Blatt (`Blatt.tsx`)

- `viewBox="0 0 1240 1754"`. Papier `--color-papier`, Tinte `--color-gruen-950`, Rand `--color-gruen-950`, Linien `--color-gold`. Farben als `var()` im `style`. Hülle mit `data-taglicht`.
- Je Buchstabe `<g transform opacity={TINTE[i % 5]}>` mit den Zügen und den Punkten aus `glyphe.punkte`.
- **Rahmen nur, wenn voll:** Papier von 90 bis 1150 in der Breite und 90 bis 1664 in der Höhe. Gold bei Abstand 78 (Stärke 2), 106 (5) und 118 (2). Tiefster Tintenpunkt der Probe: y = 1621, die innere Linie liegt bei 1636. Das passt knapp, `linie` und `abstand` deshalb nicht vergrößern.
- **Streifen:** dasselbe SVG mit `viewBox="90 {ty-245} 1060 325"`, am Telefon etwa 358 × 110 px, darin eine feine Grundlinie in `--color-linie`. Teile der Zeilen darüber und darunter ragen hinein. Das ist gewollt, so sah ein solches Blatt aus.
- Ab `lg` steht der Streifen in der rechten Spalte unter den Knöpfen.
- **Flug:** Der neue Buchstabe startet mit Lage und Größe des Zeichenfelds und landet in der Zeile. 400 ms, `--ease-eintritt`, nur `transform`. Die fliegende Gruppe liegt außerhalb des beschnittenen Streifens. Bei reduzierter Bewegung steht der Buchstabe sofort da.
- In **gemischten Runden** bleiben Sterne und Ende, wie sie sind. Nachgespurte Buchstaben gehen still aufs Blatt. Am Ende steht dann der Textknopf „Dein Übungsblatt ansehen“.

### A7. Blattansicht (`Blattansicht.tsx`, lädt erst bei Bedarf)

**Nicht voll:** Blatt ohne Rahmen, Satz „Auf deinem Blatt stehen {anzahl} Buchstaben.“, Knöpfe „Noch eine Runde“ (Haupt) und „Andere Übung wählen“.

**Voll:** erscheint auch mitten in der Runde nach „Weiter“ und beim Start, wenn das Blatt schon voll ist.
- Der Rahmen erscheint, die Goldlinie zeichnet sich einmal (`.linie-zeichnet`).
- Überschrift „Dein Blatt ist voll“ mit Fokus, ein Satz zum Wort Karalama.
- Knöpfe: „Als Bild sichern“ (Haupt), „Drucken“, „Neues Blatt“, „Andere Übung wählen“.
- „Neues Blatt“ fragt nur nach, wenn in diesem Besuch weder gesichert noch gedruckt wurde.

**Bild:** 1240 × 1754 PNG, kein Text, kein Name, kein Datum darin. Dateiname fest.

**Druck:** Hülle `druckblatt` um das SVG mit `data-druckbild="band"`, dann `window.print()`. Die Knöpfe liegen außerhalb der Hülle und drucken nicht mit. Das SVG im Druck auf `width: 210mm; height: 296mm` mit `preserveAspectRatio="xMidYMid slice"` setzen: 1240 × 1754 ergibt sonst 297,05 mm und damit eine leere zweite Seite. `.druckblatt` darf nur in dieser Ansicht im DOM sein, denn die Regel blendet alles andere der Seite aus.

### A8. Zustände

| Zustand | Verhalten |
|---|---|
| leer | Streifen mit Grundlinie und Hinweissatz |
| läuft | Streifen zeigt die laufende Zeile |
| voll | Rahmen, Knöpfe; neue Buchstaben erst nach „Neues Blatt“ |
| Speicher gesperrt oder voll | Blatt lebt bis zum Schließen der Seite, die Übung läuft ohne Meldung weiter |
| Speicher verdorben | leeres Blatt, kein Fehler |
| zweiter Tab | `storage`-Ereignis lädt das Blatt neu |
| Bild misslingt | Satz mit `role="status"`, Blatt bleibt |
| ohne Skript | wie heute, vorhandener `<noscript>`-Satz |
| Nacht | Papier bleibt hell (`data-taglicht`), Umgebung dunkel |
| reduzierte Bewegung | kein Flug, Rahmen steht sofort |

### A9. Texte (`elifbe.ueben.blatt.*`, wenn nicht anders genannt)

| Schlüssel | de | tr | en |
|---|---|---|---|
| `ueben.nachspurenText` | Deine Buchstaben bleiben auf einem Blatt stehen. | Yazdığın harfler bir sayfada kalır. | Your letters stay on a sheet. |
| `zeile` | Dein Übungsblatt, Zeile {nr} von {anzahl} | Alıştırma sayfan, {anzahl} satırdan {nr}. satır | Your practice sheet, line {nr} of {anzahl} |
| `leer` | Hier steht gleich dein erster Buchstabe. | İlk harfin birazdan burada olacak. | Your first letter will appear here. |
| `zeichnen` | Zug für mich zeichnen | Çizgiyi benim için çiz | Draw the stroke for me |
| `ansehen` | Dein Übungsblatt ansehen | Alıştırma sayfana bak | See your practice sheet |
| `runde` | Auf deinem Blatt stehen {anzahl} Buchstaben. | Sayfanda {anzahl} harf var. | There are {anzahl} letters on your sheet. |
| `voll` | Dein Blatt ist voll | Sayfan doldu | Your sheet is full |
| `erklaerung` | So ein Übungsblatt heißt Karalama. Schreibmeister übten Zeile über Zeile auf demselben Papier. | Böyle bir alıştırma sayfasına karalama denir. Hattatlar aynı kâğıtta satır satır çalışırdı. | A practice sheet like this is called a karalama. Master calligraphers practised line over line on the same paper. |
| `sichern` | Als Bild sichern | Resim olarak kaydet | Save as image |
| `drucken` | Drucken | Yazdır | Print |
| `neu` | Neues Blatt | Yeni sayfa | New sheet |
| `neuFrage` | Dieses Blatt verschwindet dann. Ein neues nehmen? | O zaman bu sayfa silinir. Yeni sayfa alınsın mı? | This sheet will be gone. Take a new one? |
| `neuJa` / `neuNein` | Ja, neues Blatt / Behalten | Evet, yeni sayfa / Kalsın | Yes, new sheet / Keep it |
| `geraet` | Das Blatt bleibt nur auf diesem Gerät. | Sayfa sadece bu cihazda kalır. | The sheet stays on this device only. |
| `bild` (Alternativtext) | Übungsblatt mit {anzahl} nachgespurten Buchstaben | Üzerinden geçilmiş {anzahl} harfli alıştırma sayfası | Practice sheet with {anzahl} traced letters |
| `fehler` | Das Bild ließ sich nicht erstellen. Du kannst das Blatt drucken. | Resim oluşturulamadı. Sayfayı yazdırabilirsin. | The image could not be created. You can print the sheet. |
| `dateiname` | uebungsblatt | alistirma-sayfasi | practice-sheet |

Quelle zum Wort: Sakıp Sabancı Museum, Ahmed Karahisarî (steht schon in `_lauf/redesign/MUSTERKATALOG-4.md`).

### A10. Abnahme

**Unit (`elifbe-karalama.test.ts`)**
1. Alle Vierecke von `rohrstrich` haben dieselbe Laufrichtung, auch bei einer Schleife.
2. Wird ein Buchstabe angehängt, ändern abgeschlossene Zeilen ihre Lage nicht.
3. Für 500 Zufallsfolgen wird das Blatt nach höchstens 40 Buchstaben voll und hat nie mehr als 6 Zeilen.
4. Falsches JSON, fremde Buchstaben, `NaN` und zu lange Listen ergeben ein leeres Blatt.
5. Ein volles Blatt ist kleiner als 20 kB.

**E2E (`elifbe.spec.ts`)**, Muster `spureNach` aus `tests/e2e/lernapp/typen-b.spec.ts` (sucht `path.stroke-gruen-700`, die Klasse gibt es auch hier)
6. Einen Buchstaben nachspuren, Seite neu laden, „Nachspuren“ öffnen: Der Buchstabe steht in der Zeile.
7. Nur mit der Tastatur über „Zug für mich zeichnen“ entsteht ein Buchstabe auf dem Blatt.
8. Beim Schreiben, Sichern und Drucken geht keine Anfrage mit Inhalten hinaus. Erlaubt ist nur der eigene Code-Teil.
9. Mit vollem Blatt im Speicher erscheint sofort die volle Ansicht; das Bild ist 1240 × 1754.
10. „Neues Blatt“ fragt nach; nach „Behalten“ ist alles noch da.
11. „Fortschritt löschen“ leert auch das Blatt.
12. axe ohne Befund für Streifen, Blatt und volle Ansicht, bei Tag und Nacht.

**Mit den Augen**
13. Bei 390 × 844 px sind Zeichenfeld und Streifen zusammen ohne Rollen zu sehen.
14. Druckvorschau in Chrome und Safari: genau eine Seite A4, grüner Rand gedruckt, keine Knöpfe.
15. Bei reduzierter Bewegung fliegt nichts.
16. Erstes Laden von `/elifbe/ueben` wächst nicht; der Teil `Uebungen` bleibt bei höchstens 10 kB gzip, `Blattansicht` ist ein eigener Teil.

### A11. Bewusst nicht gebaut

Keine Mappe alter Blätter. Kein Namens- oder Datumsfeld. Keine Punkte, Serien oder Noten. Keine heimliche Korrektur der Hand. Keine Wörter oder Silben, nur die zehn Buchstaben, die es heute gibt. Kein Hochladen. Kein Anschluss der Lern-App. Kein Blatt auf der Auswahlseite. Keine Ebru-Ränder.

### A12. Für `_lauf/MENSCHEN.md`

Federwinkel und Strichfolge (Hoca, mit MN-07), Durchsicht der türkischen und englischen Texte, Satz zu Karalama, neue Zeile im Datenschutzentwurf.

**Risiken**

- Gemeinsame Dateien mit laufenden Trupps: messages/bereiche/elifbe.json und tests/unit/bewegung-regeln.test.ts werden gerade vom Buchstabenschloss geändert. Erst nach dessen Commit einfügen.
- Federwinkel 75 Grad ist nur an den Umrissen der Amiri gemessen (mittlere Überdeckung 0,78 über zehn Buchstaben), nicht von einer Schreibkundigen bestätigt. Er steht als eine Konstante, damit er leicht zu ändern ist.
- Der Rechenkern lief in Node und wurde als Bild angesehen, aber nicht im Browser, nicht mit echtem Finger und nicht auf Papier. Sehr zittrige Hände ergeben knotige Striche; das ist gewollt ehrlich, sollte aber am Telefon angesehen werden.
- Der tiefste Tintenpunkt der Probe lag 15 Einheiten über der inneren Goldlinie. Ein weit nach unten gezogenes Mim in der letzten Zeile kann die Linie berühren.
- Druck: 1240 x 1754 ist auf A4 0,05 mm zu hoch. Ohne die 296-mm-Regel droht eine leere zweite Seite. Safari druckt Hintergrundfarben je nach Einstellung anders.
- Bei 390 px Breite passen Zeichenfeld und Zeile nur zusammen auf den Schirm, wenn das Feld auf 50svh begrenzt wird. Der Wert ist geschätzt und muss am Gerät geprüft werden.
- Auf einem gemeinsam genutzten Gerät schreiben Geschwister auf dasselbe Blatt. Das ist hingenommen, weil es keine Namen geben soll.
- Teil Uebungen darf höchstens 10 kB gzip haben. Wird es knapp, wandert zuerst mehr in den Lazy-Teil Blattansicht.

**Für Menschen**

- Hoca: Federwinkel (75 Grad) und Strichfolge der zehn Buchstaben ansehen und bestätigen (zusammen mit MN-07).
- Muttersprachliche Durchsicht der neuen türkischen und englischen Texte.
- Den Satz zu Karalama und den Schreibmeistern lesen und freigeben (Quelle: Sakıp Sabancı Museum).
- Datenschutzentwurf, Baustein 12: neue Zeile igmg-elifbe-blatt (nachgespurte Linien je Buchstabe, nur im Browser, gelöscht mit „Neues Blatt“ oder „Fortschritt löschen“) von der Rechtsberatung mitlesen lassen.
- Einmal auf einem echten iPhone und einem echten Android-Telefon ein Blatt füllen, sichern und drucken.

## Block S: Zwei Seiten zeigen, was da ist

Beide Seiten sind gut gezeichnet und fallen danach ab. Ziel: weniger Leere, ein klarer Weg weiter, kein neues JavaScript.

### S1 · /islamisches-wissen

- **Heute (820 und 1920 px):** Die Wand mit den Nischen ist gut, danach fällt die Seite ab: ein großes Suchfeld und Reiter für einen einzigen Artikel vom Januar 2024, die linke Spalte daneben leer, elf Themen „In Vorbereitung“, vier von fünf fertigen Themen mit der Marke „Entwurf“ und die Predigt vom Oktober. Die Seite zeigt vor allem, was fehlt.
- **Vorschlag:** Zeigen, was da ist. (1) In src/components/website/wissen/WissenInhalte.tsx gilt für das Suchfeld auch auf der Übersicht SUCHE_AB (= 5 Einträge); darunter entfallen Suchfeld und Reiter, und .themeninhalt in themen.css wird einspaltig. (2) Der eine Artikel steht als großer Aufmacher (ArtikelAufmacher ist vorhanden) über die ganze Breite. (3) Daneben oder darunter „Zum Lesen und Üben“ / „Okumak ve çalışmak için“ mit fünf vorhandenen Zielen als Zeilen: Koran, Hadith, Elifbe, Lern-App Wissen, Zehn Fragen. (4) Die Themen in Vorbereitung in ein „details“ mit einer Zeile „Elf weitere Themen entstehen“ / „On bir konu daha hazırlanıyor“, Zahl aus den Daten. Nicht bauen: neue religiöse Texte, neue Filter. Abnahme: Kein leeres Bedienelement, kein zusätzliches JavaScript, ab fünf Einträgen kommen Suche und Reiter von selbst wieder.
- Die Freitagspredigt ist schon erledigt (`frischeHutba`); die Tafel darf aber kleiner werden, wenn sie keine Predigt trägt.

### S2 · /projekte

- **Heute (820 px):** Unter der haftenden Bogenbühne stehen kurze Zeilen links, die rechte Hälfte bleibt leer, zwischen zwei Meilensteinen liegen rund 30 % der Bildschirmhöhe. Text rutscht hart unter die Bühnenkante („Offizielle Eröffnung der neuen Fatih-Moschee“ halbiert). Der Schluss sagt dreimal dasselbe: „Unterstützen Sie uns“, „Unterstützen Sie unsere Gemeinde.“, „Spenden für unsere Gemeinde“. Nach dem fertigen Bogen führt nichts in die fertige Moschee. Dass die Bühne hochkant oben haftet, ist gewollt (Kommentar in src/app/gestaltung/bau.css) und bleibt.
- **Vorschlag:** (1) In bau.css im Block für hochkante Tablets die Liste in zwei Spalten setzen: links Jahr und Datum groß, rechts Titel und Beschreibung, Mindesthöhe je Schritt 20svh statt 30svh. (2) An der Unterkante der Bühne ein kurzer Verlauf in Tiefgrün (3rem), damit Text ausläuft statt abzureißen. (3) Nach dem letzten Meilenstein, wenn die Tür offen steht, ein großer Weg hinein: „Die Tür ist offen. Sehen Sie sich um.“ / „Kapı açık. İçeriye bakın.“ zu /moschee-entdecken, daneben /kontakt für einen Besuch. (4) In Unterstuetzen.tsx den Satz weglassen, wenn er nur den Titel wiederholt, und Spendenkonto und Knopf in einem Block zeigen. Nicht bauen: erfundene Baufotos, Summen oder Daten. Abnahme: Bei 820 px sind immer zwei Meilensteine zugleich zu sehen, am Ende gibt es einen Spendenweg statt drei.

## Block T: Der Wissenskurs der Lern-App liest sich wie ein Lehrplan (nach Welle 23)

- **Heute (820 px):** Elf Titel beginnen groß mit denselben Worten „Nach hanefitischer Lehre – …“, die im Untertitel des Kurses schon stehen; die Zeilen fangen mit dem Strich an, das eigentliche Thema kommt erst in Zeile zwei. Unter jeder Lektion steht der ganze Satz „Entwurf – noch nicht von den Gelehrten der Gemeinde geprüft“, dazu „Inhalt der Lektion (12 / Aussagen)“ umgebrochen. Die Startkarte sagt nur „Lektion 1“, der türkische Kurs nennt dort den Namen der Lektion. Man liest eine Wand aus Warnungen statt eines Lehrplans.
- **Vorschlag:** In src/components/lernapp/inseln/LernpfadInsel.tsx nur die Anzeige ändern, die Daten bleiben: (1) Beginnt der Titel mit „Nach hanefitischer Lehre –“, steht dieser Teil klein als Zeile über dem Titel, das Thema groß darunter. (2) Der volle Entwurfshinweis steht einmal deutlich oben am Kurs; je Lektion bleibt die Marke „Entwurf“, der volle Satz öffnet sich per popover und bleibt für Vorleseprogramme im Text. (3) Die Startkarte nennt Einheit und Thema, wenn die Lektion keinen Namen hat. (4) Geschütztes Leerzeichen zwischen Zahl und „Aussagen“. Die Kennzeichnung selbst bleibt Pflicht (L3-E22); die Tests tests/e2e/lernapp/wissen-vorschau.spec.ts und typen-wissen.spec.ts mitziehen. Abnahme: Jede ungeprüfte Lektion trägt weiter sichtbar „Entwurf“, das erste große Wort jeder Einheit ist ihr Thema.

## Block R: Fließende Zustandswechsel

Pfade ohne Vorsatz gelten ab ``. Grundlage: nur gelesen, nichts gestartet. Zeilennummern Stand 24.12.2026. Im Baum bauen andere, darum vor jeder Datei `git status` und die Zeile neu suchen.

### 1. Was heute geschieht

**Schon flüssig, nicht anfassen:** Seitenwechsel samt Karte → Einzelseite, Sprachwechsel, Nacht, Himmel, Klappfelder und alle `details`, Dialoge, Telefon-Schublade, Formularschritte, Tageswechsel der Gebetszeiten, Satzwechsel im Koran-Leser, Reihenfolge der Tageszeilen, Sternabmeldung.

**Hart, nach Wirkung geordnet (die acht):**

| Nr. | Stelle | Befund |
|---|---|---|
| 1 | Reiterfelder: Gebetszeiten, IGMG, Wissen. Gleiches Muster: Anmeldung, Kursarten, Verwaltung/Gebetszeiten | `src/components/website/gebetszeiten/GebetszeitenTabs.tsx:104–113, 175–187`; `igmg/IGMGTabs.tsx:75–82, 149–161`; `wissen/WissenInhalte.tsx:114–126`; `src/components/konto/AnmeldeBereich.tsx:42–72`; `src/components/verwaltung/lernen/Kursarten.tsx:47–52, 106–117`; `src/components/verwaltung/gebetszeiten/GebetszeitenFormulare.tsx:150–157`. Das neue Feld kommt mit `.reiterfeld` herein, aber die Höhe springt in einem Bild und alles darunter springt mit. |
| 2 | Filter bei Terminen und Nachrichten | `veranstaltungen/VeranstaltungsFilter.tsx:44–61`, `nachrichten/NachrichtenFilter.tsx:55–74`: Das Häkchen erscheint und ändert die Knopfbreite, alle Nachbarn springen. Die Liste gleitet schon, braucht aber bis 890 ms (`src/lib/gestaltung/gleiten.ts`: 90 + 8 × 40 + 480). |
| 3 | Angetipptes Wort → Überschrift | Fehlt. Ohne `data-morph-karte` hat ein Link keinen Partner auf der neuen Seite (`website/seitenwechsel.ts`, `starteUebergang`). Bei rund der Hälfte der Menüziele ist die Beschriftung in de und tr gleich der `h1`. |
| 4 | Surensuche | `quran/SurenSuche.tsx:38–52`: setzt je Tastendruck `hidden` an bis zu 114 Zeilen. |
| 5 | Wissen: Suche und Wechsel zum ähnlichen Artikel | `wissen/WissenInhalte.tsx:205` (`setSuche` direkt) und `onWechsel` im Dialog: Inhalt springt, Rollstand bleibt unten, der Fokus geht verloren. |
| 6 | Verwaltungslisten | `src/components/verwaltung/brief/Faecherwand.tsx:31–56, 65–93`: Nach dem Tipp auf einen Reiter geschieht bis zur Antwort nichts, dann springen Strich und Liste. Ebenso nach „In den Papierkorb“. |
| 7 | Schülertabelle | `src/components/verwaltung/lernen/SchuelerTabelle.tsx:243–250` (`zeigeAnsicht`): Sortieren, Filtern und Suchen ordnen alle Zeilen in einem Bild um. |
| 8 | Mein Bereich, Lesezeichen entfernen | `src/components/mein-bereich/LesezeichenListe.tsx:60–69`: Band weg, die übrigen springen auf, der Fokus fällt auf die Seite zurück. |

### 2. Entscheidung

**Kein `document.startViewTransition` für Wechsel an Ort und Stelle.** Es hält das Bild an, fängt Klicks ab, nimmt feste Namen (`kopf`, `seite`, `daumenleiste`, `schublade`) mit auf, beißt sich mit `data-uebergang` und taugt nicht beim Tippen. Es bleibt für Seitenwechsel, Sprache, Nacht, Himmel, Klassenbuch und Nr. 3.

Für alles andere wird das vorhandene `gleite` (messen, wechseln, von der alten Lage loslassen) gekürzt und um einen Feldwechsel ergänzt. Bewegt werden nur `translate`, `opacity` und `clip-path`. **Keine neuen `@keyframes`**, das Register in `tests/unit/bewegung-regeln.test.ts` bleibt gleich.

Drei Regeln für alle acht:
1. Der neue Zustand gilt sofort: DOM, ARIA und Fokus stehen, bevor die Bewegung beginnt.
2. Höchstens 350 ms einschließlich Verzögerung.
3. Ein zweiter Tipp setzt dort an, wo gerade alles steht. Es wird nichts gesperrt und nichts abgewartet.

### 3. Gemeinsame Teile

#### 3.1 `src/lib/gestaltung/takt.ts` (neu)
```ts
export const RUECKMELDUNG = 150; // wie --dauer-rueckmeldung
export const WECHSEL = 320;      // wie --dauer-wechsel
export const EINTRITT = 180;     // neue Einträge
export const LUFT = 90;          // neue warten, wenn alte gerade gehen
export const STUFE = 20;
export const STUFEN = 4;
export const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const kurve = () =>
  getComputedStyle(document.documentElement).getPropertyValue('--ease-eintritt').trim() || 'ease-out';
export const eintritt = (nr: number, geht: boolean) => ({
  duration: EINTRITT, delay: (geht ? LUFT : 0) + Math.min(nr, STUFEN) * STUFE,   // höchstens 90 + 80 + 180 = 350
});
/** Kante unter einer Fläche: [Anfang, Ende] als Versatz zur neuen Lage, am Fensterrand gekappt */
export const kante = (alt: number, neu: number, hoehe: number): [number, number] => {
  const sicht = (y: number) => Math.max(0, Math.min(y, hoehe));
  return [sicht(alt) - neu, sicht(neu) - neu];
};
/** Für Übergänge des ganzen Bilds, die einen laufenden Wechsel nie stören dürfen */
export const darfUebergang = () => {
  const w = document.documentElement.dataset;
  return typeof document.startViewTransition === 'function' && document.visibilityState === 'visible'
    && w.uebergang === undefined && w.richtung === undefined && !ruhig();
};
```
`darfUebergang` ersetzt die Prüfungen in `verwaltung/lernen/aufschlagen.ts:16` und `website/leiste/himmelswechsel.ts:30–35`. `SeitenUebergang.tsx:94` und das eingebettete `nachtskript.ts` bleiben (anderer Zweck). `wenigBewegung` in `useWandern.ts` und `aufschlagen.ts` wird zu `ruhig`. Die Dauern stehen als Zahl hier, weil der Bau die CSS-Zeitwerte kürzt. Ein Unit-Test vergleicht sie mit `globals.css`.

#### 3.2 `src/lib/gestaltung/gleiten.ts` (umbauen)
Neue Signatur `gleite(flaeche, wechsel: () => void | false, { abbild = 'seite' }: { abbild?: 'seite' | 'liste' | false } = {})`. Der dritte Parameter `dauer` entfällt; Aufrufer mit `320` streichen ihn (`LernendeKartei.tsx:63`, `suche/Sofortliste.tsx:49`).

Ablauf:
1. `ruhig()` oder keine Fläche: nur `wechsel()`.
2. **Merken:** alle `[data-gleitet]` mit `getClientRects().length > 0` (versteckte zählen nicht) und ihre Lage, wie sie gerade zu sehen ist, also samt laufendem Weg. Dazu Ober- und Unterkante der Fläche, die Folger und deren laufender Versatz (`parseFloat(getComputedStyle(folger).translate.split(' ')[1] ?? '0') || 0`).
3. `wechsel()`. Liefert es `false`, wechselt die Liste ohne Weg (Surensuche, wenn die Seite dabei rollt).
4. **Beenden:** eigene Animationen abbrechen (`a.id === 'gleitet'` an Einträgen und Folgern), dann alles neu messen, erst danach bewegen.
5. **Bleibende:** `translate` von alt nach neu, `WECHSEL`, `kurve()`, ohne Verzögerung. Nur wenn alte oder neue Lage im Fenster liegt; der Weg wird auf eine Fensterhöhe gekappt.
6. **Neue:** `opacity` 0→1 und `translate` 0 1.5rem→0 mit `eintritt(nr, geht)`, `fill: 'backwards'`. `geht` heißt: Es gibt mindestens ein Abbild.
7. **Wegfallende:** erst jetzt klonen und nur die, deren Kennung fehlt (`cloneNode` geht auch an abgehängten Elementen; heute wird jeder sichtbare Eintrag geklont). 150 ms ausblenden wie bisher, aus dem Klon `id` entfernen. `'seite'` hängt an `main` oder Popover wie heute. `'liste'` hängt ans Ende der alten Liste, damit `.liste > li`-Regeln gelten; ist die Liste selbst weg, gibt es kein Abbild. `false`: kein Abbild.
8. **Folger** über `kante(...)` nachrücken, `WECHSEL`.

Jede Animation bekommt `id: 'gleitet'`.

`folger(flaeche)` löst die heutige Schleife ab: nächste Geschwister der Fläche und ihrer Ahnen bis `main`, `[popover]` oder `dialog`; auf der Ebene von `main` zusätzlich nur Geschwister mit `[data-geht]` (Fuß), damit er nicht als Einziger springt. Nur Elemente mit Kasten, ohne `position: fixed/absolute`, deren Oberkante auf oder unter der alten Unterkante liegt. So rücken Spalten daneben nicht mit.

Neu in derselben Datei:
```ts
/** Vor dem Wechsel rufen; das Ergebnis nach dem Wechsel, im selben Bild */
export function merkeFeld(huelle: HTMLElement | null): (() => void) | undefined
```
`huelle` ist der Rahmen um Reiterleiste und Felder. Nach dem Wechsel:
- Hat sich die Oberkante der Hülle um mehr als 1 px verschoben (Seite kürzer als der Rollstand, Scroll Anchoring, Nutzer rollt), geschieht nichts.
- Sonst rücken die Folger um `kante(alteUnterkante + Versatz, neueUnterkante, innerHeight)` nach.
- Wächst die Hülle, deckt das sichtbare Feld (`[role="tabpanel"]:not([hidden])`, sonst letztes sichtbares Kind) im selben Takt auf: `clipPath` von `inset(-2rem -100vw ${neu - sicht(alt)}px -100vw)` nach `inset(-2rem -100vw ${neu - sicht(neu)}px -100vw)`. So liegen neuer Inhalt und das Nachrückende nie übereinander.

Das seitliche Hereinkommen bleibt bei `.reiterfeld` (`register.css:149–153`, 320 ms).

#### 3.3 `src/lib/gestaltung/spaeter.ts` (neu, für öffentliche Seiten)
```ts
let teil: typeof import('./gleiten') | undefined;
export function ladeBewegung() {
  const hole = () => void import('./gleiten').then((m) => { teil = m; }, () => undefined);
  if (typeof requestIdleCallback === 'function') requestIdleCallback(hole, { timeout: 3000 }); else setTimeout(hole, 300);
}
export const gleite: typeof import('./gleiten').gleite = (f, wechsel, o) => (teil ? teil.gleite(f, wechsel, o) : void wechsel());
export const merkeFeld = (h: HTMLElement | null) => teil?.merkeFeld(h);
```
Öffentliche Bausteine rufen `useEffect(ladeBewegung, [])` und importieren nur aus `spaeter.ts` (Muster ADR „Flüssig“ Nr. 35). Ohne den Teil (kein Netz) wechselt alles wie heute. Verwaltung, Konto und Mein Bereich importieren `gleiten.ts` direkt.

### 4. Die acht Stellen

#### 1 Reiterfelder
- **IGMGTabs, WissenInhalte, GebetszeitenFormulare, AnmeldeBereich, Kursarten:** `ref` an die Hülle, in der Wechselfunktion `const los = merkeFeld(huelle.current); flushSync(() => { …bisherige setState… }); los?.();`. `replaceState` und Fokus danach wie heute. Bei Kursarten steht in `flushSync` das `dispatchEvent(new Event(WECHSEL))`, `replaceState` bleibt davor. Wissen: Hülle ist der `div` mit `overflow-x-clip` um Reiter und Felder.
- **GebetszeitenTabs:** `useDeferredValue` bleibt (Reaktionszeit). In `zeige` nur `los.current = merkeFeld(huelle.current)`, eingelöst in `useLayoutEffect(() => { los.current?.(); los.current = undefined; }, [sichtbar])`. Rollt „Monatlich“ zum heutigen Tag (`zuHeute.current`), wird nichts gemerkt.
- **AnmeldeBereich:** `tritt-auf` → `reiterfeld` mit `--seite` (±1, beim ersten Laden ohne Klasse), Leiste in der Bauform von `GebetszeitenTabs` (Linie als eigene `span`, Knöpfe mit `.reiter`, `.reiter-strich`, ohne Stern), `register.css` im Baustein laden.
- **Kursarten:** `tritt-auf` → `reiterfeld` mit `--seite` aus der Reihenfolge der Reiter.
- Beim ersten Laden und beim Aufruf mit Anker (`#…`) bewegt sich nichts (`seite === 0`).

#### 2 Termin- und Nachrichtenfilter
- Häkchen immer im DOM in festem Platz: Knopf `relative px-7` statt `px-5`/`px-4`, `Check` als `absolute start-2 size-4`, `opacity-0 scale-50` → `opacity-100 scale-100`, `transition-[opacity,scale] duration-(--dauer-rueckmeldung) motion-reduce:transition-none`. Die Knopfbreite ist in beiden Zuständen gleich.
- `gleite` kommt aus `spaeter.ts`, sonst unverändert. Der kürzere Takt gilt damit auch für Sofortsuche, `KlassenWahl` und `LernendeKartei`.

#### 3 Angetipptes Wort wird Überschrift
- **Kennzeichen** `data-titelwort` (nicht `data-wort`, das gehört der Lern-App) am Element, das genau die Beschriftung enthält: `kopf/KopfMenues.tsx:123`, `kopf/MobilMenue.tsx:291, 343` (bei Zeile 291 in eine `span` setzen), `weiter/Bord.tsx:40`, `suche/Sofortzeilen.tsx` (Span um `{e.titel}`), `suche/TitelTrefferliste.tsx:67`, `suche/Trefferliste.tsx:93`, `Registerzeile.tsx` (interner Link), `garten/Garten.tsx` `Beetliste` (Span um `{l.titel}`).
- **`src/components/website/titelwort.ts` (neu)**, importiert nur von `seitenwechsel.ts` (lädt also nach):
  - `gleichesWort(a, b, sprache)`: U+00AD, U+2060 und U+200B entfernen, Leerraum zusammenfassen, dann `a.localeCompare(b, sprache, { sensitivity: 'accent' }) === 0`.
  - `nimmWort(link)`: Element suchen; `undefined`, wenn es fehlt, `checkVisibility()` falsch ist, `getClientRects().length !== 1` (umbrochenes Wort) oder es nicht ganz im Fenster liegt. Sonst Name `wort` und Klasse `morph text wort` setzen. Liefert Text und Rückweg.
  - `setzeWort(neu, text)`: `h1` in der neuen Seite. Nur wenn sie im Fenster liegt, breiter als 2 px ist (nicht `sr-only`) und `gleichesWort` stimmt: bisherigen Namen und Klasse merken, dann `wort` setzen. Liefert den Rückweg.
- **In `starteUebergang`:** `nimmWort` nur, wenn kein Tor, kein Blatt, keine Karte (`markiert.length === 0`) und `richtung !== 'hoeher'`. Beim Weg nach oben deckt die Fliesenkante den Kopf zuletzt auf, die neue Überschrift stünde sonst kurz auf der alten Seite. Im Update-Rückruf zuerst den Namen am alten Wort lösen (alte und neue Seite stehen beide im DOM), nach `nurPaare(neu, paare)` dann `setzeWort`. In `finished.finally` den Rückweg der `h1` **vor** der Schleife über `zurueck` ausführen. `data-uebergang` bleibt ungesetzt.
- **CSS** in `globals.css` hinter den `.text`-Regeln:
```css
/* Angetipptes Wort → Überschrift: über Schublade und Suchfenster (`obenauf`, 20) */
::view-transition-group(.wort) {
  animation-duration: var(--dauer-wechsel);
  z-index: 21;
}
```
Alt geht in 150 ms, neu kommt danach in 150 ms (vorhandene `.text`-Regeln).
- **Ohne Partner** (andere Überschrift, langsames Netz mit schon geschlossenem Menü): Das Wort geht in 150 ms an seinem Platz aus oder nimmt gar nicht teil, sonst der gewöhnliche Wechsel.

#### 4 Surensuche
`SurenRegister.tsx`: `data-gleitet={s.nr}` an `li[data-nr]`. `SurenSuche.tsx`: Schleife und `scrollIntoView` in `gleite(huelle.current, () => { …; return gerolltJetzt ? false : undefined; }, { abbild: false })`; `setEingabe` und `setAnzahl` bleiben außerhalb. `useEffect(ladeBewegung, [])`. Die Nachholung vor der Hydrierung wechselt ohne Weg. Ohne Abbilder bleibt schnelles Tippen ruhig, und kein arabischer Name steht doppelt.

#### 5 Wissen
- **Suche:** `onChange` → `gleite(huelle.current, () => flushSync(() => setSuche(wert)), { abbild: false })`. `data-gleitet` an den `li`: `thema-…`, `artikel-…`, `video-…` (Schlüssel). Der Leerzustand bekommt `data-gleitet="leer-artikel"` bzw. `"leer-videos"`.
- **Ähnlicher Artikel im Dialog:** `ArtikelInhalt` in `<div key={schluessel} className={gewechselt ? 'reiterfeld' : undefined} style={{ '--seite': 1 }}>`, die weiße Karte darum bekommt `overflow-x-clip` (sonst blitzt ein Rollbalken auf). Nach dem Wechsel per `flushSync`: `dialogRef.current.scrollTop = 0`, Fokus auf die Überschrift (`h2` in `WissenDialogInhalt.tsx` mit `tabIndex={-1}` und `outline-none`), `preventScroll`. `gewechselt` beim Öffnen zurücksetzen. Die Höhe des Dialogs darf in einem Bild wechseln.

#### 6 Verwaltungslisten
- **`src/components/verwaltung/bewegung/Listenweg.tsx` (neu, Client):** `<div ref={kasten} data-zug="ruhig" className={className}><Wandern kasten={kasten} anlass={folge}>{children}</Wandern></div>`.
- **`verwaltung.css`** neben `[data-unterwegs]`, in derselben Medienabfrage: `[data-zug='ruhig'] [data-unterwegs] { transition: translate var(--dauer-wechsel) var(--ease-eintritt); }`. Das Ziehen von Hand behält die Feder.
- **`useWandern.ts`:** `gleite` blendet in einem Kasten mit `data-zug="ruhig"` Reihen ohne alten Ort ein (`opacity` 0→1, 180 ms, 150 ms Verzögerung, `fill: 'backwards'`). Wegfallende Reihen verschwinden ohne Abbild (Vertrauliches).
- **`TabellenRahmen.tsx`:** neue Prop `folge?: string`; mit ihr ist die äußere Hülle ein `Listenweg`. `ListenKarte` bekommt `wandert?: string` → `data-wandert`.
- **Seiten mit Tabelle** (unter `src/app/[locale]/verwaltung/(geschuetzt)/`): ankuendigungen, besondere-tage, eingaenge, freigaben, gruppen, kurse, neuigkeiten, seiten, tickets, veranstaltungen, wissen. Je Seite `folge={liste.map((z) => z.id).join('|')}`, `data-wandert={z.id}` am `tr`, `wandert={z.id}` an der Karte. Seitensegment und Instanz bleiben beim Wechsel von `?status=` und nach `revalidatePath` erhalten, darum greift `getSnapshotBeforeUpdate`.
- **Antwort auf den Tipp:** `src/components/verwaltung/brief/Hinweg.tsx` (neu, Client) steht im Link, liest `useLinkStatus()` aus `next/link` und rendert `<span className={className} data-hin={pending || undefined}>{children}</span>`.
  - `StandReiter`: `nav` mit Klasse `standreiter`, dazu ein `<span aria-hidden className="stand-strich" />`. In `verwaltung.css` unter `@supports (anchor-name: --a)`: `.standreiter { anchor-scope: --stand, --stand-hin }`, `[aria-current]` trägt `--stand`, `[data-hin]` trägt `--stand-hin`, der Strich steht bei `left: anchor(--stand-hin left, anchor(--stand left))`, rechts ebenso, mit 320 ms Übergang nur bei `no-preference`. Der eigene Rand des Links wird dort durchsichtig. Browser ohne Anker behalten den heutigen Rand.
  - `Faecherwand`: Das getippte Fach nimmt mit `data-hin` sofort das Aussehen unter dem Zeiger an (`bg-lampe`). Dunkel wird es erst mit der Antwort, so sehen nie zwei Fächer gewählt aus.
  - `aria-current` wechselt erst mit der Antwort.
- An Server Actions, Rechten und Abfragen ändert sich nichts.

#### 7 Schülertabelle
`SchuelerZeile.tsx`: `data-gleitet={zeile.id}` am `tr`. `zeigeAnsicht`: die drei `setState` in `gleite(tabelle.current, () => flushSync(() => { … }), { abbild: false })`, `replaceState` danach. Bei anderem `neu.reiter` ohne Weg, nur `flushSync`. Die Zeile bewegt sich als Ganzes; der Kopf (`sticky top-0 z-2`) bleibt darüber, die festen Namensspalten liegen in der Zeile und fahren mit. Zellfokus, `aria-sort`, `role="status"` und „Gitter zu“ bleiben unberührt. Bearbeiten, Speichern und neue Zeilen (`tritt-auf`) bleiben wie heute.

#### 8 Lesezeichen entfernen
`LesezeichenListe.tsx`: `ref` an die äußere Hülle, `data-gleitet` an jedes `li` (derselbe Wert wie `key`) und `data-gleitet="leer"` am Leerzustand. In `entfernen` steht statt der nackten Schleife `gleite(huelle.current, () => flushSync(() => { for (const f of zuhoerer) f(); }), { abbild: 'liste' })`. Danach Fokus mit `preventScroll`: der Entfernen-Knopf an derselben Stelle, sonst der letzte, sonst „Zum Koran“ im Leerzustand. `TagesZeile.tsx:60–73` nimmt nur `WECHSEL` und `kurve()` aus `takt.ts`.

### 5. Zustände

| Zustand | Verhalten |
|---|---|
| Leer | Leerzustand kommt wie ein neuer Eintrag. In der Verwaltung ersetzt `ListenLeer` die Tabelle ohne Weg. |
| Voll (114 Suren, volle Klasse) | Gemessen wird einmal, bewegt nur, was im Fenster liegt oder hineinkommt. |
| Schnelles Tippen, Doppeltipp | Neuer Weg beginnt an der gerade sichtbaren Stelle. |
| Langsames Netz | Reiter der Verwaltung antwortet sofort, Liste folgt mit der Antwort. Wort im geschlossenen Menü nimmt nicht teil. |
| Fehler, Bewegungsteil fehlt | Zustand wechselt wie heute. Wirft `animate`, steht der neue Zustand trotzdem schon im DOM. |
| Ohne Skript, Druck | Unverändert. Es gibt keine Anfangslage im CSS, nichts kann versteckt stehen bleiben. |
| Nacht | Nur vorhandene Farb-Token, keine neue Regel. |
| Reduzierte Bewegung | Keine Animation aus `gleiten.ts`, kein Übergang am Strich, Häkchen steht sofort. |

**Texte de/tr:** Es werden keine neuen gebraucht. `messages/` bleibt unberührt.

### 6. Reihenfolge (je ein Commit, jeder für sich lieferbar)
1. Takt, `gleiten.ts`, `spaeter.ts` und Stelle 2 (Aufrufer anpassen, Unit-Tests).
2. Stelle 1, erst IGMG und Wissen, dann Gebetszeiten, zuletzt Anmeldung, Kursarten, Verwaltung.
3. Stellen 4, 5, 8.
4. Stelle 3.
5. Stellen 6 und 7: zuerst neuigkeiten und eingaenge ansehen, dann die übrigen neun Seiten.
6. ADR 0055 „Flüssig“: Nr. 16 auf den neuen Takt berichtigen, danach drei Einträge ab der nächsten freien Nummer (heute 37): „Ein Takt“, „Der Rest rückt nach“, „Das angetippte Wort“.

### 7. Abnahme
**Unit**
- `takt.test.ts` (neu): `RUECKMELDUNG` und `WECHSEL` gleichen den Token in `globals.css`. `delay + duration` von `eintritt(n, true)` ist für n = 0…200 höchstens 350. `kante` liefert für beide Kanten unter dem Fenster zwei gleiche Werte, für beide im Fenster `[alt - neu, 0]`.
- `titelwort.test.ts` (neu): „Kur’an“ = „Kur’an“ mit weichem Trennzeichen, geschütztes Leerzeichen = Leerzeichen, „Vorstand“ ≠ „Unser Vorstand“, İ/i in tr.
- `bewegung-regeln`, `gestaltung-tempo`, `gestaltung-laden` und `gestaltung-klassen` bleiben grün, ohne neuen Registereintrag für `@keyframes`.

**E2E `tests/e2e/zustandswechsel.spec.ts` (neu), Projekte telefon und desktop**
- Nach dem Klick auf einen Terminfilter ist die Breite jedes Filterknopfs dieselbe wie davor (±0,5 px).
- Alle laufenden Animationen mit `id === 'gleitet'` enden laut `getComputedTiming().endTime` bei höchstens 350. Geprüft bei Terminen, IGMG, Koran-Suche und Wissen-Suche.
- Mit `reducedMotion: 'reduce'` gibt es an denselben Stellen keine Animation mit dieser Kennung, der Zustand stimmt trotzdem.
- `/igmg`: Unmittelbar nach dem Reiterwechsel ist das neue Feld sichtbar, `aria-selected` stimmt, der Fokus liegt auf dem Reiter. Nach 400 ms hat kein Element unter den Reitern noch ein `translate`.
- Fünf Reiterwechsel per Pfeiltaste ohne Pause enden beim richtigen Feld, ohne übrig gebliebenes `clip-path`.
- `/quran`: „yasin“ zügig getippt zeigt dieselben Treffer wie heute, kein `li[data-nr]` ist doppelt im DOM.
- Von der Startseite über das Menü zu „Über uns“ läuft eine Animation an `::view-transition-group(wort)`; bei „Vorstand“ läuft an `::view-transition-new(wort)` keine. Danach trägt kein Element mehr den Namen `wort`, und Zurück funktioniert.
- Lesezeichen: Nach dem Entfernen liegt der Fokus auf dem nächsten Entfernen-Knopf, nach dem letzten auf dem Link zum Koran.
- Wissen-Dialog: Nach dem Wechsel zum ähnlichen Artikel ist `scrollTop` 0 und die Überschrift hat den Fokus.
- Verwaltung: Bei künstlich verzögerter Antwort trägt der getippte Reiter sofort `data-hin`, `aria-current` steht bis zur Antwort am alten. Nach „In den Papierkorb“ rücken die übrigen Zeilen auf.
- Schülertabelle: Nach Sortieren stimmen Reihenfolge und `aria-sort`, während des Wegs liegt der Tabellenkopf über den Zeilen (`elementFromPoint`).

**Bestehende Specs bleiben grün:** `veranstaltungen`, `quran`, `suche`, `konten`, `gebetszeiten-quelle`, `verwaltung-eingaenge`, `verwaltung-lernen`, `verwaltung-neuigkeiten`, `verwaltung-gebetszeiten`, `verwaltung-reihenfolge`.

**Leistung:** Erste Ladung je öffentlicher Seite höchstens 180 kB und je Seite höchstens 0,3 kB (gzip) mehr als davor. Mit vierfach gedrosseltem Prozessor keine Aufgabe über 50 ms durch `gleite` auf `/quran` und in der Schülertabelle. Wird der Wert gerissen, zuerst die Zahl der bewegten Zeilen begrenzen, nicht die Dauer.

**Mit dem Auge (390 px und 1440 px, Tag und Nacht):** Unter den Reitern springt nichts, und nirgends stehen zwei Texte lesbar übereinander.

### 8. Bewusst nicht gebaut
- Karte → Einzelseite: fertig, wo es Einzelseiten gibt.
- Hochzählende Zahlen: vom Grundsatz ausgeschlossen, Zahlen stehen sofort.
- Kalendermonate: statisch mit Sprungmarken, dort schaltet nichts um.
- Animierte Höhe (`height`, `interpolate-size`) bei Reitern und Dialog: rechnet bei jedem Bild das ganze Layout.
- Überblenden von altem und neuem Reiterfeld: zwei Texte übereinander. Bei Korantext ohnehin verboten.
- Wort → Überschrift aus Fußzeile, Daumenleiste und Türen sowie beim Weg nach oben.
- Abreißkalender „Zurücklegen/Heute“, Fastenvorschau der Startbühne, Ergebnis in „Mein Ort“: kleine Wirkung, später möglich.
- Lern-App: eigene Regeln (keine Bewegung per Skript), dort bauen gerade andere.
- Ladegerippe in der Verwaltung: Die alte Liste bleibt bis zur Antwort lesbar stehen.

**Risiken**

- Nur gelesen, nichts gemessen: Dauer, Bildrate und Zuwachs an JavaScript sind Vorgaben, keine Messwerte. Nach Schritt 1 am gedrosselten Telefonprofil messen, bevor die übrigen Stellen folgen.
- Der gekürzte Takt von gleite wirkt sofort auf alle Nutzer (Sofortsuche, Klassenwahl, Lernenden-Kartei). Die bisherigen bis zu 890 ms waren gewollt gestaltet; es wirkt danach knapper.
- Andere bauen im selben Baum. GebetszeitenTabs.tsx hat offene Änderungen, KopfMenues, MobilMenue, Sofortliste und Garten.tsx waren zuletzt in Arbeit. Vor jeder Datei git status prüfen, Beetliste nur nach Absprache kennzeichnen.
- globals.css gehört laut Leitfaden der Leitung. Die Regel für ::view-transition-group(.wort) muss dort stehen, weil der Seitenwechsel auf jeder Seite gilt.
- flushSync in Eingabe-Ereignissen (Wissen-Suche, Schülertabelle) zeichnet synchron. Bei sehr vollen Klassen kann das Tippen zäh werden; dann beim Tippen ohne Weg wechseln und nur beim Sortieren gleiten.
- translate an tr: In Tabellen mit border-collapse malt die Tabelle die Linien, sie bleiben während des Wegs stehen und nur der Inhalt fährt. In Safari gesondert ansehen; stört es, dort die Zeilen ohne Weg wechseln.
- translate an einem Folger macht ihn zum Bezugsrahmen für darin liegende position: fixed. Vor dem Bau prüfen, ob unter den Reitern etwas fest steht.
- Das Abbild 'liste' hängt für 150 ms ein fremdes Element ans Ende einer React-Liste. Regeln mit :last-child oder Zählungen in Tests können kurz abweichen; Tests wiederholend prüfen (toHaveCount).
- Wort und Überschrift: Trägt die h1 schon einen festen Übergangsnamen (Einzelseiten), muss der Rückweg vor dem von nurPaare laufen. Sonst bleibt view-transition-name auf none und Karte → Einzelseite verliert ihren Weg.
- CSS-Anker und anchor() mit Rückfallwert fehlen in älteren Browsern. Dort springt der Strich der Verwaltungsreiter wie heute, die Auswahl bleibt über den Rand sichtbar.
- useLinkStatus zeigt nichts, wenn die Antwort schon vorgeladen ist. Der E2E-Test muss die Antwort deshalb künstlich verzögern.
- Die Filterknöpfe werden im nicht gewählten Zustand bis zu 16 px breiter. Am Telefon passt in der Wischleiste etwas weniger ins Bild.

**Für Menschen**

- Nach dem Bau einmal auf einem echten iPhone und einem einfachen Android-Telefon ansehen: Terminfilter, Reiter auf der IGMG-Seite, Surensuche, Menü zu „Über uns“. Eine Entscheidung der Gemeinde ist nicht nötig, es kommen keine neuen Texte oder Angaben dazu.
