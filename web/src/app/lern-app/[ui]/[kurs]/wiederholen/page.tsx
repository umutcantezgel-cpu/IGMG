import type { Metadata } from 'next';
import { EntwurfHinweis } from '@/components/lernapp/EntwurfHinweis';
import { WiederholenInsel } from '@/components/lernapp/inseln/WiederholenInsel';
import { RUHE_WIEDERHOLEN } from '@/components/lernapp/lernstand';
import { Rahmen } from '@/components/lernapp/Rahmen';
import { Seitenkopf } from '@/components/lernapp/Seitenkopf';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { kursOder404, lernMetadaten, oberflaeche, verlangeLernApp } from '@/lib/lernapp/seite';
import { lernTexte, rohTexte } from '@/lib/lernapp/texte';

export const ensureStatic = 'navigation';

export async function generateMetadata({ params }: PageProps<'/lern-app/[ui]/[kurs]/wiederholen'>): Promise<Metadata> {
  const ui = await oberflaeche();
  const kurs = kursOder404((await params).kurs, ui);
  return lernMetadaten({
    ui,
    pfad: `${kurs}/wiederholen`,
    titel: `${lernTexte(ui)('wiederholen.titel')}: ${kursTitel(ui, kurs)}`,
    index: false,
  });
}

/**
 * Wiederholen (PLAN §3.1, FSRS-Sitzung): statische Hülle; die Insel wählt die Karten aus dem lokalen Stand (fällige
 * zuerst) und spielt sie mit dem Spieler. Ist nichts dran, bleibt der ganze Rahmen der Seite stehen, und geschaffte Lektionen
 * stehen als „Noch einmal“ da. Mikrofon ist hier erlaubt (PFAD_BERECHTIGUNGEN). Wissenskurs mit Vorschau (L3-E22):
 * Hinweis „Entwurf zur Prüfung“ über der Sitzung (Karten können aus ungeprüften Entwürfen stammen).
 */
export default async function Wiederholen({ params }: PageProps<'/lern-app/[ui]/[kurs]/wiederholen'>) {
  await verlangeLernApp();
  const ui = await oberflaeche();
  const kurs = kursOder404((await params).kurs, ui);
  const t = lernTexte(ui);
  return (
    <Rahmen ui={ui} bereich={null} pfad={`${kurs}/wiederholen`}>
      <script dangerouslySetInnerHTML={{ __html: RUHE_WIEDERHOLEN }} />
      <Seitenkopf
        klein
        kante="var(--lern-kante, var(--color-papier))"
        zurueck={{ adresse: lernAdresse(ui, kurs), text: kursTitel(ui, kurs) }}
        titel={t('wiederholen.titel')}
        einleitung={t('wiederholen.text')}
      />
      {kurs === 'islam' && (await funktionAn('lernapp_wissen_vorschau')) ? (
        <EntwurfHinweis titel={t('lernpfad.vorschauTitel')} text={t('lernpfad.vorschauText')} kennung="wiederholen" />
      ) : null}
      {/* Platz für den Spieler (eine Bildschirmhöhe), damit der Fuß beim Laden nicht springt (CLS) */}
      <section data-voll id="wiederholen-sitzung" aria-label={t('wiederholen.titel')} className="uebung-buehne min-h-svh">
        <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">
          <WiederholenInsel
            ui={ui}
            kurs={kurs}
            texte={rohTexte(ui, 'wiederholen')}
            spielerTexte={{
              spieler: rohTexte(ui, 'spieler'),
              aufgaben: rohTexte(ui, 'aufgaben'),
              tastatur: rohTexte(ui, 'tastatur'),
              aufgaben2: rohTexte(ui, 'aufgaben2'),
              sprechen: rohTexte(ui, 'sprechen'),
              schreiben: rohTexte(ui, 'schreiben'),
              ansichten: rohTexte(ui, 'ansichten'),
              abschluss: { abschluss: rohTexte(ui, 'abschluss'), serie: rohTexte(ui, 'serie'), abzeichen: rohTexte(ui, 'abzeichen') },
            }}
            spracherkennung={await funktionAn('lernapp_sprechen')}
            melden={(await funktionAn('lernapp_meldungen')) ? rohTexte(ui, 'melden') : undefined}
            lernpfad={{ adresse: lernAdresse(ui, kurs), text: t('ueben.zumLernpfad') }}
            wortschatz={{ adresse: lernAdresse(ui, 'wortschatz'), text: t('rahmen.wortschatz') }}
            faelligText={rohTexte(ui, 'heute').faellig}
            lektionTexte={{
              lektion: rohTexte(ui, 'lernpfad').lektion,
              entwurf: rohTexte(ui, 'lernpfad').entwurfVermerk,
              geprueft: rohTexte(ui, 'lernpfad').pruefvermerk,
            }}
            einleitung={t('wiederholen.text')}
          />
        </div>
      </section>
    </Rahmen>
  );
}
