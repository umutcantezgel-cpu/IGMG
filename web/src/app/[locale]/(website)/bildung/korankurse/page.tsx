import '@/app/gestaltung/kursraum.css';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { CourseCard } from '@/components/website/CourseCard';
import { Gitter } from '@/components/website/ornament/Gitter';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { LeereWand } from '@/components/website/LeereWand';
import { AllgemeineInformationen } from '@/components/website/korankurse/AllgemeineInformationen';
import { Klassentueren } from '@/components/website/korankurse/Klassentueren';
import { Kurskontakt } from '@/components/website/korankurse/Kurskontakt';
import { KursWeg } from '@/components/website/korankurse/KursWeg';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeKurse } from '@/server/queries/kurse';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.korankurse');
  return metadatenFuer({ pfad: '/bildung/korankurse', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Korankurse (design/QuranCourses.dc.html, Blatt S19): zuerst die Frage der Eltern „Wie alt ist Ihr Kind?“ mit den drei
 * Klassentüren (Welle 20, die eine große Geste der Seite), dann die Kursangebote aus der Tabelle kurs als Register mit großen
 * Uhrzeiten, jeder Kurs ein aufgeschlagenes Buch mit seinem Weg zur Anmeldung – darüber der Kurs-Lernweg (AUFTRAG 4, B-24) als
 * Klassenzimmer mit Rahlen, die zu ihrem Buch springen, danach der Kontakt als Zeile und zum Schluss, was man mitbringt.
 * Vollständig statisch (K-01): keine Cookies, keine Header, kein Datum im Render.
 */
export default async function KorankurseSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('korankurse');
  const tp = await getTranslations('kopf');
  const [kurse, kontakt] = await Promise.all([ladeKurse(), ladeSeiteninhalt('kontakt')]);
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="korankurse"
      sprachZiel="/bildung/korankurse"
      pfad={[{ label: tp('bildung') }, { label: tp('korankurse') }]}
    >
      <PageHeader
        seite="korankurse"
        wand="bildung"
        kennung={tp('bildung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        kante="var(--minzgrund)"
      />
      <Klassentueren />
      <section aria-labelledby="kurse">
        {/* Klassenzimmer: Das Fensterlicht wandert mit der Sonne über die Wand, auf dem Teppich stehen die Rahlen */}
        <div className="mektep relative isolate overflow-clip bg-salbei text-weiss">
          <div aria-hidden className="mektep-licht max-md:left-[76%]!">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i === 2 ? 'max-2xl:hidden' : undefined}>
                <Gitter art="acht" groesse={110} strich={7} className="size-full text-zypresse" />
              </span>
            ))}
          </div>
          <h2
            id="kurse"
            className="mx-auto max-w-(--container-inhalt) px-4 pt-4 pb-4 text-display-1 font-bold max-md:text-24 md:px-8 md:pt-abschnitt-klein md:pb-8"
          >
            {t('kursangebote')}
          </h2>
          <KursWeg kurse={kurse} sprache={sprache} />
        </div>
        <div className="bg-sand">
          <div className="mx-auto max-w-(--container-inhalt) px-4 py-abschnitt-klein max-md:pt-4 max-md:pb-4 md:px-8 md:py-abschnitt">
            {kurse.length ? (
              <ul className="wischreihe items-start gap-4 py-2 pb-8 md:flex md:flex-col md:items-stretch md:gap-24 md:p-0">
                {kurse.map((kurs, i) => (
                  <li key={kurs.id} id={`kurs-${kurs.slug}`} className="scroll-mt-10">
                    <CourseCard kurs={kurs} sprache={sprache} bild={kurs.bild} nr={i + 1} />
                  </li>
                ))}
              </ul>
            ) : (
              <LeereWand>
                <p className="max-w-text font-display text-30 leading-tight font-bold text-balance">{t('keineKurse')}</p>
                <Link
                  href="/kontakt"
                  className="inline-flex min-h-14 druck items-center rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
                >
                  {t('kontaktKnopf')}
                </Link>
              </LeereWand>
            )}
          </div>
        </div>
      </section>
      <div className="bg-sand">
        <div className="mx-auto max-w-(--container-inhalt) px-4 pb-abschnitt-klein md:px-8 md:pb-abschnitt">
          <Kurskontakt kontakt={kontakt} />
        </div>
      </div>
      <AllgemeineInformationen />
    </Seitenrahmen>
  );
}
