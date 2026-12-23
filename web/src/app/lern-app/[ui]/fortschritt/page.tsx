import type { Metadata } from 'next';
import { FortschrittInsel } from '@/components/lernapp/inseln/FortschrittInsel';
import { LeereWoche } from '@/components/lernapp/LeereWoche';
import { LERNSTAND_SOFORT } from '@/components/lernapp/lernstand';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { Kurszeilen } from '@/components/lernapp/Sprachkurse';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { istRichtung, KURS_SLUGS, kursInOberflaeche, richtungenAus } from '@/lib/lernapp/kurse';
import { kursTitel, kursUntertitel } from '@/lib/lernapp/kurstitel';
import { lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const ui = await oberflaeche();
  return lernMetadaten({ ui, pfad: 'fortschritt', titel: lernTexte(ui)('fortschritt.titel'), index: false });
}

/**
 * Fortschritt (PLAN §3.1): statische Hülle mit dem leeren Stand eines neuen Geräts; in `#fortschritt-stand` die Insel mit
 * dem Stand aus der lokalen Datenbank (Lerntage, XP, Lektionen, Serie, Abzeichen, abgeschlossene Stufen je Kurs; ADR 0038,
 * ADR 0043) – Zahlen statisch,
 * ohne Vergleich mit anderen, ohne Cookies.
 */
export default async function Fortschritt() {
  await verlangeLernApp();
  const ui = await oberflaeche();
  const t = lernTexte(ui);
  return (
    <Rahmen ui={ui} bereich="fortschritt" pfad="fortschritt">
      <script dangerouslySetInnerHTML={{ __html: LERNSTAND_SOFORT }} />
      <Seitenkopf titel={t('fortschritt.titel')} einleitung={t('fortschritt.einleitung')} kante="var(--color-gruen-950)" />
      <section id="fortschritt-stand" data-voll aria-label={t('fortschritt.titel')}>
        <FortschrittInsel
          ui={ui}
          woche={<LeereWoche ui={ui} />}
          leer={<Kurszeilen ui={ui} richtungen={richtungenAus(ui)} />}
          werkschau={{
            kurse: Object.fromEntries(
              KURS_SLUGS.filter((k) => kursInOberflaeche(k, ui)).map((k) => [
                k,
                { titel: kursTitel(ui, k), untertitel: istRichtung(k) ? kursUntertitel(ui, k) : '', adresse: lernAdresse(ui, k) },
              ]),
            ),
            texte: { fortschritt: rohTexte(ui, 'lernpfad').fortschritt, stufe: rohTexte(ui, 'lernpfad').stufe },
          }}
          texte={{
            fortschritt: rohTexte(ui, 'fortschritt'),
            serie: rohTexte(ui, 'serie'),
            abzeichen: rohTexte(ui, 'abzeichen'),
            stufen: {
              stufen: rohTexte(ui, 'ansichten').stufen,
              ziel: rohTexte(ui, 'kurse').ziel,
              fuer: rohTexte(ui, 'kurse').fuer,
              namen: rohTexte(ui, 'lernpfad').stufe,
            },
          }}
        />
      </section>
    </Rahmen>
  );
}
