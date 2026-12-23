import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/website/PageHeader';
import { RichText } from '@/components/website/RichText';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { FLAECHE, TajwidBaender, TajwidLinie } from '@/components/website/quran/TajwidBaender';
import { schriftQuran } from '@/app/schriften-quran';
import { Link } from '@/i18n/link';
import type { Sprache } from '@/lib/i18n/inhalt';
import { versEndeHtml, versHtml } from '@/lib/quran/satz';
import { TAJWID_FAMILIEN } from '@/lib/quran/tajwid';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeTajwidBeispiele, ladeTajwidRegeln } from '@/server/queries/quran';
import '@/components/website/quran/quran.css';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quranSeite');
  return metadatenFuer({ pfad: '/quran/tajwid', titel: t('titelTajwid'), beschreibung: t('tajwidSeite.untertitel') });
}

/**
 * Tajwid-Regeln /quran/tajwid (H-Q02): alle Regeln nach den sechs Familien, Legende als sechs farbige Bänder mit der Linie
 * der Familie (`TajwidBaender`), Erklärung nur
 * mit Freigabe, je Regel das erste Vorkommen im Quran als Beispielvers – nur diese Regel markiert. Ohne freigegebene
 * Erklärung steht die Karte mit Name und Beispiel; dass die Erklärungen folgen, sagt der Hinweis unter der Legende
 * einmal (`tajwidSeite.hinweis`) – kein Platzhalter je Karte.
 * Namen und Erklärungen aus der Datenbank (Lehrkraft, ADR 0030), arabischer Text aus der Quelle.
 */
export default async function TajwidSeite() {
  const sprache = (await getLocale()) as Sprache;
  const t = await getTranslations('quranSeite');
  const ts = await getTranslations('quranSeite.tajwidSeite');
  const [regeln, beispiele] = await Promise.all([ladeTajwidRegeln(), ladeTajwidBeispiele()]);
  const beispielJe = new Map(beispiele.map((b) => [b.regel, b]));

  return (
    <Seitenrahmen
      bereich="islam"
      seite="quran"
      sprachZiel="/quran/tajwid"
      pfad={[{ label: t('breadcrumb'), ziel: '/quran' }, { label: ts('titel') }]}
    >
      <PageHeader seite="quran" wand="islam" kennung={ts('kennung')} titel={ts('titel')} untertitel={ts('untertitel')} />
      <div className={`leser ${schriftQuran.variable}`}>
        <section aria-labelledby="legende-titel">
          <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-3 px-4 pt-1 pb-8 md:gap-y-5 md:px-8 md:pt-12 md:pb-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <h2 id="legende-titel" className="text-display-2 font-bold text-balance">
              {ts('legendeTitel')}
            </h2>
            <div className="flex flex-col gap-4">
              <p className="max-w-lesen text-18 leading-normal text-pretty md:text-20 md:leading-einleitung">{ts('legendeText')}</p>
              <p className="max-w-lesen text-18 text-tinte-2">{ts('hinweis')}</p>
            </div>
          </div>
          <TajwidBaender anzahl={Object.fromEntries(TAJWID_FAMILIEN.map((f) => [f, regeln.filter((r) => r.familie === f).length]))} />
        </section>

        {TAJWID_FAMILIEN.map((f, i) => {
          const inFamilie = regeln.filter((r) => r.familie === f);
          if (!inFamilie.length) return null;
          return (
            <section
              key={f}
              id={`familie-${f}`}
              aria-labelledby={`familie-${f}-titel`}
              className={`overflow-clip ${i % 2 === 0 ? 'bg-weiss' : ''}`}
            >
              <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:px-8">
                {/* Das Band der Familie knickt nach unten ab: Farbe und Linie laufen neben ihren Regeln mit, der Name bleibt stehen.
                    Am Telefon haftet es als Zeile über den Regeln */}
                <div
                  className={`relative text-weiss max-lg:sticky max-lg:top-0 max-lg:z-1 lg:before:absolute lg:before:inset-y-0 lg:before:right-full lg:before:w-screen lg:before:bg-inherit ${FLAECHE[f]}`}
                >
                  <div className="flex items-center gap-x-6 px-4 py-3 md:px-8 lg:sticky lg:top-0 lg:flex-col lg:items-start lg:gap-3 lg:px-0 lg:py-10 lg:pe-20">
                    <h2 id={`familie-${f}-titel`} className="text-30 leading-none font-bold md:text-display-2 lg:leading-ueberschrift">
                      {t(`familien.${f}`)}
                    </h2>
                    <p className="text-18 max-lg:order-last max-lg:whitespace-nowrap max-sm:hidden">
                      {t(`muster.${f}`)} · {ts('regeln', { anzahl: inFamilie.length })}
                    </p>
                    <TajwidLinie familie={f} className="h-8 w-0 flex-1 lg:hidden" />
                  </div>
                  <TajwidLinie familie={f} senkrecht className="absolute inset-y-0 end-4 h-full w-8 max-lg:hidden" />
                </div>
                <ul className="flex flex-col px-4 md:px-8 lg:ps-14 lg:pe-0">
                  {inFamilie.map((r) => {
                    const begriff = r.name[sprache] || (t.has(`regelnamen.${r.schluessel}`) ? t(`regelnamen.${r.schluessel}`) : null);
                    const name = begriff ?? r.name.de;
                    const kurz = r.kurz ? (r.kurz[sprache] ?? r.kurz.de) : null;
                    const erklaerung = r.erklaerung ? (r.erklaerung[sprache] ?? r.erklaerung.de) : null;
                    const b = beispielJe.get(r.schluessel);
                    return (
                      <li
                        key={r.schluessel}
                        id={`regel-${r.schluessel}`}
                        className="flex scroll-mt-24 flex-col gap-4 border-t border-linie py-8 first:border-t-0 md:py-10 lg:scroll-mt-0"
                      >
                        <h3 lang={begriff ? undefined : 'de'} className="text-24 font-bold md:text-30">
                          {name}
                        </h3>
                        {kurz || erklaerung ? (
                          <div className="flex flex-col gap-2">
                            {kurz ? <p className="text-20 font-bold">{kurz}</p> : null}
                            <RichText doc={erklaerung} />
                          </div>
                        ) : null}
                        {r.hoerbeispiel ? (
                          <figure className="flex flex-col gap-1">
                            <figcaption className="text-16 font-bold">{t('tajwidLeiste.hoerbeispiel')}</figcaption>
                            <audio controls preload="none" src={r.hoerbeispiel} className="w-full" />
                          </figure>
                        ) : null}
                        <figure className="flex flex-col gap-2">
                          {b ? (
                            <p
                              lang="ar"
                              dir="rtl"
                              className="vers-ar beispiel-vers"
                              dangerouslySetInnerHTML={{ __html: `${versHtml(b.teile, b.tajwid)} ${versEndeHtml(b.vers)}` }}
                            />
                          ) : null}
                          <figcaption className="flex flex-wrap items-center gap-x-4 text-18 text-tinte-2">
                            <span>{ts('beispiel')}</span>
                            {b ? (
                              <Link
                                href={{ pathname: '/quran/[sure]', params: { sure: String(b.sure) }, hash: `v${b.vers}` }}
                                prefetch={false}
                                className="inline-flex min-h-12 items-center font-bold text-gruen-700 underline decoration-minze decoration-2 underline-offset-6 hover:text-gruen-700"
                              >
                                {ts('zumVers', { sure: b.sure, vers: b.vers })}
                              </Link>
                            ) : (
                              <span>{ts('keinBeispiel')}</span>
                            )}
                          </figcaption>
                        </figure>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          );
        })}
      </div>
    </Seitenrahmen>
  );
}
