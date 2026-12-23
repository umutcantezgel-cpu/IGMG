import {
  BookMarked,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  ExternalLink,
  PencilLine,
  Presentation,
  ShieldAlert,
  Users,
  UsersRound,
} from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { BEREICH_ICON, MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Nischenwand, type Nische } from '@/components/mein-bereich/Nischenwand';
import { SchuelerStart } from '@/components/mein-bereich/SchuelerStart';
import { Hausfluegel } from '@/components/konto/Tuerszene';
import { TuerAuf } from '@/components/konto/TuerAuf';
import { ladeAnstehendes } from '@/components/mein-bereich/anstehend';
import { Hausbuehne } from '@/components/mein-bereich/Hausbuehne';
import { Kinderbuehne } from '@/components/mein-bereich/Kinderbuehne';
import { Lernwegbuehne } from '@/components/mein-bereich/Lernwegbuehne';
import { UEBEN } from '@/components/mein-bereich/torziel';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum, naechstesGebet } from '@/lib/gebetszeiten/naechstes';
import { hijriText } from '@/lib/gebetszeiten/hijri';
import { vornameAus } from '@/lib/konto/regeln';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { kindDarfPush } from '@/lib/push/abo';
import { datumText, localeFuer } from '@/lib/lernen/ansicht';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { zweiFaktorEingerichtet } from '@/server/queries/konto';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meinBereich.meta');
  return { title: t('start') };
}

/** Direkt vom Anmelden (auch vom Testzugang der Verwaltung) hierher: Dann geht die Haustür auf (`TuerAuf`). */
function kommtVonDerTuer(herkunft: string | null): boolean {
  try {
    return /\/(anmelden|giris|sign-in)\/?$/.test(new URL(herkunft ?? '').pathname);
  } catch {
    return false;
  }
}

/**
 * Startseite von „Mein Bereich“ (ADR 0026, ADR 0055): das Zimmer im eigenen Haus mit Begrüßung, dem, was ansteht, und dem
 * nächsten Gebet im Fenster (Moschee-Zeiten, serverseitig zum Zeitpunkt der Anfrage, ohne hochzählende Uhr), darunter die
 * Bereiche je Kontoart als Wandnischen. Noch nicht gebaute Bereiche erscheinen als „bald verfügbar“.
 */
export default async function MeinBereichStart({ searchParams }: PageProps<'/[locale]/mein-bereich'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache);
  const [t, tl, fenster, lernplattform, chatAn, pushAn, zweiFaktor, sp] = await Promise.all([
    getTranslations('meinBereich'),
    getTranslations('leiste'),
    ladeGebetszeitenFenster(),
    funktionAn('lernplattform'),
    funktionAn('chat'),
    funktionAn('push'),
    // wie auf der Seite „Konto“: der eingerichtete Faktor, nicht der erfüllte der Sitzung (Testzugang, ADR 0052)
    zweiFaktorEingerichtet(k.benutzerId),
    searchParams,
  ]);
  // Bereiche hinter Funktionsschaltern (ADR 0035) verschwinden ganz; Kinder sehen Benachrichtigungen nur mit Freigabe
  const benachrichtigungen = pushAn && (!k.istKind || (await kindDarfPush(k.benutzerId)));
  const istSchueler = lernplattform && k.gemeindeRollen.includes('schueler');
  const eigeneGruppe = istSchueler ? [...(await ladeGruppenKontext(k.benutzerId)).eigeneGruppen][0] : undefined;

  const jetzt = new Date();
  const heute = berlinerDatum(jetzt);
  const i = fenster.tage.findIndex((tag) => tag.datum === heute);
  const gebet =
    i >= 0
      ? naechstesGebet(
          { datum: fenster.tage[i].datum, zeiten: fenster.tage[i] },
          fenster.tage[i + 1] ? { datum: fenster.tage[i + 1].datum, zeiten: fenster.tage[i + 1] } : null,
          jetzt,
          true,
        )
      : null;
  const uhrzeit = gebet
    ? new Intl.DateTimeFormat(sprache === 'tr' ? 'tr-TR' : sprache === 'en' ? 'en-GB' : 'de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Berlin',
      }).format(gebet.zeitpunkt)
    : null;

  const p = (ziel: Parameters<typeof pfadFuer>[0]) => pfadFuer(ziel, sprache);
  // Kinder werden geduzt (eigene Texte, wo es sie gibt)
  const KIND_TEXT = new Set(['lesezeichen', 'konto', 'benachrichtigungen']);
  const kachel = (schluessel: string, Icon: Nische['Icon'], href: string | null): Nische => ({
    schluessel,
    Icon,
    titel: t(`kachel.${schluessel}.titel`),
    text: t(`kachel.${schluessel}.${k.istKind && KIND_TEXT.has(schluessel) ? 'textKind' : 'text'}`),
    href,
  });
  const rollen = k.gemeindeRollen;
  const kacheln: Nische[] = [
    ...(lernplattform && rollen.includes('eltern') ? [kachel('kinder', Users, p('/mein-bereich/kinder'))] : []),
    ...(lernplattform && rollen.includes('lehrkraft')
      ? [
          kachel('unterricht', Presentation, p('/mein-bereich/unterricht')),
          kachel('anwesenheit', ClipboardCheck, p({ pathname: '/mein-bereich/unterricht', hash: 'heute' })),
        ]
      : []),
    // Der Lernweg steht bei Schülern schon auf der Bühne darüber, „Üben“ ist der erste Bogen
    ...(istSchueler ? [kachel('ueben', PencilLine, p(UEBEN))] : []),
    ...(eigeneGruppe ? [kachel('gruppe', UsersRound, p({ pathname: '/mein-bereich/gruppen/[id]', params: { id: eigeneGruppe } }))] : []),
    kachel('lesezeichen', BookMarked, p('/mein-bereich/lesezeichen')),
    kachel('quran', BookOpen, p('/quran')),
    kachel('gebetszeiten', Clock, p('/gebetszeiten')),
    ...(k.istKind ? [] : [kachel('veranstaltungen', CalendarDays, p('/veranstaltungen'))]),
    // Benachrichtigungen für Kinder nur mit Freigabe „Push für das Kind“ (ADR 0034, ab 16 eigene Zustimmung, D-11)
    ...(benachrichtigungen ? [kachel('benachrichtigungen', BEREICH_ICON.benachrichtigungen, p('/mein-bereich/benachrichtigungen'))] : []),
    kachel('konto', BEREICH_ICON.konto, p('/mein-bereich/konto')),
    ...(k.verwaltungsRollen.length ? [kachel('verwaltung', ExternalLink, '/verwaltung')] : []),
  ];

  const [anstehend, kopfzeilen] = await Promise.all([ladeAnstehendes(k, sprache, heute, lernplattform), headers()]);
  const titel = t('start.titel', { vorname: vornameAus(k.anzeigename) });
  const buehne = {
    kennung: t('kennung'),
    datum: `${datumText(heute, sprache, 'tag')} · ${hijriText(heute, localeFuer(sprache))}`,
    titel,
    kennungKonto: `konto-${k.benutzerId}`,
    fliese: {
      titel: k.istKind ? t('start.fliese.titelKind') : t('start.fliese.titel'),
      text: k.istKind ? t('start.fliese.textKind') : t('start.fliese.text'),
    },
    anstehendTitel: t('start.ansteht'),
    anstehend,
    leer: k.istKind ? t('start.untertitelKind') : t('start.untertitel'),
  };

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="start"
      titel={titel}
      sprachZiel="/mein-bereich"
      kopf={
        istSchueler ? (
          <Kinderbuehne
            {...buehne}
            gebetTitel={t('start.gebet.titel')}
            gebet={
              gebet && uhrzeit
                ? {
                    name: tl(gebet.gebet),
                    uhrzeit,
                    um: t('start.gebet.um', { zeit: uhrzeit }),
                    morgen: gebet.morgen ? t('start.gebet.morgen') : null,
                  }
                : null
            }
            gebetKeine={t('start.gebet.keine')}
            gebetAlle={t('start.gebet.alle')}
            gebetHref={p('/gebetszeiten')}
            lernweg={<Lernwegbuehne konto={k} sprache={sprache} />}
          />
        ) : (
          <Hausbuehne
            {...buehne}
            fenster={
              <section aria-labelledby="gebet-titel" className="flex flex-col">
                <h2 id="gebet-titel" className="font-text text-16 leading-tight font-bold md:text-18 md:leading-normal">
                  <span className="max-md:hidden">{t('start.gebet.titel')}</span>
                  <span className="md:hidden">{tl('naechstes')}</span>
                </h2>
                {gebet && uhrzeit ? (
                  <p className="mt-1 flex flex-col md:mt-2">
                    <span className="zeit text-36 md:text-48 lg:text-ziffer">
                      <span className="sr-only">{tl(gebet.gebet)} </span>
                      <span aria-hidden>{uhrzeit}</span>
                      <span className="sr-only">{t('start.gebet.um', { zeit: uhrzeit })}</span>
                    </span>
                    <span aria-hidden className="font-display text-24 leading-tight font-bold md:mt-1 md:text-36">
                      {tl(gebet.gebet)}
                    </span>
                    {gebet.morgen ? <span className="text-18 max-md:leading-tight">{t('start.gebet.morgen')}</span> : null}
                  </p>
                ) : (
                  <p className="mt-2">{t('start.gebet.keine')}</p>
                )}
                <a
                  href={p('/gebetszeiten')}
                  className="mt-2 inline-flex min-h-12 items-center self-start font-bold text-current outline-licht-text hover:text-current max-md:absolute max-md:inset-0 max-md:mt-0 max-md:-outline-offset-4"
                >
                  {/* Telefon: Das ganze Fenster ist der Link */}
                  <span className="max-md:sr-only">{t('start.gebet.alle')}</span>
                </a>
              </section>
            }
          />
        )
      }
    >
      {kommtVonDerTuer(kopfzeilen.get('referer')) ? (
        <TuerAuf nonce={kopfzeilen.get('x-nonce') ?? undefined}>
          <Hausfluegel seite="links" id="eintritt" weit />
          <Hausfluegel seite="rechts" id="eintritt" weit />
        </TuerAuf>
      ) : null}
      {istSchueler ? (
        <SchuelerStart
          konto={k}
          sprache={sprache}
          heute={heute}
          chatAn={chatAn}
          rueckmeldung={sp.einwilligung === 'erteilt' || sp.einwilligung === 'widerrufen' ? sp.einwilligung : undefined}
        />
      ) : null}
      <Nischenwand titel={k.istKind ? t('start.bereicheKind') : t('start.bereiche')} nischen={kacheln} bald={t('nav.bald')} />
      {!zweiFaktor && !k.istKind ? (
        <section
          aria-labelledby="schutz-titel"
          className="grid items-center gap-x-10 gap-y-3 border-y-2 border-tinte py-6 md:grid-cols-[minmax(0,1fr)_auto]"
        >
          <div className="flex flex-col gap-1">
            <h2 id="schutz-titel" className="flex items-center gap-3 text-24 font-bold">
              <ShieldAlert aria-hidden className="size-7 shrink-0 text-warnung" />
              {t('start.schutz.titel')}
            </h2>
            <p className="max-w-text text-18 text-pretty text-tinte-2">{t('start.schutz.text')}</p>
          </div>
          <a
            href={p({ pathname: '/mein-bereich/konto', hash: 'zwei-faktor' })}
            className="inline-flex min-h-12 druck items-center self-center justify-self-start rounded-pill border-2 border-tinte px-5 font-bold text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
          >
            {t('start.schutz.knopf')}
          </a>
        </section>
      ) : (
        <section aria-labelledby="konto-titel" className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y-2 border-tinte py-6">
          <h2 id="konto-titel" className="text-24 font-bold">
            {k.istKind ? t('start.kontoTitelKind') : t('start.kontoTitel')}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {k.gemeindeRollen.map((r) => (
              <li key={r} className="rounded-pill bg-gruen-100 px-4 py-1 text-18 font-bold text-tinte">
                {t(`kontoart.${r}`)}
              </li>
            ))}
            {k.verwaltungsRollen.length ? (
              <li className="rounded-pill bg-sand px-4 py-1 text-18 font-bold text-tinte-2">{t('kontoart.verwaltung')}</li>
            ) : null}
          </ul>
          <p className="basis-full text-18 text-pretty text-tinte-2">{k.istKind ? t('start.kontoTextKind') : t('start.kontoText')}</p>
        </section>
      )}
    </MeinBereichRahmen>
  );
}
