import {
  BookOpenCheck,
  CalendarX2,
  Check,
  ChevronDown,
  ClipboardList,
  KeyRound,
  Languages,
  MessagesSquare,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Haken } from '@/components/konto/Haken';
import { FehlmeldungFormular, type FehlmeldungTexte, type FehlTermin } from '@/components/kinder/FehlmeldungFormular';
import { Kinderzugang, type KinderzugangTexte } from '@/components/kinder/Kinderzugang';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { KNOPF_PRIMAER, KNOPF_SEKUNDAER, LeerHinweis, Pille, ZurueckLink } from '@/components/mein-bereich/Bausteine';
import { Lernweg } from '@/components/mein-bereich/Lernweg';
import { Fliese } from '@/components/website/ornament/Fliese';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text, waehle } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { anwesenheitsZaehlung, datumText, localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { absaetze, lernappMitKontoAn } from '@/lib/lernapp/einwilligung';
import { KeinGruppenZugang, lernwocheDesKindes } from '@/lib/lernapp/gruppe/dienst';
import { lernendenUebersicht } from '@/lib/lernen/dienst';
import { tagPlus } from '@/lib/lernen/termine';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { adresse } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { einwilligungAendern } from '@/server/actions/kinder';
import { lageFuerEltern, lernwegVon } from '@/server/queries/mein-bereich/gruppe';
import { einwilligungenDesKindes, kinderzugang, kindKopf } from '@/server/queries/mein-bereich/kinder';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('kinder.meta');
  return { title: t('kind') };
}

const UUID = /^[0-9a-f-]{36}$/i;
const STATUS_STERN = {
  anwesend: 'bg-gold',
  verspaetet: 'bg-tuerkis',
  entschuldigt: 'bg-rand',
  fehlt: 'bg-fehler',
} as const;

/**
 * Eltern › Kind (AUFTRAG 3.5, ADR 0026): nächster Termin, „Kind fehlt“ melden, Anwesenheitsverlauf, Fortschritt je Stufe
 * (Lernweg wie beim Kind), Einwilligungen einzeln erteilen/widerrufen (Formulare ohne JavaScript, Widerruf wirkt sofort),
 * Kinderzugang mit druckbarer Zugangskarte und der Elternkanal. Fremde Kinder → 404.
 */
export default async function KindSeite({ params, searchParams }: PageProps<'/[locale]/mein-bereich/kinder/[id]'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['eltern']);
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const kopf = await kindKopf(id, kontext);
  if (!kopf) notFound();
  const heute = berlinerDatum(new Date());
  const [uebersicht, weg, alleEinwilligungen, zugang, chatAn, lernappAn, t, tu, lernwoche] = await Promise.all([
    lernendenUebersicht(id, kontext),
    lernwegVon(id, kontext),
    einwilligungenDesKindes(id, kontext),
    kinderzugang(id, kontext),
    funktionAn('chat'),
    lernappMitKontoAn(),
    getTranslations('kinder.detail'),
    getTranslations('unterricht.fortschritt'),
    // Lernwoche in der Lern-App (L7-02, KERN 4.0 §5): nur mit `lernapp_gruppen`, keine Bestenliste
    funktionAn('lernapp_gruppen').then((an) =>
      an
        ? lernwocheDesKindes(kontext, id, heute).catch((e: unknown) => {
            if (e instanceof KeinGruppenZugang) return null;
            throw e;
          })
        : null,
    ),
  ]);
  if (!alleEinwilligungen) notFound();
  // Lern-App (S-L3 N-2): nur mit einem Schalter mit Personendaten der Lern-App – oder solange sie gilt (Widerruf immer)
  const einwilligungen = alleEinwilligungen.filter((e) => e.art !== 'lernapp' || lernappAn || e.aktiv);

  const gruppenName = new Map(uebersicht.gruppen.map((g) => [g.id, g.name]));
  const ortVon = new Map(uebersicht.gruppen.map((g) => [g.id, g.ort]));
  const termine = uebersicht.naechste;
  const naechster = termine.find((x) => !x.ausgefallen) ?? null;
  const danach = termine.filter((x) => x !== naechster).slice(0, 3);
  const gemeldet = [...new Map(uebersicht.fehlmeldungen.map((f) => [f.datum, f])).values()];
  // EK-1: die nächsten drei Termine als Auswahl (ohne ausgefallene, je Tag einmal, höchstens 60 Tage voraus) – Datum vom
  // Server in der Seitensprache, nie im Format der Browsersprache
  const gemeldeteTage = new Set(gemeldet.map((f) => f.datum));
  const fehlTermine: FehlTermin[] = [
    ...new Map(termine.filter((x) => !x.ausgefallen && x.datum <= tagPlus(heute, 60)).map((x) => [x.datum, x])).values(),
  ]
    .slice(0, 3)
    .map((x) => ({
      datum: x.datum,
      tag: datumText(x.datum, sprache),
      zeit: zeitspanne(x.beginn, x.ende),
      gemeldet: gemeldeteTage.has(x.datum),
    }));
  const zaehlung = anwesenheitsZaehlung(uebersicht.anwesenheit.map((a) => a.status));
  const kinderkontoAktiv = einwilligungen.find((e) => e.art === 'kinderkonto')?.aktiv ?? false;
  const datumLang = new Intl.DateTimeFormat(localeFuer(sprache), { dateStyle: 'long', timeZone: 'Europe/Berlin' });
  const rueckmeldungArt = typeof sp.art === 'string' ? sp.art : null;
  // D-11: ab 16 (nach 30 Tagen Übergang) entscheidet das Kind über Chat und Push selbst
  const sechzehn = lageFuerEltern(kopf.sechzehnAm, heute);
  // Wortlaut je Absatz (der Text der Lern-App hat mehrere); bei der Lern-App mit dem Hinweis „Entwurf“ davor
  const wortlautTeile = (art: (typeof einwilligungen)[number]['art'], klasse: string) => (
    <>
      {art === 'lernapp' ? <p className="max-w-text text-16 font-bold text-tinte-2">{t('einwilligung.lernapp.entwurf')}</p> : null}
      {absaetze(t(`einwilligung.${art}.text`)).map((a) => (
        <p key={a} className={klasse}>
          {a}
        </p>
      ))}
    </>
  );

  const fehlTexte: FehlmeldungTexte = {
    datum: t('fehlen.datum'),
    grund: t('fehlen.grund'),
    gruende: {
      krank: t('fehlen.gruende.krank'),
      familie: t('fehlen.gruende.familie'),
      schule: t('fehlen.gruende.schule'),
      sonstiges: t('fehlen.gruende.sonstiges'),
    },
    senden: t('fehlen.senden'),
    gesendet: t('fehlen.gesendet'),
    fehler: t('fehlen.fehler'),
    schonGemeldet: t('fehlen.schonGemeldet'),
    keinTermin: t('fehlen.keinTermin'),
  };
  // EK-4: Sprungmarken auf die Abschnitte (die Seite ist auf dem Telefon lang)
  const sprung = [
    { id: 'termin', text: t('sprung.termin') },
    { id: 'kind-fehlt', text: t('sprung.fehlen') },
    { id: 'anwesenheit', text: t('sprung.anwesenheit') },
    { id: 'fortschritt', text: t('sprung.fortschritt') },
    ...(lernwoche ? [{ id: 'lern-app', text: t('lernapp.titel') }] : []),
    { id: 'einwilligungen', text: t('sprung.einwilligungen') },
    { id: 'zugang', text: t('sprung.zugang') },
    ...(chatAn && uebersicht.gruppen.length ? [{ id: 'elternkanal', text: t('sprung.kanal') }] : []),
  ];
  const zt = (s: string) => t(`zugang.${s}`);
  const zugangTexte: KinderzugangTexte = {
    benutzername: zt('benutzername'),
    benutzernameHilfe: zt('benutzernameHilfe'),
    passwort: zt('passwort'),
    passwortHilfe: zt('passwortHilfe'),
    vorschlag: zt('vorschlag'),
    anlegen: zt('anlegen'),
    neuesPasswort: zt('neuesPasswort'),
    zuruecksetzenTitel: zt('zuruecksetzenTitel'),
    zuruecksetzenText: zt('zuruecksetzenText'),
    zuruecksetzen: zt('zuruecksetzen'),
    gesperrt: zt('gesperrt'),
    angelegt: zt('angelegt'),
    gesetzt: zt('gesetzt'),
    fehler: Object.fromEntries(
      [
        'kurz',
        'lang',
        'zeichen',
        'vergeben',
        'passwort',
        'keinElternteil',
        'unbestaetigt',
        'keineEinwilligung',
        'bereitsKonto',
        'keinZugang',
        'eigenesKonto',
        'zuViele',
        'unbekannt',
      ].map((f) => [f, zt(`fehler.${f}`)]),
    ),
    karteTitel: zt('karteTitel'),
    karteText: zt('karteText'),
    karteEinmal: zt('karteEinmal'),
    karteOhnePasswort: zt('karteOhnePasswort'),
    karteKopf: zt('karteKopf'),
    karteFuer: t.raw('zugang.karteFuer') as string,
    anmeldung: zt('anmeldung'),
    passwortZeile: zt('passwortZeile'),
    passwortLeer: zt('passwortLeer'),
    drucken: zt('drucken'),
  };

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="kinder"
      titel={kopf.name}
      untertitel={uebersicht.gruppen.map((g) => text(g.name, sprache)).join(', ') || undefined}
      sprachZiel={{ pathname: '/mein-bereich/kinder/[id]', params: { id } }}
      zwischen={[{ label: t('zurueck'), ziel: '/mein-bereich/kinder' }]}
    >
      <ZurueckLink ziel="/mein-bereich/kinder" text={t('zurueck')} />

      {/* Telefon: eine Reihe zum Wischen (Verlauf rechts, Endabstand, damit der letzte Eintrag ganz frei wird), ab md umbrechend */}
      <nav
        aria-label={t('sprung.label')}
        className="relative -mx-4 -mt-4 overflow-x-auto auslauf-rechts px-4 md:mx-0 md:overflow-visible md:mask-none md:px-0 print:hidden"
      >
        <ul className="flex gap-2 pe-12 md:flex-wrap md:pe-0">
          {sprung.map((z) => (
            <li key={z.id} className="shrink-0">
              <a
                href={`#${z.id}`}
                className="inline-flex min-h-12 items-center rounded-pill bg-gruen-100 px-5 text-16 font-bold whitespace-nowrap text-tinte no-underline transition-colors duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
              >
                {z.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* EK-2: Karten nur so hoch wie ihr Inhalt (keine gestreckte Leerfläche neben der längeren Nachbarkarte) */}
      <div className="grid items-start gap-6 xl:grid-cols-2 print:hidden">
        <section
          id="termin"
          aria-labelledby="naechster-titel"
          className="grid scroll-mt-6 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-1.5 text-weiss xl:grid-cols-1"
        >
          {/* Dieselbe Fliese wie in der Übersicht der Kinder */}
          <div className="overflow-clip xl:h-48">
            <Fliese kennung={id} className="size-full object-cover" />
          </div>
          <div className="flex flex-col gap-4 bg-gruen-950 p-5 md:p-7">
            <h2 id="naechster-titel" className="text-18 font-bold text-gruen-100">
              {t('naechsterTitel')}
            </h2>
            {naechster ? (
              <div className="flex flex-col gap-1">
                <p className="font-display text-30 leading-tight font-bold md:text-36">{datumText(naechster.datum, sprache, 'tag')}</p>
                <p className="zeit text-30 leading-tight text-gold">{zeitspanne(naechster.beginn, naechster.ende)}</p>
                <p className="text-gruen-100">
                  {text(gruppenName.get(naechster.gruppeId), sprache)}
                  {ortVon.get(naechster.gruppeId) ? ` · ${t('ort', { ort: ortVon.get(naechster.gruppeId)! })}` : ''}
                </p>
              </div>
            ) : (
              <p>{t('keinTermin')}</p>
            )}
            {danach.length ? (
              <div className="flex flex-col gap-1 border-t border-gruen-800 pt-3">
                <p className="text-16 font-bold text-gruen-100">{t('danach')}</p>
                <ul className="flex flex-col gap-0.5 text-16">
                  {danach.map((x) => (
                    <li key={x.id} className={cn('tabular-nums', x.ausgefallen && 'text-gruen-100 line-through')}>
                      {datumText(x.datum, sprache, 'tag')}
                      {/* Die Zeitspanne bricht nicht am Strich um */}
                      {x.beginn ? (
                        <>
                          {', '}
                          <span className="whitespace-nowrap">{zeitspanne(x.beginn, x.ende)}</span>
                        </>
                      ) : null}
                      {x.ausgefallen ? <span className="ms-2 no-underline">({t('ausgefallen')})</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>

        <section id="kind-fehlt" aria-labelledby="fehlen-titel" className="flex scroll-mt-6 flex-col gap-4 p-5 flaeche md:p-6">
          <div className="flex items-start gap-3">
            <CalendarX2 aria-hidden className="mt-1 size-7 shrink-0 max-md:hidden" />
            <div className="flex flex-col gap-1">
              <h2 id="fehlen-titel" className="text-30 font-bold">
                {t('fehlenTitel')}
              </h2>
              <p className="text-16 text-pretty text-tinte-2">{t('fehlenText')}</p>
            </div>
          </div>
          <FehlmeldungFormular lernendeId={id} termine={fehlTermine} texte={fehlTexte} />
          {gemeldet.length ? (
            <div className="flex flex-col gap-1.5 border-t-2 border-tinte pt-3">
              <p className="text-16 font-bold">{t('fehlen.gemeldetTitel')}</p>
              <ul className="flex flex-wrap gap-2">
                {gemeldet.map((f) => (
                  <li key={f.datum}>
                    <Pille>{t('fehlen.gemeldet', { datum: datumText(f.datum, sprache), grund: t(`fehlen.gruende.${f.grund}`) })}</Pille>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      <div className="flex flex-col gap-8 print:hidden">
        <Abschnitt id="anwesenheit" Icon={ClipboardList} titel={t('anwesenheitTitel')}>
          {uebersicht.anwesenheit.length ? (
            <div className="flex flex-col gap-4">
              <p className="max-w-text text-pretty">{t('anwesenheitSatz', { gesamt: uebersicht.anwesenheit.length, ...zaehlung })}</p>
              {/* Ein Stern je Termin, der neueste zuerst: Gold = da, Türkis = später, Sand = entschuldigt, Rot = gefehlt */}
              <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-6">
                {uebersicht.anwesenheit.slice(0, 12).map((a, i) => (
                  <li key={`${a.datum}-${i}`} className="flex flex-col items-center gap-2 bg-weiss px-1 py-4 text-center">
                    <span aria-hidden className={cn('size-12 sternform', STATUS_STERN[a.status])} />
                    <span className="text-16 leading-tight">
                      <span className="block font-bold tabular-nums">{datumText(a.datum, sprache)}</span>
                      {t(`status.${a.status}`)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-tinte-2">{t('anwesenheitLeer')}</p>
          )}
        </Abschnitt>

        <Abschnitt id="fortschritt" Icon={TrendingUp} titel={t('fortschrittTitel')}>
          {weg && uebersicht.fortschritt.length ? (
            <div className="flex flex-col gap-5">
              <p className="font-bold text-gruen-800">
                {t('fortschrittStand', { kursart: tu(`kursart.${weg.kursart}`), aktuell: weg.aktuell + 1, gesamt: weg.stationen.length })}
              </p>
              <Lernweg
                stationen={weg.stationen.map((s) => {
                  const w = waehle(s.titel, sprache);
                  return {
                    schluessel: s.id,
                    nr: s.reihenfolge,
                    titel: w.text,
                    titelLang: w.rueckfall ? 'de' : undefined,
                    status: s.status,
                    statusText: t(`fortschrittStatus.${s.status ?? 'offen'}`),
                  };
                })}
                aktuell={weg.aktuell}
                listenLabel={t('fortschrittTitel')}
                jetztText={t('fortschrittJetzt')}
                stationText={(nr) => tu('stufe', { nr })}
                zusatz={
                  weg.weitere.length ? (
                    <ul className="flex flex-col gap-1 text-16 text-tinte-2">
                      {weg.weitere.map((w) => (
                        <li key={w.kursart}>
                          {t('fortschrittWeitere', { kursart: tu(`kursart.${w.kursart}`), erreicht: w.erreicht, gesamt: w.gesamt })}
                        </li>
                      ))}
                    </ul>
                  ) : null
                }
              />
            </div>
          ) : (
            <p className="text-tinte-2">{t('fortschrittLeer')}</p>
          )}
          {uebersicht.hifz.length ? (
            <div className="mt-6 flex flex-col gap-2 border-t-2 border-tinte pt-5">
              <h3 className="flex items-center gap-2 text-20">
                <BookOpenCheck aria-hidden className="size-5 text-gruen-700" />
                {t('hifzTitel')}
              </h3>
              <ul className="flex flex-col gap-1">
                {uebersicht.hifz.slice(0, 8).map((h) => (
                  <li key={h.id} className="flex flex-wrap justify-between gap-x-4">
                    <span>{t('hifzEintrag', { sure: h.sure, von: h.vonVers, bis: h.bisVers })}</span>
                    <span className="text-16 text-tinte-2">{datumText(h.datum, sprache)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Abschnitt>

        {lernwoche ? (
          <Abschnitt id="lern-app" Icon={Languages} titel={t('lernapp.titel')} text={t('lernapp.text')}>
            {lernwoche.art === 'woche' ? (
              <div className="flex flex-col gap-4">
                <p className="font-bold tabular-nums">{t('lernapp.summe', lernwoche.summe)}</p>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-16">
                    <caption className="sr-only">{t('lernapp.tabelle')}</caption>
                    <thead>
                      <tr className="border-b-2 border-tinte">
                        <th scope="col" className="py-2 pe-4 text-start">
                          {t('lernapp.tag')}
                        </th>
                        <th scope="col" className="py-2 pe-4 text-end">
                          {t('lernapp.lektionen')}
                        </th>
                        <th scope="col" className="py-2 text-end">
                          {t('lernapp.xp')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {lernwoche.tage.map((tag) => (
                        <tr key={tag.tag} className="border-b border-rand">
                          <th scope="row" className="py-2 pe-4 text-start font-normal">
                            {datumText(tag.tag, sprache)}
                            {tag.pause ? <span className="ms-2 text-tinte-2">({t('lernapp.pause')})</span> : null}
                          </th>
                          <td className="py-2 pe-4 text-end tabular-nums">{tag.lektionen}</td>
                          <td className="py-2 text-end tabular-nums">{tag.xp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-tinte-2">{t(`lernapp.${lernwoche.art}`)}</p>
            )}
          </Abschnitt>
        ) : null}

        <Abschnitt id="einwilligungen" Icon={ShieldCheck} titel={t('einwilligungenTitel')} text={t('einwilligungenText')}>
          {sechzehn.lage !== 'eltern' && sechzehn.ab ? (
            <div className="mb-4">
              <Meldung art="info">
                {t(`sechzehn.${sechzehn.lage}`, { name: kopf.name, datum: datumText(sechzehn.ab, sprache, 'lang') })}
              </Meldung>
            </div>
          ) : null}
          {/* EK-2/EK-4/EK-5, X-4: eine Urkunde je Zeile, links das Siegel (Mühür): gesetzt, wenn die Einwilligung gilt, sonst die
              leere Stelle; der Status steht als Wort oben rechts. Erteilte Einwilligungen
              stehen kompakt da, Wortlaut und Widerruf klappen auf (Chevron); noch nicht erteilte stehen offen mit dem Text. */}
          <ul className="border-b-2 border-tinte">
            {einwilligungen.map((e) => {
              const titel = t(`einwilligung.${e.art}.titel`);
              const hier = rueckmeldungArt === e.art;
              const zugangLoeschen = e.art === 'kinderkonto' && zugang !== null;
              // D-11: ab 16 erteilen Eltern für Chat und Push nichts Neues mehr (im Übergang nur noch widerrufen, S2/S3);
              // ein eigenes Konto der/des Jugendlichen ist kein Kinderzugang
              const selbstbestimmt = e.art === 'gruppenchat' || e.art === 'push_kind' || e.art === 'lernapp';
              const eigenesKonto = e.art === 'kinderkonto' && kopf.eigenesKonto;
              const nurKind =
                eigenesKonto || (selbstbestimmt && (sechzehn.lage === 'eigene' || (sechzehn.lage === 'uebergang' && !e.aktiv)));
              const fehler =
                hier &&
                typeof sp.fehler === 'string' &&
                ['einvernehmen', 'bestaetigen', 'sorgerecht', 'nurKind', 'eigenesKonto', 'unbestaetigt', 'allgemein'].includes(sp.fehler)
                  ? sp.fehler
                  : null;
              const ok = hier && typeof sp.ok === 'string' && ['erteilt', 'widerrufen'].includes(sp.ok) ? sp.ok : null;
              const zugeklappt = e.aktiv || nurKind;
              const stand = eigenesKonto
                ? t('eigenesKonto')
                : nurKind
                  ? t('sechzehn.nurKind')
                  : e.aktiv && e.erteiltAm
                    ? t('erteiltAm', { datum: datumLang.format(e.erteiltAm), von: t(e.durchMich ? 'durchSie' : 'durchAndere') })
                    : e.widerrufenAm
                      ? t('widerrufenAm', { datum: datumLang.format(e.widerrufenAm) })
                      : null;
              const formular = nurKind ? null : (
                <form action={einwilligungAendern} className="flex max-w-text flex-col gap-3">
                  <input type="hidden" name="sprache" value={sprache} />
                  <input type="hidden" name="lernendeId" value={id} />
                  <input type="hidden" name="art" value={e.art} />
                  <input type="hidden" name="aktion" value={e.aktiv ? 'widerrufen' : 'erteilen'} />
                  {e.aktiv ? (
                    zugangLoeschen ? (
                      <>
                        <p className="text-16 font-bold text-warnung">{t('zugangWarnung')}</p>
                        <Haken id={`bestaetigt-${e.art}`} name="bestaetigt" label={t('zugangBestaetigen')} />
                      </>
                    ) : e.art === 'lernapp' ? (
                      <p className="text-16 font-bold text-warnung">{t('einwilligung.lernapp.widerrufHinweis')}</p>
                    ) : null
                  ) : (
                    <Haken id={`einvernehmen-${e.art}`} name="einvernehmen" label={t('einvernehmen')} />
                  )}
                  <button
                    type="submit"
                    aria-label={t(e.aktiv ? 'widerrufenAria' : 'erteilenAria', { titel })}
                    className={cn(e.aktiv ? KNOPF_SEKUNDAER : KNOPF_PRIMAER, 'self-start')}
                  >
                    {t(e.aktiv ? 'widerrufen' : 'erteilen')}
                  </button>
                </form>
              );
              return (
                <li key={e.art} id={`einwilligung-${e.art}`} className="scroll-mt-6">
                  <article
                    aria-labelledby={`einwilligung-${e.art}-titel`}
                    className={cn('grid raster-symbol gap-x-4 border-t-2 border-tinte pt-5 md:gap-x-6', zugeklappt ? 'pb-2' : 'pb-6')}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'grid size-12 place-items-center sternform md:size-18',
                        e.aktiv ? 'bg-gruen-700 text-weiss' : 'bg-gruen-100 text-gruen-100',
                      )}
                    >
                      {e.aktiv ? <Check className="size-6 md:size-9" strokeWidth={3} /> : null}
                    </span>
                    <div className="flex min-w-0 flex-col gap-3">
                      {/* Plakette oben rechts; passt das längste Wort des Titels nicht daneben (Telefon), rückt sie in eine eigene
                        Zeile über dem Titel (wrap-reverse) – nie über den Text */}
                      <div className="flex flex-wrap-reverse items-end justify-between gap-x-3 gap-y-2">
                        <div className="flex grow basis-36 flex-col gap-0.5">
                          <h3 id={`einwilligung-${e.art}-titel`} className="text-24 font-bold">
                            {titel}
                          </h3>
                          {stand ? <p className="text-16 text-tinte-2">{stand}</p> : null}
                        </div>
                        {nurKind ? null : e.aktiv ? (
                          <Pille ton="gruen" className="mt-1 ml-auto shrink-0 bg-gruen-700 text-weiss">
                            <Check aria-hidden className="size-4" strokeWidth={2.5} />
                            {t('aktiv')}
                          </Pille>
                        ) : (
                          <Pille className="mt-1 ml-auto shrink-0">{t('inaktiv')}</Pille>
                        )}
                      </div>
                      {ok ? <Meldung art="erfolg">{t(`ok.${ok}`)}</Meldung> : null}
                      {fehler ? (
                        <Meldung art="fehler">
                          {fehler === 'nurKind'
                            ? t('sechzehn.nurKind')
                            : fehler === 'eigenesKonto'
                              ? t('eigenesKonto')
                              : t(`fehler.${fehler}`)}
                        </Meldung>
                      ) : null}
                      {zugeklappt ? (
                        <details open={fehler ? true : undefined} className="group text-16">
                          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 text-18 font-bold underline decoration-gold decoration-2 underline-offset-4">
                            {nurKind ? t('wortlaut') : t('wortlautUndWiderruf')}
                            <ChevronDown
                              aria-hidden
                              className="size-5 shrink-0 transition-transform duration-(--dauer-wechsel) group-open:rotate-180 motion-reduce:transition-none"
                            />
                          </summary>
                          <div className="flex flex-col gap-4 pt-1 pb-4">
                            {wortlautTeile(e.art, 'max-w-text text-pretty')}
                            {formular}
                          </div>
                        </details>
                      ) : (
                        <>
                          <div className="flex flex-col gap-3">{wortlautTeile(e.art, 'max-w-text text-16 text-pretty')}</div>
                          <div className="mt-3">{formular}</div>
                        </>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-16">
            <Link href="/datenschutz" prefetch={false} className="font-bold underline-offset-4">
              {t('datenschutz')}
            </Link>
          </p>
        </Abschnitt>
      </div>

      <Abschnitt id="zugang" Icon={KeyRound} titel={t('zugangTitel')} text={t('zugangText')}>
        {kopf.eigenesKonto ? (
          <LeerHinweis text={t('eigenesKonto')} />
        ) : zugang || kinderkontoAktiv ? (
          <Kinderzugang
            lernendeId={id}
            bild={<Fliese kennung={id} ausschnitt={220} className="size-full object-cover" />}
            sprache={sprache}
            kindName={kopf.name}
            benutzername={zugang?.benutzername ?? null}
            gesperrt={zugang?.gesperrt ?? false}
            adresse={adresse({ pathname: '/anmelden', query: { zugang: 'kind' } }, sprache)}
            texte={zugangTexte}
          />
        ) : (
          <LeerHinweis text={t('zugangErst')} />
        )}
      </Abschnitt>

      {chatAn && uebersicht.gruppen.length ? (
        <div className="print:hidden">
          <Abschnitt id="elternkanal" Icon={MessagesSquare} titel={t('chatTitel')} text={t('chatText')}>
            <ul className="flex flex-col gap-3">
              {uebersicht.gruppen.map((g) => {
                const n = text(g.name, sprache);
                return (
                  <li key={g.id} className="flex flex-wrap items-center gap-3">
                    <Link
                      href={{ pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: g.id }, query: { kanal: 'eltern' } }}
                      prefetch={false}
                      aria-label={t('chatOeffnenAria', { gruppe: n })}
                      className={KNOPF_PRIMAER}
                    >
                      <MessagesSquare aria-hidden className="size-5" />
                      {t('chatOeffnen')}
                    </Link>
                    <Link
                      href={{ pathname: '/mein-bereich/gruppen/[id]', params: { id: g.id } }}
                      prefetch={false}
                      aria-label={t('gruppeOeffnenAria', { gruppe: n })}
                      className={KNOPF_SEKUNDAER}
                    >
                      {t('gruppeOeffnen')}
                    </Link>
                    {uebersicht.gruppen.length > 1 ? <span className="font-bold">{n}</span> : null}
                  </li>
                );
              })}
            </ul>
          </Abschnitt>
        </div>
      ) : null}
    </MeinBereichRahmen>
  );
}
