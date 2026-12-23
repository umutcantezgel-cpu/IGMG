import { lernAdresse } from '@/lib/lernapp/adressen';
import { richtung, zerlegeRichtung, type Oberflaeche, type RichtungId } from '@/lib/lernapp/kurse';
import { kursTitel } from '@/lib/lernapp/kurstitel';
import { lernTexte } from '@/lib/lernapp/texte';
import { type KursGlasur, KursKarte } from './KursKarte';

/** Glasur und Charakterbuchstabe je Zielsprache: ß, ğ und ض (Arabisch heißt „die Sprache des Ḍād“). */
const ZIEL: Record<Oberflaeche, { glasur: KursGlasur; zeichen: string }> = {
  de: { glasur: 'koralle', zeichen: 'ß' },
  tr: { glasur: 'kobalt', zeichen: 'ğ' },
  ar: { glasur: 'tuerkis', zeichen: 'ض' },
};

/** Tafeln der Sprachkurse; auch auf „Fortschritt“ und „Wortschatz“, solange noch nichts gelernt ist. */
export function Sprachkurse({ ui, richtungen }: { ui: Oberflaeche; richtungen: RichtungId[] }) {
  const t = lernTexte(ui);
  return (
    <ul className="wischreihe gap-1.5 [--wischbreite:68vw] md:grid md:grid-cols-2">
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
            glasur={ZIEL[ziel].glasur}
            zeichen={
              <span lang={ziel} className={ziel === 'ar' ? 'font-arabic font-bold' : 'font-display font-bold'}>
                {ZIEL[ziel].zeichen}
              </span>
            }
          />
        );
      })}
    </ul>
  );
}
