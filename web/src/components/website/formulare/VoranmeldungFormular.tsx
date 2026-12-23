import '@/app/gestaltung/formular.css';
import { Plus } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { AltchaFeld } from '@/components/formular/AltchaFeld';
import { FeldBereich, FeldHaken, FeldOptionen, FeldText } from '@/components/formular/Felder';
import { FormWizard, type WizardSchritt } from '@/components/formular/FormWizard';
import { ErfolgsAnsicht } from '@/components/formular/Rueckmeldung';
import { textMitSprache } from '@/components/website/Text';
import { pfadFuer } from '@/i18n/navigation';
import { FELD_WEITERES_KIND, geschwisterWeg, RICHTUNG_GESCHWISTER } from '@/lib/formulare/geschwister';
import type { Fehlerstand } from '@/lib/formulare/wizard';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { BEISPIEL_IBANS, euro, ibanMaskiert, KURSBEITRAG_CENT } from '@/lib/lernen/schueler';
import { ibanAnzeige } from '@/lib/spenden/girocode';
import { GESCHLECHTER, KLASSEN, ROLLE_VORBELEGT, ROLLEN, voranmeldungSchritte } from '@/lib/validierung/formulare/voranmeldung';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { kurseFuerVoranmeldung } from '@/server/queries/kurse';
import { Angabenblatt, type Blattgruppe } from './Angabenblatt';
import { KlassenWahl } from './KlassenWahl';
import { KursWahl } from './KursWahl';
import { Schultasche } from './Schultasche';
import { VoranmeldungTestHinweis } from './VoranmeldungTestHinweis';

type Sprache = 'de' | 'tr' | 'en';

/**
 * Schüler-Voranmeldung (B05, Blatt S20, design/StudentRegistration.dc.html) im FormWizard (E-028) – mit Schalter
 * `anmeldung_beitrag` das digitale Anmeldeformular (ADR 0054) in sechs Schritten wie das Papier: Kind, Adresse, Eltern,
 * Gesundheit, Beitrag (SEPA-Lastschrift), Einverständnis. Ohne Schalter die bisherigen vier Schritte.
 * Server-Komponente – die Seite rendert Schritt 1 leer (Schalter beim Bau ausgewertet), `sendeVoranmeldung` jeden
 * weiteren Schritt mit den Werten und demselben Schalter. Über dem Wizard steht der gewünschte Kurs (F-44, `KursWahl`),
 * wenn die Seite über „Für diesen Kurs voranmelden“ kam. Den Hinweis „Testversion“ der Vorführung (ADR 0052) gibt die Seite
 * der Insel mit (`FormularTestHinweis`); die Beispiel-IBAN steht nur am Feld. Neben den Schritten packt sich die Schultasche.
 * Über den Einwilligungen liegt im letzten Schritt alles ausgefüllt auf einem Blatt (`Angabenblatt`, Welle 19): „Ändern“ öffnet den
 * Schritt dazu, „Weiter zum Blatt“ führt zurück an dieselbe Stelle.
 * Schritt 1 fragt erst nach dem Kind, dann nach der Klasse (`KlassenWahl`, Welle 20). Beim Geschwisterkind sind Adresse, Eltern und
 * Bankverbindung schon ausgefüllt und abgehakt; das SEPA-Mandat steht dann im letzten Schritt unter dem Blatt mit dem Konto.
 */
export async function VoranmeldungFormular({
  sprache,
  beitrag = false,
  schritt = 0,
  werte = {},
  ergebnis,
  aendern,
  geaendert,
  altchaSchluessel,
}: {
  sprache: Sprache;
  /** Schalter `anmeldung_beitrag` (Gesundheit, Beitrag, Einverständnis zur Anmeldung) */
  beitrag?: boolean;
  schritt?: number;
  werte?: Record<string, unknown>;
  ergebnis?: Fehlerstand;
  /** vom Angabenblatt aus geöffnet (`wizardSchritt`) */
  aendern?: boolean;
  /** Schritt, der eben geändert wurde: Dort steht das Blatt beim Zurückkommen */
  geaendert?: number;
  altchaSchluessel?: string;
}) {
  const [t, tf, kurse] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'voranmeldung' }),
    getTranslations({ locale: sprache, namespace: 'formulare' }),
    kurseFuerVoranmeldung(),
  ]);
  // Vorführung (nur die Beispiel-IBAN): beim Bau entschieden (wie der Kopf), in der Action derselbe Wert – die Seite bleibt
  // statisch
  const testversion = vorfuehrung();
  const kursWahl = Object.fromEntries(
    kurse.map((k) => {
      const { text, lang } = textMitSprache(k.titel, sprache);
      return [k.slug, { titel: text, lang }];
    }),
  );
  const fehlerTexte = tf.raw('fehler') as Record<string, string>;
  const w = (k: string) => (typeof werte[k] === 'string' ? (werte[k] as string) : undefined);
  const f = (k: string) => {
    const s = ergebnis?.feldFehler?.[k];
    return s ? (fehlerTexte[s] ?? fehlerTexte.ungueltig) : undefined;
  };
  const weiteresKind = w(FELD_WEITERES_KIND) === 'ja';
  const p = tf('pflicht');
  const freiwillig = (label: string) => (
    <>
      {label} <span className="font-normal text-tinte-2">{tf('optional')}</span>
    </>
  );
  const text = (
    name: string,
    label: string,
    o: { pflicht?: boolean; typ?: 'text' | 'email' | 'tel' | 'date'; auto?: string; max?: number; voll?: boolean; hinweis?: string } = {},
  ) => (
    <FeldText
      name={name}
      label={label}
      typ={o.typ}
      pflicht={o.pflicht === false ? undefined : p}
      wert={w(name)}
      autoComplete={o.auto ?? 'off'}
      maxLaenge={o.max}
      hinweis={o.hinweis}
      fehler={f(name)}
      className={o.voll ? 'col-span-full' : undefined}
    />
  );
  const haken = (name: string, label: string, pflicht = true) => (
    <FeldHaken name={name} label={label} pflicht={pflicht ? p : undefined} wert={w(name) === 'ja'} fehler={f(name)} />
  );
  const eltern = (n: 1 | 2) => {
    const pf = n === 1;
    const opt = (label: string) => (pf ? label : freiwillig(label));
    return (
      <>
        {/* Papier: „Anne“ / „Baba“ – vorbelegt, frei änderbar (auch für andere sorgeberechtigte Personen) */}
        <div className="col-span-full">
          <FeldOptionen
            name={`eltern${n}Rolle`}
            typ="radio"
            kompakt
            label={t('feld.rolle')}
            wert={w(`eltern${n}Rolle`) ?? ROLLE_VORBELEGT[n]}
            fehler={f(`eltern${n}Rolle`)}
            optionen={ROLLEN.map((r) => ({ wert: r, label: t(`rolle.${r}`) }))}
          />
        </div>
        <FeldText
          name={`eltern${n}Name`}
          label={opt(t('feld.elternName'))}
          pflicht={pf ? p : undefined}
          wert={w(`eltern${n}Name`)}
          autoComplete={pf ? 'name' : 'off'}
          maxLaenge={100}
          fehler={f(`eltern${n}Name`)}
          className="col-span-full"
        />
        <FeldText
          name={`eltern${n}Telefon`}
          typ="tel"
          label={opt(t('feld.elternTelefon'))}
          pflicht={pf ? p : undefined}
          wert={w(`eltern${n}Telefon`)}
          autoComplete={pf ? 'tel' : 'off'}
          maxLaenge={30}
          fehler={f(`eltern${n}Telefon`)}
        />
        <FeldText
          name={`eltern${n}Email`}
          typ="email"
          label={opt(t('feld.elternEmail'))}
          pflicht={pf ? p : undefined}
          wert={w(`eltern${n}Email`)}
          autoComplete={pf ? 'email' : 'off'}
          maxLaenge={254}
          fehler={f(`eltern${n}Email`)}
        />
      </>
    );
  };
  // Gewählte Klasse für den Betrag im Schritt „Beitrag“ (vor der Wahl: Hinweis auf Schritt 1)
  const klasse = KLASSEN.find((k) => k === w('klasse'));
  const proMonat = (k: (typeof KLASSEN)[number]) => euro(KURSBEITRAG_CENT[k]);

  /** Alles bisher Ausgefüllte in der Reihenfolge des Papiers, mit dem Schritt, in dem es steht */
  const blatt = (): Blattgruppe[] => {
    const geburt = /^\d{4}-\d{2}-\d{2}$/.test(w('geburtsdatum') ?? '') ? new Date(`${w('geburtsdatum')}T12:00:00Z`) : null;
    const geschlecht = GESCHLECHTER.find((g) => g === w('geschlecht'));
    const wunschkurs = Object.hasOwn(kursWahl, w('kurs') ?? '') ? kursWahl[w('kurs')!] : null;
    const person = (n: 1 | 2) => {
      const rolle = ROLLEN.find((r) => r === w(`eltern${n}Rolle`)) ?? ROLLE_VORBELEGT[n];
      const [name, telefon, email] = [w(`eltern${n}Name`), w(`eltern${n}Telefon`), w(`eltern${n}Email`)];
      if (n === 2 && !name && !telefon && !email) return [{ label: t(`rolle.${rolle}`) }];
      return [
        { label: t(`rolle.${rolle}`), wert: name },
        { label: t('feld.elternTelefon'), wert: telefon },
        { label: t('feld.elternEmail'), wert: email, breit: true },
      ];
    };
    return [
      {
        titel: t('blatt.kurs'),
        schritt: 0,
        zeilen: [
          ...(wunschkurs ? [{ label: t('blatt.wunschkurs'), wert: wunschkurs.titel, lang: wunschkurs.lang, breit: true }] : []),
          {
            label: t('blatt.klasse'),
            wert: klasse && (beitrag ? t(`beitrag.klasse.${klasse}`) : t(`klasse.${klasse}`)),
            breit: true,
          },
        ],
      },
      {
        titel: t('blatt.kind'),
        schritt: 0,
        zeilen: [
          { label: t('blatt.name'), wert: [w('vorname'), w('nachname')].filter(Boolean).join(' ') },
          { label: t('blatt.geburtsdatum'), wert: geburt ? datumOhneWochentag(geburt, sprache) : w('geburtsdatum') },
          { label: t('blatt.geschlecht'), wert: geschlecht && t(`feld.${geschlecht}`) },
        ],
      },
      {
        titel: t('schritt.adresse'),
        schritt: 1,
        zeilen: [
          { label: t('feld.strasse'), wert: w('strasse') },
          { label: t('blatt.ort'), wert: [w('plz'), w('ort')].filter(Boolean).join(' ') },
        ],
      },
      { titel: t('blatt.eltern'), schritt: 2, zeilen: [...person(1), ...person(2)] },
      ...(beitrag
        ? [
            {
              titel: t('schritt.gesundheit'),
              schritt: 3,
              zeilen: [{ label: t('feld.gesundheit'), wert: w('gesundheit'), verdeckt: true, breit: true }],
            },
            {
              titel: t('schritt.beitrag'),
              schritt: 4,
              zeilen: [
                { label: t('beitrag.betrag'), wert: klasse && t('beitrag.proMonat', { betrag: proMonat(klasse) }) },
                { label: t('feld.kontoinhaber'), wert: w('kontoinhaber') },
                { label: t('feld.bank'), wert: w('bank') },
                { label: t('feld.iban'), wert: ibanMaskiert(w('iban')) },
              ],
            },
          ]
        : []),
    ];
  };

  const schrittKind: WizardSchritt = {
    titel: t('schritt.kind'),
    vorab: weiteresKind ? (
      <p className="max-w-text rounded-md bg-gruen-100 px-5 py-4 text-18 text-pretty md:text-20">
        {t(beitrag ? 'geschwisterkind.einleitungBeitrag' : 'geschwisterkind.einleitung')}
      </p>
    ) : null,
    gruppen: [
      {
        titel: t('gruppe.kind'),
        inhalt: (
          <>
            {text('vorname', t('feld.vorname'), { max: 100 })}
            {text('nachname', t('feld.nachname'), { max: 100 })}
            {text('geburtsdatum', t('feld.geburtsdatum'), { typ: 'date' })}
            <FeldOptionen
              name="geschlecht"
              typ="radio"
              label={t('feld.geschlecht')}
              pflicht={p}
              wert={w('geschlecht')}
              fehler={f('geschlecht')}
              spaltenMin="grid-cols-2"
              optionen={GESCHLECHTER.map((g) => ({ wert: g, label: t(`feld.${g}`) }))}
            />
            <div className="col-span-full">
              <KlassenWahl
                label={t('feld.klasse')}
                pflicht={p}
                wert={w('klasse')}
                ausAdresse={!weiteresKind}
                fehler={f('klasse')}
                texte={{
                  siegel: t.raw('passung.siegel') as string,
                  andere: t.raw('passung.andere') as string,
                  zuJung: t('passung.zuJung'),
                }}
                optionen={KLASSEN.map((k) => ({
                  wert: k,
                  label: beitrag ? t(`beitrag.klasse.${k}`) : t(`klasse.${k}`),
                  kurz: t(`beitrag.klasseKurz.${k}`),
                  beschreibung: t(`klasse.${k}Text`),
                  zusatz: beitrag ? t('beitrag.proMonat', { betrag: proMonat(k) }) : undefined,
                }))}
              />
            </div>
          </>
        ),
      },
    ],
  };
  const schrittAdresse: WizardSchritt = {
    titel: t('schritt.adresse'),
    gruppen: [
      {
        titel: t('gruppe.adresse'),
        inhalt: (
          <>
            {text('strasse', t('feld.strasse'), { auto: 'street-address', max: 120, voll: true })}
            {text('plz', t('feld.plz'), { auto: 'postal-code', max: 5 })}
            {text('ort', t('feld.ort'), { auto: 'address-level2', max: 80 })}
          </>
        ),
      },
    ],
  };
  const schrittEltern: WizardSchritt = {
    titel: t('schritt.eltern'),
    gruppen: [
      { titel: t('gruppe.eltern1'), inhalt: eltern(1) },
      { titel: t('gruppe.eltern2'), inhalt: eltern(2) },
    ],
  };
  const schrittGesundheit: WizardSchritt = {
    titel: t('schritt.gesundheit'),
    gruppen: [
      {
        titel: t('gruppe.gesundheit'),
        hinweis: t('hinweisGesundheit'),
        inhalt: (
          <>
            <FeldBereich
              name="gesundheit"
              label={freiwillig(t('feld.gesundheit'))}
              hinweis={t('feld.gesundheitHinweis')}
              wert={w('gesundheit')}
              zeilen={3}
              maxLaenge={500}
              vertraulich
              fehler={f('gesundheit')}
              className="col-span-full"
            />
            {/* Eigene Einwilligung nach Art. 9 Abs. 2 lit. a DSGVO: nie vorangekreuzt, Pflicht nur mit Angabe (Schema) */}
            <div className="col-span-full">{haken('einwilligungGesundheit', t('einwilligung.gesundheit'), false)}</div>
          </>
        ),
      },
    ],
  };
  const mandat = {
    titel: t('gruppe.mandat'),
    hinweis: t('hinweisMandat'),
    inhalt: <div className="col-span-full">{haken('einwilligungSepa', t('einwilligung.sepa'))}</div>,
  };
  const schrittBeitrag: WizardSchritt = {
    titel: t('schritt.beitrag'),
    gruppen: [
      {
        titel: t('gruppe.beitrag'),
        inhalt: (
          <dl className="col-span-full grid gap-x-6 gap-y-2 sm:raster-stammdaten">
            <div className="contents">
              <dt className="font-bold">{t('beitrag.betrag')}</dt>
              <dd className={klasse ? 'font-display text-24 leading-tight font-bold sm:text-30' : 'text-tinte-2'}>
                {klasse
                  ? t('beitrag.betragKlasse', { klasse: t(`beitrag.klasseKurz.${klasse}`), betrag: proMonat(klasse) })
                  : t('beitrag.betragOffen')}
              </dd>
            </div>
            <div className="contents">
              <dt className="font-bold">{t('beitrag.zahlungsweise')}</dt>
              <dd>{t('beitrag.zahlungsweiseWert')}</dd>
            </div>
          </dl>
        ),
      },
      {
        titel: t('gruppe.konto'),
        inhalt: (
          <>
            {text('kontoinhaber', t('feld.kontoinhaber'), { auto: 'name', max: 100, voll: true })}
            {text('bank', t('feld.bank'), { max: 100, voll: true })}
            {text('iban', t('feld.iban'), {
              max: 50,
              voll: true,
              // Vorführung: sichtbar im Formular, welche IBAN angenommen wird (die Action prüft dasselbe)
              hinweis: testversion ? t('feld.ibanNurBeispiel', { iban: ibanAnzeige(BEISPIEL_IBANS[0]) }) : t('feld.ibanHinweis'),
            })}
            {testversion ? (
              <div className="col-span-full -mt-3">
                <VoranmeldungTestHinweis sprache={sprache} />
              </div>
            ) : null}
          </>
        ),
      },
      ...(weiteresKind ? [] : [mandat]),
    ],
  };
  const letzter = beitrag ? 5 : 3;
  const schrittEinwilligungen: WizardSchritt = {
    titel: t('schritt.einwilligungen'),
    vorab: schritt === letzter ? <Angabenblatt sprache={sprache} gruppen={blatt()} geaendert={ergebnis ? undefined : geaendert} /> : null,
    gruppen: [
      {
        titel: t('gruppe.zusatz'),
        inhalt: (
          <>
            <FeldBereich
              name="geschwister"
              label={freiwillig(t('feld.geschwister'))}
              hinweis={t('feld.geschwisterHinweis')}
              wert={w('geschwister')}
              zeilen={3}
              maxLaenge={500}
              fehler={f('geschwister')}
              className="col-span-full"
            />
            {/* „Ausgefüllt von“ ersetzt „Datum & Unterschrift“ des Papiers; den Zeitpunkt speichert der Eingang */}
            {text('ausgefuelltVon', t('feld.ausgefuelltVon'), {
              max: 100,
              voll: true,
              hinweis: beitrag ? t('feld.ausgefuelltVonHinweis') : undefined,
            })}
          </>
        ),
      },
      ...(weiteresKind && beitrag ? [mandat] : []),
      {
        titel: t('gruppe.einwilligungen'),
        hinweis: beitrag ? t('hinweisEinwilligungenBeitrag') : t('hinweisEinwilligungen'),
        inhalt: (
          <div className="col-span-full flex flex-col gap-3">
            {haken('einwilligungKontakt', t('einwilligung.kontakt'))}
            {haken('einwilligungDatenschutz', t('einwilligung.datenschutz'))}
            {beitrag ? haken('einwilligungAnmeldung', t('einwilligung.anmeldung')) : null}
            <p className="text-16">
              <a href={pfadFuer('/datenschutz', sprache)} className="font-bold underline underline-offset-2">
                {t('einwilligung.datenschutzLink')}
              </a>
            </p>
          </div>
        ),
      },
    ],
  };

  /** Beschriftungen für die Fehler-Zusammenfassung, in der Reihenfolge, in der die Felder dastehen */
  const felder: Record<string, string> = {
    vorname: t('feld.vorname'),
    nachname: t('feld.nachname'),
    geburtsdatum: t('feld.geburtsdatum'),
    geschlecht: t('feld.geschlecht'),
    klasse: t('feld.klasse'),
    strasse: t('feld.strasse'),
    plz: t('feld.plz'),
    ort: t('feld.ort'),
    eltern1Rolle: t('zusammenfassung.eltern1Rolle'),
    eltern1Name: t('zusammenfassung.eltern1Name'),
    eltern1Telefon: t('zusammenfassung.eltern1Telefon'),
    eltern1Email: t('zusammenfassung.eltern1Email'),
    eltern2Rolle: t('zusammenfassung.eltern2Rolle'),
    eltern2Name: t('zusammenfassung.eltern2Name'),
    eltern2Telefon: t('zusammenfassung.eltern2Telefon'),
    eltern2Email: t('zusammenfassung.eltern2Email'),
    gesundheit: t('feld.gesundheit'),
    einwilligungGesundheit: t('zusammenfassung.einwilligungGesundheit'),
    kontoinhaber: t('feld.kontoinhaber'),
    bank: t('feld.bank'),
    iban: t('feld.iban'),
    einwilligungSepa: t('zusammenfassung.einwilligungSepa'),
    geschwister: t('feld.geschwister'),
    ausgefuelltVon: t('feld.ausgefuelltVon'),
    einwilligungKontakt: t('einwilligung.kontakt'),
    einwilligungDatenschutz: t('einwilligung.datenschutz'),
    einwilligungAnmeldung: t('zusammenfassung.einwilligungAnmeldung'),
  };
  const reihe = Object.keys(felder);
  const sortiert = ergebnis?.feldFehler
    ? {
        ...ergebnis,
        feldFehler: Object.fromEntries(Object.entries(ergebnis.feldFehler).sort(([a], [b]) => reihe.indexOf(a) - reihe.indexOf(b))),
      }
    : ergebnis;

  return (
    <>
      {weiteresKind ? <input type="hidden" name={FELD_WEITERES_KIND} value="ja" /> : null}
      {beitrag && schritt === 0 && !weiteresKind ? (
        <p className="max-w-einleitung pb-8 text-20 leading-einleitung text-pretty">{t('beitrag.einleitung')}</p>
      ) : null}
      <KursWahl kurse={kursWahl} vorlage={t.raw('kursWahl.text') as string} wert={weiteresKind ? '' : w('kurs')} />
      <FormWizard
        sprache={sprache}
        anordnung="seitenleiste"
        begleiter={<Schultasche schritte={beitrag ? 6 : 4} name={w('vorname')} zweite={weiteresKind} />}
        aktuell={schritt}
        aendern={aendern}
        fokusImBlatt={schritt === letzter && geaendert !== undefined}
        fertig={weiteresKind ? geschwisterWeg(voranmeldungSchritte(beitrag)).bekannt : undefined}
        ergebnis={sortiert}
        sendenText={t('absenden')}
        felder={felder}
        altcha={
          <AltchaFeld key={altchaSchluessel} sprache={sprache} texte={{ label: tf('altcha.label'), hinweis: tf('altcha.hinweis') }} />
        }
        schritte={
          beitrag
            ? [schrittKind, schrittAdresse, schrittEltern, schrittGesundheit, schrittBeitrag, schrittEinwilligungen]
            : [schrittKind, schrittAdresse, schrittEltern, schrittEinwilligungen]
        }
      />
    </>
  );
}

/**
 * Dankesseite. Der erste Knopf meldet gleich das Geschwisterkind an: Adresse, Eltern und Bankverbindung (`werte`, nur die Positivliste
 * aus `werteFuerGeschwister`) stehen dafür in versteckten Feldern dieser Ansicht; nach dem Neuladen ist nichts mehr davon da.
 */
export async function VoranmeldungErfolg({
  sprache,
  beitrag = false,
  werte,
}: {
  sprache: Sprache;
  beitrag?: boolean;
  werte: Record<string, string>;
}) {
  const t = await getTranslations({ locale: sprache, namespace: 'voranmeldung' });
  return (
    <ErfolgsAnsicht
      titel={t('erfolg.titel')}
      text={t('erfolg.text')}
      aktion={
        <div className="flex max-w-text flex-col items-start gap-3">
          <input type="hidden" name="sprache" value={sprache} />
          {Object.entries(werte).map(([name, wert]) => (
            <input key={name} type="hidden" name={name} value={wert} />
          ))}
          <button
            type="submit"
            name="richtung"
            value={RICHTUNG_GESCHWISTER}
            className="geschwisterknopf inline-flex min-h-14 druck cursor-pointer items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-lampe"
          >
            <Plus aria-hidden className="size-6 shrink-0" />
            {t('geschwisterkind.anmelden')}
          </button>
          <p className="text-18 text-pretty">{t(beitrag ? 'geschwisterkind.hinweisBeitrag' : 'geschwisterkind.hinweis')}</p>
        </div>
      }
      verweise={[
        { href: pfadFuer('/', sprache), label: t('erfolg.startseite') },
        { href: pfadFuer('/bildung/korankurse', sprache), label: t('erfolg.korankurse') },
      ]}
      bild={<Schultasche schritte={6} zu />}
    />
  );
}
