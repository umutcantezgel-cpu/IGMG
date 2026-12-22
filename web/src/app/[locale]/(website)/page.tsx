import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Fragment, type ReactNode } from 'react';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { TerminZeile } from '@/components/website/veranstaltungen/TerminZeile';
import { JsonLd } from '@/components/website/JsonLd';
import { NachrichtAufmacher, NachrichtKachel } from '@/components/website/nachrichten/Aufmacher';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { DesTages } from '@/components/website/start/DesTages';
import { StartAssistent } from '@/components/website/start/StartAssistent';
import { Buehne } from '@/components/website/start/Buehne';
import { Festband } from '@/components/website/lichtschrift/Lichterband';
import { PrayerTimesBar } from '@/components/website/PrayerTimesBar';
import { Ueberblick } from '@/components/website/start/Ueberblick';
import { UnsereMoschee } from '@/components/website/start/UnsereMoschee';
import { Zustandsgrafik } from '@/components/website/Zustandsgrafik';
import { DachverbandAbschnitt } from '@/components/website/dachverband/DachverbandAbschnitt';
import type { Locale } from '@/i18n/routing';
import { gemeindeGraph } from '@/lib/seo/jsonld';
import { basisUrl, metadatenFuer } from '@/lib/seo/metadaten';
import { sichtbareAbschnitte, type StartseitenAbschnitt } from '@/lib/startseite/abschnitte';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeDesTages } from '@/server/queries/des-tages';
import { ladeNachrichten, waehleAufmacher } from '@/server/queries/nachrichten';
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
 * kommende Veranstaltungen (6 oder 3, volle Reihen), Neuigkeiten (1 + 3), „Aus dem Dachverband“ (Freitagspredigt vom
 * {Datum} und bis zu drei Gemeinschaftsthemen der IGMG, Marktstart P3); darunter Vers und Hadith des Tages, sobald
 * die religiöse Prüfung Einträge freigegeben hat. Der Kopf mit Tagesbogen steht fest oben; Reihenfolge und Sichtbarkeit
 * der übrigen Abschnitte pflegt die Redaktion unter Verwaltung › Startseite (F-40). Ohne Datenbank oder ohne gültige
 * Einstellung gilt die Reihenfolge des Bestands (Rückfall in `ladeStartseitenOrdnung`).
 */
export default async function Startseite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('start');
  const kommende = (await ladeVeranstaltungen()).filter((v) => !v.vergangen);
  // Volle Reihen im Dreierraster: sechs, sonst drei (bei fünf Terminen bliebe am Desktop eine Lücke)
  const veranstaltungen = kommende.slice(0, kommende.length >= 6 ? 6 : 3);
  const nachrichten = await ladeNachrichten();
  // „Heute“ aus dem gecachten Datum (statische Seite, keine laufende Uhr im Vorrendern)
  const heute = (await heuteBerlin()).datum;
  // Aufmacher (ST-1): eine Empfehlung zählt nur innerhalb der Frist, sonst steht der neueste Beitrag oben
  const aufmacher = waehleAufmacher(nachrichten, heute);
  const weitere = nachrichten.filter((n) => n !== aufmacher).slice(0, 3);
  const kontakt = await ladeSeiteninhalt('kontakt');
  // Vers und Hadith des Tages (Kür K-A): nur mit mindestens einem freigegebenen Eintrag in den Listen „des Tages“
  const desTages = await ladeDesTages(heute);
  const ordnung = await ladeStartseitenOrdnung();
  // Abschnitte unter dem Kopf (F-40): Reihenfolge und Sichtbarkeit aus der Verwaltung, sonst wie im Bestand
  const abschnitte: Record<StartseitenAbschnitt, ReactNode> = {
    moschee: <UnsereMoschee sprache={sprache} />,
    veranstaltungen: (
      <section aria-labelledby="veranstaltungen-titel" className="bg-papier">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
          <Abschnittskopf
            id="veranstaltungen-titel"
            titel={t('veranstaltungenTitel')}
            text={t('veranstaltungenText')}
            ziel="/veranstaltungen"
            zielText={t('alleVeranstaltungen')}
          />
          {veranstaltungen.length > 0 ? (
            <ul className="border-b border-tinte/15">
              {/* Telefon (H-C03): höchstens drei Termine; der Rest über „Alle Veranstaltungen anzeigen“ */}
              {veranstaltungen.map((v, i) => (
                <li key={v.id} className={cn(i >= 3 && 'max-md:hidden')}>
                  <TerminZeile v={v} sprache={sprache} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-lg bg-sand px-6 py-12 text-center">
              <Zustandsgrafik art="leer" />
              <p className="max-w-text text-20 text-tinte-2">{t('keineVeranstaltungen')}</p>
            </div>
          )}
        </div>
      </section>
    ),
    neuigkeiten: (
      <section aria-labelledby="neuigkeiten-titel" className="bg-weiss">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8">
          <Abschnittskopf
            id="neuigkeiten-titel"
            titel={t('neuigkeitenTitel')}
            text={t('neuigkeitenText')}
            ziel="/nachrichten"
            zielText={t('alleNeuigkeiten')}
          />
          {aufmacher ? (
            <>
              <NachrichtAufmacher n={aufmacher} sprache={sprache} />
              <ul className="grid gap-x-8 gap-y-6 md:grid-cols-3">
                {weitere.map((n) => (
                  <li key={n.id}>
                    <NachrichtKachel n={n} sprache={sprache} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </section>
    ),
    // Marktstart P3: Freitagspredigt und Gemeinschaftsthemen der IGMG (nur Links, Server-Komponente, K-12/K-14)
    dachverband: <DachverbandAbschnitt variante="startseite" sprache={sprache} />,
    desTages: <DesTages daten={desTages} sprache={sprache} />,
  };
  return (
    <Seitenrahmen bereich="startseite" seite="startseite" sprachZiel="/" leiste={null} kopf="buehne">
      <JsonLd daten={gemeindeGraph({ basis: basisUrl(), kontakt, sprache })} />
      <Buehne />
      <PrayerTimesBar />
      {/* An Kandil, Ramadan und Bayram: der Gruß als Lichtschrift (ADR 0055) */}
      <Festband heute={heute} kante="var(--color-papier)" />
      <Ueberblick sprache={sprache} />
      {sichtbareAbschnitte(ordnung).map((a) => (
        <Fragment key={a}>{abschnitte[a]}</Fragment>
      ))}
      {/* Assistent (ADR 0053): bietet in der Vorführung die geführte Vorstellung an, sonst nichts */}
      <StartAssistent />
    </Seitenrahmen>
  );
}
