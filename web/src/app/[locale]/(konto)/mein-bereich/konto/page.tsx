import {
  ChevronDown,
  Ellipsis,
  FileDown,
  Fingerprint,
  GraduationCap,
  KeyRound,
  Languages,
  MonitorSmartphone,
  PenLine,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { AbmeldenKnopf } from '@/components/konto/AbmeldenKnopf';
import { Haken } from '@/components/konto/Haken';
import { KontoEinstieg } from '@/components/konto/KontoEinstieg';
import { Status } from '@/components/mein-bereich/Abschnitt';
import { Fach, type FachAngaben, Standpunkt } from '@/components/mein-bereich/Fach';
import { FachOeffner } from '@/components/mein-bereich/FachOeffner';
import {
  DatenExport,
  LoeschAntrag,
  PasswortAendernFormular,
  ProfilFormular,
  ZweiFaktorAbschalten,
  ZweiFaktorEinrichten,
} from '@/components/mein-bereich/KontoFormulare';
import { KNOPF_PRIMAER, KNOPF_SEKUNDAER } from '@/components/mein-bereich/Bausteine';
import { Schluesselbund } from '@/components/mein-bereich/Kontoblatt';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { PasskeyHinzufuegen } from '@/components/mein-bereich/PasskeyHinzufuegen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Dingnische } from '@/components/website/ornament/Dinge';
import type { Locale } from '@/i18n/routing';
import { aktuelleSitzungsId, faktorPflicht, verlangeKontoSeite } from '@/lib/konto/zugang';
import { absaetze, eigeneLernappEinwilligung, lernappMitKontoAn } from '@/lib/lernapp/einwilligung';
import { anzahlEigenerAbgaben } from '@/lib/lernapp/schreiben/folgen';
import { cn } from '@/lib/utils';
import { lernappBestenlisteZuruecknehmen, lernappEinwilligungAendern } from '@/server/actions/lernapp-einwilligung';
import { andereSitzungenBeenden, passkeyEntfernen, schreibabgabenLoeschen, sitzungBeenden } from '@/server/actions/mein-bereich';
import { ladeKontoDetails, ladeLoeschantrag } from '@/server/queries/konto';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meinBereich.meta');
  return { title: t('konto') };
}

/** Griff des Schlüssels je Thema: Symbol und Grün-Stufe; nur „Konto löschen“ ist rot */
const SCHLUESSEL = {
  profil: { Icon: UserRound, griff: 'bg-gruen-700 text-weiss' },
  passwort: { Icon: KeyRound, griff: 'bg-zypresse text-weiss' },
  'zwei-faktor': { Icon: ShieldCheck, griff: 'bg-salbei text-weiss' },
  passkeys: { Icon: Fingerprint, griff: 'bg-gruen-700 text-weiss' },
  sitzungen: { Icon: MonitorSmartphone, griff: 'bg-zypresse text-weiss' },
  daten: { Icon: FileDown, griff: 'bg-salbei text-weiss' },
  'lern-app': { Icon: GraduationCap, griff: 'bg-gruen-700 text-weiss' },
  schreibabgaben: { Icon: PenLine, griff: 'bg-zypresse text-weiss' },
  loeschen: { Icon: Trash2, griff: 'bg-koralle text-weiss' },
} as const;
const SPRACHNAME: Record<Locale, string> = { de: 'Deutsch', tr: 'Türkçe', en: 'English' };
const LOCALE: Record<Locale, string> = { de: 'de-DE', tr: 'tr-TR', en: 'en-GB' };
/** Rückmeldungen der Aktion „Schreibabgaben löschen“ (`?abgaben=…`); andere Werte zeigen nichts. */
const ABGABEN_MELDUNG = { geloescht: 'erfolg', bestaetigen: 'fehler', zuViele: 'fehler' } as const;
/** Rückmeldungen der Einwilligung „Lern-App“ (`?lernapp=…`, S-L3 N-2); andere Werte zeigen nichts. */
const LERNAPP_MELDUNG = {
  erteilt: 'erfolg',
  widerrufen: 'erfolg',
  ausgeblendet: 'erfolg',
  haken: 'fehler',
  eltern: 'info',
  zuViele: 'fehler',
} as const;

/**
 * Konto (AUFTRAG 3.5 „Alle“) als Schlüsselbund: je Thema eine Zeile mit dem Stand, das Formular klappt auf. Profil, Passwort, Zwei-Faktor (QR lokal als SVG), Passkeys, angemeldete Geräte,
 * Datenexport (Art. 15/20), Löschantrag (Art. 17). Lehrkräfte ohne zweiten Faktor sehen nur dessen Einrichtung
 * (`?faktor=pflicht`, Weiterleitung aus `verlangeKonto`). Kinderkonten: Sprache und Passwort,
 * dazu, was die Eltern erledigen; Geräte, Export und eigene Schreibabgaben liegen unter „Mehr“. Alles in Du-Form.
 * Wer Schreibabgaben der Lern-App gespeichert hat, kann sie hier endgültig löschen – auch Kinder und auch, wenn die
 * Gruppen der Lern-App ausgeschaltet sind (S-L2 N-2). Einwilligung „Lern-App“ (S-L3 N-2): ab 16 selbst erteilen, solange
 * ein Schalter mit Personendaten der Lern-App an ist; widerrufen und die Zustimmung zur Bestenliste zurücknehmen immer.
 */
export default async function KontoSeite({ searchParams }: PageProps<'/[locale]/mein-bereich/konto'>) {
  // Zeit und Sitzung je Anfrage (Cache Components)
  await connection();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeKontoSeite(sprache);
  const s = await searchParams;
  const [t, tb] = await Promise.all([getTranslations('meinBereich'), getTranslations('konto.bund')]);

  // Pflicht zum zweiten Faktor (Lehrkraft): nur die Einrichtung, ohne Navigation
  if (!k.zweiFaktorErfuellt && k.gemeindeRollen.includes('lehrkraft')) {
    return (
      <KontoEinstieg
        seite="mein-bereich"
        sprachZiel="/mein-bereich/konto"
        titel={t('konto.pflicht.titel')}
        ohneEinordnung
        konto={{ anzeigename: k.anzeigename }}
      >
        <div className="flex flex-col gap-6">
          <Meldung art="info">{t('konto.pflicht.text')}</Meldung>
          <ZweiFaktorEinrichten />
          <div className="border-t-2 border-tinte pt-5">
            <AbmeldenKnopf sprache={sprache} text={t('nav.abmelden')} />
          </div>
        </div>
      </KontoEinstieg>
    );
  }

  const aktuell = await aktuelleSitzungsId();
  const [details, antrag, abgaben, lernapp, lernappAn] = await Promise.all([
    ladeKontoDetails(k.benutzerId, aktuell),
    ladeLoeschantrag(k.benutzerId),
    anzahlEigenerAbgaben(k.benutzerId),
    eigeneLernappEinwilligung(k.benutzerId, k.istKind),
    lernappMitKontoAn(),
  ]);
  if (!details) return null;
  const zeit = new Intl.DateTimeFormat(LOCALE[sprache], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' });
  const datum = new Intl.DateTimeFormat(LOCALE[sprache], { dateStyle: 'long', timeZone: 'Europe/Berlin' });
  const pflicht = faktorPflicht(k);
  const passkeysErlaubt = !k.istKind && k.verwaltungsRollen.length === 0;
  const andere = details.sitzungen.filter((x) => !x.aktuell).length;
  /** In der Vorführung liegt die eigene Sitzung mitunter auf einem anderen Rechner; dieses Gerät zählt trotzdem mit */
  const fehltDieses = !details.sitzungen.some((x) => x.aktuell);
  const abgabenMeldung = typeof s.abgaben === 'string' && s.abgaben in ABGABEN_MELDUNG ? (s.abgaben as keyof typeof ABGABEN_MELDUNG) : null;
  const lernappMeldung = typeof s.lernapp === 'string' && s.lernapp in LERNAPP_MELDUNG ? (s.lernapp as keyof typeof LERNAPP_MELDUNG) : null;
  /** Kinder lesen die Du-Form, wo es sie gibt (`konto.bund.kind`, gleicher Schlüssel wie unter `meinBereich`) */
  const w = (schluessel: string, werte?: Record<string, string | number>) =>
    k.istKind && tb.has(`kind.${schluessel}`) ? tb(`kind.${schluessel}`, werte) : t(schluessel, werte);
  const lernappSichtbar = lernappAn || lernapp.eigene !== null || lernapp.bestenliste !== null || lernappMeldung !== null;
  const abgabenSichtbar = abgaben > 0 || abgabenMeldung !== null;
  const lernappText =
    lernappMeldung === 'zuViele'
      ? w('zuViele')
      : lernappMeldung === 'eltern'
        ? w('konto.lernapp.eltern')
        : lernappMeldung === 'haken'
          ? t('konto.lernapp.fehler.haken')
          : lernappMeldung
            ? t(`konto.lernapp.ok.${lernappMeldung}`)
            : null;

  const fach = (id: keyof typeof SCHLUESSEL, titel: string, stand: ReactNode, text?: ReactNode): FachAngaben => {
    const { Icon, griff } = SCHLUESSEL[id];
    return { id, titel, stand, text, griff, zeichen: k.istKind && id === 'profil' ? <Languages aria-hidden /> : <Icon aria-hidden /> };
  };
  // Lern-App: Unter 16 entscheiden die Eltern (steht beim Kind im Kasten „Das machen deine Eltern“)
  const lernappEltern = k.istKind && lernapp.lage === 'eltern' && !lernapp.bestenliste && lernappMeldung === null;

  const zweiFaktorFach = fach(
    'zwei-faktor',
    t('konto.zweiFaktor.titel'),
    <Standpunkt an={details.zweiFaktor}>{t(details.zweiFaktor ? 'konto.zweiFaktor.aktiv' : 'konto.zweiFaktor.inaktiv')}</Standpunkt>,
    t(details.zweiFaktor ? 'konto.zweiFaktor.textAktiv' : 'konto.zweiFaktor.text'),
  );

  const geraeteFach = (
    <Fach
      {...fach(
        'sitzungen',
        t('konto.sitzungen.titel'),
        tb('stand.geraete', { anzahl: details.sitzungen.length + (fehltDieses ? 1 : 0) }),
        w('konto.sitzungen.text'),
      )}
    >
      <ul className="flex flex-col divide-y-2 divide-tinte border-t-2 border-b-2 border-tinte">
        {fehltDieses ? <li className="py-4 font-bold">{t('konto.sitzungen.aktuell')}</li> : null}
        {details.sitzungen.map((x) => {
          const geraet = [x.geraet.browser, x.geraet.system].filter(Boolean).join(' · ') || t('konto.sitzungen.unbekannt');
          return (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <span className="flex min-w-0 flex-col">
                <span className="flex flex-wrap items-center gap-2 font-bold">
                  {geraet}
                  {x.id === aktuell ? (
                    <span className="rounded-pill bg-gruen-50 px-2.5 py-0.5 text-16 text-gruen-800">{t('konto.sitzungen.aktuell')}</span>
                  ) : null}
                </span>
                <span className="text-16 text-tinte-2">
                  {t('konto.sitzungen.seit', { zeit: zeit.format(new Date(x.seit)) })} ·{' '}
                  {t('konto.sitzungen.zuletzt', { zeit: zeit.format(new Date(x.zuletzt)) })}
                </span>
              </span>
              {x.id === aktuell ? null : (
                <form action={sitzungBeenden}>
                  <input type="hidden" name="id" value={x.id} />
                  <input type="hidden" name="sprache" value={sprache} />
                  <button
                    type="submit"
                    aria-label={t('konto.sitzungen.beendenLabel', { geraet })}
                    className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-gruen-950 px-4 text-18 font-bold text-gruen-950 transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
                  >
                    {t('konto.sitzungen.beenden')}
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
      {andere > 0 ? (
        <form action={andereSitzungenBeenden} className="mt-4">
          <input type="hidden" name="sprache" value={sprache} />
          <button
            type="submit"
            className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill border-2 border-gruen-950 px-5 text-18 font-bold text-gruen-950 transition-colors duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss"
          >
            {t('konto.sitzungen.alleAnderen')}
          </button>
        </form>
      ) : null}
    </Fach>
  );
  const datenFach = (
    <Fach {...fach('daten', w('konto.export.titel'), tb('stand.daten'), w('konto.export.text'))}>
      <DatenExport istKind={k.istKind} />
    </Fach>
  );
  const lernappFach =
    lernappSichtbar && !lernappEltern ? (
      <Fach
        {...fach(
          'lern-app',
          t('konto.lernapp.titel'),
          <Standpunkt an={lernapp.eigene !== null || lernapp.gilt}>
            {tb(lernapp.eigene || lernapp.gilt ? 'stand.lernappAn' : 'stand.lernappAus')}
          </Standpunkt>,
          w('konto.lernapp.text'),
        )}
        offen={lernappMeldung !== null}
      >
        <div className="flex flex-col gap-4">
          {lernappMeldung && lernappText ? (
            <Meldung art={LERNAPP_MELDUNG[lernappMeldung]} fokus>
              {lernappText}
            </Meldung>
          ) : null}
          {lernapp.lage === 'eltern' ? (
            <p className="max-w-text text-16">{w(lernapp.gilt ? 'konto.lernapp.elternGilt' : 'konto.lernapp.eltern')}</p>
          ) : (
            <article
              aria-labelledby="lern-app-einwilligung"
              className="@container relative isolate flex flex-col gap-4 border-2 border-tinte bg-weiss p-6 md:p-9"
            >
              {/* Urkunde mit doppelter Rahmenlinie (Cetvel); ein Sternsiegel oben, sobald die Einwilligung steht */}
              <span aria-hidden className="pointer-events-none absolute inset-1.5 -z-10 border-2 border-gold" />
              {lernapp.eigene || lernapp.gilt ? (
                <span aria-hidden className="absolute -top-7 right-8 grid size-14 place-items-center bg-gruen-700 text-weiss sternform">
                  <ShieldCheck className="size-6" />
                </span>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 id="lern-app-einwilligung" className="text-20">
                  {t('konto.lernapp.einwilligungTitel')}
                </h3>
                <Status an={lernapp.eigene !== null} text={t(lernapp.eigene ? 'konto.lernapp.aktiv' : 'konto.lernapp.inaktiv')} />
              </div>
              {lernapp.eigene ? (
                <p className="text-16 text-tinte-2">{t('konto.lernapp.erteiltAm', { datum: datum.format(lernapp.eigene.erteiltAm) })}</p>
              ) : lernapp.gilt ? (
                <p className="text-16 text-tinte-2">{t('konto.lernapp.durchEltern')}</p>
              ) : lernapp.widerrufenAm ? (
                <p className="text-16 text-tinte-2">{t('konto.lernapp.widerrufenAm', { datum: datum.format(lernapp.widerrufenAm) })}</p>
              ) : null}
              {lernapp.eigene || lernapp.gilt || lernappAn ? (
                <>
                  <p className="text-16 font-bold text-tinte-2">{t('konto.lernapp.entwurf')}</p>
                  <div className="gap-8 border-y-2 border-linie py-4 @xl:columns-2">
                    {absaetze(t(`konto.lernapp.einwilligung.${lernapp.textArt}`)).map((a) => (
                      <p key={a} className="mb-3 text-16 text-pretty last:mb-0">
                        {a}
                      </p>
                    ))}
                  </div>
                </>
              ) : null}
              {lernapp.eigene || lernapp.gilt ? (
                <form action={lernappEinwilligungAendern} className="flex max-w-text flex-col gap-3">
                  <input type="hidden" name="sprache" value={sprache} />
                  <input type="hidden" name="aktion" value="widerrufen" />
                  <p className="text-16 font-bold text-warnung">{t('konto.lernapp.widerrufHinweis')}</p>
                  <button type="submit" className={cn(KNOPF_SEKUNDAER, 'self-start')}>
                    {t('konto.lernapp.widerrufen')}
                  </button>
                </form>
              ) : lernappAn ? (
                <form action={lernappEinwilligungAendern} className="flex max-w-text flex-col gap-3">
                  <input type="hidden" name="sprache" value={sprache} />
                  <input type="hidden" name="aktion" value="erteilen" />
                  <Haken
                    id="lern-app-haken"
                    name="haken"
                    label={t('konto.lernapp.haken')}
                    fehler={lernappMeldung === 'haken' ? t('konto.lernapp.fehler.haken') : undefined}
                  />
                  <button type="submit" className={cn(KNOPF_PRIMAER, 'self-start')}>
                    {t('konto.lernapp.erteilen')}
                  </button>
                </form>
              ) : null}
            </article>
          )}
          {lernapp.bestenliste ? (
            <form action={lernappBestenlisteZuruecknehmen} className="flex max-w-text flex-col gap-3 border-t-2 border-tinte pt-5">
              <input type="hidden" name="sprache" value={sprache} />
              <h3 className="text-20">{t('konto.lernapp.bestenliste.titel')}</h3>
              <p className="text-16">{w('konto.lernapp.bestenliste.text', { datum: datum.format(lernapp.bestenliste) })}</p>
              <button type="submit" className={cn(KNOPF_SEKUNDAER, 'self-start')}>
                {t('konto.lernapp.bestenliste.knopf')}
              </button>
            </form>
          ) : null}
        </div>
      </Fach>
    ) : null;
  const abgabenFach = abgabenSichtbar ? (
    <Fach
      {...fach(
        'schreibabgaben',
        t('konto.abgaben.titel'),
        tb('stand.abgaben', { anzahl: abgaben }),
        w('konto.abgaben.text', { anzahl: abgaben }),
      )}
      offen={abgabenMeldung !== null}
    >
      <div className="flex flex-col gap-4">
        {abgabenMeldung ? (
          <Meldung art={ABGABEN_MELDUNG[abgabenMeldung]} fokus>
            {abgabenMeldung === 'zuViele' ? w('zuViele') : w(`konto.abgaben.${abgabenMeldung}`)}
          </Meldung>
        ) : null}
        {abgaben > 0 ? (
          <form action={schreibabgabenLoeschen} className="flex flex-col gap-4">
            <input type="hidden" name="sprache" value={sprache} />
            <label className="flex min-h-12 cursor-pointer items-start gap-3">
              <input type="checkbox" name="bestaetigt" value="ja" required className="mt-1 size-5 shrink-0 accent-gruen-700" />
              <span>{t('konto.abgaben.bestaetigt')}</span>
            </label>
            <button
              type="submit"
              className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 self-start rounded-pill border-2 border-fehler bg-weiss px-5 text-18 font-bold text-fehler transition duration-(--dauer-rueckmeldung) hover:bg-fehler-toenung"
            >
              <Trash2 aria-hidden className="size-5" />
              {t('konto.abgaben.knopf')}
            </button>
          </form>
        ) : null}
      </div>
    </Fach>
  ) : null;
  const antragText = antrag
    ? w('konto.loeschen.gestellt', {
        seit: antrag.seit ? datum.format(new Date(antrag.seit)) : '–',
        datum: datum.format(new Date(antrag.loeschenAb)),
      })
    : null;

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="konto"
      titel={t('konto.titel')}
      untertitel={w('konto.untertitel')}
      sprachZiel="/mein-bereich/konto"
    >
      <FachOeffner />
      {s.faktor === 'eingerichtet' ? <Meldung art="erfolg">{t('konto.zweiFaktor.eingerichtet')}</Meldung> : null}
      {s.faktor === 'abgeschaltet' && !details.zweiFaktor ? <Meldung art="erfolg">{t('konto.zweiFaktor.abgeschaltet')}</Meldung> : null}
      {s.passwort === 'geaendert' ? <Meldung art="erfolg">{w('konto.passwort.gespeichert')}</Meldung> : null}

      <Schluesselbund
        name={details.anzeigename}
        angaben={[
          ...(details.email ? [{ titel: t('konto.profil.email'), wert: details.email }] : []),
          ...(details.benutzername ? [{ titel: t('konto.profil.benutzername'), wert: details.benutzername }] : []),
          { titel: t('konto.profil.seit'), wert: datum.format(new Date(details.angelegt)) },
        ]}
      >
        <ProfilFormular
          fach={fach(
            'profil',
            w('konto.profil.titel'),
            k.istKind ? SPRACHNAME[details.sprache as Locale] : `${details.name} · ${SPRACHNAME[details.sprache as Locale]}`,
          )}
          name={details.name}
          anzeigename={details.anzeigename}
          sprache={details.sprache}
          istKind={k.istKind}
        />
        <PasswortAendernFormular
          fach={fach(
            'passwort',
            w('konto.passwort.titel'),
            <span aria-hidden className="tracking-code">
              ••••••••
            </span>,
            t('konto.passwort.hinweis'),
          )}
          istKind={k.istKind}
        />
        {k.istKind ? (
          lernapp.lage === 'eltern' ? null : (
            lernappFach
          )
        ) : (
          <>
            {!details.zweiFaktor ? (
              <ZweiFaktorEinrichten fach={zweiFaktorFach} />
            ) : pflicht ? (
              <Fach {...zweiFaktorFach}>
                <p className="text-18 font-bold text-pretty">{t('konto.zweiFaktor.pflicht')}</p>
              </Fach>
            ) : (
              <ZweiFaktorAbschalten fach={zweiFaktorFach} />
            )}
            <Fach
              {...fach(
                'passkeys',
                t('konto.passkeys.titel'),
                <Standpunkt an={details.passkeys.length > 0}>
                  {passkeysErlaubt
                    ? details.passkeys.map((p) => p.name || t('konto.passkeys.ohneName')).join(', ') || t('konto.passkeys.keine')
                    : tb('stand.nichtFreigegeben')}
                </Standpunkt>,
                t('konto.passkeys.text'),
              )}
            >
              {passkeysErlaubt ? (
                <div className="flex flex-col gap-6">
                  {details.passkeys.length ? (
                    <ul className="flex flex-col divide-y-2 divide-tinte border-t-2 border-b-2 border-tinte">
                      {details.passkeys.map((p) => {
                        const name = p.name || t('konto.passkeys.ohneName');
                        return (
                          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                            <span className="flex min-w-0 flex-col">
                              <span className="font-bold break-words">{name}</span>
                              <span className="text-16 text-tinte-2">
                                {p.erstellt ? t('konto.passkeys.erstellt', { datum: datum.format(new Date(p.erstellt)) }) : null}
                                {p.gesichert ? ` · ${t('konto.passkeys.gesichert')}` : ''}
                              </span>
                            </span>
                            <form action={passkeyEntfernen}>
                              <input type="hidden" name="id" value={p.id} />
                              <input type="hidden" name="sprache" value={sprache} />
                              <button
                                type="submit"
                                aria-label={t('konto.passkeys.entfernenLabel', { name })}
                                className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 rounded-pill px-3 text-18 font-bold text-fehler transition duration-(--dauer-rueckmeldung) hover:bg-fehler-toenung"
                              >
                                <X aria-hidden className="size-5" />
                                {t('konto.passkeys.entfernen')}
                              </button>
                            </form>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="border-t-2 border-b-2 border-tinte py-4 text-18">{t('konto.passkeys.keine')}</p>
                  )}
                  <PasskeyHinzufuegen standardName={t('konto.passkeys.nameStandard')} />
                </div>
              ) : (
                <Meldung art="info">{t('konto.passkeys.verwaltung')}</Meldung>
              )}
            </Fach>
            {geraeteFach}
            {datenFach}
            {lernappFach}
            {abgabenFach}
            {antragText ? (
              <Fach {...fach('loeschen', t('konto.loeschen.titel'), <Standpunkt an>{tb('stand.antrag')}</Standpunkt>)}>
                <Meldung art="info">{antragText}</Meldung>
              </Fach>
            ) : (
              <LoeschAntrag fach={fach('loeschen', t('konto.loeschen.titel'), t('konto.loeschen.oeffnen'), t('konto.loeschen.text'))} />
            )}
          </>
        )}
      </Schluesselbund>

      {k.istKind ? (
        <>
          <section
            id="loeschen"
            aria-labelledby="eltern-titel"
            className="grid scroll-mt-6 grid-cols-[minmax(0,1fr)_auto] items-end gap-x-5 gap-y-4 bg-sand p-5 md:gap-x-8 md:p-8"
          >
            <h2 id="eltern-titel" className="text-24 font-bold text-balance md:text-30">
              {tb('kind.eltern.titel')}
            </h2>
            <Dingnische name="tuer" className="w-20 md:row-span-2 md:w-40" />
            <div className="max-md:col-span-2 md:self-start">
              <ul className="flex flex-col gap-3">
                {(['name', 'zugang', ...(lernappSichtbar && lernapp.lage === 'eltern' ? (['lernapp'] as const) : [])] as const).map((x) => (
                  <li key={x} className="flex gap-3 text-18 leading-snug text-pretty">
                    <span aria-hidden className="mt-1.5 size-3.5 shrink-0 bg-salbei sternform" />
                    {tb(`kind.eltern.${x}`)}
                  </li>
                ))}
              </ul>
              {antragText ? <p className="mt-4 border-t border-linie pt-4 text-18 text-pretty">{antragText}</p> : null}
            </div>
          </section>
          <details open={abgabenMeldung !== null || lernappMeldung !== null || undefined} suppressHydrationWarning className="klappblatt">
            <summary className="klappzeile border-y-2 border-tinte">
              <Ellipsis aria-hidden className="size-6" />
              <span className="text-20 font-bold">{tb('kind.mehr')}</span>
              <ChevronDown aria-hidden className="klapppfeil" />
            </summary>
            <div className="schluesselbund">
              {geraeteFach}
              {datenFach}
              {abgabenFach}
              {lernapp.lage === 'eltern' ? lernappFach : null}
            </div>
          </details>
        </>
      ) : null}
    </MeinBereichRahmen>
  );
}
