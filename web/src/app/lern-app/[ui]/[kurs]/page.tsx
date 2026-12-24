import { ClipboardCheck, RotateCcw } from 'lucide-react';
import type { Metadata } from 'next';
import { EntwurfHinweis } from '@/components/lernapp/EntwurfHinweis';
import { ladeGeruest } from '@/components/lernapp/geruest';
import { KoranPfadInsel } from '@/components/lernapp/inseln/KoranPfadInsel';
import { KoranStart } from '@/components/lernapp/inseln/KoranStart';
import { LernpfadInsel } from '@/components/lernapp/inseln/LernpfadInsel';
import { LERNSTAND_SOFORT } from '@/components/lernapp/lernstand';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { LernStern } from '@/components/lernapp/Zeichen';
import { pfadFuer } from '@/i18n/navigation';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { istRichtung, zerlegeRichtung } from '@/lib/lernapp/kurse';
import { kursTitel, kursUntertitel } from '@/lib/lernapp/kurstitel';
import { kursOder404, lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import type { KoranVerzeichnis } from '@/lib/lernapp/koran/typen';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';
import { ladeKoranVerzeichnisJson } from '@/server/queries/lernapp/koran';

export const ensureStatic = 'navigation';

export async function generateMetadata({ params }: PageProps<'/lern-app/[ui]/[kurs]'>): Promise<Metadata> {
  const ui = await oberflaeche();
  const kurs = kursOder404((await params).kurs, ui);
  return lernMetadaten({ ui, pfad: kurs, titel: kursTitel(ui, kurs), beschreibung: kursUntertitel(ui, kurs) });
}

/**
 * Lernpfad eines Kurses (PLAN §3.1, AUFTRAG §6 Stationen 2, 4, 6, 7): statische Hülle mit Titel, Hinweisen (Wissen auf
 * Deutsch und nur mit zwei Prüfungen; Koran-Arabisch sagt zuerst, was noch fehlt, und führt zu den Buchstaben), Wegen zu
 * Einstufung und Wiederholung und der Insel für die Stationen (`LernpfadInsel`: Kursverzeichnis, Pakete und lokaler Stand;
 * Einheit offline speichern). Stufe, Webstuhl und die ersten Stationen stehen schon in der Seite (`ladeGeruest`). Wissenskurs mit Vorschau (Schalter `lernapp_wissen_vorschau`, L3-E22): statt „erst nach zwei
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
  // kein Verzeichnis auf dem Gerät: ehrlich sagen, warum, und zu den anderen Kursen führen
  const leer = { ohneNetz: t('wiederholen.nichtVerfuegbar'), weg: { adresse: lernAdresse(ui), text: t('lernpfad.alleKurse') } };
  const koranVerzeichnis = koranpfad ? await ladeKoranVerzeichnisJson(ui) : null;
  // Koran-Arabisch: ein Weg, der heute schon in eine Lektion führt – der Schrift-Vorkurs in derselben Ausgangssprache
  const arabisch = ui === 'tr' ? 'ar-aus-tr' : 'ar-aus-de';
  const vorkurs = koranpfad ? ((await ladeGeruest(arabisch, ui))?.kopf?.lektionen ?? []).filter((l) => l.art === 'schrift') : [];
  return (
    <Rahmen ui={ui} bereich={null} pfad={kurs}>
      <script dangerouslySetInnerHTML={{ __html: LERNSTAND_SOFORT }} />
      <Seitenkopf
        knapp
        zurueck={{ adresse: lernAdresse(ui), text: t('lernpfad.alleKurse') }}
        titel={kursTitel(ui, kurs)}
        einleitung={kursUntertitel(ui, kurs)}
        kante={vorab ? undefined : 'var(--color-gruen-950)'}
        zusatz={
          // Name der Sprache in der Sprache selbst – entfällt, wenn der Titel schon so heißt
          ziel && ziel !== ui ? (
            <p className="text-24 font-bold max-md:absolute max-md:end-4 max-md:top-2 md:text-30 gross:static">
              <bdi lang={ziel}>{lernTexte(ziel)('sprache.eigenname')}</bdi>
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
          <h2 id="lernpfad" className="sr-only">
            {t('lernpfad.einheiten')}
          </h2>
          {/* zuerst ehrlich, was hier noch fehlt, dann der Weg, der heute schon geht (Welle 23) */}
          <p className="mx-auto w-full max-w-(--container-inhalt) px-4 pt-1 text-18 text-pretty md:px-8 md:pt-4 md:text-24">
            {t('koranpfad.uebungenFolgen')}
          </p>
          <KoranStart
            ui={ui}
            vorkurs={vorkurs.map((l) => ({ schluessel: l.schluessel, titel: l.titel ?? '' }))}
            adresse={lernAdresse(ui, arabisch)}
            elifbe={pfadFuer('/elifbe', ui)}
            texte={{
              zuerst: t('koranpfad.zuerst'),
              weiterLernen: t('koranpfad.weiterLernen'),
              elifbe: t('koranpfad.elifbe'),
              lektion: rohTexte(ui, 'lernpfad').lektion,
              kurs: kursTitel(ui, arabisch),
              kursText: kursUntertitel(ui, arabisch),
            }}
          />
          {/* Koran-Arabisch: eigener Pfad je Sprache der Bedeutungen (L6-05); nur freigegebene Bedeutungen, sonst „Bedeutung folgt“ */}
          <KoranPfadInsel
            ui={ui}
            sprache={ui}
            adresse={lernAdresse(ui, kurs)}
            stufen={rohTexte(ui, 'lernpfad').stufe}
            texte={rohTexte(ui, 'koranpfad')}
            leer={leer}
            vorab={koranVerzeichnis ? (JSON.parse(koranVerzeichnis) as KoranVerzeichnis) : null}
          />
          <p className="mx-auto w-full max-w-(--container-inhalt) px-4 py-6 text-16 text-gruen-100 md:px-8 md:py-10">
            {t('lernpfad.koranHinweis')}
          </p>
        </section>
      ) : (
        /* Werkstatt: dunkler Grund über die ganze Breite, zuerst der Startbalken, darunter der Teppich des Kurses (ADR 0055, Welle
           21). Eine Bildschirmhöhe Platz, damit der Fuß beim Laden des Verzeichnisses nicht springt (CLS, L8-02) */
        <section data-voll aria-labelledby="lernpfad" className="flex min-h-svh flex-col">
          <h2 id="lernpfad" className="sr-only">
            {t('lernpfad.einheiten')}
          </h2>
          <LernpfadInsel
            ui={ui}
            kurs={kurs}
            adresse={lernAdresse(ui, kurs)}
            texte={{ ...rohTexte(ui, 'lernpfad'), ersteLektion: rohTexte(ui, 'kurse').ersteLektion }}
            stufenTexte={rohTexte(ui, 'ansichten').stufen}
            geruest={await ladeGeruest(kurs, ui)}
            leer={leer}
            wege={
              <ul className="kurswege">
                {wege.map(({ adresse, titel, text, Zeichen }) => (
                  <li key={adresse}>
                    <a
                      href={adresse}
                      title={text}
                      className="flex min-h-12 druck items-center gap-2 border-2 border-salbei px-3 text-16 font-bold text-weiss no-underline outline-weiss hover:border-weiss hover:bg-weiss hover:text-tinte sm:gap-3 sm:px-5 sm:text-18 lg:h-full"
                    >
                      <Zeichen aria-hidden className="size-5 shrink-0" />
                      {titel}
                    </a>
                  </li>
                ))}
              </ul>
            }
          />
        </section>
      )}
    </Rahmen>
  );
}
