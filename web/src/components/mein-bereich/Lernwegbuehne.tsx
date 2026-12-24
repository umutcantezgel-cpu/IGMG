import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { pfadFuer } from '@/i18n/navigation';
import { waehle } from '@/lib/i18n/inhalt';
import { ladeGruppenKontext, type Konto } from '@/lib/rechte/gemeinde';
import { lernwegVon } from '@/server/queries/mein-bereich/gruppe';
import { ohneOffenes } from './anstehend';
import { Stationenwand } from './Stationenwand';
import { torZiel } from './torziel';

/** Abschnitt „Mein Lernweg“ auf der Startbühne eines Kindes; Daten nur aus dem eigenen Lerndatensatz. */
export async function Lernwegbuehne({ konto, sprache }: { konto: Konto; sprache: Locale }) {
  const [t, kontext] = await Promise.all([getTranslations('lernweg'), ladeGruppenKontext(konto.benutzerId)]);
  const weg = kontext.eigeneLernendeId ? await lernwegVon(kontext.eigeneLernendeId, kontext) : null;
  const ziel = weg ? torZiel(weg.kursart) : undefined;
  return (
    <section id="lernweg" aria-labelledby="lernweg-titel" className="scroll-mt-6">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 md:mb-5">
        <h2 id="lernweg-titel" className="text-24 font-bold md:text-display-2">
          {t('titel')}
        </h2>
        {weg ? (
          <p className="text-18 font-bold text-minze md:text-24">
            {t('stand', { kursart: t(`kursart.${weg.kursart}`), aktuell: weg.aktuell + 1, gesamt: weg.stationen.length })}
          </p>
        ) : null}
      </div>
      {weg ? (
        <div className="flex flex-col gap-4">
          <Stationenwand
            stationen={weg.stationen.map((s) => {
              const w = waehle(s.titel, sprache);
              return {
                schluessel: s.id,
                nr: s.reihenfolge,
                titel: ohneOffenes(w.text) || w.text,
                titelLang: w.rueckfall ? 'de' : undefined,
                status: s.status,
                statusText: t(`status.${s.status ?? 'offen'}`),
              };
            })}
            aktuell={weg.aktuell}
            listenLabel={t('stationenLabel')}
            jetztText={t('jetzt')}
            stationText={(nr) => t('station', { nr })}
            kennungKonto={`konto-${konto.benutzerId}`}
            tor={ziel && { wort: t(`tor.${ziel.wort}`), href: pfadFuer(ziel.pfad, sprache) }}
          />
          {weg.geschafft ? <p className="text-20 font-bold text-gold">{t('geschafft')}</p> : null}
          {weg.stationen.every((s) => s.status === null) ? <p className="text-18 text-minze">{t('leer')}</p> : null}
          {weg.weitere.length ? (
            <ul className="flex flex-col gap-1 text-16 text-minze">
              {weg.weitere.map((w) => (
                <li key={w.kursart}>{t('weitere', { kursart: t(`kursart.${w.kursart}`), erreicht: w.erreicht, gesamt: w.gesamt })}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <p className="border-y-2 border-gruen-700 py-6 text-20 text-pretty">{t('keinLernweg')}</p>
      )}
    </section>
  );
}
