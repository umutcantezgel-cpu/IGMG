import { ArrowDown, BookOpenCheck, ListChecks } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { LeerHinweis, TEXTLINK } from '@/components/mein-bereich/Bausteine';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { FortschrittErfassen, type FortschrittTexte } from '@/components/unterricht/FortschrittErfassen';
import { HifzBand, type HifzTexte } from '@/components/unterricht/HifzBand';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText, KURSARTEN, type KursartSchluessel } from '@/lib/lernen/ansicht';
import { fortschrittDerGruppe, KeinGruppenRecht } from '@/lib/lernen/dienst';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { cn } from '@/lib/utils';
import { hifzEintragen, hifzZuruecknehmen } from '@/server/actions/lehrkraft';
import { gruppeFuerLeitung, hifzDerGruppe, hifzStandDerGruppe } from '@/server/queries/mein-bereich/unterricht';
import { surenName } from '@/lib/quran/surennamen';
import { ladeQuranStand } from '@/server/queries/quran';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('fortschritt') };
}

const UUID = /^[0-9a-f-]{36}$/i;

const HIFZ_MELDUNG: Record<
  string,
  { art: 'gut' | 'fehler'; text: `hifz.${'gespeichertKurz' | 'fehlerVerse' | 'zurueckKurz' | 'zurueckFehler'}` }
> = {
  eingetragen: { art: 'gut', text: 'hifz.gespeichertKurz' },
  fehler: { art: 'fehler', text: 'hifz.fehlerVerse' },
  zurueck: { art: 'gut', text: 'hifz.zurueckKurz' },
  nichtZurueck: { art: 'fehler', text: 'hifz.zurueckFehler' },
};

/**
 * Lehrkraft › Fortschritt (AUFTRAG 3.5): Lehrplan wählen (Kursart), Stufen je Lernende/r antippen, Hifz eintragen. Nur
 * die Lehrkraft der Gruppe (nicht die Aufsicht, `fortschritt.erfassen`); sonst 404. Die Stufentitel stammen aus dem
 * Lehrplan der Verwaltung (Platzhalter, bis die Lehrkräfte sie benennen).
 */
export default async function FortschrittSeite({
  params,
  searchParams,
}: PageProps<'/[locale]/mein-bereich/unterricht/[gruppe]/fortschritt'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['lehrkraft']);
  const [{ gruppe: gruppeId }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(gruppeId)) notFound();
  const heute = berlinerDatum(new Date());
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const g = await gruppeFuerLeitung(gruppeId, kontext, heute);
  if (!g || g.rolle !== 'lehrkraft') notFound();
  // Ohne Wahl die Kursart der Gruppe (Verwaltung, Migration 0011), sonst Elifbe
  const vomAbschluss = sp.von === 'abschluss';
  const kursart: KursartSchluessel = (KURSARTEN as readonly string[]).includes(String(sp.kursart))
    ? (sp.kursart as KursartSchluessel)
    : (g.kursart ?? 'elifbe');
  const [raster, hifz, stand, { suren }, t] = await Promise.all([
    fortschrittDerGruppe(gruppeId, kursart, kontext).catch((e: unknown) => {
      if (e instanceof KeinGruppenRecht) return null;
      throw e;
    }),
    hifzDerGruppe(gruppeId, kontext, heute),
    hifzStandDerGruppe(gruppeId, kontext, heute),
    ladeQuranStand(),
    getTranslations('unterricht'),
  ]);
  if (!raster) notFound();
  const name = text(g.name, sprache);
  const tf = (s: string) => t(`fortschritt.${s}`);
  const texte: FortschrittTexte = {
    lernende: tf('lernende'),
    stufe: t.raw('fortschritt.stufe') as string,
    status: {
      offen: tf('status.offen'),
      begonnen: tf('status.begonnen'),
      sicher: tf('status.sicher'),
      abgeschlossen: tf('status.abgeschlossen'),
    },
    zelleAria: t.raw('fortschritt.zelleAria') as string,
    gespeichert: t.raw('fortschritt.gespeichert') as string,
    rueckgaengig: tf('rueckgaengig'),
    fehler: tf('fehler'),
    legende: tf('legende'),
  };
  // `raw`: Platzhalter füllt erst das Band
  const hifzTexte = t.raw('fortschritt.hifz') as HifzTexte;
  const surenListe = suren.map((s) => {
    const quelle = surenName(s.nr, s.umschrift, 'de') || String(s.nr);
    return { nr: s.nr, name: surenName(s.nr, s.umschrift, sprache) || quelle, quelle, verse: s.verseAnzahl };
  });
  const kinder = raster.lernende.map((l) => {
    const h = stand?.get(l.id);
    return { id: l.id, name: l.name, heute: h?.heute ?? false, stand: { suren: h?.suren ?? [], letzte: h?.letzte ?? null } };
  });
  const tage = Object.fromEntries(
    [heute, ...kinder.flatMap((l) => l.stand.suren.flatMap((s) => s.stuecke.map((x) => x.datum)))].map((d) => [d, datumText(d, sprache)]),
  );
  const zuerstHifz = kursart === 'hifz' || typeof sp.hifz === 'string';

  const stufenTeil = (
    <Abschnitt key="raster" id="raster" Icon={ListChecks} titel={tf('rasterTitel')} text={tf('hilfe')}>
      {!raster.lernende.length ? (
        <LeerHinweis text={tf('leer')} />
      ) : !raster.stufen.length ? (
        <LeerHinweis text={tf('keineStufen')} />
      ) : (
        <FortschrittErfassen
          key={kursart}
          gruppeId={gruppeId}
          stufen={raster.stufen.map((s) => ({ id: s.id, nr: s.reihenfolge, titel: text(s.titel, sprache) }))}
          lernende={raster.lernende}
          texte={texte}
        />
      )}
    </Abschnitt>
  );
  const hifzMeldung = typeof sp.hifz === 'string' ? HIFZ_MELDUNG[sp.hifz] : undefined;
  const hifzTeil = (
    <Abschnitt key="hifz" id="hifz" Icon={BookOpenCheck} titel={tf('hifz.titel')} text={tf('hifz.text')}>
      <div className="flex flex-col gap-4">
        {/* Rückweg ohne Browser-Programm; mit ihm meldet das Band selbst */}
        {hifzMeldung ? (
          <p role="status" className={cn('text-18 font-bold', hifzMeldung.art === 'fehler' ? 'text-fehler' : 'text-gruen-800')}>
            {tf(hifzMeldung.text)}
          </p>
        ) : null}
        {kinder.length && surenListe.length ? (
          <HifzBand
            gruppeId={gruppeId}
            kinder={kinder}
            suren={surenListe}
            heute={heute}
            tage={tage}
            aktion={hifzEintragen}
            felder={{ sprache, kursart }}
            texte={hifzTexte}
          />
        ) : null}
        <details className="border-t-2 border-tinte md:mt-4">
          <summary className="klappzeile">
            <h3 className="text-18">{tf('hifz.zuletzt')}</h3>
            <ArrowDown aria-hidden className="klapppfeil col-start-3" />
          </summary>
          {hifz?.length ? (
            <ul className="flex flex-col divide-y divide-linie border-t border-linie">
              {hifz.map((h) => (
                <li key={h.id} className="flex min-h-12 flex-wrap items-center gap-x-4 py-1">
                  <span>
                    <span className="font-bold">{h.name}</span>
                    {' · '}
                    {t('fortschritt.hifz.eintrag', { sure: h.sure, von: h.vonVers, bis: h.bisVers })}
                    {h.bewertung ? ` · ${t('fortschritt.hifz.bewertet', { wert: h.bewertung })}` : ''}
                  </span>
                  <span className="ml-auto text-16 text-tinte-2">{datumText(h.datum, sprache)}</span>
                  {h.zurueck ? (
                    <form action={hifzZuruecknehmen}>
                      {Object.entries({ sprache, kursart, gruppeId, id: h.id }).map(([name, wert]) => (
                        <input key={name} type="hidden" name={name} value={wert} />
                      ))}
                      <button type="submit" className={TEXTLINK}>
                        {tf('hifz.zurueck')}
                        <span className="sr-only">
                          : {h.name}, {t('fortschritt.hifz.eintrag', { sure: h.sure, von: h.vonVers, bis: h.bisVers })}
                        </span>
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="pb-4 text-tinte-2">{tf('hifz.leer')}</p>
          )}
        </details>
      </div>
    </Abschnitt>
  );

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={tf('titel')}
      untertitel={name}
      sprachZiel={{ pathname: '/mein-bereich/unterricht/[gruppe]/fortschritt', params: { gruppe: gruppeId }, query: { kursart } }}
      // Ein kurzes Zwischenglied: Brotkrumen stehen auf dem Telefon in einer Zeile, nur das Endglied kürzt sich
      zwischen={[
        {
          label: t('meta.gruppe'),
          // Wer vom Abschluss der Stunde kommt, landet wieder dort und sieht das neue Häkchen
          ziel: {
            pathname: '/mein-bereich/unterricht/[gruppe]',
            params: { gruppe: gruppeId },
            hash: vomAbschluss ? 'abschluss' : undefined,
          },
        },
      ]}
    >
      <nav aria-label={tf('kursartLabel')} className="relative -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex gap-2 pb-1">
          {KURSARTEN.map((ka) => (
            <li key={ka} className="shrink-0">
              <Link
                href={{
                  pathname: '/mein-bereich/unterricht/[gruppe]/fortschritt',
                  params: { gruppe: gruppeId },
                  query: { kursart: ka, ...(vomAbschluss ? { von: 'abschluss' } : {}) },
                }}
                prefetch={false}
                aria-current={ka === kursart ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-12 items-center rounded-pill border px-5 font-bold no-underline transition duration-(--dauer-rueckmeldung)',
                  ka === kursart
                    ? 'border-gruen-950 bg-gruen-950 text-weiss hover:text-weiss'
                    : 'border-rand bg-weiss text-tinte hover:border-gruen-700 hover:text-gruen-800',
                )}
              >
                {tf(`kursart.${ka}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {zuerstHifz ? null : (
        <a href="#hifz" className={cn(TEXTLINK, 'self-start')}>
          {tf('hifz.titel')}
          <ArrowDown aria-hidden className="size-5" />
        </a>
      )}
      {zuerstHifz ? [hifzTeil, stufenTeil] : [stufenTeil, hifzTeil]}
    </MeinBereichRahmen>
  );
}
