import { ClipboardCheck, RotateCcw } from 'lucide-react';
import type { Metadata } from 'next';
import { EntwurfHinweis } from '@/components/lernapp/EntwurfHinweis';
import { KoranPfadInsel } from '@/components/lernapp/inseln/KoranPfadInsel';
import { LernpfadInsel } from '@/components/lernapp/inseln/LernpfadInsel';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { LernStern } from '@/components/lernapp/Zeichen';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { istRichtung, richtung, zerlegeRichtung } from '@/lib/lernapp/kurse';
import { kursTitel, kursUntertitel } from '@/lib/lernapp/kurstitel';
import { kursOder404, lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata({ params }: PageProps<'/lern-app/[ui]/[kurs]'>): Promise<Metadata> {
  const ui = await oberflaeche();
  const kurs = kursOder404((await params).kurs, ui);
  return lernMetadaten({ ui, pfad: kurs, titel: kursTitel(ui, kurs), beschreibung: kursUntertitel(ui, kurs) });
}

/**
 * Lernpfad eines Kurses (PLAN §3.1, AUFTRAG §6 Stationen 2, 4, 6, 7): statische Hülle mit Titel, Hinweisen (Wissen auf
 * Deutsch und nur mit zwei Prüfungen, Koran-Arabisch nur geprüfte Bedeutungen und keine Computerstimme), Wegen zu
 * Einstufung und Wiederholung und der Insel für die Stationen (`LernpfadInsel`: Kursverzeichnis, Pakete und lokaler Stand;
 * Einheit offline speichern). Wissenskurs mit Vorschau (Schalter `lernapp_wissen_vorschau`, L3-E22): statt „erst nach zwei
 * Prüfungen“ der Hinweis „Entwurf zur Prüfung“ (ungeprüft, keine geprüfte Lehrmeinung, Quelle je Aussage).
 */
export default async function Lernpfad({ params }: PageProps<'/lern-app/[ui]/[kurs]'>) {
  await verlangeLernApp();
  const ui = await oberflaeche();
  const kurs = kursOder404((await params).kurs, ui);
  const t = lernTexte(ui);
  const sprachkurs = istRichtung(kurs);
  const ziel = sprachkurs ? zerlegeRichtung(kurs).ziel : null;
  const vorschau = kurs === 'islam' && (await funktionAn('lernapp_wissen_vorschau'));
  const hinweise = [
    ...(kurs === 'islam' && ui !== 'de' ? [{ text: t('lernpfad.aufDeutsch') }] : []),
    ...(kurs === 'islam' && !vorschau ? [{ text: t('lernpfad.pruefHinweis') }] : []),
    ...(kurs === 'koran' ? [{ text: t('lernpfad.koranHinweis') }] : []),
  ];
  const wege = [
    ...(sprachkurs
      ? [
          {
            adresse: lernAdresse(ui, kurs, 'einstufung'),
            titel: t('lernpfad.einstufung'),
            text: t('lernpfad.einstufungText'),
            Zeichen: ClipboardCheck,
          },
        ]
      : []),
    // Koran-Arabisch: Übungen ohne Wiederholungskarten (L6-05), deshalb kein Weg zur Wiederholung
    ...(kurs !== 'koran'
      ? [
          {
            adresse: lernAdresse(ui, kurs, 'wiederholen'),
            titel: t('lernpfad.wiederholen'),
            text: t('lernpfad.wiederholenText'),
            Zeichen: RotateCcw,
          },
        ]
      : []),
  ];
  const koranpfad = kurs === 'koran' && ui !== 'ar';
  const vorab = vorschau || hinweise.length > 0;
  return (
    <Rahmen ui={ui} bereich={null} pfad={kurs}>
      <Seitenkopf
        zurueck={{ adresse: lernAdresse(ui), text: t('lernpfad.alleKurse') }}
        titel={kursTitel(ui, kurs)}
        einleitung={kursUntertitel(ui, kurs)}
        kante={vorab ? undefined : 'var(--color-gruen-950)'}
        zusatz={
          // Name der Sprache in der Sprache selbst – entfällt, wenn der Titel schon so heißt
          ziel && ziel !== ui ? (
            <p lang={ziel} dir={richtung(ziel)} className="text-30 font-bold">
              {lernTexte(ziel)('sprache.eigenname')}
            </p>
          ) : null
        }
      />
      {vorab ? (
        <div className="flex flex-col gap-6 pb-abschnitt-klein">
          {vorschau ? <EntwurfHinweis titel={t('lernpfad.vorschauTitel')} text={t('lernpfad.vorschauText')} kennung="kurs" /> : null}
          {hinweise.length ? (
            <ul className="flex max-w-einleitung flex-col gap-2 border-y-2 border-tinte py-5">
              {hinweise.map((h) => (
                <li key={h.text} className="flex gap-3 text-18">
                  <LernStern className="mt-1 size-5 shrink-0 text-gruen-700" />
                  {h.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {koranpfad ? (
        <section data-voll aria-labelledby="lernpfad" className="flex min-h-svh flex-col bg-gruen-950 text-weiss">
          <h2 id="lernpfad" className="mx-auto w-full max-w-(--container-inhalt) px-4 pt-4 text-30 font-bold md:px-8 md:text-36">
            {t('lernpfad.einheiten')}
          </h2>
          {/* Koran-Arabisch: eigener Pfad je Sprache der Bedeutungen (L6-05); nur freigegebene Bedeutungen, sonst „Bedeutung folgt“ */}
          <KoranPfadInsel
            ui={ui}
            sprache={ui}
            adresse={lernAdresse(ui, kurs)}
            stufen={rohTexte(ui, 'lernpfad').stufe}
            texte={rohTexte(ui, 'koranpfad')}
          />
        </section>
      ) : (
        /* Werkstatt: dunkler Grund über die ganze Breite, auf dem der Teppich des Kurses liegt (ADR 0055). Eine Bildschirmhöhe
           Platz, damit der Fuß beim Laden des Verzeichnisses nicht springt (CLS, L8-02) */
        <section data-voll aria-labelledby="lernpfad" className="flex min-h-svh flex-col">
          <div className="bg-gruen-950 pt-4 text-weiss">
            <div className="mx-auto flex w-full max-w-(--container-inhalt) flex-wrap items-center justify-between gap-x-10 gap-y-4 px-4 md:px-8">
              <h2 id="lernpfad" className="text-30 font-bold md:text-36">
                {t('lernpfad.einheiten')}
              </h2>
              {wege.length ? (
                <ul className="flex flex-wrap gap-2 sm:gap-3">
                  {wege.map(({ adresse, titel, text, Zeichen }) => (
                    <li key={adresse}>
                      <a
                        href={adresse}
                        title={text}
                        className="inline-flex min-h-12 druck items-center gap-2 border-2 border-weiss px-3 text-16 font-bold text-weiss no-underline outline-weiss hover:bg-weiss hover:text-tinte sm:gap-3 sm:px-5 sm:text-18"
                      >
                        <Zeichen aria-hidden className="size-5 shrink-0" />
                        {titel}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
          <LernpfadInsel
            ui={ui}
            kurs={kurs}
            adresse={lernAdresse(ui, kurs)}
            texte={rohTexte(ui, 'lernpfad')}
            stufenTexte={rohTexte(ui, 'ansichten').stufen}
          />
        </section>
      )}
    </Rahmen>
  );
}
