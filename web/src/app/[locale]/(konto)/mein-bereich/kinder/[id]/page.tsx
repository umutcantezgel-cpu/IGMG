import { ArrowRight, CalendarX2, ChevronDown, KeyRound, MessagesSquare, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Haken } from '@/components/konto/Haken';
import { FehlmeldungFormular, type FehlmeldungTexte, type FehlTermin } from '@/components/kinder/FehlmeldungFormular';
import { Kinderzugang, type KinderzugangTexte } from '@/components/kinder/Kinderzugang';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { KNOPF_PRIMAER, KNOPF_SEKUNDAER, LeerHinweis, Pille, TEXTLINK } from '@/components/mein-bereich/Bausteine';
import { Fliese } from '@/components/website/ornament/Fliese';
import { BlattZu } from '@/components/mein-bereich/BlattZu';
import { FachOeffner } from '@/components/mein-bereich/FachOeffner';
import { Heft, Heftseite } from '@/components/mein-bereich/Heft';
import { Hifzblatt } from '@/components/mein-bereich/Hifzblatt';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Siegel } from '@/components/mein-bereich/Siegel';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Sternreihe } from '@/components/mein-bereich/Sternreihe';
import { Stufenband } from '@/components/mein-bereich/Stufenband';
import { Webwoche } from '@/components/mein-bereich/Webwoche';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { text, waehle } from '@/lib/i18n/inhalt';
import { vornameAus } from '@/lib/konto/regeln';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { anwesenheitsZaehlung, datumText, localeFuer, zeitspanne } from '@/lib/lernen/ansicht';
import { absaetze, lernappMitKontoAn } from '@/lib/lernapp/einwilligung';
import { KeinGruppenZugang, lernwocheDesKindes } from '@/lib/lernapp/gruppe/dienst';
import { lernendenUebersicht } from '@/lib/lernen/dienst';
import { eingetragen, type Hifzstand } from '@/lib/lernen/hifz';
import { istVorbei, tagPlus } from '@/lib/lernen/termine';
import { surenName } from '@/lib/quran/surennamen';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { adresse } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';
import { einwilligungAendern } from '@/server/actions/kinder';
import { lageFuerEltern, lernwegVon } from '@/server/queries/mein-bereich/gruppe';
import { einwilligungenDesKindes, kinderzugang, kindKopf } from '@/server/queries/mein-bereich/kinder';
import { hifzDesKindes } from '@/server/queries/mein-bereich/unterricht';
import { ladeQuranStand } from '@/server/queries/quran';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('kinder.meta');
  return { title: t('kind') };
}

const UUID = /^[0-9a-f-]{36}$/i;
/**
 * Eltern › Kind (AUFTRAG 3.5, ADR 0026, ADR 0055): der nächste Termin als Bühne mit der Taste „… fehlt am …“, darunter das Heft des
 * Kindes (Stufen, Hifz, Lernwoche, Anwesenheit). Einwilligungen einzeln erteilen/widerrufen: je eine Zeile mit Siegel, ein Tipp öffnet
 * den Bogen mit ganzem Wortlaut (Formulare ohne JavaScript, Widerruf wirkt sofort). Kinderzugang mit druckbarer Zugangskarte und der
 * Elternkanal. Fremde Kinder → 404.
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
  const uhrzeit = uhrzeitBerlin(new Date());
  const [uebersicht, weg, alleEinwilligungen, zugang, chatAn, lernappAn, t, tu, hifz, { suren }, lernwoche] = await Promise.all([
    lernendenUebersicht(id, kontext),
    lernwegVon(id, kontext),
    einwilligungenDesKindes(id, kontext),
    kinderzugang(id, kontext),
    funktionAn('chat'),
    lernappMitKontoAn(),
    getTranslations('kinder.detail'),
    getTranslations('unterricht.fortschritt'),
    hifzDesKindes(id, kontext),
    ladeQuranStand(),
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
  // Der Unterricht von heute zählt nur, bis er vorüber ist: Sonst ginge abends die Abmeldung an einen vergangenen Tag
  const termine = uebersicht.naechste.filter((x) => !istVorbei(x, heute, uhrzeit));
  const gemeldet = [...new Map(uebersicht.fehlmeldungen.map((f) => [f.datum, f])).values()];
  const gemeldeteTage = new Set(gemeldet.map((f) => f.datum));
  // Nächster Termin, zu dem das Kind kommt (wie auf dem Start und unter „Meine Kinder“, `kinderDerEltern`)
  const naechster = termine.find((x) => !x.ausgefallen && !gemeldeteTage.has(x.datum)) ?? null;
  const danach = termine.filter((x) => x !== naechster).slice(0, 3);
  // EK-1: die nächsten drei Termine als Auswahl (ohne ausgefallene, je Tag einmal, höchstens 60 Tage voraus) – Datum vom
  // Server in der Seitensprache, nie im Format der Browsersprache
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
  const hifzZeile = (h: Hifzstand['suren'][number], s: (typeof suren)[number]) => ({
    nr: h.nr,
    name: surenName(s.nr, s.umschrift, sprache) || String(s.nr),
    verse: s.verseAnzahl,
    stuecke: eingetragen(h.stuecke),
    stand: t('hifzVers', {
      verse: eingetragen(h.stuecke)
        .map((x) => (x.von === x.bis ? `${x.von}` : `${x.von}–${x.bis}`))
        .join(', '),
      gesamt: s.verseAnzahl,
    }),
    tag: datumText(
      h.stuecke.reduce((d, x) => (x.datum > d ? x.datum : d), ''),
      sprache,
    ),
  });
  const tagKurz = new Intl.DateTimeFormat(localeFuer(sprache), { weekday: 'short', timeZone: 'UTC' });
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
    senden: t.raw('fehlen.senden') as string,
    gesendet: t('fehlen.gesendet'),
    fehler: t('fehlen.fehler'),
    schonGemeldet: t('fehlen.schonGemeldet'),
    keinTermin: t('fehlen.keinTermin'),
  };
  const vorname = vornameAus(kopf.name);
  const wochentag = (datum: string) =>
    new Intl.DateTimeFormat(localeFuer(sprache), { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${datum}T12:00:00Z`));
  const monat = (datum: string) =>
    new Intl.DateTimeFormat(localeFuer(sprache), { month: 'long', timeZone: 'UTC' }).format(new Date(`${datum}T12:00:00Z`));
  // Der nächste Tag, an dem das Kind noch abgemeldet werden kann, gibt der Taste ihren Text
  const naechsterFrei = fehlTermine.find((x) => !x.gemeldet);
  // Wer nicht (mehr) entscheiden kann, für den ist nichts offen
  const nurKind = (e: (typeof einwilligungen)[number]) => {
    // D-11: ab 16 erteilen Eltern für Chat und Push nichts Neues mehr (im Übergang nur noch widerrufen, S2/S3); ein eigenes
    // Konto der/des Jugendlichen ist kein Kinderzugang
    const selbstbestimmt = e.art === 'gruppenchat' || e.art === 'push_kind' || e.art === 'lernapp';
    return (
      (e.art === 'kinderkonto' && kopf.eigenesKonto) ||
      (selbstbestimmt && (sechzehn.lage === 'eigene' || (sechzehn.lage === 'uebergang' && !e.aktiv)))
    );
  };
  const offene = einwilligungen.filter((e) => !e.aktiv && !nurKind(e)).length;
  const hifzZeilen = (hifz?.suren ?? []).flatMap((h) => {
    const s = suren.find((x) => x.nr === h.nr);
    return s ? [hifzZeile(h, s)] : [];
  });
  const sterne = uebersicht.anwesenheit
    .slice(0, 10)
    .reverse()
    .map((a, i) => ({
      schluessel: `${a.datum}-${i}`,
      datum: datumText(a.datum, sprache),
      status: a.status,
      statusText: t(`status.${a.status}`),
    }));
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
    karteUndPasswort: zt('karteUndPasswort'),
  };

  /** Meldung nach dem Absenden eines Einwilligungs-Formulars (`?art=…&ok=…|fehler=…`) */
  const rueckmeldung = (art: string) => {
    if (rueckmeldungArt !== art) return null;
    const ok = typeof sp.ok === 'string' && ['erteilt', 'widerrufen'].includes(sp.ok) ? sp.ok : null;
    const fehler =
      typeof sp.fehler === 'string' &&
      ['einvernehmen', 'bestaetigen', 'sorgerecht', 'nurKind', 'eigenesKonto', 'unbestaetigt', 'allgemein'].includes(sp.fehler)
        ? sp.fehler
        : null;
    if (ok) return <Meldung art="erfolg">{t(`ok.${ok}`)}</Meldung>;
    if (!fehler) return null;
    return (
      <Meldung art="fehler">
        {fehler === 'nurKind' ? t('sechzehn.nurKind') : fehler === 'eigenesKonto' ? t('eigenesKonto') : t(`fehler.${fehler}`)}
      </Meldung>
    );
  };
  const formularFelder = (art: string, aktion: 'erteilen' | 'widerrufen') => (
    <>
      <input type="hidden" name="sprache" value={sprache} />
      <input type="hidden" name="lernendeId" value={id} />
      <input type="hidden" name="art" value={art} />
      <input type="hidden" name="aktion" value={aktion} />
    </>
  );

  /** Wortlaut und Formular gehören zusammen: Ohne den ganzen Text darüber ist die Schaltfläche nie zu sehen */
  const erteilen = (art: (typeof einwilligungen)[number]['art'], titel: string) => (
    <>
      {wortlautTeile(art, 'max-w-text text-16 text-pretty')}
      <form action={einwilligungAendern} className="flex max-w-text flex-col gap-3">
        {formularFelder(art, 'erteilen')}
        <Haken id={`einvernehmen-${art}`} name="einvernehmen" label={t('einvernehmen')} />
        <button type="submit" aria-label={t('erteilenAria', { titel })} className={cn(KNOPF_PRIMAER, 'self-start max-sm:w-full')}>
          {t('erteilen')}
        </button>
      </form>
    </>
  );

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="kinder"
      titel={kopf.name}
      untertitel={uebersicht.gruppen.map((g) => text(g.name, sprache)).join(', ') || undefined}
      sprachZiel={{ pathname: '/mein-bereich/kinder/[id]', params: { id } }}
      zwischen={[{ label: t('zurueck'), ziel: '/mein-bereich/kinder' }]}
      marke={<Sternmarke name={kopf.name} className="mb-3 size-18 text-36 md:mb-8 md:size-40 md:text-anzeige-64" />}
    >
      {/* Nächster Termin als Bühne (am Telefon randlos unter dem Kopf); die goldene Taste darunter meldet das Kind ab */}
      <div className="-mx-4 -mt-6 md:mx-0 md:mt-0 print:hidden">
        <section
          id="termin"
          aria-labelledby="naechster-titel"
          className="grid scroll-mt-6 grid-cols-[minmax(0,1fr)_4.5rem] bg-gruen-950 text-weiss md:grid-cols-[minmax(0,1fr)_14rem] gross:grid-cols-[minmax(0,1fr)_1.5rem]"
        >
          <div className="flex flex-col gap-4 px-4 pt-6 pb-5 md:p-8">
            <h2 id="naechster-titel" className="text-18 font-bold text-minze">
              {t('naechsterTitel')}
            </h2>
            {naechster ? (
              <div className="flex flex-col gap-3">
                <p className="flex items-center gap-4 md:gap-6 gross:flex-wrap gross:gap-y-1">
                  <span className="sr-only">{datumText(naechster.datum, sprache, 'tag')}</span>
                  <span aria-hidden className="zeit text-anzeige-96 leading-none text-gold md:text-anzeige-144">
                    {Number(naechster.datum.slice(8))}
                  </span>
                  <span aria-hidden className="flex min-w-0 flex-col font-display text-24 leading-tight font-bold md:text-36">
                    <span>{wochentag(naechster.datum)}</span>
                    <span>{monat(naechster.datum)}</span>
                    <span className="zeit whitespace-nowrap text-minze">{zeitspanne(naechster.beginn, naechster.ende)}</span>
                  </span>
                </p>
                <p className="text-18 text-pretty">
                  {text(gruppenName.get(naechster.gruppeId), sprache)}
                  {ortVon.get(naechster.gruppeId) ? ` · ${t('ort', { ort: ortVon.get(naechster.gruppeId)! })}` : ''}
                </p>
              </div>
            ) : (
              <p className="text-20">{t('keinTermin')}</p>
            )}
            {danach.length ? (
              <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-gruen-700 pt-3 text-16">
                <span className="font-bold text-minze">{t('danach')}</span>
                {danach.map((x) => (
                  <span key={x.id} className="whitespace-nowrap tabular-nums">
                    <span className={cn(x.ausgefallen && 'line-through')}>{datumText(x.datum, sprache)}</span>
                    {x.ausgefallen ? ` (${t('ausgefallen')})` : gemeldeteTage.has(x.datum) ? ` (${t('fehlen.schonGemeldet')})` : null}
                  </span>
                ))}
              </p>
            ) : null}
          </div>
          {/* Dieselbe Fliese wie in der Übersicht der Kinder */}
          <div aria-hidden className="relative overflow-clip border-s-4 border-gold">
            <Fliese kennung={id} className="absolute inset-0 size-full object-cover" />
          </div>
        </section>

        <section id="kind-fehlt" aria-labelledby="fehlen-titel" className="scroll-mt-6">
          <FachOeffner />
          <h2 id="fehlen-titel" className="sr-only">
            {t('fehlenTitel')}
          </h2>
          {naechsterFrei ? (
            <details className="klappblatt">
              <summary className="klappzeile bg-gold px-4 text-tinte transition-colors duration-(--dauer-rueckmeldung) hover:bg-lampe md:px-8">
                <CalendarX2 aria-hidden className="size-7" />
                <span className="font-display text-20 leading-tight font-bold text-pretty md:text-24">
                  {gemeldet.length ? t('fehltWeiter') : t('fehltAmTag', { name: vorname, tag: wochentag(naechsterFrei.datum) })}
                </span>
                <ChevronDown aria-hidden className="klapppfeil" />
              </summary>
              {/* Ziel von „… fehlt heute“ auf der Startseite: Das Blatt geht dabei auf (FachOeffner) */}
              <div id="kind-fehlt-heute" className="flex scroll-mt-28 flex-col gap-5 bg-weiss px-4 pt-5 pb-6 md:p-8">
                <p className="max-w-text text-16 text-pretty text-tinte-2">{t('fehlenText')}</p>
                <FehlmeldungFormular lernendeId={id} vorname={vorname} termine={fehlTermine} texte={fehlTexte} />
              </div>
            </details>
          ) : (
            <p className="bg-gruen-100 px-4 py-4 text-tinte md:px-8">{t('fehlen.keinTermin')}</p>
          )}
          {gemeldet.length ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b-2 border-tinte bg-weiss px-4 py-4 md:px-8">
              <p className="font-bold">{t('fehlen.gemeldetTitel')}</p>
              <ul className="flex flex-wrap gap-2">
                {gemeldet.map((f) => (
                  <li key={f.datum}>
                    <Pille ton="gruen">
                      {t('fehlen.gemeldet', { datum: datumText(f.datum, sprache), grund: t(`fehlen.gruende.${f.grund}`) })}
                    </Pille>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-12 print:hidden">
        <Heft titel={t('heftTitel')} name={kopf.name}>
          <Heftseite
            id="fortschritt"
            titel={t('fortschrittTitel')}
            rechts={
              weg && uebersicht.fortschritt.length
                ? t('fortschrittStand', { kursart: tu(`kursart.${weg.kursart}`), aktuell: weg.aktuell + 1, gesamt: weg.stationen.length })
                : null
            }
          >
            {weg && uebersicht.fortschritt.length ? (
              <>
                <Stufenband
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
                />
                {weg.weitere.length ? (
                  <ul className="flex flex-col gap-1 text-16 text-tinte-2">
                    {weg.weitere.map((w) => (
                      <li key={w.kursart}>
                        {t('fortschrittWeitere', { kursart: tu(`kursart.${w.kursart}`), erreicht: w.erreicht, gesamt: w.gesamt })}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : (
              <p className="text-tinte-2">{t('fortschrittLeer')}</p>
            )}
          </Heftseite>

          {hifzZeilen.length ? (
            <Heftseite id="hifz" titel={t('hifzTitel')} rechts={t('hifzHinweis')}>
              <Hifzblatt zeilen={hifzZeilen} weitereText={t('hifzWeitere', { anzahl: hifzZeilen.length - 3 })} />
            </Heftseite>
          ) : null}

          {lernwoche ? (
            <Heftseite id="lern-app" titel={t('lernapp.titel')}>
              {lernwoche.art === 'woche' ? (
                <>
                  <Webwoche
                    tage={lernwoche.tage.map((tag) => ({
                      ...tag,
                      kurz: tagKurz.format(new Date(`${tag.tag}T12:00:00Z`)),
                      lang: datumText(tag.tag, sprache),
                      heute: tag.tag === heute,
                    }))}
                    texte={{
                      tabelle: t('lernapp.tabelle'),
                      tag: t('lernapp.tag'),
                      lektionen: t('lernapp.lektionen'),
                      xp: t('lernapp.xp'),
                      pause: t('lernapp.pause'),
                    }}
                  />
                  <p className="font-bold tabular-nums">{t('lernapp.summe', lernwoche.summe)}</p>
                  <p className="text-16 text-pretty text-tinte-2">
                    {t('lernapp.reihe')} {t('lernapp.text')}
                  </p>
                </>
              ) : (
                <p className="text-16 text-pretty text-tinte-2">{t(`lernapp.${lernwoche.art}`)}</p>
              )}
            </Heftseite>
          ) : null}

          <Heftseite id="anwesenheit" titel={t('anwesenheitTitel')}>
            {sterne.length ? (
              <>
                <Sternreihe sterne={sterne} label={t('anwesenheitReihe')} legende />
                <p className="max-w-text text-16 text-pretty text-tinte-2">
                  {t('anwesenheitSatz', { gesamt: uebersicht.anwesenheit.length, ...zaehlung })}
                </p>
              </>
            ) : (
              <p className="text-tinte-2">{t('anwesenheitLeer')}</p>
            )}
          </Heftseite>
        </Heft>

        <Abschnitt
          id="einwilligungen"
          Icon={ShieldCheck}
          titel={offene ? t('einwilligungenZahl', { anzahl: offene }) : t('einwilligungenTitel')}
          text={t('einwilligungenText')}
        >
          {sechzehn.lage !== 'eltern' && sechzehn.ab ? (
            <div className="mb-4">
              <Meldung art="info">
                {t(`sechzehn.${sechzehn.lage}`, { name: kopf.name, datum: datumText(sechzehn.ab, sprache, 'lang') })}
              </Meldung>
            </div>
          ) : null}
          {/* Feste Reihenfolge: Nach dem Erteilen bleibt die Zeile, wo sie war, und bekommt ihr Siegel. Der Knopf steht erst nach dem
              ganzen Wortlaut. */}
          <ul className="border-b-2 border-tinte">
            {einwilligungen.map((e) => {
              const titel = t(`einwilligung.${e.art}.titel`);
              const kindEntscheidet = nurKind(e);
              const offen = !e.aktiv && !kindEntscheidet;
              const meldung = rueckmeldung(e.art);
              const fehlerHier = !!meldung && typeof sp.fehler === 'string';
              const frisch = !!meldung && !fehlerHier && e.aktiv;
              return (
                <li key={e.art} id={`einwilligung-${e.art}`} className="scroll-mt-[30svh] border-t-2 border-tinte">
                  <article aria-labelledby={`einwilligung-${e.art}-titel`}>
                    <details open={fehlerHier} className="klappblatt">
                      <summary className="klappzeile">
                        <Siegel art={e.aktiv ? 'gesetzt' : kindEntscheidet ? 'ohne' : 'offen'} frisch={frisch} />
                        <span className="flex flex-col">
                          <h3 id={`einwilligung-${e.art}-titel`} className="font-text text-18 leading-tight font-bold text-pretty">
                            {titel}
                          </h3>
                          {e.aktiv || offen ? (
                            <span className={cn('text-16', offen ? 'font-bold text-gruen-800' : 'text-tinte-2')}>
                              {t(offen ? 'einwilligungenOffen' : 'einwilligungenErteilt')}
                            </span>
                          ) : null}
                          <span className="sr-only">
                            {t(kindEntscheidet ? 'wortlaut' : offen ? 'wortlautUndErteilen' : 'wortlautUndWiderruf')}
                          </span>
                        </span>
                        <ChevronDown aria-hidden className="klapppfeil" />
                      </summary>
                      <div className="flex flex-col gap-4 pt-1 pb-6">
                        {fehlerHier ? meldung : null}
                        {offen ? (
                          <>
                            {e.widerrufenAm ? (
                              <p className="text-16 font-bold">{t('widerrufenAm', { datum: datumLang.format(e.widerrufenAm) })}</p>
                            ) : null}
                            {erteilen(e.art, titel)}
                          </>
                        ) : (
                          <>
                            <p className="text-16 font-bold">
                              {e.art === 'kinderkonto' && kopf.eigenesKonto
                                ? t('eigenesKonto')
                                : kindEntscheidet
                                  ? t('sechzehn.nurKind')
                                  : e.erteiltAm
                                    ? t('erteiltAm', {
                                        datum: datumLang.format(e.erteiltAm),
                                        von: t(e.durchMich ? 'durchSie' : 'durchAndere'),
                                      })
                                    : t('aktiv')}
                            </p>
                            {wortlautTeile(e.art, 'max-w-text text-16 text-pretty')}
                            {kindEntscheidet ? null : (
                              <form action={einwilligungAendern} className="flex max-w-text flex-col gap-3">
                                {formularFelder(e.art, 'widerrufen')}
                                {e.art === 'kinderkonto' && zugang !== null ? (
                                  <>
                                    <p className="text-16 font-bold text-warnung">{t('zugangWarnung')}</p>
                                    <Haken id={`bestaetigt-${e.art}`} name="bestaetigt" label={t('zugangBestaetigen')} />
                                  </>
                                ) : e.art === 'lernapp' ? (
                                  <p className="text-16 font-bold text-warnung">{t('einwilligung.lernapp.widerrufHinweis')}</p>
                                ) : null}
                                <button
                                  type="submit"
                                  aria-label={t('widerrufenAria', { titel })}
                                  className={cn(KNOPF_SEKUNDAER, 'self-start')}
                                >
                                  {t('widerrufen')}
                                </button>
                              </form>
                            )}
                          </>
                        )}
                      </div>
                    </details>
                    {meldung && !fehlerHier ? (
                      <div className="pb-4">
                        <BlattZu key={String(sp.ok)} />
                        {meldung}
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-16">
            <Link href="/datenschutz" prefetch={false} className={TEXTLINK}>
              {t('datenschutz')}
              <ArrowRight aria-hidden className="size-5 shrink-0" />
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
