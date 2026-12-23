'use client';

import { useTranslations } from 'next-intl';
import { useContext, useState } from 'react';
import { Abschnitt, Leseangabe, MehrsprachigFeld, TextFeld } from '@/components/verwaltung/seiteninhalte/Felder';
import type { Mehrsprachig } from '@/components/verwaltung/seiteninhalte/hilfen';
import { NurLesenKontext } from '@/components/verwaltung/seiteninhalte/kontext';
import { Liste } from '@/components/verwaltung/seiteninhalte/Liste';
import { FormularRahmen, type Aktion } from '@/components/verwaltung/seiteninhalte/Rahmen';
import type { KontaktInhalt } from '@/lib/validierung/seiteninhalte';
import { Hinweise, useFormulartexte } from './bausteine';
import { leerMehr, optionalText, ausMehr, zahlZuJson, zuMehr, type MehrText } from './formwerte';

type KontaktZustand = {
  adresse: string;
  telefon: string;
  notfallTelefon: string;
  email: string;
  website: string;
  notfalltext: MehrText;
  anfahrtOeffentlich: MehrText;
  anfahrtAuto: MehrText;
  anfahrtFuss: MehrText;
  besuchstext: MehrText;
  social: { facebook: string; instagram: string; youtube: string };
  koordinaten: { breite: string; laenge: string };
};

type OeffnungZustand = { tage: MehrText; zeiten: string; von: number[]; start: string; ende: string };

/** Wochentage wie in der Fußzeile („Jetzt geöffnet“): 0 = Sonntag, 1 = Montag … 6 = Samstag. */
const WOCHENTAGE = [
  { tag: 1, schluessel: 'mo' },
  { tag: 2, schluessel: 'di' },
  { tag: 3, schluessel: 'mi' },
  { tag: 4, schluessel: 'do' },
  { tag: 5, schluessel: 'fr' },
  { tag: 6, schluessel: 'sa' },
  { tag: 0, schluessel: 'so' },
] as const;

function ausKontakt(k: KontaktInhalt): KontaktZustand {
  return {
    adresse: k.adresse,
    telefon: k.telefon,
    notfallTelefon: k.notfallTelefon,
    email: k.email,
    website: k.website,
    notfalltext: ausMehr(k.notfalltext),
    anfahrtOeffentlich: ausMehr(k.anfahrtOeffentlich),
    anfahrtAuto: ausMehr(k.anfahrtAuto),
    anfahrtFuss: ausMehr(k.anfahrtFuss),
    besuchstext: ausMehr(k.besuchstext),
    social: { facebook: k.social.facebook ?? '', instagram: k.social.instagram ?? '', youtube: k.social.youtube ?? '' },
    koordinaten: { breite: k.koordinaten ? String(k.koordinaten.breite) : '', laenge: k.koordinaten ? String(k.koordinaten.laenge) : '' },
  };
}

function ausOeffnung(o: KontaktInhalt['oeffnungszeiten'][number]): OeffnungZustand {
  return { tage: ausMehr(o.tage), zeiten: o.zeiten, von: o.von, start: o.start, ende: o.ende };
}

const neueOeffnung = (): OeffnungZustand => ({ tage: leerMehr(), zeiten: '', von: [], start: '', ende: '' });

/** Formwerte → Schema-Form (JSON): leere optionale Angaben fehlen, Koordinaten nur als Zahlen. */
function kontaktInhalt(z: KontaktZustand, oeffnungszeiten: OeffnungZustand[], angebote: MehrText[]) {
  const koord = z.koordinaten;
  return {
    adresse: z.adresse.trim(),
    telefon: z.telefon.trim(),
    notfallTelefon: z.notfallTelefon.trim(),
    email: z.email.trim(),
    website: z.website.trim(),
    oeffnungszeiten: oeffnungszeiten.map((o) => ({
      tage: zuMehr(o.tage),
      zeiten: o.zeiten.trim(),
      von: o.von,
      start: o.start,
      ende: o.ende,
    })),
    notfalltext: zuMehr(z.notfalltext),
    anfahrtOeffentlich: zuMehr(z.anfahrtOeffentlich),
    anfahrtAuto: zuMehr(z.anfahrtAuto),
    anfahrtFuss: zuMehr(z.anfahrtFuss),
    angebote: angebote.map((a) => zuMehr(a)),
    besuchstext: zuMehr(z.besuchstext),
    social: {
      facebook: optionalText(z.social.facebook),
      instagram: optionalText(z.social.instagram),
      youtube: optionalText(z.social.youtube),
    },
    koordinaten:
      koord.breite.trim() === '' && koord.laenge.trim() === ''
        ? undefined
        : { breite: zahlZuJson(koord.breite), laenge: zahlZuJson(koord.laenge) },
  };
}

/** Wochentage, an denen die Fußzeile „Jetzt geöffnet“ zeigt. */
function Tagewahl({ von, onChange }: { von: number[]; onChange: (von: number[]) => void }) {
  const t = useTranslations('verwaltung.seiteninhalteOrganisationen');
  if (useContext(NurLesenKontext)) {
    const tage = WOCHENTAGE.filter(({ tag }) => von.includes(tag)).map(({ schluessel }) => t(`wochentage.${schluessel}`));
    return tage.length > 0 ? <Leseangabe label={t('feld.von')}>{tage.join(', ')}</Leseangabe> : null;
  }
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 font-bold">{t('kontakt.wochentage')}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        {WOCHENTAGE.map(({ tag, schluessel }) => (
          <label key={tag} className="flex min-h-12 cursor-pointer items-center gap-2 font-bold">
            <input
              type="checkbox"
              className="size-6 accent-gruen-700"
              checked={von.includes(tag)}
              onChange={(e) => onChange(e.target.checked ? [...von, tag].sort((a, b) => a - b) : von.filter((x) => x !== tag))}
            />
            {t(`wochentage.${schluessel}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type Props = {
  aktion: Aktion;
  startwerte: KontaktInhalt;
  beispiel: boolean;
  unlesbar: boolean;
  nurLesen: boolean;
};

/**
 * Kontaktdaten (Seiteninhalt „kontakt“, Muster 4/6) im gemeinsamen Rahmen der Seiteninhalte: Der ganze Inhalt liegt im Zustand
 * dieser Komponente und geht als JSON im verborgenen Feld „inhalt“ mit. Die Action prüft mit dem Schema des Bereichs.
 */
export function KontaktFormular({ aktion, startwerte, beispiel, unlesbar, nurLesen }: Props) {
  const t = useTranslations('verwaltung.seiteninhalteOrganisationen');
  const [kontakt, setKontakt] = useState<KontaktZustand>(() => ausKontakt(startwerte));
  const [oeffnung, setOeffnung] = useState<OeffnungZustand[]>(() => startwerte.oeffnungszeiten.map(ausOeffnung));
  const [angebote, setAngebote] = useState<MehrText[]>(() => startwerte.angebote.map((a) => ausMehr(a)));

  const setze = (feld: 'adresse' | 'telefon' | 'notfallTelefon' | 'email' | 'website') => (wert: string) =>
    setKontakt((z) => ({ ...z, [feld]: wert }));
  const setzeMehr = (feld: 'notfalltext' | 'anfahrtOeffentlich' | 'anfahrtAuto' | 'anfahrtFuss' | 'besuchstext') => (wert: Mehrsprachig) =>
    setKontakt((z) => ({ ...z, [feld]: ausMehr(wert) }));
  const setzeSocial = (netz: keyof KontaktZustand['social']) => (wert: string) =>
    setKontakt((z) => ({ ...z, social: { ...z.social, [netz]: wert } }));
  const setzeKoordinate = (feld: keyof KontaktZustand['koordinaten']) => (wert: string) =>
    setKontakt((z) => ({ ...z, koordinaten: { ...z.koordinaten, [feld]: wert } }));

  const inhalt = kontaktInhalt(kontakt, oeffnung, angebote);
  return (
    <FormularRahmen
      wert={inhalt}
      aktion={aktion}
      nurLesen={nurLesen}
      texte={useFormulartexte()}
      vorsatz="feld"
      hinweis={<Hinweise beispiel={beispiel} unlesbar={unlesbar} />}
    >
      <Abschnitt
        id="adresse"
        pfade={['adresse', 'telefon', 'notfallTelefon', 'email', 'website']}
        wert={[inhalt.adresse, inhalt.telefon, inhalt.notfallTelefon, inhalt.email, inhalt.website]}
        titel={t('kontakt.abschnitt.adresse')}
      >
        <TextFeld
          pfad="adresse"
          label={t('feld.adresse')}
          hinweis={t('kontakt.hinweis.adresse')}
          wert={kontakt.adresse}
          onChange={setze('adresse')}
          zeilen={3}
          max={300}
        />
        <div className="grid gap-5 md:grid-cols-2">
          <TextFeld pfad="telefon" label={t('feld.telefon')} wert={kontakt.telefon} onChange={setze('telefon')} typ="tel" max={60} />
          <TextFeld
            pfad="notfallTelefon"
            label={t('feld.notfallTelefon')}
            wert={kontakt.notfallTelefon}
            onChange={setze('notfallTelefon')}
            typ="tel"
            max={60}
          />
          <TextFeld pfad="email" label={t('feld.email')} wert={kontakt.email} onChange={setze('email')} typ="email" max={200} />
          <TextFeld
            pfad="website"
            label={t('feld.website')}
            hinweis={t('kontakt.hinweis.website')}
            wert={kontakt.website}
            onChange={setze('website')}
            max={200}
          />
        </div>
      </Abschnitt>

      <Abschnitt id="oeffnungszeiten" wert={inhalt.oeffnungszeiten} titel={t('kontakt.abschnitt.zeiten')}>
        <p className="text-16 text-tinte-2">{t('kontakt.hinweis.ampel')}</p>
        <Liste
          pfad="oeffnungszeiten"
          titel={t('feld.oeffnungszeiten')}
          titelVerborgen
          eintraege={oeffnung}
          onChange={setOeffnung}
          neu={neueOeffnung}
          einzahl={t('gruppe.oeffnungszeiten')}
          hinzufuegen={t('kontakt.hinzufuegen.oeffnungszeit')}
          nameVon={(o) => o.tage.de.trim()}
          zusatzVon={(o) => o.zeiten.trim() || undefined}
          renderEintrag={(o, i, aendern) => (
            <>
              <MehrsprachigFeld
                pfad={`oeffnungszeiten.${i}.tage`}
                label={t('feld.tage')}
                hinweis={t('kontakt.hinweis.tage')}
                wert={o.tage}
                onChange={(tage) => aendern({ ...o, tage: ausMehr(tage) })}
                max={60}
              />
              <TextFeld
                pfad={`oeffnungszeiten.${i}.zeiten`}
                label={t('feld.zeiten')}
                hinweis={t('kontakt.hinweis.zeiten')}
                wert={o.zeiten}
                onChange={(zeiten) => aendern({ ...o, zeiten })}
                max={60}
              />
              <Tagewahl von={o.von} onChange={(von) => aendern({ ...o, von })} />
              <div className="grid gap-5 md:grid-cols-2">
                <TextFeld
                  pfad={`oeffnungszeiten.${i}.start`}
                  label={t('feld.start')}
                  wert={o.start}
                  onChange={(start) => aendern({ ...o, start })}
                  typ="time"
                />
                <TextFeld
                  pfad={`oeffnungszeiten.${i}.ende`}
                  label={t('feld.ende')}
                  wert={o.ende}
                  onChange={(ende) => aendern({ ...o, ende })}
                  typ="time"
                />
              </div>
            </>
          )}
        />
      </Abschnitt>

      <Abschnitt id="notfalltext" wert={inhalt.notfalltext} mitSprachen titel={t('kontakt.abschnitt.notfall')}>
        <MehrsprachigFeld
          pfad="notfalltext"
          label={t('feld.notfalltext')}
          wert={kontakt.notfalltext}
          onChange={setzeMehr('notfalltext')}
          zeilen={2}
          max={300}
        />
      </Abschnitt>

      <Abschnitt
        id="anfahrt"
        pfade={['anfahrtOeffentlich', 'anfahrtAuto', 'anfahrtFuss']}
        wert={[inhalt.anfahrtOeffentlich, inhalt.anfahrtAuto, inhalt.anfahrtFuss]}
        mitSprachen
        titel={t('kontakt.abschnitt.anfahrt')}
      >
        {(['anfahrtOeffentlich', 'anfahrtAuto', 'anfahrtFuss'] as const).map((feld) => (
          <MehrsprachigFeld
            key={feld}
            pfad={feld}
            label={t(`feld.${feld}`)}
            wert={kontakt[feld]}
            onChange={setzeMehr(feld)}
            zeilen={2}
            max={300}
          />
        ))}
      </Abschnitt>

      <Abschnitt id="besuchstext" wert={inhalt.besuchstext} mitSprachen titel={t('kontakt.abschnitt.besuch')}>
        <MehrsprachigFeld
          pfad="besuchstext"
          label={t('feld.besuchstext')}
          wert={kontakt.besuchstext}
          onChange={setzeMehr('besuchstext')}
          zeilen={3}
          max={500}
        />
      </Abschnitt>

      <Abschnitt id="angebote" wert={inhalt.angebote} titel={t('feld.angebote')}>
        <Liste
          pfad="angebote"
          titel={t('feld.angebote')}
          titelVerborgen
          eintraege={angebote}
          onChange={setAngebote}
          neu={leerMehr}
          einzahl={t('gruppe.angebote')}
          hinzufuegen={t('kontakt.hinzufuegen.angebot')}
          renderEintrag={(angebot, i, aendern) => (
            <MehrsprachigFeld
              pfad={`angebote.${i}`}
              label={t('feld.text')}
              wert={angebot}
              onChange={(neu) => aendern(ausMehr(neu))}
              max={200}
            />
          )}
        />
      </Abschnitt>

      <Abschnitt id="social" wert={inhalt.social} titel={t('kontakt.abschnitt.social')}>
        <p className="text-16 text-tinte-2">{t('kontakt.hinweis.social')}</p>
        {(['facebook', 'instagram', 'youtube'] as const).map((netz) => (
          <TextFeld
            key={netz}
            pfad={`social.${netz}`}
            label={t(`feld.${netz}`)}
            wert={kontakt.social[netz]}
            onChange={setzeSocial(netz)}
            typ="url"
            max={200}
          />
        ))}
      </Abschnitt>

      <Abschnitt id="koordinaten" wert={inhalt.koordinaten} titel={t('kontakt.abschnitt.koordinaten')}>
        <p className="text-16 text-tinte-2">{t('kontakt.hinweis.koordinaten')}</p>
        <div className="grid gap-5 md:grid-cols-2">
          <TextFeld
            pfad="koordinaten.breite"
            label={t('feld.breite')}
            wert={kontakt.koordinaten.breite}
            onChange={setzeKoordinate('breite')}
            inputMode="decimal"
          />
          <TextFeld
            pfad="koordinaten.laenge"
            label={t('feld.laenge')}
            wert={kontakt.koordinaten.laenge}
            onChange={setzeKoordinate('laenge')}
            inputMode="decimal"
          />
        </div>
      </Abschnitt>
    </FormularRahmen>
  );
}
