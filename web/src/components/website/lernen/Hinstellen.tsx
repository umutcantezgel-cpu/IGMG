import '@/app/gestaltung/hinstellen.css';
import { getLocale, getTranslations } from 'next-intl/server';
import { Ding } from '../ornament/Dinge';
import { Gitter } from '../ornament/Gitter';
import { HinstellenBeiBedarf } from './HinstellenBeiBedarf';
import { HinstellenSzene } from './HinstellenSzene';
import { type HinstellenDaten, type HinstellenTexte, SAETZE, TISCH, type Wortschatz } from './hinstellenTypen';

type Alles = HinstellenTexte & Wortschatz;

/**
 * „Stell es hin“ auf /lernen (Welle 19, F11): ein Satz, drei Dinge, drei Plätze – ein Vorgeschmack auf die Lern-App. Der Server
 * liefert Bild und Texte, die Übung selbst ist eine Insel. Wer Deutsch liest, beginnt mit dem türkischen Satz, alle anderen mit dem
 * deutschen; umschalten geht jederzeit. Jede Sprachdatei trägt die Sätze in ihrer eigenen Sprache.
 */
export async function Hinstellen({ app }: { app: string }) {
  const sprache = await getLocale();
  const lies = async (locale: string) => (await getTranslations({ locale, namespace: 'lernen' })).raw('hinstellen') as Alles;
  const sprachen = [...new Set([sprache, 'de', 'tr'])];
  const [alles, ...rest] = await Promise.all(sprachen.map(lies));
  const { saetze: _s, dinge: _d, ...texte } = alles!;
  const daten: HinstellenDaten = {
    sprache,
    zuerst: sprache === 'de' ? 'tr' : 'de',
    texte,
    woerter: Object.fromEntries([alles!, ...rest].map(({ saetze, dinge }, i) => [sprachen[i], { saetze, dinge }])),
    bilder: { tee: <Ding name="tee" />, laterne: <Ding name="laterne" />, uhr: <Ding name="uhr" /> },
    app,
  };
  return (
    <section aria-labelledby="hinstellen" className="hinstellen">
      <Gitter art="acht" groesse={148} winkel={67.5} strich={1.5} className="hinstellen-gitter" />
      <HinstellenBeiBedarf
        daten={daten}
        vorschau={
          <HinstellenSzene
            daten={daten}
            ziel={daten.zuerst}
            satz={SAETZE[0]}
            nummer={texte.satz.replace('{nr}', '1').replace('{alle}', String(SAETZE.length))}
            stand={TISCH}
          >
            <p className="hinstellen-meldung hinstellen-mit-skript">{texte.anleitung}</p>
            <p className="hinstellen-wege hinstellen-ohne-skript">
              <a href={app}>{texte.app}</a>
            </p>
          </HinstellenSzene>
        }
      />
    </section>
  );
}
