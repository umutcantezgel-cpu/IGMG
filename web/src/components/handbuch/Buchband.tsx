import '@/app/gestaltung/handbuch.css';
import { ArrowDown, ArrowLeft, ArrowUp } from 'lucide-react';
import NextLink from 'next/link';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Band } from '@/lib/handbuch/typen';
import { Heftdruck } from './Heftdruck';
import { Bloecke, Kapitel, type Rahmen } from './Kapitel';
import { Kapitelhand } from './Kapitelhand';
import { Verzeichnis } from './Verzeichnis';

export type Bandtexte = {
  zurueck: string;
  inhalt: string;
  drucken: string;
  /** fertig gesetzt: „Stand: 24. Dezember 2026“ */
  stand: string;
  vorher: string;
  nachher: string;
  /** steht nur auf dem Titelblatt des gedruckten Hefts */
  heft: string;
  entwurf: string;
  /** Nur in „Mein Bereich“: Diesen Band gibt es bisher nur auf Deutsch */
  nurDeutsch?: string;
};

/** Der Einband: Titel der Seite, ein Satz dazu, der Stand und der Weg zum gedruckten Heft */
export function Einband({ band, zurueck, texte }: { band: Band; zurueck: string; texte: Bandtexte }) {
  const lang = band.nurDeutsch && 'de';
  return (
    <header className="hb-einband">
      <Gitter art="acht" groesse={260} strich={1.4} className="hb-einbandgitter" />
      <NextLink href={zurueck} className="hb-zumregal print:hidden">
        <ArrowLeft aria-hidden className="size-5" />
        {texte.zurueck}
      </NextLink>
      <p className="hb-heftname">{texte.heft}</p>
      <h1 lang={lang}>{band.titel}</h1>
      <p lang={lang}>{band.kurz}</p>
      <div className="hb-einbandfuss">
        <span>{texte.stand}</span>
        <Heftdruck text={texte.drucken} />
      </div>
      {band.entwurf ? <p>{texte.entwurf}</p> : null}
      {band.nurDeutsch ? <p>{texte.nurDeutsch}</p> : null}
    </header>
  );
}

/**
 * Ein Band, aufgeschlagen: Einband mit Titel, daneben das Verzeichnis mit dem wandernden Lesezeichen (am Telefon eingeklappt darüber),
 * dann alle Kapitel. Auf Papier wird daraus ein A4-Heft: Einband als Titelblatt, Inhalt, Kapitel. `imHaus`: In „Mein Bereich“ ist der
 * Einband schon der Kopf der Seite, und neben der Seitenleiste ist weniger Platz.
 */
export function Buchband({
  band,
  regal,
  r,
  texte,
  imHaus = false,
}: {
  band: Band;
  regal: string;
  r: Rahmen;
  texte: Bandtexte;
  imHaus?: boolean;
}) {
  const zeilen = band.kapitel.map(({ anker, titel }) => ({ anker, titel }));
  const lang = band.nurDeutsch && 'de';
  return (
    <div className="hb-band" data-haus={imHaus ? '' : undefined}>
      {imHaus ? null : <Einband band={band} zurueck={regal} texte={texte} />}
      <details className="hb-klappinhalt print:hidden">
        <summary>{texte.inhalt}</summary>
        <ol lang={lang}>
          {zeilen.map((z) => (
            <li key={z.anker}>
              <a href={`#${z.anker}`}>{z.titel}</a>
            </li>
          ))}
        </ol>
      </details>
      {/* Nur auf Papier: Verzeichnis als eigene Seite */}
      <div aria-hidden className="hb-heftinhalt">
        <p>{texte.inhalt}</p>
        <ol lang={lang}>
          {zeilen.map((z) => (
            <li key={z.anker}>{z.titel}</li>
          ))}
        </ol>
      </div>
      <Verzeichnis zeilen={zeilen} name={texte.inhalt} lang={lang} />
      <Kapitelhand texte={r.texte} className="hb-seiten">
        {band.vorspann.length ? (
          <div lang={lang} className="hb-kapitel">
            <Bloecke bloecke={band.vorspann} r={r} />
          </div>
        ) : null}
        {band.kapitel.map((k, i) => {
          const [vor, nach] = [zeilen[i - 1], zeilen[i + 1]];
          return (
            <Kapitel
              key={k.anker}
              kapitel={k}
              r={r}
              fuss={
                <nav lang={r.nurDeutsch?.ui} aria-label={`${texte.vorher}, ${texte.nachher}`} className="hb-blaettern print:hidden">
                  {vor ? (
                    <a href={`#${vor.anker}`}>
                      <ArrowUp aria-hidden className="size-5" />
                      <span>
                        <span>{texte.vorher}</span>
                        <bdi lang={lang}>{vor.titel}</bdi>
                      </span>
                    </a>
                  ) : null}
                  {nach ? (
                    <a href={`#${nach.anker}`} data-nachher="">
                      <span>
                        <span>{texte.nachher}</span>
                        <bdi lang={lang}>{nach.titel}</bdi>
                      </span>
                      <ArrowDown aria-hidden className="size-5" />
                    </a>
                  ) : null}
                </nav>
              }
            />
          );
        })}
      </Kapitelhand>
    </div>
  );
}
