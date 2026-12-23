import type { Metadata } from 'next';
import { DatenInsel } from '@/components/lernapp/inseln/DatenInsel';
import { EinstellungenFormular } from '@/components/lernapp/inseln/EinstellungenFormular';
import { KontoInsel } from '@/components/lernapp/inseln/KontoInsel';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { pfadFuer } from '@/i18n/navigation';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { OBERFLAECHEN, richtung, SPRACHEN } from '@/lib/lernapp/kurse';
import { lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const ui = await oberflaeche();
  return lernMetadaten({ ui, pfad: 'einstellungen', titel: lernTexte(ui)('einstellungen.titel'), index: false });
}

/**
 * Einstellungen (PLAN §3.1, ADR 0037 Nr. 7): Oberflächensprache als Links auf dieselbe Seite in der anderen Sprache
 * (statisch), Ausgangssprache, Tagesziel, Ziffern (nur `ar`), Hör- und Sprechübungen als Insel mit Speicher auf dem
 * Gerät; reduzierte Bewegung folgt dem System (nur Hinweis). Mit Schalter `lernapp_sync` zusätzlich „Konto und Abgleich“
 * (Insel; ohne Klick keine Anfrage). „Deine Daten“: Lernstand als Datei sichern und einlesen (Art. 20 DSGVO) und der
 * Hinweis, wenn das Gerät nichts dauerhaft speichern kann (Insel). Statisch, ohne Cookies.
 */
export default async function Einstellungen() {
  await verlangeLernApp();
  const ui = await oberflaeche();
  const t = lernTexte(ui);
  const abgleich = await funktionAn('lernapp_sync');
  // Einwilligung „Lern-App“ in „Mein Bereich › Konto“ (S-L3 N-2): tr bleibt tr, ar und de führen auf die deutsche Fassung
  const website = ui === 'tr' ? 'tr' : 'de';
  const einwilligung = { adresse: `${pfadFuer('/mein-bereich/konto', website)}#lern-app`, sprache: website } as const;
  return (
    <Rahmen ui={ui} bereich="einstellungen" pfad="einstellungen">
      <Seitenkopf titel={t('einstellungen.titel')} einleitung={t('einstellungen.einleitung')} />
      <div className="flex flex-col">
        <section aria-labelledby="oberflaeche" className="einstellung">
          <h2 id="oberflaeche" className="text-30 leading-ueberschrift">
            {t('einstellungen.oberflaeche')}
          </h2>
          <p className="text-18 leading-einleitung text-pretty text-tinte-2">{t('einstellungen.oberflaecheText')}</p>
          <ul className="flex flex-wrap items-start gap-2">
            {OBERFLAECHEN.map((s) => (
              <li key={s}>
                <a
                  href={lernAdresse(s, 'einstellungen')}
                  hrefLang={s}
                  lang={s}
                  dir={richtung(s)}
                  aria-current={s === ui ? 'page' : undefined}
                  className={`inline-flex min-h-12 items-center rounded-pill border-2 px-5 text-18 font-bold no-underline ${s === ui ? 'border-gruen-950 bg-gruen-950 text-weiss hover:text-weiss' : 'border-rand bg-weiss text-tinte hover:border-tinte'}`}
                >
                  {lernTexte(s)('sprache.eigenname')}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <EinstellungenFormular
          ui={ui}
          texte={rohTexte(ui, 'einstellungen')}
          sprachen={SPRACHEN.map((s) => ({ sprache: s, eigenname: lernTexte(s)('sprache.eigenname'), dir: richtung(s) }))}
        />
        {abgleich ? <KontoInsel ui={ui} texte={rohTexte(ui, 'konto')} einwilligung={einwilligung} /> : null}
        <section aria-labelledby="bewegung" className="einstellung">
          <h2 id="bewegung" className="text-30 leading-ueberschrift">
            {t('einstellungen.bewegung')}
          </h2>
          <p className="max-w-text text-18 text-pretty">{t('einstellungen.bewegungText')}</p>
        </section>
        <section aria-labelledby="daten" className="einstellung">
          <h2 id="daten" className="text-30 leading-ueberschrift">
            {t('einstellungen.daten')}
          </h2>
          <p className="text-18 leading-einleitung text-pretty text-tinte-2">{t('einstellungen.datenText')}</p>
          <DatenInsel ui={ui} texte={rohTexte(ui, 'einstellungen')} />
        </section>
      </div>
    </Rahmen>
  );
}
