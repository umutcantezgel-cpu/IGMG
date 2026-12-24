'use client';

import { useEffect, useState } from 'react';
import { abweichung, messeVersatz, RICHTIG_MS } from '@/lib/zeit/abgleich';

const berlin = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23',
});
/** Sekunden seit Mitternacht in Berlin */
const sekunden = (ms: number) =>
  berlin
    .format(ms)
    .split(':')
    .reduce((s, teil) => s * 60 + Number(teil), 0);

/**
 * Zifferblatt mit zwei Zeigerpaaren (Welle 24): grau die Uhr dieses Geräts, gold die des Servers. Das goldene steht zuerst auf der
 * Gerätezeit und schwingt nach der Messung an seinen Platz. Darunter steht dasselbe als Satz; umgerechnet wird nichts.
 */
export function Zeitmeister({
  sprache,
  texte,
}: {
  sprache: string;
  texte: { laeuft: string; richtig: string; nach: string; vor: string; folge: string; ohne: string; genau: string };
}) {
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [versatz, setVersatz] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    let da = true;
    void messeVersatz().then((v) => da && setVersatz(v));
    const takt = window.setInterval(() => setJetzt(Date.now()), 1000);
    return () => {
      da = false;
      window.clearInterval(takt);
    };
  }, []);

  const geraet = sekunden(jetzt);
  // Der kürzere Weg über Mitternacht, damit der Zeiger nicht einmal rundherum läuft
  const abstand = versatz ? ((((sekunden(jetzt + versatz) - geraet + 43_200) % 86_400) + 86_400) % 86_400) - 43_200 : 0;
  const satz = () => {
    if (versatz === undefined) return texte.laeuft;
    if (versatz === null) return texte.ohne;
    if (Math.abs(versatz) < RICHTIG_MS) return texte.richtig;
    const { zahl, einheit } = abweichung(versatz);
    const dauer = new Intl.NumberFormat(sprache, { style: 'unit', unit: einheit, unitDisplay: 'long' }).format(zahl);
    return (versatz > 0 ? texte.nach : texte.vor).replaceAll('{dauer}', dauer);
  };
  const falsch = typeof versatz === 'number' && Math.abs(versatz) >= RICHTIG_MS;
  return (
    <div className="flex items-center gap-5 md:gap-7">
      <svg viewBox="-100 -100 200 200" aria-hidden="true" className="size-32 shrink-0 md:size-36">
        <circle r="98" className="fill-gruen-950" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={i % 3 ? 'M0-88V-80' : 'M0-88V-74'}
            transform={`rotate(${i * 30})`}
            className={i % 3 ? 'stroke-gruen-100/60' : 'stroke-gold'}
            strokeWidth={i % 3 ? 3 : 5}
          />
        ))}
        <Zeiger s={geraet} className="stroke-gruen-100/60" breite={9} />
        {versatz === null ? null : (
          <g className="motion-safe:[&_path]:transition-transform motion-safe:[&_path]:duration-600 motion-safe:[&_path]:ease-eintritt">
            <Zeiger s={geraet + abstand} className="stroke-gold" breite={4.5} />
          </g>
        )}
        <circle r="6" className="fill-gold" />
      </svg>
      <div role="status" className="flex min-w-0 flex-col gap-1">
        <p className="font-display text-24 leading-tight font-bold text-balance">{satz()}</p>
        {falsch ? <p className="text-18">{texte.folge}</p> : null}
        {typeof versatz === 'number' ? <p className="text-16 text-tinte-2">{texte.genau}</p> : null}
      </div>
    </div>
  );
}

function Zeiger({ s, breite, className }: { s: number; breite: number; className: string }) {
  return (
    <>
      <path d="M0 8V-44" style={{ transform: `rotate(${s / 120}deg)` }} className={className} strokeWidth={breite} strokeLinecap="round" />
      <path d="M0 8V-68" style={{ transform: `rotate(${s / 10}deg)` }} className={className} strokeWidth={breite} strokeLinecap="round" />
    </>
  );
}
