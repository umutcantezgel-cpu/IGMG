'use client';

import '@/app/gestaltung/offline.css';
import { ArrowRight, Info } from 'lucide-react';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { tagesblatt, ZEIT_PLATZHALTER } from '@/components/website/gebetszeiten/zeiten';
import type { LeisteTexte } from '@/components/website/leiste/LeisteLive';
import { fuelle, SPEICHER, type Stelle } from '@/components/website/quran/leser-typen';
import { berlinerDatum, restzeit } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { useJetzt } from '@/lib/zeit/useJetzt';

export type OfflineTexte = {
  leiste: LeisteTexte;
  heute: string;
  morgen: string;
  zeiten: string;
  /** „Die gespeicherten Zeiten reichen bis {datum}. …“ */
  bis: string;
  auch: string;
  dabei: string;
  /** Netz ist zurück: die gewünschte Seite öffnet sich, bzw. nur die Nachricht */
  zurueck: string;
  da: string;
  weiterlesen: string;
  /** „Sure {sure} · Vers {vers}“ */
  stelle: string;
  gespeichert: string;
};
type Weg = { pfad: string; titel: string; text: string; bild: ReactNode };
type Sure = { pfad: string; titel: string; zeit: number };

const nie = () => () => {};
const liesRoh = (schluessel: string) => {
  try {
    return window.localStorage.getItem(schluessel) ?? '';
  } catch {
    return '';
  }
};
const lies = <T,>(roh: string): T | null => {
  try {
    return roh ? (JSON.parse(roh) as T) : null;
  } catch {
    return null;
  }
};

/** Steht die Seite unter ihrer eigenen Adresse da, wartet niemand auf eine andere */
const eigeneAdresse = () => /\/offline\/?$/.test(window.location.pathname);

/** Fragt den Server selbst: `navigator.onLine` kennt nur das WLAN, nicht das Internet. HEAD geht am Vorrat vorbei. */
const erreichbar = () =>
  fetch(window.location.href, { method: 'HEAD', cache: 'no-store' }).then(
    (r) => r.status < 500,
    () => false,
  );

/** Ist das Netz zurück? Dann brennt die Lampe, und die gewünschte Seite öffnet sich von selbst. */
function useNetz() {
  const [da, setDa] = useState(false);
  useEffect(() => {
    let fertig = false;
    let takt: ReturnType<typeof setTimeout> | undefined;
    const pruefe = async () => {
      clearTimeout(takt);
      const ja = document.visibilityState === 'visible' && (await erreichbar());
      if (fertig) return;
      if (!ja) {
        takt = setTimeout(pruefe, 10_000);
        return;
      }
      setDa(true);
      fertig = true;
      // Die Lampe geht erst an, dann öffnet sich die Seite
      if (!eigeneAdresse()) setTimeout(() => window.location.reload(), 1600);
    };
    takt = setTimeout(pruefe, eigeneAdresse() ? 0 : 3000);
    const gleich = () => void (fertig || pruefe());
    window.addEventListener('online', gleich);
    document.addEventListener('visibilitychange', gleich);
    return () => {
      fertig = true;
      clearTimeout(takt);
      window.removeEventListener('online', gleich);
      document.removeEventListener('visibilitychange', gleich);
    };
  }, []);
  return da;
}

/**
 * Die Moschee in der Tasche (Welle 20, D3): Ohne Netz steht man vor einer Nische, die Lampe darin ist aus. Unter ihr das nächste
 * Gebet, darunter die Zeiten von heute und morgen aus dem Vorrat und die Wege, die wirklich auf dem Gerät liegen. Ist heute nicht
 * mehr in den gespeicherten Zeiten, steht das da statt einer falschen Zeit.
 */
export function OfflineNische({
  tage,
  referenz,
  texte,
  kopf,
  knopf,
  lampe,
  wege,
  buch,
  pfadSure,
}: {
  tage: GebetszeitTag[];
  referenz: string;
  texte: OfflineTexte;
  kopf: ReactNode;
  knopf: ReactNode;
  lampe: ReactNode;
  wege: Weg[];
  /** Zeichnung vor den gespeicherten Suren */
  buch: ReactNode;
  pfadSure: string;
}) {
  const jetzt = useJetzt();
  const netz = useNetz();
  const eigen = useSyncExternalStore(nie, eigeneAdresse, () => true);
  const verzeichnis = useSyncExternalStore(
    nie,
    () => liesRoh(SPEICHER.offline),
    () => '',
  );
  const stelle = lies<Stelle>(
    useSyncExternalStore(
      nie,
      () => liesRoh(SPEICHER.weiterlesen),
      () => '',
    ),
  );
  // Was liegt wirklich im Vorrat? Der Browser darf ihn räumen, darum zählt nur, was er dort findet.
  const [vorrat, setVorrat] = useState<readonly string[]>([]);
  useEffect(() => {
    if (!('caches' in window)) return;
    let fort = false;
    const pfade = [...wege.map((w) => w.pfad), ...Object.keys(lies<object>(verzeichnis) ?? {})];
    Promise.all(pfade.map((p) => caches.match(p).then((r) => (r ? p : ''))))
      .then((da) => (fort ? undefined : setVorrat(da.filter(Boolean))))
      .catch(() => undefined);
    return () => {
      fort = true;
    };
  }, [wege, verzeichnis]);

  const { leiste } = texte;
  const blatt = tagesblatt(tage, referenz, jetzt, null);
  const drin = !jetzt || blatt?.heute.datum === berlinerDatum(jetzt);
  const naechstes = drin ? blatt?.naechstes : null;
  const zeit = naechstes && (naechstes.morgen ? blatt?.morgen : blatt?.heute)?.[naechstes.gebet];
  const rest = naechstes ? restzeit(naechstes.restMs) : null;
  const restText = rest ? `${rest.stunden ? `${rest.stunden}${leiste.dauer.std} ` : ''}${rest.minuten}${leiste.dauer.min}` : '–';
  const datum = (tag: GebetszeitTag) => leiste.datumszeilen?.[tag.datum] ?? tag.datum;
  const spalten = drin && blatt ? [blatt.heute, blatt.morgen].filter((t) => t !== undefined) : [];
  const letzter = tage.at(-1);

  const suren: Sure[] = Object.entries(lies<Record<string, { titel: string; zeit: number }>>(verzeichnis) ?? {})
    .filter(([pfad]) => vorrat.includes(pfad))
    .map(([pfad, e]) => ({ pfad, titel: e.titel, zeit: e.zeit }))
    .sort((a, b) => b.zeit - a.zeit);
  const weiter = stelle && suren.find((s) => s.pfad === pfadSure.replace('__s__', String(stelle.sure)));
  const zeilen = [
    ...(weiter && stelle
      ? [
          {
            pfad: `${weiter.pfad}#v${stelle.vers}`,
            titel: texte.weiterlesen,
            text: `${weiter.titel}, ${fuelle(texte.stelle, stelle as { sure: number; vers: number })}`,
            bild: buch,
          },
        ]
      : []),
    ...suren
      .filter((s) => s !== weiter)
      .slice(0, 4)
      .map((s) => ({ pfad: s.pfad, titel: s.titel, text: texte.gespeichert, bild: buch })),
    ...wege.filter((w) => netz || vorrat.includes(w.pfad)),
  ];

  return (
    <div data-netz={netz ? 'da' : 'fehlt'} className="offline-raum">
      <section className="offline-wand bg-licht-1 text-licht-text">
        <div className="offline-kopf">
          {kopf}
          {/* Die gute Nachricht nimmt den Platz des Satzes ein: nichts rückt */}
          <p
            role="status"
            className={klassen('max-w-text text-20 leading-snug text-pretty max-md:min-h-[2lh] md:text-24', netz && 'font-bold')}
          >
            {netz ? (eigen ? texte.da : texte.zurueck) : texte.dabei}
          </p>
          {knopf}
        </div>
        <div data-taglicht className="offline-nische">
          <div className="offline-bogen bogenform">
            <div className="offline-rueckwand bogenform">
              <span aria-hidden className="offline-schein" />
              {lampe}
            </div>
          </div>
          <div className="offline-zeit text-weiss">
            {drin && (naechstes || !jetzt) ? (
              <>
                <p className="text-18 font-bold text-gold md:text-20">{leiste.naechstes}</p>
                <p className="font-display text-30 leading-tight font-bold md:text-36">{naechstes ? leiste.namen[naechstes.gebet] : ' '}</p>
                <p className="offline-ziffern font-display font-bold tabular-nums">{zeit ?? ZEIT_PLATZHALTER}</p>
                <p className="text-18 leading-snug md:text-20">
                  {(naechstes?.morgen ? leiste.verbleibtMorgen : leiste.verbleibt).replace('{zeit}', restText)}
                </p>
              </>
            ) : (
              <p className="max-w-[18rem] text-20 leading-snug font-bold text-balance md:text-24">
                {letzter ? texte.bis.replace('{datum}', datum(letzter)) : null}
              </p>
            )}
          </div>
        </div>
      </section>
      <div className="offline-boden">
        {spalten.length ? (
          <section aria-labelledby="offline-zeiten" className="flex min-w-0 flex-col gap-4">
            <h2 id="offline-zeiten" className="text-display-2 font-bold text-balance">
              {texte.zeiten}
            </h2>
            <table className="offline-tafel tabular-nums">
              <thead>
                <tr>
                  <td />
                  {spalten.map((tag, i) => (
                    <th key={tag.datum} scope="col">
                      {jetzt ? <span className="block font-display text-20 md:text-24">{i ? texte.morgen : texte.heute}</span> : null}
                      <span className="block text-16 leading-tight font-normal text-tinte-2 md:text-18">{datum(tag)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GEBETE.map((g) => (
                  <tr key={g}>
                    <th scope="row">{leiste.namen[g]}</th>
                    {spalten.map((tag, i) => {
                      const ist = naechstes?.gebet === g && naechstes.morgen === i > 0;
                      return (
                        <td key={tag.datum} aria-current={ist ? 'time' : undefined}>
                          <span className={klassen(ist && 'offline-gleich')}>
                            {ist ? <Achtstern aria-hidden className="size-4 text-gold" /> : null}
                            {tag[g]}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {leiste.hinweis ? (
              <p className="flex items-center gap-2 text-18 text-tinte-2">
                <Info aria-hidden className="size-5 shrink-0" />
                {leiste.hinweis}
              </p>
            ) : null}
          </section>
        ) : null}
        {zeilen.length ? (
          <section aria-labelledby="offline-auch" className="flex min-w-0 flex-col gap-4">
            <h2 id="offline-auch" className="text-display-2 font-bold text-balance">
              {texte.auch}
            </h2>
            <ul className="flex flex-col border-b-2 border-tinte">
              {zeilen.map((z) => (
                <li key={z.pfad} className="border-t-2 border-tinte">
                  <a href={z.pfad} className="offline-weg">
                    <span aria-hidden className="offline-ding">
                      {z.bild}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-display text-24 leading-tight font-bold md:text-30">{z.titel}</span>
                      <span className="text-18 leading-snug text-tinte-2">{z.text}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-7 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
