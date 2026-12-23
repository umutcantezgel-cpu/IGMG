'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Abschnitt, AuswahlFeld, MehrsprachigFeld, TextFeld } from '@/components/verwaltung/seiteninhalte/Felder';
import type { Mehrsprachig } from '@/components/verwaltung/seiteninhalte/hilfen';
import { Liste } from '@/components/verwaltung/seiteninhalte/Liste';
import { FormularRahmen, type Aktion } from '@/components/verwaltung/seiteninhalte/Rahmen';
import {
  AKTIVITAET_SYMBOLE,
  DACHVERBAND_ZIELE,
  type AktivitaetSymbol,
  type DachverbandZiel,
  type OrganisationInhalt,
} from '@/lib/validierung/seiteninhalte/organisation';
import { Hinweise, useFormulartexte } from './bausteine';
import { ausMehr, leerMehr, zuMehr, type MehrText } from './formwerte';

export type OrgZustand = {
  beschreibung: MehrText;
  mission: MehrText;
  vision: MehrText;
  kontakt: { adresse: string; telefon: string; email: string };
  /** Seite beim Dachverband; leer heißt „kein Verweis“ (null im Inhalt). */
  dachverband: DachverbandZiel | '';
};

export type AktivitaetZustand = { symbol: AktivitaetSymbol; titel: MehrText; text: MehrText };

/** Inhalt → Formwerte. Jedes Feld des Schemas muss hier und in `organisationInhalt` stehen, sonst geht es beim Speichern verloren. */
export function ausOrganisation(o: OrganisationInhalt): OrgZustand {
  return {
    beschreibung: ausMehr(o.beschreibung),
    mission: ausMehr(o.mission),
    vision: ausMehr(o.vision),
    kontakt: { adresse: o.kontakt.adresse, telefon: o.kontakt.telefon, email: o.kontakt.email },
    dachverband: o.dachverband ?? '',
  };
}

/** Formwerte → Schema-Form (JSON). Name und Untertitel sind festgelegt und stehen nicht im Inhalt. */
export function organisationInhalt(z: OrgZustand, aktivitaeten: AktivitaetZustand[], zeilen: MehrText[]) {
  return {
    beschreibung: zuMehr(z.beschreibung),
    mission: zuMehr(z.mission),
    vision: zuMehr(z.vision),
    aktivitaeten: aktivitaeten.map((a) => ({ symbol: a.symbol, titel: zuMehr(a.titel), text: zuMehr(a.text) })),
    oeffnungszeiten: zeilen.map((w) => zuMehr(w)),
    kontakt: { adresse: z.kontakt.adresse.trim(), telefon: z.kontakt.telefon.trim(), email: z.kontakt.email.trim() },
    dachverband: z.dachverband === '' ? null : z.dachverband,
  };
}

type Props = {
  aktion: Aktion;
  startwerte: OrganisationInhalt;
  beispiel: boolean;
  unlesbar: boolean;
};

/**
 * Inhalt einer Organisationsseite (Bereich `organisation-…`, Muster 4/6) im gemeinsamen Rahmen der Seiteninhalte. Das Ziel steht
 * in der Action (an die Seite gebunden), die Oberfläche zeigt nur die Angaben dieser Organisation. Die Seite beim Dachverband ist
 * eine Auswahl aus dem IGMG-Netzwerk (E-044) – keine freie Adresse; Linktexte und Adressen pflegt das Netzwerk.
 */
export function OrganisationFormular({ aktion, startwerte, beispiel, unlesbar }: Props) {
  const t = useTranslations('verwaltung.seiteninhalteOrganisationen');
  const [org, setOrg] = useState<OrgZustand>(() => ausOrganisation(startwerte));
  const [aktivitaeten, setAktivitaeten] = useState<AktivitaetZustand[]>(() =>
    startwerte.aktivitaeten.map((a) => ({ symbol: a.symbol, titel: ausMehr(a.titel), text: ausMehr(a.text) })),
  );
  const [zeilen, setZeilen] = useState<MehrText[]>(() => startwerte.oeffnungszeiten.map((z) => ausMehr(z)));

  const setzeMehr = (feld: 'beschreibung' | 'mission' | 'vision') => (wert: Mehrsprachig) =>
    setOrg((z) => ({ ...z, [feld]: ausMehr(wert) }));
  const setzeKontakt = (feld: keyof OrgZustand['kontakt']) => (wert: string) =>
    setOrg((z) => ({ ...z, kontakt: { ...z.kontakt, [feld]: wert } }));

  const inhalt = organisationInhalt(org, aktivitaeten, zeilen);
  return (
    <FormularRahmen
      wert={inhalt}
      aktion={aktion}
      nurLesen={false}
      texte={useFormulartexte()}
      vorsatz="feld"
      hinweis={<Hinweise beispiel={beispiel} unlesbar={unlesbar} />}
    >
      <Abschnitt id="beschreibung" wert={inhalt.beschreibung} mitSprachen titel={t('organisation.abschnitt.ueber')}>
        <MehrsprachigFeld
          pfad="beschreibung"
          label={t('feld.beschreibung')}
          wert={org.beschreibung}
          onChange={setzeMehr('beschreibung')}
          zeilen={6}
          max={1200}
        />
      </Abschnitt>

      <Abschnitt
        id="mission"
        pfade={['mission', 'vision']}
        wert={[inhalt.mission, inhalt.vision]}
        mitSprachen
        titel={t('organisation.abschnitt.mission')}
      >
        <MehrsprachigFeld
          pfad="mission"
          label={t('feld.mission')}
          wert={org.mission}
          onChange={setzeMehr('mission')}
          zeilen={4}
          max={600}
        />
        <MehrsprachigFeld pfad="vision" label={t('feld.vision')} wert={org.vision} onChange={setzeMehr('vision')} zeilen={4} max={600} />
      </Abschnitt>

      <Abschnitt id="dachverband" wert={inhalt.dachverband} titel={t('organisation.abschnitt.dachverband')}>
        <AuswahlFeld
          pfad="dachverband"
          label={t('feld.dachverband')}
          hinweis={t('organisation.hinweis.dachverband')}
          wert={org.dachverband}
          onChange={(dachverband) => setOrg((z) => ({ ...z, dachverband }))}
          optionen={[
            { wert: '', text: t('dachverband.keiner') },
            ...DACHVERBAND_ZIELE.map((z) => ({ wert: z, text: t(`dachverband.${z}`) })),
          ]}
        />
      </Abschnitt>

      <Abschnitt id="aktivitaeten" wert={inhalt.aktivitaeten} titel={t('organisation.abschnitt.aktivitaeten')}>
        <p className="text-16 text-tinte-2">{t('organisation.hinweis.aktivitaeten')}</p>
        <Liste
          pfad="aktivitaeten"
          titel={t('feld.aktivitaeten')}
          titelVerborgen
          eintraege={aktivitaeten}
          maximal={8}
          onChange={setAktivitaeten}
          neu={(): AktivitaetZustand => ({ symbol: 'star', titel: leerMehr(), text: leerMehr() })}
          einzahl={t('gruppe.aktivitaeten')}
          hinzufuegen={t('organisation.hinzufuegen.aktivitaet')}
          zusatzVon={(a) => t(`symbol.${a.symbol}`)}
          renderEintrag={(a, i, aendern) => (
            <>
              <MehrsprachigFeld
                pfad={`aktivitaeten.${i}.titel`}
                label={t('feld.titel')}
                wert={a.titel}
                onChange={(titel) => aendern({ ...a, titel: ausMehr(titel) })}
                max={120}
              />
              <MehrsprachigFeld
                pfad={`aktivitaeten.${i}.text`}
                label={t('feld.text')}
                wert={a.text}
                onChange={(text) => aendern({ ...a, text: ausMehr(text) })}
                zeilen={3}
                max={400}
              />
              <AuswahlFeld
                pfad={`aktivitaeten.${i}.symbol`}
                label={t('feld.symbol')}
                wert={a.symbol}
                onChange={(symbol) => aendern({ ...a, symbol })}
                optionen={AKTIVITAET_SYMBOLE.map((s) => ({ wert: s, text: t(`symbol.${s}`) }))}
              />
            </>
          )}
        />
      </Abschnitt>

      <Abschnitt id="oeffnungszeiten" wert={inhalt.oeffnungszeiten} titel={t('organisation.abschnitt.oeffnungszeiten')}>
        <p className="text-16 text-tinte-2">{t('organisation.hinweis.oeffnungszeiten')}</p>
        <Liste
          pfad="oeffnungszeiten"
          titel={t('feld.oeffnungszeiten')}
          titelVerborgen
          eintraege={zeilen}
          maximal={10}
          onChange={setZeilen}
          neu={leerMehr}
          einzahl={t('gruppe.oeffnungszeiten')}
          hinzufuegen={t('organisation.hinzufuegen.oeffnungszeit')}
          renderEintrag={(zeile, i, aendern) => (
            <MehrsprachigFeld
              pfad={`oeffnungszeiten.${i}`}
              label={t('feld.text')}
              wert={zeile}
              onChange={(neu) => aendern(ausMehr(neu))}
              max={120}
            />
          )}
        />
      </Abschnitt>

      <Abschnitt id="kontakt" wert={inhalt.kontakt} titel={t('organisation.abschnitt.kontakt')}>
        <p className="text-16 text-tinte-2">{t('organisation.hinweis.kontakt')}</p>
        <TextFeld
          pfad="kontakt.adresse"
          label={t('feld.adresse')}
          wert={org.kontakt.adresse}
          onChange={setzeKontakt('adresse')}
          zeilen={2}
          max={300}
        />
        <div className="grid gap-5 md:grid-cols-2">
          <TextFeld
            pfad="kontakt.telefon"
            label={t('feld.telefon')}
            wert={org.kontakt.telefon}
            onChange={setzeKontakt('telefon')}
            typ="tel"
            max={60}
          />
          <TextFeld
            pfad="kontakt.email"
            label={t('feld.email')}
            wert={org.kontakt.email}
            onChange={setzeKontakt('email')}
            typ="email"
            max={200}
          />
        </div>
      </Abschnitt>
    </FormularRahmen>
  );
}
