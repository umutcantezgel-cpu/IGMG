import '@/app/gestaltung/start.css';
import '@/app/gestaltung/torweg.css';
import '@/app/gestaltung/torerwacht.css';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Hausfluegel } from '@/components/konto/Tuerszene';
import { Link } from '@/i18n/link';
import { kachel, stern } from '@/lib/ornament/geometrie';
import { TOR_SKRIPT } from './tor-merker';

/** Osmanischer Spitzbogen wie im Raumbild, unten gerade */
function kiel(x: number, y: number, b: number, h: number): string {
  const p = (u: number, v: number) => `${(x + u * b).toFixed(1)} ${(y + v * b).toFixed(1)}`;
  const u = (y + h).toFixed(1);
  return `M${x.toFixed(1)} ${u}V${(y + 0.475 * b).toFixed(1)}C${p(0, 0.31)} ${p(0.13, 0.2)} ${p(0.29, 0.1425)}C${p(0.4, 0.1)} ${p(0.47, 0.065)} ${p(0.5, 0)}C${p(0.53, 0.065)} ${p(0.6, 0.1)} ${p(0.71, 0.1425)}C${p(0.87, 0.2)} ${p(1, 0.31)} ${p(1, 0.475)}V${u}Z`;
}

/** Maße der Zeichnung; hinter der Türöffnung liegt HTML (`portal-tuer` in `gestaltung/start.css`, gleiche Zahlen wie in `TUER`) */
const FELD = { b: 480, h: 760 } as const;
const TUER = { x: 142, y: 444, b: 196, h: 276 } as const;
/** Umriss der Öffnung: derselbe Kielbogen wie `bogenform` (globals.css), auf die Tür gestreckt; so rechnet auch `torweg.mjs` */
const p = (u: number, v: number) => `${(TUER.x + (u * TUER.b) / 100).toFixed(2)} ${(TUER.y + (v * TUER.h) / 125).toFixed(2)}`;
const OEFFNUNG = `M${p(0, 125)}L${p(0, 46)}C${p(0, 30)} ${p(13, 19)} ${p(29, 13.5)}C${p(40, 9.7)} ${p(47, 6)} ${p(50, 0)}C${p(53, 6)} ${p(60, 9.7)} ${p(71, 13.5)}C${p(87, 19)} ${p(100, 30)} ${p(100, 46)}L${p(100, 125)}Z`;
const NISCHE = { x: 84, y: 116, b: 312, h: 604 } as const;
const REIHEN = [
  { n: 8, y: 372, glasur: 'salbei' },
  { n: 7, y: 334, glasur: 'weiss' },
  { n: 6, y: 296, glasur: 'gruen-700' },
  { n: 5, y: 256, glasur: 'minze' },
  { n: 4, y: 214, glasur: 'gold' },
  { n: 3, y: 168, glasur: 'zypresse' },
] as const;

/** Dieselben Bögen wie die Zellen einer Reihe, von rechts nach links als ein Zug */
function zacken(n: number): string {
  const b = NISCHE.b / n;
  const q = (u: number, v: number) => `${(-u * b).toFixed(1)} ${(v * b).toFixed(1)}`;
  return `c${q(0, -0.165)} ${q(0.13, -0.275)} ${q(0.29, -0.3325)}c${q(0.11, -0.0425)} ${q(0.18, -0.0775)} ${q(0.21, -0.1425)}c${q(0.03, 0.065)} ${q(0.1, 0.1)} ${q(0.21, 0.1425)}c${q(0.16, 0.0575)} ${q(0.29, 0.1675)} ${q(0.29, 0.3325)}`;
}
/**
 * Schleier für den Auftritt (`gestaltung/torerwacht.css`), je Reihe einer, von unten nach oben: der obere Teil der Nische bis auf
 * die Spitzen der Reihe darunter. Zeichenfläche 312 × 304 ab der Spitze der Nische.
 */
const SCHLEIER = REIHEN.map((_, i) => {
  const oben = `V148.2C0 96.7 40.6 62.4 90.5 44.5C124.8 31.2 146.6 20.3 156 0C165.4 20.3 187.2 31.2 221.5 44.5C271.4 62.4 312 96.7 312 148.2`;
  const darunter = REIHEN[i - 1];
  if (!darunter) return `M0 304${oben}V304Z`;
  const y = (darunter.y - 8 - NISCHE.y + (0.475 * NISCHE.b) / darunter.n).toFixed(1);
  return `M0 ${y}${oben}V${y}${zacken(darunter.n).repeat(darunter.n)}Z`;
});

/**
 * Taçkapı (ADR 0055, Welle 11): das hohe Tor osmanischer und seldschukischer Moscheen als Eingang der Website. Fliesenband im
 * Steinrahmen, darin die Nische mit treppenden Muqarnas-Zellen, unten die zweiflügelige Kündekâri-Tür. Sie steht einen Spalt
 * offen und geht beim Rollen auf (nur CSS, `portal-auf`); dahinter steht der Mihrab aus dem Raumbild weiter unten auf
 * derselben Seite (`use`, kein zweites Bild). Der Stein nimmt das Licht der Gebetszeit an. Die Tür ist ein Verweis in den
 * Gebetsraum (`/moschee-entdecken`), alles andere ist Bild.
 *
 * Der Stein hat ein echtes Loch in Bogenform, Tür und Raum liegen dahinter: So schneidet beim Gang durchs Tor nichts eine Form
 * aus (`gestaltung/torweg.css`). Masken und `clip-path` auf wachsenden Ebenen kosten den Browser bei jedem Bild ein Vielfaches.
 */
export async function Portal({
  modell = false,
}: {
  /** Im Entwurf für andere Moscheen: nur das Bild, ohne Auftritt und Verweis */ modell?: boolean;
}) {
  const t = await getTranslations('raum');
  const borte = kachel('acht', 40);
  const wand = kachel('acht', 52);
  return (
    <div className="portal print:hidden">
      {/* festes Skript ohne Nutzereingaben: Auftritt beim ersten Aufruf, vor dem ersten Zeichnen des Tors */}
      {modell ? null : <script dangerouslySetInnerHTML={{ __html: TOR_SKRIPT }} />}
      <div aria-hidden className="portal-tuer">
        <svg viewBox="1290 236 380 640" preserveAspectRatio="xMidYMax slice" className="portal-innen">
          <use href="#raum-mihrab" />
          <path d="M1290 770H1670V876H1290Z" className="fill-koralle" />
          <path d="M1290 788H1670M1290 858H1670" strokeWidth="5" className="stroke-gold" />
        </svg>
        <span className="portal-licht" />
        <Hausfluegel seite="links" id="portal" />
        <Hausfluegel seite="rechts" id="portal" />
      </div>
      <svg aria-hidden viewBox={`0 0 ${FELD.b} ${FELD.h}`} className="portal-bild absolute inset-0 size-full overflow-visible">
        <defs>
          <pattern id="portal-borte" width={borte.breite} height={borte.hoehe} patternUnits="userSpaceOnUse" x={20} y={20}>
            <rect width={borte.breite} height={borte.hoehe} className="fill-gruen-700" />
            {borte.flaechen.map((d, i) => (
              <path key={i} d={d} className={['fill-minze', 'fill-gold', 'fill-weiss'][i % 3]} />
            ))}
            <path d={borte.linien} fill="none" strokeWidth={1.8} className="stroke-weiss" />
          </pattern>
          <pattern id="portal-wand" width={wand.breite} height={wand.hoehe} patternUnits="userSpaceOnUse" x={6}>
            <rect width={wand.breite} height={wand.hoehe} className="fill-salbei" />
            {wand.flaechen.map((d, i) => (
              <path key={i} d={d} className={['fill-minze', 'fill-gold', 'fill-weiss'][i % 3]} />
            ))}
            <path d={wand.linien} fill="none" strokeWidth={2} className="stroke-weiss" />
          </pattern>
          {/* Zwei Wände je Zelle: eine im Licht, eine im Schatten */}
          <linearGradient id="portal-zelle">
            <stop offset=".5" stopColor="#fff" stopOpacity=".2" />
            <stop offset=".5" stopColor="#000" stopOpacity=".3" />
          </linearGradient>
          <linearGradient id="portal-tiefe" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity=".5" />
            <stop offset=".5" stopColor="#000" stopOpacity="0" />
          </linearGradient>
          <clipPath id="portal-bogen">
            <path d={kiel(NISCHE.x, NISCHE.y, NISCHE.b, NISCHE.h)} />
          </clipPath>
          {/* Alles außer der Türöffnung */}
          <clipPath id="portal-loch">
            <path d={`M-60-10H540V770H-60Z${OEFFNUNG}`} clipRule="evenodd" />
          </clipPath>
        </defs>
        {/*
          Stein mit Gesims, das Loch steht schon in der Form. Er liegt außerhalb der ausgeschnittenen Gruppe: So malt der Browser
          beides in ein Bild. Eine Ebene, die nur aus Ausgeschnittenem besteht, bekäme eine Maske und die kostet bei jedem Bild.
        */}
        <path d={`M-12 0H492V14H484V24H480V720H0V24H-4V14H-12Z${OEFFNUNG}`} fillRule="evenodd" className="portal-stein" />
        <path d="M-12 14H492M-4 24H484" strokeWidth="2.5" className="portal-fuge" />
        <g clipPath="url(#portal-loch)">
          {/* Fliesenband an drei Seiten zwischen zwei Goldleisten */}
          <path d="M17 41H463V720H17Z" className="fill-gold" />
          <path d="M20 44H460V720H20Z" fill="url(#portal-borte)" />
          <path d="M60 84H420V720H60Z" className="fill-gold" />
          <path d="M63 87H417V720H63Z" className="fill-gruen-950" />
          {/* Zwickel mit zwei Buckelsternen */}
          <path d={kiel(NISCHE.x - 9, NISCHE.y - 13, NISCHE.b + 18, NISCHE.h + 13)} className="fill-gold" />
          {[106, 374].map((x) => (
            <g key={x} transform={`translate(${x} 130)`}>
              <path d={stern(8, 27, 19)} className="fill-gold" />
              <path d={stern(8, 14, 9.6)} className="fill-kobalt" />
            </g>
          ))}

          <g clipPath="url(#portal-bogen)">
            <rect x={NISCHE.x} y={NISCHE.y} width={NISCHE.b} height={NISCHE.h} className="fill-gruen-950" />
            {[...REIHEN].reverse().map(({ n, y, glasur }) => {
              const b = NISCHE.b / n;
              return (
                <g key={y}>
                  {Array.from({ length: n }, (_, i) => {
                    const d = kiel(NISCHE.x + i * b + 1.5, y - 8, b - 3, 62);
                    return (
                      <g key={i}>
                        <path d={d} style={{ fill: `var(--color-${glasur})` }} />
                        <path d={d} fill="url(#portal-zelle)" strokeWidth="2.5" className="stroke-gold" />
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {/* Nischenwand unter den Zellen, dazu der Schatten der Laibung */}
            <rect x={NISCHE.x} y="424" width={NISCHE.b} height="300" fill="url(#portal-wand)" />
            <rect x={NISCHE.x} y="420" width={NISCHE.b} height="6" className="fill-gold" />
            <path d="M84 116H112V720H84ZM368 116H396V720H368Z" className="fill-gruen-950/35" />
            <rect x={NISCHE.x} y={NISCHE.y} width={NISCHE.b} height={NISCHE.h} fill="url(#portal-tiefe)" />
          </g>
          {/* Türbogen aus wechselnden Steinen */}
          <path d={kiel(124, 420, 232, 300)} className="portal-stein" />
          <path d={kiel(133, 432, 214, 296)} fill="none" strokeWidth="16" strokeDasharray="22 22" className="stroke-koralle" />
          {/* Säulchen am Rand der Nische */}
          {[72, 408].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M-7 300H7V704H-7Z" className="fill-salbei" />
              <path d="M-11 284H11L7 304H-7ZM-7 700H7L11 720H-11Z" className="fill-gold" />
            </g>
          ))}
        </g>
        {/* Zwei Stufen */}
        <path d="M-20 720H500V740H-20Z" className="portal-stein" />
        <path d="M-44 740H524V760H-44Z" className="portal-stein" />
        <path d="M-20 720H500M-44 740H524" strokeWidth="2.5" className="portal-fuge" />
      </svg>
      {modell
        ? null
        : SCHLEIER.map((d, i) => (
            <svg key={i} aria-hidden viewBox="0 0 312 304" className="torwacht-schleier" style={{ '--i': i } as CSSProperties}>
              <path d={d} />
            </svg>
          ))}
      {/* Licht auf den Stufen, gezeichnet statt ausgeschnitten */}
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="portal-schein">
        <linearGradient id="portal-lichtfall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-lampe)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-lampe)', stopOpacity: 0.4 }} />
        </linearGradient>
        <path d="M30 0H70L92 100H8Z" fill="url(#portal-lichtfall)" />
      </svg>
      {modell ? null : (
        <Link
          href={{ pathname: '/moschee-entdecken', hash: 'innen' }}
          data-tor="#raum-mihrab"
          aria-label={t('titel')}
          className="portal-weg"
        />
      )}
    </div>
  );
}
