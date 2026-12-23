import { type CSSProperties, Fragment, memo, type ReactNode } from 'react';
import { GLASUREN, type Glasur, qrInhalt } from '@/lib/druckwerkstatt/angaben';
import {
  AUSSEN,
  BESCHNITT,
  BLATT,
  falze,
  FALZ,
  type Falzblatt,
  type FaltblattAngaben,
  FARBWELT,
  grundschrift,
  INNEN,
  listenzeilen,
  MARKENRAND,
  PUNKTE,
  textbreite,
  titelmass,
  type Zunge,
  zungen,
  zusammen,
  zweitfarbe,
} from '@/lib/druckwerkstatt/faltblatt';
import { klassen } from '@/lib/klassen';
import { e, kasten, Seite } from '../mass';
import { Papierwand } from '../Papierwand';
import { Qr } from '../QrSchild';
import { setzeEin, type Texte } from '../texte';
import { Innenraum, NISCHE } from './Innenraum';
import { Tor } from './Tor';
import { ZEICHEN, Zeichen } from './Zeichen';

/** Hier beginnen die Steinstufen, die unten über alle drei Außenseiten laufen */
const STUFE = 201;
const RAND = 8;

type Angaben = { a: FaltblattAngaben; website: string; id: string };
const farben = (g: Glasur): CSSProperties =>
  ({
    '--grund': `var(--color-${GLASUREN[g].grund})`,
    '--schrift': `var(--color-${GLASUREN[g].schrift})`,
    '--akzent': `var(--color-${zweitfarbe(GLASUREN[g].schrift)})`,
    '--akzent-gross': `var(--color-${GLASUREN[g].akzent})`,
  }) as CSSProperties;

/** Text in den gewählten Sprachen untereinander, die zweite in der Akzentfarbe */
function Doppelt({
  a,
  von,
  als: Als = 'p',
  klasse,
}: {
  a: FaltblattAngaben;
  von: (z: Zunge) => string;
  als?: 'p' | 'span';
  klasse?: string;
}) {
  return zungen(a.sprache).map((z, i) =>
    von(z).trim() ? (
      <Als key={z} lang={z} className={klassen(klasse, i > 0 && 'dw-falt-zweit')}>
        {von(z).trim()}
      </Als>
    ) : null,
  );
}

function Stufen() {
  return <div className="dw-falt-stufen" style={kasten(-BESCHNITT, STUFE, 100 + 2 * BESCHNITT, BLATT.h - STUFE + BESCHNITT)} />;
}

function Titelseite({ a, id }: Angaben) {
  const g = FARBWELT[a.glasur].titel;
  const alle = zungen(a.sprache);
  const k = 0.17;
  const oben = STUFE - 720 * k;
  const breite = FALZ.titel - 2 * RAND;
  const kopf = RAND + 4.5 + 5.7 * (1 + alle.length);
  const platz = oben - 5 - kopf;
  const [erste, zweite] = alle.map((z) => a[z].titel);
  const gross = titelmass(erste!, breite, zweite ? platz * 0.68 : platz, 30, 7, zweite ? 2 : 3);
  return (
    <div className="dw-falt-seite" style={farben(g)}>
      <div className="dw-falt-kopf" style={{ ...kasten(RAND, RAND, breite, kopf - RAND), fontSize: e(4.7) }}>
        <p>{a.name}</p>
        <Doppelt a={a} von={(z) => a[z].haus} />
      </div>
      <div className="dw-falt-titel" style={{ ...kasten(RAND, kopf, breite, platz), fontSize: e(gross) }}>
        <p lang={alle[0]}>{erste}</p>
        {zweite ? (
          <p lang="tr" className="dw-falt-zweit" style={{ fontSize: e(Math.min(gross, titelmass(zweite, breite, platz * 0.3, 30, 6, 1))) }}>
            {zweite}
          </p>
        ) : null}
      </div>
      <Stufen />
      <svg viewBox="-12 0 504 720" aria-hidden="true" style={kasten(FALZ.titel / 2 - 252 * k, oben, 504 * k, 720 * k)}>
        <Tor id={`${id}-tor`} offen={a.tor === 'offen'} />
      </svg>
    </div>
  );
}

function Klappe({ a, id }: Angaben) {
  const g = FARBWELT[a.glasur].klappe;
  const alle = zungen(a.sprache);
  const breite = FALZ.klappe - 2 * RAND;
  const zwei = alle.length > 1;
  const titel = titelmass(a[alle[0]!].erstTitel, breite, zwei ? 26 : 46, 20, 6, zwei ? 2 : 4);
  const saetze = ZEICHEN.map((was, i) => ({ was, text: (z: Zunge) => listenzeilen(a[z].erst.replaceAll(';', ','), 3)[i]?.haupt ?? '' }));
  const satz = Math.min(
    ...saetze.map((s) =>
      grundschrift(
        alle.map((z) => ({ text: s.text(z) })),
        breite - 32,
        30,
        5.2,
        2.9,
      ),
    ),
  );
  return (
    <div className="dw-falt-seite" style={farben(g)}>
      <div className="dw-falt-spalte" style={kasten(RAND, RAND + 1, breite, STUFE - RAND - 7)}>
        <div className="dw-falt-titel">
          {alle.map((z, i) => (
            <p
              key={z}
              lang={z}
              className={i ? 'dw-falt-zweit' : undefined}
              style={{ fontSize: e(i ? Math.min(titel * 0.72, titelmass(a[z].erstTitel, breite, 16, 20, 5, 2)) : titel) }}
            >
              {a[z].erstTitel}
            </p>
          ))}
        </div>
        <ul className="dw-falt-bilder" style={{ fontSize: e(satz) }}>
          {saetze
            .filter((s) => alle.some((z) => s.text(z)))
            .map((s) => (
              <li key={s.was}>
                <Zeichen id={`${id}-${s.was}`} was={s.was} grund="zypresse" rahmen={g === 'gold' ? 'gruen-950' : 'gold'} />
                <div>
                  <Doppelt a={a} von={s.text} />
                </div>
              </li>
            ))}
        </ul>
        <div
          className="dw-falt-schluss"
          style={{
            fontSize: e(
              grundschrift(
                alle.map((z) => ({ text: a[z].schluss, fett: true })),
                breite,
                zwei ? 26 : 24,
                5,
                2.9,
              ),
            ),
          }}
        >
          <Doppelt a={a} von={(z) => a[z].schluss} />
        </div>
      </div>
      <Stufen />
    </div>
  );
}

function Rueckseite({ a, website }: Angaben) {
  const g = FARBWELT[a.glasur].ruecken;
  const breite = FALZ.ruecken - 2 * RAND;
  const kachel = (FALZ.ruecken + 2 * BESCHNITT) / 3;
  const inhalt = qrInhalt({ ziel: a.qr, adresse: '', netz: '', passwort: '' }, website);
  const wand = kachel * 2.5 + BESCHNITT;
  return (
    <div className="dw-falt-seite" style={farben(g)}>
      <div style={kasten(-BESCHNITT, -BESCHNITT, FALZ.ruecken + 2 * BESCHNITT, wand)}>
        <Papierwand
          breite={FALZ.ruecken + 2 * BESCHNITT}
          hoehe={wand}
          kachel={kachel}
          ursprung={[kachel / 2, 0]}
          glasur={g}
          kante="unten"
          className="block size-full"
        />
      </div>
      <div className="dw-falt-spalte dw-falt-absender" style={kasten(RAND, wand + 2, breite, STUFE - wand - 9)}>
        <div>
          <p className="dw-falt-name" style={{ fontSize: e(titelmass(a.name || ' ', breite, 13, 13, 6, 1)) }}>
            {a.name}
          </p>
          {zungen(a.sprache).map((z, i) => (
            <p key={z} lang={z} className={klassen('dw-falt-haus', i > 0 && 'dw-falt-zweit')}>
              {a[z].haus}
            </p>
          ))}
          <div className="dw-falt-anschrift">
            {a.adresse.trim() ? <p className="whitespace-pre-line">{a.adresse.trim()}</p> : null}
            {a.telefon.trim() ? <p>{a.telefon.trim()}</p> : null}
          </div>
        </div>
        {inhalt ? (
          <div className="dw-falt-qr">
            <Qr text={inhalt.code} className="dw-falt-code" rand={4} />
            <p style={{ fontSize: e(Math.min(5.8, breite / (inhalt.lesbar.length * 0.56))) }}>{inhalt.lesbar}</p>
          </div>
        ) : null}
      </div>
      <Stufen />
    </div>
  );
}

/** Adressen dürfen nur nach einem Punkt, einem Schrägstrich oder dem @ umbrechen */
const umbrechbar = (adresse: string): ReactNode =>
  adresse.split(/(?<=[./@])/).map((teil, i) => (
    <Fragment key={i}>
      {i ? <wbr /> : null}
      {teil}
    </Fragment>
  ));

/** Satzspiegel der drei Teppichplätze; das Bild darunter zeichnet `Innenraum` */
const SPIEGEL = { oben: NISCHE.y / 10 + 13.5, b: NISCHE.b / 10 - 14, unten: NISCHE.unten / 10 - 6 };
const HOCH = SPIEGEL.unten - SPIEGEL.oben;

function Teppichplatz({ blatt, a, website }: Angaben & { blatt: Falzblatt }) {
  const i = INNEN.findIndex((x) => x.blatt === blatt);
  const alle = zungen(a.sprache);
  const zwei = alle.length > 1;
  const b = SPIEGEL.b;
  const titel = { titel: 'gruss', ruecken: 'mitteTitel', klappe: 'wegTitel' } as const;
  // Alle drei Überschriften in einer Größe, damit die Zeilen über die Falze hinweg auf einer Höhe stehen
  const gross = Math.min(...Object.values(titel).map((k) => titelmass(a[alle[0]!][k], b, zwei ? 9.5 : 22, 14, 5, zwei ? 1 : 2)));
  const klein = Math.min(...Object.values(titel).map((k) => titelmass(a.tr[k], b, 7.5, gross * 0.8, 5, 1)));
  const kopf = zwei ? gross + klein + 5 : gross * (blatt === 'titel' && !zwei ? 1 : 2) + 4;
  const platz = HOCH - kopf;
  const inhalt = {
    titel: () => {
      const s = grundschrift(
        alle.map((z, n) => ({ text: a[z].text, davor: n ? 0.6 : 0 })),
        b,
        platz - (zwei ? 20 : 16),
        5.6,
        2.9,
      );
      return (
        <>
          <div className="dw-falt-fliess" style={{ fontSize: e(s) }}>
            <Doppelt a={a} von={(z) => a[z].text} />
          </div>
          <div className="dw-falt-klein">
            <Doppelt a={a} von={(z) => a[z].hinweis} />
          </div>
        </>
      );
    },
    ruecken: () => {
      const listen = alle.map((z) => listenzeilen(a[z].mitte, PUNKTE));
      const [erste = [], zweite = []] = listen;
      const punkte = erste.map((p, n) => [p, zweite[n]].filter((x) => x !== undefined));
      const wenige = punkte.length < 5;
      const s = grundschrift(
        punkte.flatMap((p, n) =>
          p.flatMap((z, m) => [
            { text: z.haupt, fett: true, davor: n && !m ? (wenige ? 1.1 : 0.62) : 0, zeile: 1.2, mal: m ? 0.88 : 1 },
            { text: z.zusatz, mal: 0.72, zeile: 1.25 },
          ]),
        ),
        b,
        platz,
        8,
        2.9,
      );
      return (
        <ul className="dw-falt-punkte" data-wenige={wenige || undefined} style={{ fontSize: e(s) }}>
          {punkte.map((p, n) => (
            <li key={n}>
              {p.map((z, m) => (
                <div key={m} lang={alle[m]} className={m ? 'dw-falt-zweit' : undefined}>
                  <strong>{z.haupt}</strong>
                  {z.zusatz ? <small>{z.zusatz}</small> : null}
                </div>
              ))}
            </li>
          ))}
        </ul>
      );
    },
    klappe: () => {
      const listen = alle.map((z) => listenzeilen(a[z].zeiten, 7));
      const netz = website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
      const wege = [a.telefon.trim(), a.email.trim(), netz].filter(Boolean);
      const adresse = a.adresse.trim();
      // Tag und Uhrzeit stehen nebeneinander, ohne im Wort umzubrechen
      const nebeneinander = (listen[0] ?? []).map((z, n) => {
        const tage = listen.flatMap((l) => (l[n]?.haupt ?? '').split(/\s+/));
        return (b - 5) / (Math.max(...tage.map((w) => textbreite(w))) + textbreite(z.zusatz, true));
      });
      const passend = grundschrift(
        [
          { text: adresse, fett: true, mal: 1.1, zeile: 1.2 },
          ...(listen[0] ?? []).flatMap((z, n) => [
            { text: z.haupt, davor: n ? 0.45 : 1.2, breite: b * 0.55 },
            { text: listen[1]?.[n]?.haupt ?? '', breite: b * 0.55 },
          ]),
          ...wege.map((w, n) => ({ text: w, davor: n ? 0.1 : 1.6 })),
        ],
        b,
        platz,
        5.6,
        2.9,
      );
      const s = Math.max(2.9, Math.min(passend, ...nebeneinander));
      return (
        <div className="dw-falt-weg" style={{ fontSize: e(s) }}>
          {adresse ? <p className="dw-falt-adresse">{adresse}</p> : null}
          {listen[0]?.length ? (
            <dl>
              {listen[0].map((z, n) => (
                <div key={n}>
                  <dt>
                    {alle.map((zunge, m) => (
                      <span key={zunge} lang={zunge} className={klassen('block', m > 0 && 'dw-falt-zweit')}>
                        {zusammen(listen[m]?.[n]?.haupt ?? '')}
                      </span>
                    ))}
                  </dt>
                  <dd>{z.zusatz}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div>
            {wege.map((w) => (
              <p key={w}>{umbrechbar(w)}</p>
            ))}
          </div>
        </div>
      );
    },
  };
  return (
    <div
      className="dw-falt-spalte"
      style={{ ...farben(FARBWELT[a.glasur].nischen[i as 0 | 1 | 2]), ...kasten((FALZ[blatt] - b) / 2, SPIEGEL.oben, b, HOCH) }}
    >
      <div className="dw-falt-titel">
        {alle.map((z, n) => (
          <p key={z} lang={z} className={n ? 'dw-falt-zweit' : undefined} style={{ fontSize: e(n ? klein : gross) }}>
            {a[z][titel[blatt]]}
          </p>
        ))}
      </div>
      {inhalt[blatt]()}
    </div>
  );
}

/** Zeichnung der Innenseite: ganz mit Beschnitt oder nur der Teil eines Blattes */
const Bild = memo(function Bild({ id, glasur, x, b, rand }: { id: string; glasur: Glasur; x: number; b: number; rand: number }) {
  return (
    <svg
      viewBox={[(x - rand) * 10, -rand * 10, (b + 2 * rand) * 10, (BLATT.h + 2 * rand) * 10].join(' ')}
      aria-hidden="true"
      style={kasten(-rand, -rand, b + 2 * rand, BLATT.h + 2 * rand)}
    >
      <Innenraum id={id} welt={FARBWELT[glasur]} />
    </svg>
  );
});

const AUSSENSEITE = { titel: Titelseite, klappe: Klappe, ruecken: Rueckseite } as const;
/** Eine Außenseite für sich, z. B. für die gefaltete Vorschau */
export function AussenBlatt({ blatt, ...rest }: Angaben & { blatt: Falzblatt }) {
  const Blatt = AUSSENSEITE[blatt];
  return <Blatt {...rest} />;
}
/** Eine Innenseite für sich, mit ihrem Teil des Bildes */
export function InnenBlatt({ blatt, ...rest }: Angaben & { blatt: Falzblatt }) {
  const feld = INNEN.find((x) => x.blatt === blatt)!;
  return (
    <>
      <Bild id={rest.id} glasur={rest.a.glasur} x={feld.x} b={feld.b} rand={0} />
      <Teppichplatz blatt={blatt} {...rest} />
    </>
  );
}

/** Schnittmarken an den Ecken und gestrichelte Falzmarken, alle außerhalb des Beschnitts */
function Marken({ falz, text }: { falz: readonly number[]; text: string }) {
  const [r, b, u] = [MARKENRAND, MARKENRAND + BLATT.b, MARKENRAND + BLATT.h];
  const [von, bis] = [r - BESCHNITT - 1, 2.5];
  const ecken = [r, b].map((x) => `M${x} ${bis}V${von}M${x} ${u + r - bis}V${u + r - von}`).join('');
  const seiten = [r, u].map((y) => `M${bis} ${y}H${von}M${b + r - bis} ${y}H${b + r - von}`).join('');
  return (
    <>
      <svg viewBox={`0 0 ${b + r} ${u + r}`} aria-hidden="true" className="dw-marken dw-falt-marken">
        <path d={ecken + seiten} />
        <path d={falz.map((x) => `M${r + x} ${bis}V${von}M${r + x} ${u + r - bis}V${u + r - von}`).join('')} strokeDasharray="1.2 0.8" />
      </svg>
      <p className="dw-falt-markentext" style={kasten(r + 4, 3.2, 90, 4)}>
        {text}
      </p>
    </>
  );
}

function Druckseite({
  a,
  falz,
  titel,
  texte: t,
  children,
}: {
  a: FaltblattAngaben;
  falz: readonly number[];
  titel: string;
  texte: Texte['faltblatt'];
  children: ReactNode;
}) {
  const druckerei = a.papier === 'druckerei';
  const rand = druckerei ? MARKENRAND : 0;
  const mass = setzeEin(t.marken.mass, Object.fromEntries(falz.map((x, i) => [`x${i + 1}`, x.toLocaleString('de-DE')])));
  return (
    <Seite lage={druckerei ? 'bogen' : 'quer'}>
      <div data-taglicht className="dw-falt" data-beschnitt={druckerei || undefined} style={kasten(rand, rand, BLATT.b, BLATT.h)}>
        {children}
      </div>
      {druckerei ? <Marken falz={falz} text={`${titel} · ${mass}`} /> : null}
      {/* Nur am Bildschirm: Hier wird gefaltet */}
      {falz.map((x) => (
        <div key={x} className="dw-falt-hilfe" style={kasten(rand + x, rand, 0, BLATT.h)} />
      ))}
    </Seite>
  );
}

/** Die beiden Druckseiten: außen und innen */
export function faltblattSeiten(a: FaltblattAngaben, website: string, t: Texte['faltblatt']) {
  return [
    <Druckseite key="0" a={a} falz={falze(AUSSEN)} titel={t.marken.aussen} texte={t}>
      {AUSSEN.map(({ blatt, x, b }, i) => (
        // Die äußeren Blätter reichen bis in den Beschnitt, an den Falzen schneidet das Nachbarblatt ab
        <div
          key={blatt}
          className="dw-falt-blatt"
          data-rand={i === 0 ? 'links' : i === 2 ? 'rechts' : undefined}
          style={kasten(x, 0, b, BLATT.h)}
        >
          <AussenBlatt blatt={blatt} a={a} website={website} id={`druck-${blatt}`} />
        </div>
      ))}
    </Druckseite>,
    <Druckseite key="1" a={a} falz={falze(INNEN)} titel={t.marken.innen} texte={t}>
      <Bild id="druck-innen" glasur={a.glasur} x={0} b={BLATT.b} rand={BESCHNITT} />
      {INNEN.map(({ blatt, x, b }) => (
        <div key={blatt} style={kasten(x, 0, b, BLATT.h)}>
          <Teppichplatz blatt={blatt} a={a} website={website} id="" />
        </div>
      ))}
    </Druckseite>,
  ];
}
