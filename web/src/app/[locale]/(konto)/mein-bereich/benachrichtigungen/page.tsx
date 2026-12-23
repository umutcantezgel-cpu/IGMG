import { BellOff, BellRing, ChevronDown, LifeBuoy, Mail, MonitorSmartphone, Newspaper, Smartphone } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { KNOPF_PRIMAER, KNOPF_SEKUNDAER } from '@/components/mein-bereich/Bausteine';
import { Briefkasten, Kastenfach, SCHALTERZEILE } from '@/components/mein-bereich/Briefkasten';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { MitteilungImBrowser } from '@/components/mein-bereich/MitteilungImBrowser';
import type { PushTexte, PushThemaSchluessel } from '@/components/website/push/PushEinstellungen';
import { PushStart } from '@/components/website/push/PushStart';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { GEBETE } from '@/lib/gebetszeiten/typen';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { kindDarfPush } from '@/lib/push/abo';
import type { ZusammenfassungThema } from '@/lib/push/rueckfall';
import { bestellteThemen, waehlbareThemen } from '@/lib/push/zusammenfassung';
import { zusammenfassungsLage } from '@/lib/push/zusammenfassung-mail';
import { vapidAusUmgebung } from '@/lib/push/vapid';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { speichereZusammenfassung } from '@/server/actions/benachrichtigungen';
import { eigeneEinwilligungen } from '@/server/queries/mein-bereich/gruppe';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meinBereich.meta');
  return { title: t('benachrichtigungen') };
}

const SCHLUESSEL = [
  'themenTitel',
  'gebeteTitel',
  'minutenTitel',
  'minuten',
  'minutenNull',
  'einwilligung',
  'speichern',
  'aktualisieren',
  'abschalten',
  'aktiv',
  'gespeichert',
  'aus',
  'verweigert',
  'nichtUnterstuetzt',
  'ios',
  'fehler',
  'mindestensEins',
  'einwilligungFehlt',
  'laedt',
] as const;

/** Meldungen nach dem Speichern der Zusammenfassung (Weiterleitung der Action, `?zusammenfassung=…`). */
const ZUSAMMENFASSUNG_MELDUNGEN = ['gespeichert', 'aus', 'adresse', 'einwilligung'] as const;

/**
 * Benachrichtigungen (H-P01, ADR 0034) als Briefkasten: im Kasten, was geht, als Schalter; darunter, was später kommt oder noch
 * etwas braucht. Mitteilungen aufs Gerät mit allen Themen (Gebet, Ankündigung, Chat und
 * Elternkanal, Unterricht – die beiden letzten nur mit Gruppe), Hinweis für iPhone/iPad und Rückfall (Nr. 6, F-38):
 * Zusammenfassung per E-Mail ohne Inhalte (täglich, je Thema, nie für Kinderkonten, nur mit bestätigter Adresse) und der
 * Hinweis in Mein Bereich, auf Wunsch auch als Mitteilung des Browsers. Kinder nur mit Freigabe „Push für das Kind“
 * (ab 16 eigene Zustimmung, D-11) und mit Texten in Du-Form; ohne Freigabe ein freundlicher Hinweis. Funktion `push` aus
 * → 404; ohne VAPID-Schlüssel ein ehrlicher Hinweis.
 */
export default async function BenachrichtigungenSeite({ searchParams }: PageProps<'/[locale]/mein-bereich/benachrichtigungen'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('push'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache);
  const [t, tk, tp, tl, lernplattform, chatAn] = await Promise.all([
    getTranslations('meinBereich.benachrichtigungen'),
    getTranslations('briefkasten'),
    getTranslations('push'),
    getTranslations('leiste'),
    funktionAn('lernplattform'),
    funktionAn('chat'),
  ]);
  const kind = k.istKind;
  const freigabe = kind ? await kindDarfPush(k.benutzerId) : true;
  const kontext = lernplattform ? await ladeGruppenKontext(k.benutzerId) : null;
  const inGruppe = Boolean(
    kontext && (kontext.leitung.size || kontext.eigeneGruppen.size || [...kontext.kinder.values()].some((g) => g.size)),
  );
  const selbst = kind && kontext ? await eigeneEinwilligungen(kontext, berlinerDatum(new Date())) : null;
  const vapid = vapidAusUmgebung();
  // Rückfall per E-Mail (F-38): nicht für Kinderkonten; Lage, wählbare und bestellte Themen
  const [sp, lage, waehlbar, bestellt] = await Promise.all([
    searchParams,
    kind ? null : zusammenfassungsLage(k.benutzerId),
    kind ? ([] as ZusammenfassungThema[]) : waehlbareThemen(k.benutzerId),
    kind ? ([] as ZusammenfassungThema[]) : bestellteThemen(k.benutzerId),
  ]);
  const meldung = ZUSAMMENFASSUNG_MELDUNGEN.find((m) => m === sp.zusammenfassung);
  const themen: PushThemaSchluessel[] = [
    'gebet',
    'ankuendigung',
    ...(chatAn && inGruppe ? (['chat'] as const) : []),
    ...(inGruppe ? (['unterricht'] as const) : []),
  ];
  // Kinder: eigene Texte in Du-Form, wo es sie gibt (`push.kind.*`); sonst der allgemeine Wortlaut
  const w = (s: string) => (kind && tp.has(`kind.${s}`) ? tp(`kind.${s}`) : tp(s));
  const texte = {
    // „{minuten} Minuten vorher“ füllt die Insel selbst
    ...Object.fromEntries(SCHLUESSEL.map((s) => [s, s === 'minuten' ? (tp.raw('minuten') as string) : w(s)])),
    themen: Object.fromEntries((['gebet', 'ankuendigung', 'chat', 'unterricht'] as const).map((x) => [x, w(`themen.${x}`)])),
  } as PushTexte;

  const gesperrt = kind && !freigabe;
  const mail = lage?.moeglich ? lage : null;
  const meldungText = meldung
    ? meldung === 'gespeichert' || meldung === 'aus'
      ? t(`zusammenfassung.meldung.${meldung}`)
      : t(`zusammenfassung.nichtMoeglich.${meldung}`)
    : null;
  /** Noch nicht möglich: steht als ruhige Liste unter dem Kasten */
  const spaeter = [
    ...(!gesperrt && !vapid ? [{ id: 'push', Icon: BellRing, titel: t('push.titel'), text: t('push.nichtEingerichtet') }] : []),
    ...(lage && !lage.moeglich && (lage.grund === 'adresse' || lage.grund === 'einwilligung')
      ? [{ id: 'zusammenfassung', Icon: Mail, titel: t('zusammenfassung.titel'), text: t(`zusammenfassung.nichtMoeglich.${lage.grund}`) }]
      : []),
    ...(kind ? [] : [{ id: 'newsletter', Icon: Newspaper, titel: t('newsletter.titel'), text: t('newsletter.text') }]),
  ];

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="benachrichtigungen"
      titel={t('titel')}
      untertitel={kind ? t('untertitelKind') : t('untertitel')}
      sprachZiel="/mein-bereich/benachrichtigungen"
    >
      <Briefkasten
        name={k.anzeigename}
        wege={gesperrt ? [] : [...(mail ? (['mail'] as const) : []), 'browser' as const, ...(vapid ? (['push'] as const) : [])]}
      >
        {gesperrt ? (
          <Kastenfach
            id="push"
            Icon={BellOff}
            titel={t('kindOhneFreigabe.titel')}
            text={selbst ? t('kindOhneFreigabe.textSelbst') : t('kindOhneFreigabe.text')}
          >
            {selbst ? (
              <Link
                href={{ pathname: '/mein-bereich', hash: 'einwilligungen' }}
                prefetch={false}
                className={`${KNOPF_SEKUNDAER} self-start`}
              >
                {t('kindOhneFreigabe.link')}
              </Link>
            ) : null}
          </Kastenfach>
        ) : null}

        {mail ? (
          <Kastenfach id="zusammenfassung" Icon={Mail} titel={t('zusammenfassung.titel')} text={t('zusammenfassung.text')}>
            {meldungText ? (
              <p role="status" className="max-w-text rounded-md bg-gruen-50 px-4 py-3 font-bold text-gruen-800">
                {meldungText}
              </p>
            ) : null}
            <form action={speichereZusammenfassung} className="flex flex-col gap-4">
              <input type="hidden" name="sprache" value={sprache} />
              <fieldset>
                <legend className="sr-only">{t('zusammenfassung.legende')}</legend>
                {waehlbar.map((thema) => (
                  <label key={thema} className={SCHALTERZEILE}>
                    {t(`zusammenfassung.themen.${thema}`)}
                    <input
                      type="checkbox"
                      role="switch"
                      name="thema"
                      value={thema}
                      defaultChecked={bestellt.includes(thema)}
                      className="schalter"
                    />
                  </label>
                ))}
              </fieldset>
              <button type="submit" className={`${KNOPF_PRIMAER} self-start`}>
                {t('zusammenfassung.speichern')}
              </button>
              <p className="max-w-text text-16 text-pretty text-tinte-2">{tk('adresse')}</p>
            </form>
          </Kastenfach>
        ) : null}

        {!gesperrt && vapid ? (
          <div className="bg-weiss p-5 text-tinte md:p-8">
            <PushStart
              titel={t('push.titel')}
              einleitung={kind ? t('push.einleitungKind') : t('push.einleitung')}
              knopf={t('push.knopf')}
              symbol={<BellRing aria-hidden className="size-6 shrink-0 text-gruen-700" />}
              texte={texte}
              oeffentlich={vapid.oeffentlich}
              themen={themen}
              gebete={Object.fromEntries(GEBETE.filter((g) => g !== 'gunes').map((g) => [g, tl(g)]))}
              sprache={sprache}
            />
          </div>
        ) : null}

        {gesperrt ? null : (
          <Kastenfach id="hinweis-im-browser" Icon={MonitorSmartphone} titel={t('imBrowser.titel')}>
            <MitteilungImBrowser
              zeile={SCHALTERZEILE}
              texte={{
                schalter: t('imBrowser.einschalten'),
                an: t('imBrowser.an'),
                aus: t('imBrowser.aus'),
                verweigert: t('imBrowser.verweigert'),
                nicht: t('imBrowser.nicht'),
              }}
            />
            <p className="max-w-text text-16 text-pretty text-tinte-2">{kind ? t('imBrowser.textKind') : t('imBrowser.text')}</p>
          </Kastenfach>
        )}
      </Briefkasten>

      {spaeter.length ? (
        <section aria-labelledby="spaeter-titel">
          <h2 id="spaeter-titel" className="text-30 font-bold">
            {tk('spaeter')}
          </h2>
          {meldungText && !mail ? (
            <p role="status" className="mt-4 max-w-text rounded-md bg-gruen-50 px-4 py-3 font-bold text-gruen-800">
              {meldungText}
            </p>
          ) : null}
          <ul className="mt-4 border-y-2 border-tinte">
            {spaeter.map(({ id, Icon, titel, text }) => (
              <li
                key={id}
                id={id}
                className="grid scroll-mt-6 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-linie py-4 last:border-b-0 md:gap-x-6"
              >
                <span aria-hidden className="row-span-2 grid size-14 place-items-center bg-sand text-tinte-2 sternform">
                  <Icon className="size-6" />
                </span>
                <h3 className="self-end text-20 leading-tight font-bold">{titel}</h3>
                <p className="max-w-text text-16 text-pretty text-tinte-2">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <details className="klappblatt border-y-2 border-tinte">
        <summary className="klappzeile">
          <LifeBuoy aria-hidden className="size-6" />
          <span className="text-20 leading-tight font-bold">{t('rueckfall.titel')}</span>
          <ChevronDown aria-hidden className="klapppfeil" />
        </summary>
        <div id="rueckfall" className="flex max-w-text scroll-mt-28 flex-col gap-4 pb-6 text-18 text-pretty text-tinte-2">
          <p>{kind ? t('rueckfall.textKind') : t('rueckfall.text')}</p>
          <p className="flex items-start gap-3">
            <Smartphone aria-hidden className="mt-1 size-5 shrink-0 text-gruen-700" />
            {kind ? t('push.iosKind') : t('push.ios')}
          </p>
        </div>
      </details>
    </MeinBereichRahmen>
  );
}
