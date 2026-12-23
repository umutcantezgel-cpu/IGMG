import type { CSSProperties } from 'react';
import { GLASUREN, HOECHSTENS, briefdatum, schriftImKasten, zeilen, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { stern } from '@/lib/ornament/stern';
import { e, kasten, Seite } from './mass';
import { Papierwand } from './Papierwand';

const RAND = 10;
const B = 190;
/** Elf ganze Sterne in der Breite, sechzehn in der Höhe: Das Band trifft an allen vier Ecken auf einen vollen Stern */
const K = B / 11;
const H = K * 16;
const INNEN = { b: B - 2 * K, h: H - 2 * K };
const f = (name: string) => `var(--color-${name})`;

/** Umlaufender Bogensaum einer Şemse: `n` halbe Kreise auf dem Radius `r` */
function bogensaum(n: number, r: number): string {
  const punkt = (i: number) => {
    const w = ((i * 360) / n - 90) * (Math.PI / 180);
    return `${(Math.cos(w) * r).toFixed(2)} ${(Math.sin(w) * r).toFixed(2)}`;
  };
  const br = (r * Math.sin(Math.PI / n) * 1.02).toFixed(2);
  return `M${punkt(0)}${Array.from({ length: n }, (_, i) => `A${br} ${br} 0 0 1 ${punkt(i + 1)}`).join('')}Z`;
}

/** Feine Strahlen (Tığ) um die Sonne: lange mit Tropfen, dazwischen kurze */
const TIG = Array.from({ length: 48 }, (_, i) => ({ dreh: i * 7.5, lang: i % 3 === 0 }));

/**
 * Şemse, die kleine Sonne auf dem ersten Blatt alter Handschriften: Bogensaum, zwei Sterne, feine Strahlen. In der Mitte ein
 * Achtstern oder ein Zeichen („1.“). Dekorativ.
 */
function Semse({ glasur, zeichen }: { glasur: Zustand['urkunde']['glasur']; zeichen: string }) {
  const grund = GLASUREN[glasur].grund;
  const zweite = grund === 'koralle' || grund === 'gold' ? 'kobalt' : 'koralle';
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className="absolute inset-0 size-full" strokeLinejoin="round">
      {TIG.map(({ dreh, lang }) => (
        <g key={dreh} transform={`rotate(${dreh})`} fill={f(lang ? grund : 'gold')} stroke={f(lang ? grund : 'gold')}>
          <path d={`M0-36V${lang ? -45 : -41.5}`} strokeWidth={0.45} />
          <path
            d={lang ? 'M0-49.4C1.3-47 1.3-45.6 0-44.4C-1.3-45.6-1.3-47 0-49.4Z' : 'M0-43.2C.8-42 .8-41.2 0-40.6C-.8-41.2-.8-42 0-43.2Z'}
            stroke="none"
          />
        </g>
      ))}
      <path d={bogensaum(24, 34)} fill={f('gold')} />
      <path d={bogensaum(24, 32.6)} fill={f(grund)} />
      <path d={stern(16, 32, 25.5)} fill="none" stroke={f('gold')} strokeWidth={0.8} />
      <path d={stern(16, 27.5, 21, -78.75)} fill={f('tuerkis-hell')} stroke={f('papier')} strokeWidth={0.6} />
      <path d={stern(16, 23, 18.6)} fill={f(zweite)} stroke={f('papier')} strokeWidth={0.6} />
      <path d={stern(8, 19.4, 14.85)} fill={f('gold')} />
      <path d={stern(8, 17.4, 13.3)} fill={f('papier')} />
      {zeichen ? null : <path d={stern(8, 10, 7.65)} fill={f(grund)} />}
    </svg>
  );
}

/** Eine Urkunde, A4 hoch: Fliesenband ringsum, oben die Sonne, darunter Titel, Name und Anlass */
export function Urkunde({ a, name, leer }: { a: Zustand['urkunde']; name: string; leer: string }) {
  const g = GLASUREN[a.glasur];
  const breit = INNEN.b - 20;
  const titel = a.titel.trim() || leer;
  const zeichen = [...a.zeichen.trim()].slice(0, 3).join('');
  const datum = briefdatum(a.datum);
  return (
    <div className="dw-urkunde" style={{ ...kasten(RAND, (297 - H) / 2, B, H), '--grund': f(g.grund) } as CSSProperties}>
      <Papierwand breite={B} hoehe={H} kachel={K} ursprung={[K / 2, K / 2]} glasur={a.glasur} className="absolute inset-0 size-full" />
      <div className="dw-urkunde-blatt" style={kasten(K, K, INNEN.b, INNEN.h)}>
        <div style={{ position: 'relative', width: e(88), height: e(88) }}>
          <Semse glasur={a.glasur} zeichen={zeichen} />
          {zeichen ? (
            <p className="dw-urkunde-zeichen" style={{ fontSize: e(zeichen.length > 2 ? 9 : 13) }}>
              {zeichen}
            </p>
          ) : null}
        </div>
        <p className="dw-urkunde-titel" style={{ fontSize: e(schriftImKasten(titel, breit, 34, 23, 9).mass) }}>
          {titel}
        </p>
        {a.zweit.trim() ? (
          <p className="dw-urkunde-zweit" lang="tr">
            {a.zweit}
          </p>
        ) : null}
        <p className="dw-urkunde-name" data-leer={!name || undefined} style={{ fontSize: e(schriftImKasten(name, breit, 34, 17, 8).mass) }}>
          {name}
        </p>
        <p className="dw-urkunde-text">{a.text}</p>
        {a.textZweit.trim() ? (
          <p className="dw-urkunde-text dw-urkunde-klein" lang="tr">
            {a.textZweit}
          </p>
        ) : null}
        <div className="dw-urkunde-fuss">
          {[
            [datum ? `${a.ort.trim()}${a.ort.trim() ? ', ' : ''}${datum}` : '', a.felder[0]],
            ['', a.felder[1]],
          ]
            .filter(([wert, feld]) => wert || feld?.trim())
            .map(([wert, feld], i) => (
              <p key={i}>
                <span>{wert}</span>
                <small>{feld}</small>
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}

export function urkundeSeiten(a: Zustand['urkunde'], leer: string) {
  const namen = zeilen(a.namen, HOECHSTENS.karten, 48);
  return (namen.length ? namen : ['']).map((name, i) => (
    <Seite key={i}>
      <Urkunde a={a} name={name} leer={leer} />
    </Seite>
  ));
}
