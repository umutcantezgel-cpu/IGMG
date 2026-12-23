import { Fliesenwand } from '@/components/lernapp/Leerfeld';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { oberflaeche } from '@/lib/lernapp/seite';
import { lernTexte } from '@/lib/lernapp/texte';

/**
 * Nicht gefunden innerhalb der Lern-App (ADR 0037 Nr. 2): eigene Gestalt im Rahmen der Lern-App, in der
 * Oberflächensprache und im Wurzel-Layout der Lern-App (`lang`, `dir`). Unter dem Satz eine Wand, in der eine Fliese
 * fehlt. Greift für `notFound()` in jeder Seite unter
 * `[ui]`, auch für die Fangroute `[ui]/[...rest]` und den abgeschalteten Schalter `lernapp`.
 */
export default async function LernAppNichtGefunden() {
  const ui = await oberflaeche();
  const t = lernTexte(ui);
  return (
    <Rahmen ui={ui} bereich={null} pfad="">
      <Seitenkopf
        titel={t('nichtGefunden.titel')}
        einleitung={t('nichtGefunden.text')}
        kante="var(--color-gruen-950)"
        zusatz={
          <a
            href={lernAdresse(ui)}
            className="mt-3 inline-flex min-h-14 druck items-center rounded-pill bg-gruen-950 px-8 text-20 font-bold text-weiss no-underline hover:bg-gruen-800 hover:text-weiss"
          >
            {t('nichtGefunden.zurueck')}
          </a>
        }
      />
      <div data-voll className="bg-gruen-950 py-6 md:py-10">
        <Fliesenwand lage="lose" breit />
      </div>
    </Rahmen>
  );
}
