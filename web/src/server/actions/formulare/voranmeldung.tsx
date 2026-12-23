'use server';

import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import { VoranmeldungErfolg, VoranmeldungFormular } from '@/components/website/formulare/VoranmeldungFormular';
import type { FormularAntwort } from '@/lib/formulare/ergebnis';
import { FELD_WEITERES_KIND, geschwisterWeg, RICHTUNG_GESCHWISTER, werteFuerGeschwister } from '@/lib/formulare/geschwister';
import { zurueckOhneSkript } from '@/lib/formulare/ohne-skript';
import { verarbeiteFormular, type Einwilligung, type GeplanteMail } from '@/lib/formulare/verarbeiten';
import { schrittMitFehler, wizardSchritt } from '@/lib/formulare/wizard';
import { funktionAn } from '@/lib/funktionen';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { BEISPIEL_IBANS } from '@/lib/lernen/schueler';
import { voranmeldungSchemaFuer, voranmeldungSchritte } from '@/lib/validierung/formulare/voranmeldung';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { kursIdFuerVoranmeldung } from '@/server/queries/kurse';

type Sprache = 'de' | 'tr' | 'en';

/**
 * Schüler-Voranmeldung (B05, ADR 0005, E-028) und digitales Anmeldeformular (ADR 0054). Alle Schritte außer dem letzten:
 * nur prüfen und den nächsten Schritt rendern (kein Speichern, keine Ratenbegrenzung, kein ALTCHA). Letzter Schritt:
 * `verarbeiteFormular` mit den Einwilligungen (je Schlüssel der wörtlich angezeigte Text); Bestätigung an Elternteil 1,
 * Benachrichtigung an die zuständigen Rollen (ohne Formulardaten).
 * Mit Schalter `anmeldung_beitrag` sechs Schritte (Gesundheit, Beitrag per SEPA-Lastschrift, Einverständnis zur
 * Anmeldung) – geprüft wird je Anfrage derselbe Schalter wie beim Bau der Seite. In der Vorführung (ADR 0052) nimmt das
 * Schema nur die Beispiel-IBAN an; echte Bankverbindungen gehören nicht auf die Testadresse.
 * Gewünschter Kurs (F-44): das versteckte Feld `kurs` (Kurskennung aus „Für diesen Kurs voranmelden“) wird nur für
 * erlaubte Kurse übernommen und als `eingang.bezug_id` gespeichert – nicht in den verschlüsselten Formulardaten.
 * Geschwisterkind (Welle 20, `lib/formulare/geschwister.ts`): Die Dankesseite schickt Adresse, Eltern und Bankverbindung zurück an
 * Schritt 1. Das ist eine eigene Voranmeldung mit allen Prüfungen; Einwilligungen und SEPA-Mandat gibt es je Kind neu.
 */
export async function sendeVoranmeldung(_vorher: FormularAntwort | null, fd: FormData): Promise<FormularAntwort> {
  await zurueckOhneSkript();
  const sprache = (['de', 'tr', 'en'].includes(String(fd.get('sprache'))) ? fd.get('sprache') : 'de') as Sprache;
  const beitrag = await funktionAn('anmeldung_beitrag');
  const schema = voranmeldungSchemaFuer({ beitrag, nurIbans: vorfuehrung() ? BEISPIEL_IBANS : undefined });
  if (fd.get('richtung') === RICHTUNG_GESCHWISTER) {
    const werte = { ...werteFuerGeschwister(fd), [FELD_WEITERES_KIND]: 'ja' };
    return { status: 'schritt', ansicht: <VoranmeldungFormular sprache={sprache} beitrag={beitrag} werte={werte} /> };
  }
  const { schritte, bekannt } =
    fd.get(FELD_WEITERES_KIND) === 'ja'
      ? geschwisterWeg(voranmeldungSchritte(beitrag))
      : { schritte: voranmeldungSchritte(beitrag), bekannt: [] };
  const stand = wizardSchritt(fd, schema, schritte, [], bekannt);
  if (stand.art === 'schritt') {
    return {
      status: stand.ergebnis ? 'fehler' : 'schritt',
      fehler: stand.ergebnis?.fehler,
      feldFehler: stand.ergebnis?.feldFehler,
      ansicht: (
        <VoranmeldungFormular
          sprache={sprache}
          beitrag={beitrag}
          schritt={stand.schritt}
          werte={stand.werte}
          ergebnis={stand.ergebnis}
          aendern={stand.aendern}
          geaendert={stand.geaendert}
          // Fehlt im letzten Schritt ein Haken, setzt React das Formular zurück und ALTCHA verliert seine Lösung: neue Aufgabe
          altchaSchluessel={stand.ergebnis ? randomUUID() : undefined}
        />
      ),
    };
  }
  const [t, kursId] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'voranmeldung' }),
    kursIdFuerVoranmeldung(fd.get('kurs')),
  ]);
  const ergebnis = await verarbeiteFormular({
    art: 'voranmeldung',
    fd,
    schema,
    sprache,
    // Geschwister nacheinander, am Anmeldetag mehrere Familien über das WLAN der Moschee; ALTCHA bleibt je Einsendung
    grenze: { max: 20, fensterSekunden: 600 },
    bestaetigungen: { max: 6, fensterSekunden: 86_400 },
    bezugId: () => kursId,
    // Nachweis je Erklärung: Schlüssel und genau der angezeigte Text (Textversion = SHA-256); Gesundheit nur, wenn erteilt
    einwilligungen: (d) => {
      const liste: Einwilligung[] = [
        { schluessel: 'voranmeldung.einwilligung.kontakt', text: t('einwilligung.kontakt') },
        { schluessel: 'voranmeldung.einwilligung.datenschutz', text: t('einwilligung.datenschutz') },
      ];
      if (d.einwilligungAnmeldung === 'ja')
        liste.push({ schluessel: 'voranmeldung.einwilligung.anmeldung', text: t('einwilligung.anmeldung') });
      // Das Mandat besteht aus der Erklärung und dem Hinweis darüber (Rückforderung binnen acht Wochen): beides im Nachweis
      if (d.einwilligungSepa === 'ja')
        liste.push({
          schluessel: 'voranmeldung.einwilligung.sepa',
          text: `${t('einwilligung.sepa')}\n${t('hinweisMandat')}`,
        });
      if (d.einwilligungGesundheit === 'ja')
        liste.push({ schluessel: 'voranmeldung.einwilligung.gesundheit', text: t('einwilligung.gesundheit') });
      return liste;
    },
    mails: (d): GeplanteMail[] => [
      {
        an: d.eltern1Email,
        vorlage: 'bestaetigung',
        sprache,
        daten: { art: 'voranmeldung', datum: datumOhneWochentag(new Date(), sprache) },
      },
      { an: 'rolle:voranmeldung', vorlage: 'benachrichtigung', sprache: 'de', daten: { art: 'voranmeldung' } },
    ],
  });
  if (ergebnis.status === 'erfolg')
    return {
      status: 'erfolg',
      geschwister: true,
      ansicht: <VoranmeldungErfolg sprache={sprache} beitrag={beitrag} werte={werteFuerGeschwister(fd)} />,
    };
  const fehler = ergebnis.status === 'fehler' ? ergebnis : { status: 'fehler' as const, fehler: 'allgemein' };
  // Zurück in den ersten Schritt mit Fehler (Zod) bzw. in den letzten (ALTCHA, Rate); neue ALTCHA-Aufgabe. Von einem früheren
  // Schritt führt „Weiter“ wieder aufs Angabenblatt.
  const schritt = schrittMitFehler(fehler.feldFehler, schritte);
  return {
    status: 'fehler',
    fehler: fehler.fehler,
    feldFehler: fehler.feldFehler,
    ansicht: (
      <VoranmeldungFormular
        sprache={sprache}
        beitrag={beitrag}
        schritt={schritt}
        aendern={schritt < schritte.length - 1}
        werte={fehler.werte}
        ergebnis={fehler}
        altchaSchluessel={randomUUID()}
      />
    ),
  };
}
