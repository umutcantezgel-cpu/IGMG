import type { Metadata } from 'next';
import { KursKarte } from '@/components/lernapp/KursKarte';
import { LERNSTAND_SOFORT } from '@/components/lernapp/lernstand';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { Setzkasten } from '@/components/lernapp/Setzkasten';
import { Kurszeilen } from '@/components/lernapp/Sprachkurse';
import { AusgangInsel } from '@/components/lernapp/inseln/AusgangInsel';
import { ElifbeWeg } from '@/components/lernapp/ElifbeWeg';
import { HeuteInsel } from '@/components/lernapp/inseln/HeuteInsel';
import { ChevronDown } from 'lucide-react';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { KURS_SLUGS, kursInOberflaeche, OBERFLAECHEN, richtung, richtungenAus } from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await oberflaeche();
  return lernMetadaten({ ui: sprache, pfad: '', beschreibung: lernTexte(sprache)('meta.beschreibung') });
}

/**
 * Start der Lern-App (PLAN §3.1, AUFTRAG §6 Station 1): Insel „Heute“ (Tagesziel, Weiter lernen, fällige Wiederholung
 * aus dem Stand auf dem Gerät), Kurswahl aus `kurse.ts` – zuerst die Sprachkurse der Oberflächensprache, die übrigen
 * Ausgangssprachen aufklappbar; Wissen mit Hinweis „auf Deutsch“ (außer in de), Koran-Arabisch nicht in `ar`.
 * Auf einem neuen Gerät ist die Kurswahl die Bühne (`Setzkasten`); „Heute“ kommt mit der ersten Lektion, der Merker
 * `LERNSTAND_SOFORT` hält ihm bei Wiederkehrenden vor dem ersten Zeichnen den Platz frei.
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
      <script dangerouslySetInnerHTML={{ __html: LERNSTAND_SOFORT }} />
      <Seitenkopf
        knapp
        titelKlasse="text-36 md:text-display-2"
        titel={t('start.titel')}
        einleitung={t('start.einleitung')}
        kante="var(--color-gruen-950)"
      />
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
      <section aria-labelledby="sprachen" data-voll className="bg-gruen-950 pb-6 text-weiss md:pb-14">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-3 px-4 md:gap-8 md:px-8">
          <h2 id="sprachen" className="text-24 font-bold md:text-display-2">
            {t('kurse.sprachenTitel')}
          </h2>
          <Setzkasten ui={ui} richtungen={richtungenAus(ui)} />
        </div>
      </section>
      <div className="flex flex-col gap-abschnitt-klein pt-8 md:pt-abschnitt-klein">
        <section aria-labelledby="andere" className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col gap-2">
            <h3 id="andere" className="text-24 font-bold text-balance md:text-36">
              {t('kurse.andere')}
            </h3>
            <p className="max-w-text text-18 text-pretty text-tinte-2">{t('kurse.sprachenText')}</p>
          </div>
          <div className="flex flex-col">
            {andere.map((ausgang) => (
              <details key={ausgang} id={`kurse-aus-${ausgang}`} className="group border-t-2 border-tinte last:border-b-2">
                <summary className="flex min-h-14 cursor-pointer items-center gap-3 py-2 text-18 font-bold md:min-h-16 md:py-3 md:text-20">
                  <ChevronDown aria-hidden className="size-6 shrink-0 group-open:rotate-180 motion-safe:transition-transform" />
                  <span lang={ausgang} dir={richtung(ausgang)}>
                    {lernTexte(ausgang)('sprache.eigenname')}
                  </span>
                  <span className="font-normal text-tinte-2">{t(`kurse.fuer.${ausgang}`)}</span>
                </summary>
                <div className="pt-2 pb-6">
                  <Kurszeilen ui={ui} richtungen={richtungenAus(ausgang)} />
                </div>
              </details>
            ))}
          </div>
          <AusgangInsel ui={ui} />
        </section>

        <section aria-labelledby="weitere" className="flex flex-col gap-4 md:gap-6">
          <div className="flex max-w-einleitung flex-col gap-1 md:gap-2">
            <h2 id="weitere" className="text-display-2 font-bold">
              {t('kurse.wissenTitel')}
            </h2>
            {/* Vorschau des Wissenskurses (L3-E22): nicht „erst nach zwei Prüfungen“, sondern ungeprüfter Entwurf */}
            <p className="text-18 text-pretty text-tinte-2 md:text-20">
              {t((await funktionAn('lernapp_wissen_vorschau')) ? 'kurse.wissenTextVorschau' : 'kurse.wissenText')}
            </p>
          </div>
          <ul className="grid gap-x-12 gap-y-6 pt-2 md:pt-4 lg:grid-cols-2">
            <KursKarte
              adresse={lernAdresse(ui, 'islam')}
              ding="buch"
              titel={t('kurse.islamTitel')}
              text={t('kurse.islamText')}
              stufen={t('kurse.eigeneStufen')}
              hinweis={ui === 'de' ? undefined : { text: t('kurse.aufDeutsch') }}
            />
            {kursInOberflaeche('koran', ui) ? (
              <KursKarte
                adresse={lernAdresse(ui, 'koran')}
                ding="regal"
                titel={t('kurse.koranTitel')}
                text={t('kurse.koranText')}
                stufen={t('kurse.eigeneStufen')}
                hinweis={{ text: t('kurse.koranStand') }}
              />
            ) : null}
          </ul>
          {ui === 'ar' ? null : <ElifbeWeg ui={ui} />}
        </section>
      </div>
    </Rahmen>
  );
}
