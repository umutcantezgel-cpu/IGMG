import '@/app/gestaltung/woche.css';
import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Fragment, type ReactNode } from 'react';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Wochenband } from '@/components/website/veranstaltungen/Wochenband';
import { TerminZeile } from '@/components/website/veranstaltungen/TerminZeile';
import { JsonLd } from '@/components/website/JsonLd';
import { NachrichtAufmacher, Nachrichtenwand } from '@/components/website/nachrichten/Aufmacher';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { DesTages } from '@/components/website/start/DesTages';
import { Buehne } from '@/components/website/start/Buehne';
import { Festband } from '@/components/website/lichtschrift/Lichterband';
import { Freitagsband } from '@/components/website/lichtschrift/Schalenband';
import { RaumBand } from '@/components/website/moschee/RaumBand';
import { OffeneTuer } from '@/components/website/start/OffeneTuer';
import { Ueberblick } from '@/components/website/start/Ueberblick';
import { UnsereMoschee } from '@/components/website/start/UnsereMoschee';
import { LeereWand } from '@/components/website/LeereWand';
import { DachverbandAbschnitt } from '@/components/website/dachverband/DachverbandAbschnitt';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { gemeindeGraph } from '@/lib/seo/jsonld';
import { basisUrl, metadatenFuer } from '@/lib/seo/metadaten';
import { sichtbareAbschnitte, type StartseitenAbschnitt } from '@/lib/startseite/abschnitte';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { festgruss } from '@/lib/kalender/festgruss';
import { tagPlus } from '@/lib/kalender/raster';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeDesTages } from '@/server/queries/des-tages';
import { ladeBesondereTage } from '@/server/queries/kalender';
import { istEroeffnung, ladeNachrichten, nurFrische, waehleAufmacher } from '@/server/queries/nachrichten';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { ladeStartseitenOrdnung } from '@/server/queries/startseite';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const [t, tm] = await Promise.all([getTranslations('seo.start'), getTranslations('meta')]);
  const meta = await metadatenFuer({ pfad: '/', titel: null, beschreibung: t('beschreibung') });
  // Titel ohne Vorlage (ADR 0049); openGraph ersetzt das Layout-Objekt vollständig (Next.js) und trägt den Namen selbst
  return { ...meta, title: { absolute: t('titel') }, openGraph: { ...meta.openGraph, title: tm('titel') } };
}

/**
 * Startseite (design/Home.dc.html, Blatt S01): Hero mit Tagesbogen (großer Moment B-06, ersetzt den Foto-Platzhalter;
 * im Ramadan der Fastenbogen B-20), „Was Sie hier finden“ (sechs Einstiege mit je einem Satz Nutzen, fest unter dem
 * Kopf), „Unsere neue Moschee – eröffnet“ (Vorführpfad Station 1, ruhig, ohne Bewegung),
 * die Woche als Teppich mit den Terminen danach, Neuigkeiten (1 + 3, höchstens ein Jahr alt), „Aus dem Dachverband“
 * (Freitagspredigt vom {Datum}, Marktstart P3); darunter Vers und Hadith des Tages, sobald die religiöse Prüfung Einträge
 * freigegeben hat. Ganz unten steht die Tür der Gemeinde offen (`OffeneTuer`). Kopf, Überblick und Schluss stehen fest;
 * Reihenfolge und Sichtbarkeit der übrigen Abschnitte pflegt die Redaktion unter Verwaltung › Startseite (F-40). Ohne Datenbank oder ohne gültige
 * Einstellung gilt die Reihenfolge des Bestands (Rückfall in `ladeStartseitenOrdnung`).
 */
export default async function Startseite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('start');
  const kommende = (await ladeVeranstaltungen()).filter((v) => !v.vergangen);
  // „Heute“ aus dem gecachten Datum (statische Seite, keine laufende Uhr im Vorrendern)
  const heute = (await heuteBerlin()).datum;
  // Die laufende Woche liegt auf dem Teppich; als Zeilen darunter stehen die nächsten drei Termine danach
  const spaeter = tagPlus(heute, 7);
  const dieseWoche = kommende.some((v) => berlinerDatum(new Date(v.beginn)) < spaeter);
  const danach = kommende.filter((v) => berlinerDatum(new Date(v.beginn)) >= spaeter).slice(0, 3);
  const kontakt = await ladeSeiteninhalt('kontakt');
  // Gruß an Kandil, Ramadan und Bayram; an gewöhnlichen Freitagen steht dort der Freitagsgruß
  const fest = festgruss(await ladeBesondereTage(tagPlus(heute, -5), tagPlus(heute, 5)), heute);
  // Vers und Hadith des Tages (Kür K-A): nur mit mindestens einem freigegebenen Eintrag in den Listen „des Tages“
  const desTages = await ladeDesTages(heute);
  const sichtbar = sichtbareAbschnitte(await ladeStartseitenOrdnung());
  // Neuigkeiten: höchstens ein Jahr alt, und die Eröffnung nur, wenn „Unsere neue Moschee“ sie nicht schon erzählt
  const eroeffnet = sichtbar.includes('moschee') && (await ladeSeiteninhalt('projekte')).projekt.status === 'fertiggestellt';
  const neues = nurFrische(await ladeNachrichten(), heute).filter((n) => !(eroeffnet && istEroeffnung(n)));
  // Aufmacher (ST-1): eine Empfehlung zählt nur innerhalb der Frist, sonst steht der neueste Beitrag oben
  const aufmacher = waehleAufmacher(neues, heute);
  const weitere = neues.filter((n) => n !== aufmacher).slice(0, 3);
  // Abschnitte unter dem Kopf (F-40): Reihenfolge und Sichtbarkeit aus der Verwaltung, sonst wie im Bestand
  const abschnitte: Record<StartseitenAbschnitt, ReactNode> = {
    moschee: <UnsereMoschee sprache={sprache} vorWoche={sichtbar[sichtbar.indexOf('moschee') + 1] === 'veranstaltungen'} />,
    // Der Boden des Moschee-Abschnitts läuft hier weiter, der Wochenteppich liegt darauf (`gestaltung/woche.css`)
    veranstaltungen: (
      <section aria-labelledby="veranstaltungen-titel" className="woche-raum bg-papier">
        <div data-dunkel className={kommende.length ? 'bg-tinte text-weiss' : undefined}>
          <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pt-abschnitt pb-abschnitt md:gap-12 md:px-8">
            <div className="woche-raum-kopf flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
              <h2 id="veranstaltungen-titel" className="text-display-2 font-bold text-balance">
                {t('veranstaltungenTitel')}
              </h2>
              <Link href="/veranstaltungen" className="woche-raum-weg group">
                {t('alleVeranstaltungen')}
                <ArrowRight aria-hidden className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1" />
              </Link>
            </div>
            {dieseWoche ? (
              <div className="md:mx-6 2xl:mx-0">
                <Wochenband liste={kommende} heute={heute} sprache={sprache} stufe={3} />
              </div>
            ) : null}
            {kommende.length ? null : (
              <LeereWand>
                <p className="max-w-text font-display text-30 leading-tight font-bold text-balance">{t('keineVeranstaltungen')}</p>
              </LeereWand>
            )}
          </div>
        </div>
        {danach.length ? (
          <ul className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt-klein md:px-8">
            {danach.map((v) => (
              <li key={v.id} className="last:border-b-2 last:border-tinte">
                <TerminZeile v={v} sprache={sprache} />
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    ),
    // Ohne frische Meldung entfällt der Abschnitt: Eine Überschrift ohne Inhalt verspricht nur etwas (ADR 0055 „Weglassen“ Nr. 3)
    neuigkeiten: aufmacher ? (
      <section aria-labelledby="neuigkeiten-titel" className="bg-weiss">
        <div className="flex flex-col gap-10 pt-abschnitt md:gap-14">
          <Abschnittskopf
            id="neuigkeiten-titel"
            titel={t('neuigkeitenTitel')}
            text={t('neuigkeitenText')}
            ziel="/nachrichten"
            zielText={t('alleNeuigkeiten')}
            className="mx-auto w-full max-w-(--container-inhalt) px-4 md:px-8"
          />
          <div>
            <NachrichtAufmacher n={aufmacher} sprache={sprache} />
            {weitere.length ? <Nachrichtenwand liste={weitere} sprache={sprache} reihe /> : null}
          </div>
        </div>
      </section>
    ) : null,
    // Marktstart P3: neueste Freitagspredigt der IGMG (nur Links, Server-Komponente, K-12/K-14)
    dachverband: <DachverbandAbschnitt variante="startseite" sprache={sprache} />,
    desTages: <DesTages daten={desTages} sprache={sprache} />,
  };
  return (
    <Seitenrahmen bereich="startseite" seite="startseite" sprachZiel="/" leiste={null} kopf="buehne">
      <JsonLd daten={gemeindeGraph({ basis: basisUrl(), kontakt, sprache })} />
      <Buehne raum={<RaumBand />} />
      {/* An Kandil, Ramadan und Bayram: der Gruß als Lichtschrift (ADR 0055) */}
      <Festband heute={heute} fest={fest} kante="var(--color-papier)" />
      <Freitagsband heute={heute} fest={fest} kontakt={kontakt} />
      <Ueberblick sprache={sprache} />
      {sichtbar.map((a) => (
        <Fragment key={a}>{abschnitte[a]}</Fragment>
      ))}
      {/* Schluss, fest wie der Überblick: die Tür der Gemeinde steht offen */}
      <OffeneTuer kontakt={kontakt} sprache={sprache} />
    </Seitenrahmen>
  );
}
