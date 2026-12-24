import { Check, Printer } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { RollenAntraege } from '@/components/verwaltung/benutzer/RollenAntraege';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { ART_FARBE } from '@/components/verwaltung/brief/Umschlag';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Sternfeld, sternWert, Strahlenkranz } from '@/components/verwaltung/zahlen/Sternfeld';
import { type Kennzahl, ladeKennzahlen } from '@/lib/leitung/kennzahlen';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';

const ZEITRAEUME = [30, 90, 365] as const;
const ARTEN = ['kontakt', 'veranstaltungsanmeldung', 'voranmeldung', 'mitgliedsantrag', 'moschee_anfrage'] as const;
const UNTERRICHT = [
  { schluessel: 'lernende', farbe: 'fill-gruen-700' },
  { schluessel: 'gruppen', farbe: 'fill-minze stroke-gruen-700' },
  { schluessel: 'unterrichtstermine', farbe: 'fill-koralle' },
] as const;
const GEMEINSCHAFT = ['konten', 'pushAbos', 'newsletter', 'hatimGelesen'] as const;

/**
 * Verwaltung › Gemeinde im Blick (AUFTRAG 3.10, H-K06): Kennzahlen ohne Personendaten für die Leitung, Werte 1–4 als
 * „< 5“, Anwesenheitsquote erst ab 20 Einträgen. Jede Zahl liegt als Feld aus Sternen da (ADR 0055), Anfragen als Umschläge;
 * druckbar als Monatsbericht. Recht `leitung.lesen`. Darüber: offene Anträge auf Schutzrollen zur Bestätigung (S2/S3).
 */
export default async function GemeindeImBlick({ searchParams }: PageProps<'/[locale]/verwaltung/gemeinde-im-blick'>) {
  const a = await verlangeSeitenRecht('leitung.lesen');
  const sp = await searchParams;
  const roh = Number(sp.tage);
  const tage = ZEITRAEUME.find((z) => z === roh) ?? 30;
  const [t, k] = await Promise.all([getTranslations('verwaltung.gemeindeImBlick'), ladeKennzahlen(tage)]);
  const wert = (z: Kennzahl | undefined) => (z === undefined ? 0 : z === '< 5' ? t('kleinerFuenf') : z.toLocaleString('de-DE'));
  const anfragen = ARTEN.map((art) => ({ art, wert: k.eingaenge[art] ?? 0 })).filter((a) => a.wert !== 0);
  const einheit = {
    lernen: sternWert(UNTERRICHT.map((x) => k[x.schluessel])),
    anfragen: sternWert(
      anfragen.map((x) => x.wert),
      48,
    ),
    gemeinschaft: sternWert(GEMEINSCHAFT.map((z) => k[z])),
  };
  const stand = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(new Date());

  return (
    <div className="flex flex-col gap-10">
      <VerwaltungsKopf
        kennung={t('kennung')}
        titel={t('titel')}
        einleitung={t('einleitung')}
        aktion={
          <DruckKnopf>
            <Printer aria-hidden className="size-5" />
            {t('drucken')}
          </DruckKnopf>
        }
      />
      {/* Vier-Augen-Prinzip für Schutzrollen (S2/S3): nur für Leitung bzw. Kinderschutz ohne Administration */}
      <RollenAntraege angemeldet={a} zurueck="/verwaltung/gemeinde-im-blick" meldung={sp.rollenantrag} />
      <div className="flex flex-col gap-3">
        <div className="print:hidden">
          <StandReiter
            titel={t('zeitraum')}
            reiter={ZEITRAEUME.map((z) => ({
              schluessel: String(z),
              label: t('zeitraumTage', { tage: z }),
              href: `/verwaltung/gemeinde-im-blick?tage=${z}`,
              aktiv: z === tage,
            }))}
          />
        </div>
        <p className="flex flex-wrap justify-between gap-x-8 text-16 text-tinte-2">
          <span>{t('stern')}</span>
          <span>
            <span className="hidden print:inline">{t('zeitraumTage', { tage })} · </span>
            {t('stand', { datum: stand })}
          </span>
        </p>
      </div>

      <section aria-labelledby="gib-lernen" className="flex flex-col gap-5">
        <Bereich id="gib-lernen" titel={t('bereiche.lernen')} einheit={einheit.lernen} text={t('sternGross', { anzahl: einheit.lernen })} />
        {/* Am Telefon steht neben jeder Zahl ihr Sternfeld, sonst (auch im Druck) darüber */}
        <dl className="grid sm:grid-cols-3 sm:gap-x-6 md:gap-x-10">
          {UNTERRICHT.map(({ schluessel, farbe }) => (
            <div
              key={schluessel}
              className="grid min-w-0 gap-y-0 max-sm:grid-cols-2 max-sm:items-center max-sm:gap-x-5 max-sm:border-t-2 max-sm:border-tinte max-sm:py-4 sm:row-span-3 sm:grid-rows-subgrid"
            >
              <dt className="mt-2 text-18 leading-tight font-bold text-pretty max-sm:row-start-2 max-sm:self-start sm:order-3 md:text-20">
                {t(`kachel.${schluessel}`)}
              </dt>
              <dd aria-hidden className="max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 sm:order-1 sm:self-end sm:pb-3">
                <Sternfeld wert={k[schluessel]} einheit={einheit.lernen} farbe={farbe} />
              </dd>
              <dd className="zeit text-anzeige-64 leading-none max-sm:row-start-1 sm:order-2 sm:border-t-2 sm:border-tinte sm:pt-3 md:text-ziffer">
                {wert(k[schluessel])}
              </dd>
            </div>
          ))}
        </dl>
        {/* Anwesenheit als ruhige Zeile darunter; ohne genug Einträge nur der Satz, kein leerer Kranz */}
        <dl className="border-y-2 border-tinte py-4">
          {k.anwesenheitsquote === null ? (
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
              <dt className="text-18 font-bold md:text-20">{t('kachel.anwesenheit')}</dt>
              <dd className="text-18">
                <span className="font-bold">{t('kachel.anwesenheitWenig')}</span>{' '}
                <span className="text-tinte-2">({t('kachel.anwesenheitHinweis')})</span>
              </dd>
            </div>
          ) : (
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-1.5 md:gap-x-8">
              <dt className="col-start-2 row-start-2 self-start text-18 leading-tight font-bold md:text-20">{t('kachel.anwesenheit')}</dt>
              <dd className="col-start-2 row-start-1 self-end zeit text-anzeige-64 leading-none md:text-ziffer">
                {t('kachel.anwesenheitWert', { prozent: k.anwesenheitsquote })}
              </dd>
              <dd aria-hidden className="col-start-1 row-span-2 row-start-1 w-28 md:w-36">
                <Strahlenkranz prozent={k.anwesenheitsquote}>
                  <span className="relative grid size-9 place-items-center bg-salbei text-weiss sternform md:size-12">
                    <Check className="size-5 md:size-6" strokeWidth={3} />
                  </span>
                </Strahlenkranz>
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section aria-labelledby="gib-anfragen" className="flex break-inside-avoid flex-col gap-4">
        <Bereich
          id="gib-anfragen"
          titel={t('bereiche.anfragen')}
          einheit={einheit.anfragen}
          text={t('briefGross', { anzahl: einheit.anfragen })}
        />
        {anfragen.length ? (
          <dl className="border-t-2 border-tinte">
            {anfragen.map((x) => (
              <div
                key={x.art}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-b-2 border-tinte py-4 md:grid-cols-[14rem_minmax(0,1fr)_6rem]"
              >
                <dt className="text-20 font-bold">{t(`art.${x.art}`)}</dt>
                <dd className="zeit text-48 leading-none md:order-3 md:text-right">{wert(x.wert)}</dd>
                <dd aria-hidden className="max-md:col-span-2 md:order-2">
                  <Sternfeld wert={x.wert} einheit={einheit.anfragen} form="umschlag" spalten={16} farbe={ART_FARBE[x.art].fuellung} />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="border-y-2 border-tinte py-6 text-20 text-tinte-2">{t('keineAnfragen')}</p>
        )}
      </section>

      <section
        aria-labelledby="gib-gemeinschaft"
        className="flex break-inside-avoid flex-col gap-5 bg-gruen-950 p-5 text-weiss max-md:-mx-4 md:p-9 print:border-2 print:border-tinte print:bg-weiss print:text-tinte"
      >
        <Bereich
          id="gib-gemeinschaft"
          titel={t('bereiche.gemeinschaft')}
          einheit={einheit.gemeinschaft}
          text={t('sternGross', { anzahl: einheit.gemeinschaft })}
        />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:gap-x-10 menu:grid-cols-4 print:grid-cols-4">
          {GEMEINSCHAFT.map((z) => (
            <div key={z} className="row-span-3 grid min-w-0 grid-rows-subgrid gap-y-0">
              <dt className="order-3 mt-2 text-18 leading-snug text-pretty hyphens-auto">{t(`kachel.${z}`)}</dt>
              <dd aria-hidden className="order-1 self-end pb-3">
                <Sternfeld wert={k[z]} einheit={einheit.gemeinschaft} farbe="fill-gold" umriss="stroke-gold" />
              </dd>
              <dd className="order-2 border-t-2 border-gold pt-3 zeit text-anzeige-64 leading-none">{wert(k[z])}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="gib-inhalte" className="flex break-inside-avoid flex-col gap-4">
        <h2 id="gib-inhalte" className="text-30 font-bold">
          {t('bereiche.inhalte')}
        </h2>
        <dl className="flex items-center justify-between gap-6 border-y-2 border-tinte py-4">
          <dt className="text-20 font-bold">{t('kachel.veroeffentlichteNachrichten')}</dt>
          <dd className="zeit text-48 leading-none">{wert(k.veroeffentlichteNachrichten)}</dd>
        </dl>
      </section>
      <p className="text-16 text-tinte-2">{t('fussnote')}</p>
    </div>
  );
}

/** Überschrift eines Bereichs; steht ein Zeichen für mehr als eins, sagt es die Zeile daneben. */
function Bereich({ id, titel, einheit, text }: { id: string; titel: string; einheit: number; text: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-8">
      <h2 id={id} className="text-30 font-bold">
        {titel}
      </h2>
      {einheit > 1 ? <p className="text-16">{text}</p> : null}
    </div>
  );
}
