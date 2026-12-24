import type { Metadata } from 'next';
import { WortschatzInsel } from '@/components/lernapp/inseln/WortschatzInsel';
import { Buchstabenschrank } from '@/components/lernapp/Buchstabenschrank';
import { LERNSTAND_SOFORT } from '@/components/lernapp/lernstand';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { RICHTUNGEN, richtungenAus } from '@/lib/lernapp/kurse';
import { kursTitel, kursUntertitel } from '@/lib/lernapp/kurstitel';
import { lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const ui = await oberflaeche();
  return lernMetadaten({ ui, pfad: 'wortschatz', titel: lernTexte(ui)('wortschatz.titel'), index: false });
}

/**
 * Wortschatz (PLAN §3.1): statische Hülle mit dem leeren Stand eines neuen Geräts; in `#wortschatz-stand` die Insel mit
 * den geübten Wörtern aus der lokalen Datenbank (Karten, ADR 0038), fremdsprachige Wörter mit `lang` und `dir`.
 */
export default async function Wortschatz() {
  await verlangeLernApp();
  const ui = await oberflaeche();
  const t = lernTexte(ui);
  return (
    <Rahmen ui={ui} bereich="wortschatz" pfad="wortschatz">
      <script dangerouslySetInnerHTML={{ __html: LERNSTAND_SOFORT }} />
      <Seitenkopf titel={t('wortschatz.titel')} einleitung={t('wortschatz.einleitung')} />
      <section id="wortschatz-stand" aria-label={t('wortschatz.titel')}>
        <WortschatzInsel
          ui={ui}
          texte={rohTexte(ui, 'wortschatz')}
          schrift={{ namen: rohTexte(ui, 'aufgaben2').schriftAr.namen, vorschlag: rohTexte(ui, 'aufgaben2').schriftAr.vorschlag }}
          kurse={Object.fromEntries(
            RICHTUNGEN.map((r) => [
              r,
              {
                titel: kursTitel(ui, r),
                text: kursUntertitel(ui, r),
                wiederholen: lernAdresse(ui, r, 'wiederholen'),
                lernpfad: lernAdresse(ui, r),
              },
            ]),
          )}
          lernen={t('heute.weiter')}
          leer={<Buchstabenschrank ui={ui} richtungen={richtungenAus(ui)} />}
        />
      </section>
    </Rahmen>
  );
}
