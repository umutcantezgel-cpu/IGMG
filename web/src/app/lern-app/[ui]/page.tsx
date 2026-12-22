import type { Metadata } from 'next';
import { type KursGlasur, KursKarte } from '@/components/lernapp/KursKarte';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { AusgangInsel } from '@/components/lernapp/inseln/AusgangInsel';
import { HeuteInsel } from '@/components/lernapp/inseln/HeuteInsel';
import { ChevronDown } from 'lucide-react';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import {
  KURS_SLUGS,
  kursInOberflaeche,
  OBERFLAECHEN,
  richtung,
  richtungenAus,
  zerlegeRichtung,
  type Oberflaeche,
  type RichtungId,
} from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await oberflaeche();
  return lernMetadaten({ ui: sprache, pfad: '', beschreibung: lernTexte(sprache)('meta.beschreibung') });
}

function Sprachkurse({ ui, richtungen }: { ui: Oberflaeche; richtungen: RichtungId[] }) {
  const t = lernTexte(ui);
  return (
    <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
      {richtungen.map((r) => {
        const { ziel, ausgang } = zerlegeRichtung(r);
        return (
          <KursKarte
            key={r}
            adresse={lernAdresse(ui, r)}
            titel={kursTitel(ui, r)}
            eigenname={{ text: lernTexte(ziel)('sprache.eigenname'), lang: ziel, dir: richtung(ziel) }}
            text={t(`kurse.fuer.${ausgang}`)}
            stufen={t('kurse.stufen')}
            glasur={{ de: 'koralle', tr: 'kobalt', ar: 'tuerkis' }[ziel] as KursGlasur}
          />
        );
      })}
    </ul>
  );
}

/**
 * Start der Lern-App (PLAN §3.1, AUFTRAG §6 Station 1): Insel „Heute“ (Tagesziel, Weiter lernen, fällige Wiederholung
 * aus dem Stand auf dem Gerät), Kurswahl aus `kurse.ts` – zuerst die Sprachkurse der Oberflächensprache, die übrigen
 * Ausgangssprachen aufklappbar; Wissen mit Hinweis „auf Deutsch“ (außer in de), Koran-Arabisch nicht in `ar`.
 * Statisch, ohne Cookies; Schalter `lernapp` aus → 404.
 */
export default async function LernAppStart() {
  await verlangeLernApp();
  const ui = await oberflaeche();
  const t = lernTexte(ui);
  const kurse = KURS_SLUGS.filter((k) => kursInOberflaeche(k, ui));
  const andere = OBERFLAECHEN.filter((s) => s !== ui);
  return (
    <Rahmen ui={ui} bereich="start" pfad="">
      <Seitenkopf titel={t('start.titel')} einleitung={t('start.einleitung')} />
      <div className="flex flex-col gap-abschnitt-klein">
        <HeuteInsel
          ui={ui}
          texte={rohTexte(ui, 'heute')}
          serieTexte={rohTexte(ui, 'serie')}
          kurse={Object.fromEntries(kurse.map((k) => [k, kursTitel(ui, k)]))}
          adressen={{
            einstellungen: lernAdresse(ui, 'einstellungen'),
            kurs: Object.fromEntries(kurse.map((k) => [k, lernAdresse(ui, k)])),
          }}
        />

        <section aria-labelledby="sprachen" className="flex flex-col gap-6">
          <div className="flex max-w-einleitung flex-col gap-2">
            <h2 id="sprachen" className="text-display-2 font-bold">
              {t('kurse.sprachenTitel')}
            </h2>
            <p className="text-20 text-pretty text-tinte-2">{t('kurse.sprachenText')}</p>
          </div>
          <Sprachkurse ui={ui} richtungen={richtungenAus(ui)} />
          <div className="flex flex-col pt-4">
            <h3 className="pb-4 text-24 font-bold">{t('kurse.andere')}</h3>
            {andere.map((ausgang) => (
              <details key={ausgang} id={`kurse-aus-${ausgang}`} className="group border-t-2 border-tinte last:border-b-2">
                <summary className="flex min-h-16 cursor-pointer items-center gap-3 py-3 text-20 font-bold">
                  <ChevronDown aria-hidden className="size-6 shrink-0 group-open:rotate-180 motion-safe:transition-transform" />
                  <span lang={ausgang} dir={richtung(ausgang)}>
                    {lernTexte(ausgang)('sprache.eigenname')}
                  </span>
                  <span className="font-normal text-tinte-2">{t(`kurse.fuer.${ausgang}`)}</span>
                </summary>
                <div className="pt-2 pb-6">
                  <Sprachkurse ui={ui} richtungen={richtungenAus(ausgang)} />
                </div>
              </details>
            ))}
          </div>
          <AusgangInsel ui={ui} />
        </section>

        <section aria-labelledby="weitere" className="flex flex-col gap-6">
          <div className="flex max-w-einleitung flex-col gap-2">
            <h2 id="weitere" className="text-display-2 font-bold">
              {t('kurse.wissenTitel')}
            </h2>
            {/* Vorschau des Wissenskurses (L3-E22): nicht „erst nach zwei Prüfungen“, sondern ungeprüfter Entwurf */}
            <p className="text-20 text-pretty text-tinte-2">
              {t((await funktionAn('lernapp_wissen_vorschau')) ? 'kurse.wissenTextVorschau' : 'kurse.wissenText')}
            </p>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
            <KursKarte
              adresse={lernAdresse(ui, 'islam')}
              titel={t('kurse.islamTitel')}
              text={t('kurse.islamText')}
              stufen={t('kurse.eigeneStufen')}
              hinweis={ui === 'de' ? undefined : { text: t('kurse.aufDeutsch') }}
            />
            {kursInOberflaeche('koran', ui) ? (
              <KursKarte
                adresse={lernAdresse(ui, 'koran')}
                glasur="tuerkis"
                titel={t('kurse.koranTitel')}
                text={t('kurse.koranText')}
                stufen={t('kurse.eigeneStufen')}
              />
            ) : null}
          </ul>
        </section>
      </div>
    </Rahmen>
  );
}
