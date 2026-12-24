import '@/app/gestaltung/koffer.css';
import { getLocale, getTranslations } from 'next-intl/server';
import { Ding } from '../ornament/Dinge';
import { FRAGEN } from './fragen';

/** Seiten 2, 3 und 4 des Hefts; auf der letzten ist Platz, um das Foto einzukleben */
const SEITEN = [FRAGEN.slice(0, 4), FRAGEN.slice(4, 8), FRAGEN.slice(8)];

/**
 * Das Heft zum Koffer, nur im Druck: ein Blatt A4 quer, beidseitig, einmal gefaltet. Außen liegen Rückseite und Umschlag, innen acht
 * Fragen. `Kofferstand` trägt die eigenen Notizen in `[data-heft]` ein; wo nichts steht, bleiben Linien zum Schreiben.
 */
export async function Heft() {
  const sprache = await getLocale();
  const t = await getTranslations('koffer');
  const seite = (fragen: (typeof SEITEN)[number], nr: number) => (
    <section key={nr} className="fragenheft-seite" data-nr={nr}>
      {fragen.map(({ id, ding }) => (
        <div key={id} className="fragenheft-frage" data-heft={id}>
          <Ding name={ding} />
          <div>
            <p lang="tr" className="font-display font-bold">
              {t(`fragen.${id}.gross`)}
            </p>
            <p lang={sprache === 'en' ? 'en' : 'de'}>{t(`fragen.${id}.klein`)}</p>
          </div>
          <p className="fragenheft-zeit">
            <span>{t('heft.jahr')}</span>
            <span>{t('heft.ort')}</span>
          </p>
          <p className="fragenheft-notiz" suppressHydrationWarning />
          {id === 'foto' ? <span className="fragenheft-foto">{t('heft.foto')}</span> : null}
        </div>
      ))}
      {nr === 4 ? <p className="fragenheft-herkunft">igmg-wetzlar.de</p> : null}
    </section>
  );
  return (
    <div data-druckbild="heft" className="fragenheft hidden">
      <div className="fragenheft-bogen">
        {seite(SEITEN[2]!, 4)}
        <section className="fragenheft-seite" data-nr={1}>
          <h2 className="font-display font-bold">{t('heft.titel')}</h2>
          <Ding name="kofferOffen" />
          {(['erzaehlt', 'geschrieben', 'datum'] as const).map((z) => (
            <p key={z} className="fragenheft-name">
              {t(`heft.${z}`)}
            </p>
          ))}
        </section>
      </div>
      <div className="fragenheft-bogen">
        {seite(SEITEN[0]!, 2)}
        {seite(SEITEN[1]!, 3)}
      </div>
    </div>
  );
}
