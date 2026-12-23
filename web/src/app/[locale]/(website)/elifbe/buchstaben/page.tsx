import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Buchstabenwand } from '@/components/website/elifbe/Buchstabenraster';
import { Buehne, Sternkante } from '@/components/website/elifbe/Buehne';
import { Verbinden } from '@/components/website/elifbe/Verbinden';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { BUCHSTABEN, FORM_ARTEN, formen } from '@/lib/elifbe/alphabet';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { cn } from '@/lib/utils';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('elifbe.liste');
  return metadatenFuer({ pfad: '/elifbe/buchstaben', titel: t('titel'), beschreibung: t('untertitel') });
}

/** Spaltenkopf: bleibt beim Blättern durch 29 Zeilen stehen; die Linie gehört zur Zelle, weil Tabellenlinien nicht mitwandern. */
const KOPFZELLE =
  'sticky top-0 z-10 bg-papier py-3 align-bottom font-bold md:text-18 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-tinte';

/**
 * Alle 29 Buchstaben als Sternwand auf einer Fläche in Türkis (Bühne und Wand sind eins), darunter die vier Formen jedes
 * Buchstabens als Tabelle (Ziel der Station „Formen“).
 */
export default async function BuchstabenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('elifbe');
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="elifbe"
      sprachZiel="/elifbe/buchstaben"
      pfad={[{ label: t('pfadLernen'), ziel: '/lernen' }, { label: t('titel'), ziel: '/elifbe' }, { label: t('pfadBuchstaben') }]}
    >
      <Buehne kennung={t('kennung')} titel={t('liste.titel')} text={t('liste.untertitel')} anschluss />
      <section aria-labelledby="alle-buchstaben" className="bg-salbei">
        <h2 id="alle-buchstaben" className="sr-only">
          {t('raster.titel')}
        </h2>
        <div className="mx-auto max-w-(--container-inhalt) px-1 pt-6 pb-8 sm:px-4 md:px-8 md:pt-8 md:pb-14">
          <Buchstabenwand
            sprache={sprache}
            label={(b) => t('raster.karte', { name: b.elifbe, nr: b.nr })}
            formen={{ ziel: '#formen', text: t('liste.formenTitel') }}
          />
        </div>
      </section>
      <Sternkante className="text-salbei" />

      <section
        aria-labelledby="formen-titel"
        id="formen"
        className="mx-auto flex max-w-(--container-inhalt) scroll-mt-8 flex-col gap-8 px-4 pt-abschnitt-klein pb-abschnitt md:px-8"
      >
        <div className="flex max-w-einleitung flex-col gap-3">
          <h2 id="formen-titel" className="text-display-2">
            {t('liste.formenTitel')}
          </h2>
          <p className="text-20 leading-einleitung text-pretty text-tinte-2">{t('liste.formenEinleitung')}</p>
        </div>
        <Verbinden
          buchstabe={BUCHSTABEN.find((b) => b.slug === 'be')!}
          titel={t('liste.verbinden.titel')}
          satz={t('liste.verbinden.satz')}
          hinweis={t('liste.verbinden.hinweis')}
          namen={{ anfang: t('formen.anfang'), mitte: t('formen.mitte'), ende: t('formen.ende') }}
        />
        <table className="w-full table-fixed border-collapse border-b-2 border-tinte text-left">
          <caption className="sr-only">{t('liste.tabelle')}</caption>
          <colgroup>
            <col className="w-[31%] md:w-[28%]" />
          </colgroup>
          <thead className="text-16 leading-tight">
            <tr>
              <th scope="col" className={`${KOPFZELLE} pr-2`}>
                {t('liste.spalteName')}
              </th>
              {FORM_ARTEN.map((f) => (
                <th key={f} scope="col" className={`${KOPFZELLE} px-0.5 text-center hyphens-auto`}>
                  {t(`formen.${f}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BUCHSTABEN.map((b, i) => {
              const form = formen(b);
              return (
                <tr
                  key={b.slug}
                  className={cn(
                    'transition-colors duration-(--dauer-rueckmeldung) first:border-t-0 hover:bg-gruen-50',
                    // Kräftige Linie, wo eine neue Buchstabenfamilie (dieselbe Grundform) beginnt
                    b.familie === BUCHSTABEN[i - 1]?.familie ? 'border-t border-linie' : 'border-t-2 border-tinte',
                  )}
                >
                  <th scope="row" className="py-2 pr-2 align-middle">
                    {/* `print:flex!`: Auf Papier gehört der Name in die Tabelle, sonst fallen Links mit 48-px-Ziel im Druck weg */}
                    <Link
                      href={{ pathname: '/elifbe/buchstaben/[buchstabe]', params: { buchstabe: b.slug } }}
                      className="flex min-h-12 scroll-mt-20 flex-col justify-center gap-1 no-underline hover:underline md:flex-row md:items-baseline md:justify-start md:gap-4 print:flex!"
                    >
                      <span className="hidden w-7 shrink-0 text-18 font-normal text-tinte-3 tabular-nums md:inline" aria-hidden>
                        {b.nr}
                      </span>
                      <span className="flex flex-col gap-1">
                        <span
                          lang={sprache === 'tr' ? undefined : 'tr'}
                          className="font-display text-24 leading-tight font-bold md:text-30"
                        >
                          {b.elifbe}
                        </span>
                        {!b.verbindetRechts ? (
                          <span className="text-16 leading-tight font-normal text-tinte-2">{t('liste.verbindetGar')}</span>
                        ) : !b.verbindetLinks ? (
                          <span className="text-16 leading-tight font-normal text-tinte-2">{t('liste.verbindetNicht')}</span>
                        ) : null}
                      </span>
                    </Link>
                  </th>
                  {FORM_ARTEN.map((f) => (
                    <td
                      key={f}
                      lang="ar"
                      dir="rtl"
                      className="p-0 text-center text-48 leading-loose text-gruen-950 md:pb-4 md:buchstabe-gross md:leading-[1.5]"
                    >
                      {form[f]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </Seitenrahmen>
  );
}
