import { ArrowRight, ExternalLink } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Abschnittskopf } from '@/components/website/Abschnittskopf';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import {
  fuerOrganisation,
  gemeinschaftsthemen,
  neuesteHutba,
  sichtbareEintraege,
  type OrganisationKuerzel,
} from '@/lib/dachverband/auswahl';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { cn } from '@/lib/utils';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { DachverbandKarte, EXTERN_LINK, sprachHinweis } from './DachverbandKarte';
import { HutbaKarte } from './HutbaKarte';

const TEXTLINK = 'inline-flex min-h-12 items-center gap-2 self-start font-bold text-gruen-700 underline underline-offset-4';

/** Gemeinschaftsthemen neben der Predigt auf der Startseite, Einträge im Kasten auf /nachrichten. */
const THEMEN_START = 3;
const EINTRAEGE_NACHRICHTEN = 5;

type Variante =
  | { variante: 'startseite'; sprache: Locale }
  | { variante: 'nachrichten'; sprache: Locale }
  | { variante: 'organisation'; sprache: Locale; kuerzel: OrganisationKuerzel };

/**
 * Abschnitt „Aus dem Dachverband“ (Plan Marktstart P3, E-044 Nr. 2): Freitagspredigt und Gemeinschaftsthemen der IGMG aus
 * dem Seiteninhalt „dachverband“ – nur Links, keine Bilder und keine Anfragen beim Aufruf (K-14), reine
 * Server-Komponente (K-12, 0 kB Client-JavaScript). Sichtbar sind Einträge mit Schalter „sichtbar“, die nicht abgelaufen
 * sind (heutiges Datum aus dem Cache, die Seiten bleiben statisch). Ohne passende Einträge erscheint nichts.
 * - `startseite`: Abschnitt der Startseite (F-40-Ordnung) mit Predigt-Karte und bis zu drei Gemeinschaftsthemen.
 * - `nachrichten`: Kasten unter den Ankündigungen mit den fünf neuesten Einträgen.
 * - `organisation`: Einträge der Art, die zur Organisation gehört (KT Frauen, GT Jugend, KGT junge Frauen; AT keine).
 */
export async function DachverbandAbschnitt(props: Variante) {
  const { sprache } = props;
  const [inhalt, heute, t] = await Promise.all([ladeSeiteninhalt('dachverband'), heuteBerlin(), getTranslations('dachverband')]);
  const eintraege = inhalt.eintraege;

  if (props.variante === 'organisation') {
    const liste = fuerOrganisation(eintraege, props.kuerzel, heute.datum);
    if (!liste.length) return null;
    const id = `${props.kuerzel}-dachverband`;
    return (
      <section
        aria-labelledby={id}
        className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 pb-abschnitt md:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
      >
        <h3 id={id} className="text-30 leading-tight font-bold text-balance md:text-36">
          {t('abschnitt.organisationTitel')}
        </h3>
        <ul className={cn('grid gap-x-12 border-b-2 border-tinte', liste.length > 1 && 'md:grid-cols-2')}>
          {liste.slice(0, 4).map((e) => (
            <li key={e.schluessel} className="min-w-0 border-t-2 border-tinte">
              <DachverbandKarte eintrag={e} sprache={sprache} stufe="h4" rahmen={false} className="px-0 py-6 md:px-0" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const alle = netzwerkZiel('freitagspredigt', sprache);
  const alleHinweis = sprachHinweis({ aufDeutsch: t('aufDeutsch'), aufTuerkisch: t('aufTuerkisch') }, alle.zielSprache, sprache);
  const alleText = t('abschnitt.alleHutbas');

  if (props.variante === 'nachrichten') {
    const liste = sichtbareEintraege(eintraege, heute.datum).slice(0, EINTRAEGE_NACHRICHTEN);
    if (!liste.length) return null;
    return (
      <section
        aria-labelledby="dachverband-titel"
        className="haus-wisch-rahmen mb-10 grid gap-x-16 gap-y-5 md:mb-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
      >
        <div className="flex flex-col gap-2 lg:sticky lg:top-8 lg:self-start">
          <h2 id="dachverband-titel" className="text-display-2 font-bold text-balance">
            {t('abschnitt.kennung')}
          </h2>
          <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{t('abschnitt.nachrichtenText')}</p>
        </div>
        {/* Telefon: Blätter zum Wischen */}
        <ul className="haus-wisch flex min-w-0 flex-col border-b-2 border-tinte md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-10">
          {liste.map((e) => (
            <li key={e.schluessel} className="border-tinte max-md:bg-weiss md:border-t-2">
              <DachverbandKarte
                eintrag={e}
                sprache={sprache}
                rahmen={false}
                vorn
                blatt
                className="px-5 pt-6 pb-4 md:px-0 md:py-6 lg:pl-40 max-md:[&>a]:mt-auto"
              />
            </li>
          ))}
        </ul>
        <span aria-hidden className="wisch-schnur -mt-2" />
        <div className="flex flex-wrap gap-x-6 gap-y-1 lg:col-start-2">
          <a
            href={alle.href}
            hrefLang={alle.zielSprache}
            rel="noopener noreferrer"
            aria-label={`${alleHinweis ? `${alleText} ${alleHinweis}` : alleText}: ${t('externeSeite')}`}
            className={EXTERN_LINK}
          >
            <span>{alleText}</span>
            {alleHinweis ? <span className="font-normal text-tinte-2">{alleHinweis}</span> : null}
            <ExternalLink aria-hidden className="size-4 shrink-0" />
          </a>
          <Link href="/igmg" className={TEXTLINK}>
            <span>{t('abschnitt.mehrIgmg')}</span>
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </section>
    );
  }

  const hutba = neuesteHutba(eintraege, heute.datum);
  const themen = gemeinschaftsthemen(eintraege, heute.datum, THEMEN_START);
  if (!hutba && !themen.length) return null;
  return (
    <section
      aria-labelledby="dachverband-titel"
      data-vor-fuss="tiefgruen"
      className="relative isolate overflow-clip bg-gruen-950 text-weiss"
    >
      <Gitter
        art="acht"
        groesse={180}
        winkel={67.5}
        strich={1.5}
        className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-25"
      />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
        <Abschnittskopf
          id="dachverband-titel"
          titel={t('abschnitt.titel')}
          text={t('abschnitt.text')}
          ziel="/igmg"
          zielText={t('abschnitt.mehrIgmg')}
          ton="dunkel"
        />
        <div
          className={cn('grid items-start gap-x-16 gap-y-10', hutba && themen.length ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]' : '')}
        >
          {hutba ? <HutbaKarte eintrag={hutba} sprache={sprache} ton="gold" className="lg:sticky lg:top-8" /> : null}
          {themen.length ? (
            <div className="haus-wisch-rahmen flex min-w-0 flex-col [--perle:var(--color-gold)] [--schnur:var(--color-weiss)]">
              <h3 className="pb-4 text-24 font-semibold md:border-b md:border-weiss/25">{t('abschnitt.themenTitel')}</h3>
              {/* Telefon: helle Blätter nebeneinander zum Wischen statt drei langer Texte untereinander */}
              <ul className="haus-wisch md:grid md:grid-cols-2 md:gap-x-10 lg:flex lg:flex-col">
                {themen.map((e) => (
                  <li key={e.schluessel} className="border-weiss/25 max-md:bg-papier max-md:text-tinte md:border-b">
                    <DachverbandKarte
                      eintrag={e}
                      sprache={sprache}
                      stufe="h4"
                      rahmen={false}
                      ton="dunkel"
                      className="px-5 pt-6 pb-4 md:px-0 md:py-7 lg:pl-40"
                    />
                  </li>
                ))}
              </ul>
              <span aria-hidden className="wisch-schnur" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
