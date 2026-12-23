'use client';

import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { briefdatum, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { e, kasten, Seite } from './mass';
import { Papierwand } from './Papierwand';

/** Angaben der Gemeinde aus Kontaktdaten, Impressum und Einstellungen; was dort fehlt, ist `null` und bleibt weg */
export type Absender = {
  name: string;
  adresse: string | null;
  telefon: string | null;
  email: string | null;
  website: string | null;
  register: string | null;
  vertretung: string | null;
  bank: { empfaenger: string; iban: string; bic: string | null } | null;
};
export type BriefTexte = { telefon: string; email: string; website: string; datum: string; iban: string; bic: string; vertretung: string };

/** DIN 5008 Form B: Anschriftfeld ab 45 mm, Falzmarken bei 105 und 210 mm, Lochmarke in der Mitte */
const LINKS = 25;
const SPALTE = 165;
const OBEN = 45;
const TEXTHOEHE = 212;
const LUECKE = 20;
/** Der Brieftext beginnt unter Anschrift und Informationsblock */
const VORLAUF = 98.5 - OBEN;
export const BRIEF_SEITEN = 6;

function Brieftext({ a, blatt }: { a: Zustand['briefbogen']; blatt: number }) {
  return (
    <div
      className="dw-brieftext"
      style={{ ...kasten(0, 0, SPALTE, TEXTHOEHE), columnGap: e(LUECKE), translate: `calc(var(--e) * ${-blatt * (SPALTE + LUECKE)}) 0` }}
    >
      <div style={{ height: e(VORLAUF) }} />
      {a.betreff.trim() ? <p className="dw-betreff">{a.betreff}</p> : null}
      <p>{a.text}</p>
    </div>
  );
}

/** Misst unsichtbar in echter Größe, wie viele Seiten der Text braucht */
export function Briefmass({ a, onSeiten }: { a: Zustand['briefbogen']; onSeiten: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const text = ref.current?.querySelector('.dw-brieftext');
    if (!text) return;
    const miss = () => {
      const eine = text.clientWidth / SPALTE;
      onSeiten(Math.min(BRIEF_SEITEN, Math.max(1, Math.round((text.scrollWidth / eine + LUECKE) / (SPALTE + LUECKE)))));
    };
    miss();
    void document.fonts.ready.then(miss);
  }, [a.text, a.betreff, onSeiten]);
  return (
    <div ref={ref} aria-hidden inert className="dw-messen print:hidden">
      <Brieftext a={a} blatt={0} />
    </div>
  );
}

export function Briefseite({
  a,
  blatt = 0,
  seiten = 1,
  absender: s,
  texte: t,
}: {
  a: Zustand['briefbogen'];
  blatt?: number;
  seiten?: number;
  absender: Absender;
  texte: BriefTexte;
}) {
  const info = [
    [t.telefon, s.telefon],
    [t.email, s.email],
    [t.website, s.website],
    [t.datum, a.mitText ? briefdatum(a.datum) : ''],
  ].filter((z): z is [string, string] => Boolean(z[1]));
  const fuss = [
    [s.name, s.adresse, s.register],
    [s.telefon, s.email, s.website],
    s.bank ? [s.bank.empfaenger, `${t.iban} ${s.bank.iban}`, s.bank.bic && `${t.bic} ${s.bank.bic}`] : [],
    s.vertretung ? [t.vertretung, s.vertretung] : [],
  ].map((spalte) => spalte.filter(Boolean));
  return (
    <div className="dw-brief" style={{ ...kasten(0, 0, 210, 297), '--grund': `var(--color-${KOPF[a.glasur]})` } as CSSProperties}>
      <Papierwand breite={SPALTE} hoehe={16.5} kachel={11} ursprung={[5.5, 0]} glasur={a.glasur} kante="unten" className="dw-briefband" />
      <p className="dw-briefname" style={kasten(LINKS, 27, SPALTE, 11)}>
        {s.name}
      </p>
      {blatt === 0 ? (
        <>
          <div style={kasten(LINKS, OBEN + 5, 80, 40)}>
            <p className="dw-ruecksendung">{s.adresse ? `${s.name} · ${s.adresse}` : ''}</p>
            {a.mitText ? <p className="dw-anschrift">{a.empfaenger}</p> : null}
          </div>
          <dl className="dw-info" style={kasten(125, OBEN + 5, 65, 45)}>
            {info.map(([name, wert]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{wert}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : null}
      {a.mitText ? (
        <div className="overflow-clip" style={kasten(LINKS, OBEN, SPALTE, TEXTHOEHE)}>
          <Brieftext a={a} blatt={blatt} />
        </div>
      ) : null}
      {a.marken ? (
        <svg viewBox="0 0 210 297" aria-hidden="true" className="dw-marken">
          <path d="M5 105h4M5 148.5h6M5 210h4" />
        </svg>
      ) : null}
      {seiten > 1 ? (
        <p className="dw-seitenzahl" style={kasten(LINKS, 259, SPALTE, 5)}>
          {blatt + 1} / {seiten}
        </p>
      ) : null}
      <div className="dw-brieffuss" style={kasten(LINKS, 267, SPALTE, 20)}>
        {fuss
          .filter((spalte) => spalte.length)
          .map((spalte, i) => (
            <p key={i}>
              {spalte.map((z, j) => (
                <span key={j}>{z}</span>
              ))}
            </p>
          ))}
      </div>
    </div>
  );
}
const KOPF = {
  zypresse: 'zypresse',
  salbei: 'salbei',
  koralle: 'koralle',
  nacht: 'gruen-950',
  gold: 'gold-tief',
  minze: 'zypresse',
} as const;

export function briefbogenSeiten(a: Zustand['briefbogen'], seiten: number, absender: Absender, texte: BriefTexte) {
  const n = a.mitText ? seiten : 1;
  return Array.from({ length: n }, (_, i) => (
    <Seite key={i}>
      <Briefseite a={a} blatt={i} seiten={n} absender={absender} texte={texte} />
    </Seite>
  ));
}
