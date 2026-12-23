import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HadithLeseband } from '@/components/website/hadith/Leseband';
import { Regalreihe } from '@/components/website/hadith/Buecherregal';
import { Doubluere } from '@/components/website/hadith/Doubluere';
import { HadithTafel } from '@/components/website/hadith/HadithTafel';
import { QuellenZeile } from '@/components/website/hadith/QuellenZeile';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Link } from '@/i18n/link';
import type { Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { hadithSicht } from '@/lib/hadith/anzeige';
import { text } from '@/lib/i18n/inhalt';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { ladeHadithAuswahl, ladeHadithBuch, ladeHadithUebersicht } from '@/server/queries/hadith';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('hadith');
  return metadatenFuer({ pfad: '/hadith', titel: t('titel'), beschreibung: t('untertitel') });
}

const SPRACHEN = ['de', 'tr', 'en'] as const;

/**
 * Hadith-Einstieg (AUFTRAG 3.3, Gestaltung ADR 0055): Unter dem Kopf hängt eine Schrifttafel mit einem Hadith im
 * arabischen Wortlaut – der erste der Auswahl, ohne Auswahl der erste der Sammlung, an dem der Abschnitt darunter den
 * Bezug erklärt; ohne freigeschaltete Sammlung bleibt sie weg. Danach sachliche Angaben zur Sammlung aus dem Import (Bücher, Anzahl, Zählung der Quelle), die
 * Wege zur Auswahl und – nur mit Schalter `hadith_gesamt` – zu allen Büchern, der Stand der geprüften Übersetzungen und
 * die Quellenzeile. Eine Einführung zur Sammlung schreibt der Imam; bis dahin steht hier keine (keine religiösen Aussagen
 * von der Website, kein Platzhalter).
 * Statisch; der Schalter wird beim Rendern gelesen (Umgebung, sonst Einstellung).
 */
export default async function HadithSeite() {
  const sprache = (await getLocale()) as Locale;
  const [t, u, schalter] = await Promise.all([getTranslations('hadith'), ladeHadithUebersicht(), funktionAn('hadith_gesamt')]);
  const sicht = hadithSicht(schalter, u.buecher.length);
  const zahl = (n: number) => new Intl.NumberFormat(sprache).format(n);
  const name = text(u.sammlung?.name, sprache) || t('bukhari.titel');
  const sammlungText = !u.sammlung
    ? t('sammlung.textLeer')
    : t(sicht.gesamt ? 'sammlung.textAn' : 'sammlung.textAus', { buecher: zahl(u.buecher.length), hadithe: zahl(u.gesamt) });

  const auswahl = u.auswahlAnzahl > 0 ? (await ladeHadithAuswahl()).hadithe[0] : undefined;
  const tafel = auswahl ?? (sicht.buecherVerlinken ? (await ladeHadithBuch(u.buecher[0]?.nr ?? 1))?.hadithe[0] : undefined);
  const zahlen = [
    { name: t('sammlung.buecher'), wert: zahl(u.buecher.length) },
    { name: t('sammlung.hadithe'), wert: zahl(u.gesamt) },
  ];

  // Zuerst der Weg, auf dem es schon etwas zu lesen gibt
  const wegAuswahl = (
    <Weg
      ziel="/hadith/auswahl"
      titel={t('wege.auswahlTitel')}
      text={t('wege.auswahlText')}
      stand={t('wege.auswahlAnzahl', { anzahl: u.auswahlAnzahl })}
    />
  );
  const wegAlle = u.sammlung ? (
    <Weg
      ziel={sicht.buecherVerlinken ? '/hadith/bukhari' : null}
      titel={`${t('wege.alleTitel')}: ${name}`}
      text={t('wege.alleText')}
      stand={sicht.buecherVerlinken ? t('wege.alleAnzahl', { anzahl: zahl(u.buecher.length) }) : t('wege.alleAus')}
    />
  ) : null;

  return (
    <Seitenrahmen bereich="islam" seite="hadith" sprachZiel="/hadith" pfad={[{ label: t('breadcrumb') }]}>
      <PageHeader
        seite="hadith"
        wand="islam"
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        titelZeichen={
          <span
            aria-hidden
            lang="ar"
            dir="rtl"
            className="order-last font-kufi text-display-1 leading-tight font-semibold text-licht-linie"
          >
            الحديث
          </span>
        }
        kinder={tafel ? <span aria-hidden className="block h-5 md:h-20" /> : undefined}
      />
      {tafel ? (
        <div className="relative mx-auto -mt-14 max-w-(--container-inhalt) px-4 md:-mt-36 md:px-8">
          <HadithTafel hadith={tafel} sammlungName={name} />
        </div>
      ) : null}

      {/* Durch den Buchdeckel: Die Lagen öffnen sich auf die beiden Zahlen der Sammlung */}
      {u.sammlung ? (
        <aside aria-labelledby="hadith-fakten" className={tafel ? 'pt-abschnitt' : undefined}>
          <h2 id="hadith-fakten" className="sr-only">
            {t('sammlung.fakten')}
          </h2>
          <Doubluere>
            <dl className="mx-auto flex max-w-(--container-inhalt) flex-col items-center gap-6 px-4 text-center md:gap-8 md:px-8">
              {zahlen.map((z) => (
                <div key={z.name} className="flex flex-col-reverse items-center">
                  <dt className="text-24 font-bold md:text-30">{z.name}</dt>
                  <dd className="zeit text-[length:min(17svh,23vw,11rem)] leading-none text-gruen-700">{z.wert}</dd>
                </div>
              ))}
              <div className="flex flex-wrap items-baseline justify-center gap-x-3 text-18 md:text-20">
                <dt className="text-tinte-2">{t('sammlung.text')}</dt>
                <dd className="font-bold">{t('sammlung.textWert')}</dd>
              </div>
            </dl>
          </Doubluere>
        </aside>
      ) : null}

      <section
        aria-labelledby="hadith-sammlung"
        className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-16 md:px-8"
      >
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="flex min-w-0 flex-col gap-4 md:gap-6">
            <h2 id="hadith-sammlung" className="text-display-2 font-bold">
              {t('sammlung.titel')}
            </h2>
            <p className="max-w-text text-18 leading-normal text-pretty md:text-24 md:leading-snug">{sammlungText}</p>
          </div>
          {u.sammlung ? (
            <div className="flex max-w-text flex-col gap-2 self-end border-t-2 border-tinte pt-5">
              <h3 className="text-24 font-bold">{t('sammlung.bezugTitel')}</h3>
              <p className="text-18 leading-normal text-pretty text-tinte-2 md:text-20 md:leading-einleitung">
                {t('sammlung.bezugText', { beispiel: `${name} 1 · ${t('buch.stelle', { buch: 1, hadith: 1 })}` })}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="hadith-wege" data-regal className="bg-gruen-950 text-weiss">
        {/* Alle Bücher der Sammlung auf einem Brett; das Buch der Tafel oben ist herausgezogen */}
        {u.buecher.length ? <Regalreihe buecher={u.buecher} nr={tafel?.buchNr} /> : null}
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-5 px-4 py-abschnitt-klein md:gap-8 md:px-8 md:py-abschnitt">
          <h2 id="hadith-wege" className="text-display-2 font-bold">
            {t('wege.titel')}
          </h2>
          {sicht.buecherVerlinken ? <HadithLeseband /> : null}
          <ul className="flex flex-col border-t-2 border-weiss">
            {u.auswahlAnzahl > 0 ? (
              <>
                {wegAuswahl}
                {wegAlle}
              </>
            ) : (
              <>
                {wegAlle}
                {wegAuswahl}
              </>
            )}
          </ul>
        </div>
      </section>

      {u.sammlung ? (
        <section
          aria-labelledby="hadith-stand"
          className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:px-8"
        >
          <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="flex flex-col gap-4">
              <h2 id="hadith-stand" className="text-30 leading-tight font-bold text-balance md:text-36">
                {t('stand.titel')}
              </h2>
              <p className="max-w-text text-18 text-pretty text-tinte-2 md:text-20">{t('stand.text')}</p>
            </div>
            <ul className="flex flex-col border-b-2 border-tinte">
              {SPRACHEN.map((s) => (
                <li key={s} className="flex flex-col gap-3 border-t-2 border-tinte py-4 md:py-5">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <span className="font-display text-24 leading-tight font-bold tracking-titel">{t(`stand.sprache.${s}`)}</span>
                    <span className="text-18 text-tinte-2 tabular-nums">
                      {t('stand.zeile', { geprueft: zahl(u.geprueft[s]), gesamt: zahl(u.gesamt) })}
                    </span>
                  </span>
                  {/* Balken aus den echten Zahlen, erst mit der ersten geprüften Übersetzung */}
                  {u.geprueft[s] > 0 ? (
                    <span aria-hidden className="block h-2 overflow-hidden rounded-pill bg-linie">
                      <span
                        className="block h-full min-w-2 rounded-pill bg-zypresse"
                        style={{ width: `${(u.geprueft[s] / u.gesamt) * 100}%` }}
                      />
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <QuellenZeile />
        </section>
      ) : null}
    </Seitenrahmen>
  );
}

/** Ein Weg als große Zeile auf Tiefgrün; ohne Ziel (noch nicht freigeschaltet) steht sie ohne Pfeil und ohne Link. */
function Weg({ ziel, titel, text: inhalt, stand }: { ziel: Ziel | null; titel: string; text: string; stand: string }) {
  const kern = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="font-display text-30 leading-tight font-bold tracking-titel text-balance md:text-48">{titel}</span>
        <span className="max-w-text text-18 md:text-20">{inhalt}</span>
        <span className="text-18 font-bold text-gold md:text-20">{stand}</span>
      </span>
      {ziel ? (
        <ArrowRight
          aria-hidden
          className="size-8 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-rueckmeldung) motion-safe:group-hover:translate-x-2 md:size-12"
        />
      ) : null}
    </>
  );
  const zeile = 'flex min-h-28 items-center gap-6 py-5 md:min-h-32 md:py-9';
  return (
    <li className="border-b border-weiss/40">
      {ziel ? (
        <Link href={ziel} className={`group ${zeile} text-weiss no-underline outline-weiss hover:text-weiss hover:underline`}>
          {kern}
        </Link>
      ) : (
        <div className={zeile}>{kern}</div>
      )}
    </li>
  );
}
