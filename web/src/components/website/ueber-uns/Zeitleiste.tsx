import '@/app/gestaltung/reise.css';
import { MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Achtstern } from '@/components/website/Icons';
import { Holzfeld } from '@/components/website/ornament/Holzfeld';
import { Text, textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { cn } from '@/lib/utils';
import type { UeberUnsInhalt } from '@/lib/validierung/seiteninhalte/ueber-uns';
import { Bild } from '../Bild';
import { ohneFotoVermerk } from './Bildflaeche';
import { Dachlinie, Hecke, Nachtsterne, Reisebild, Torblick, Torrahmen, Wegrand, Zuweg } from './Reisebilder';
import { SYMBOL } from './symbole';

type Eintrag = UeberUnsInhalt['zeitleiste'][number];

/**
 * Titel einer Station für die öffentliche Seite. Die Titel beginnen mit ihrer Jahresmarke („2019 - Umzug …“); ist diese
 * Marke noch ein Platzhalter der Gemeinde („[Jahr – von der Gemeinde] – Eröffnung …“), entfällt nur sie, der Titel bleibt
 * wörtlich. Jeder andere Platzhalter lässt den Satz entfallen (`ohnePlatzhalter`); leer heißt: Die Station erscheint nicht.
 */
export function stationsTitel(e: Eintrag, sprache: Sprache): { text: string; lang: string | undefined } {
  const w = textMitSprache(e.titel, sprache);
  return { text: ohnePlatzhalter(w.text.replace(/^\s*\[[^\]]*\]\s*[-–—]\s*/, '')), lang: w.lang };
}

/** Beginnt der Titel mit der Marke, die schon groß daneben steht, ist sie dort nur noch für Hilfstechnik da. */
function teileTitel(titel: string, marke: string): { vorne: string; titel: string } {
  const trenner = marke && titel.startsWith(marke) ? /^\s*[-–—]\s*/.exec(titel.slice(marke.length)) : null;
  if (!trenner) return { vorne: '', titel };
  const vorne = marke + trenner[0];
  return { vorne, titel: titel.slice(vorne.length) };
}

/** Kurze Wörter mit Bindestrich („Fatih-Moschee“) bleiben im großen Titel zusammen; der Text ändert sich nicht. */
function zusammen(titel: string) {
  return titel.split(/(\S+-\S+)/).map((teil, i) =>
    i % 2 && teil.length <= 14 ? (
      <span key={i} className="whitespace-nowrap">
        {teil}
      </span>
    ) : (
      teil
    ),
  );
}

/** Höhe des Bilds je Station (Anteil der größten): vom kleinen Haus bis zum Tor */
const HOEHE = { von: 0.8, bis: 0.98 };

/** Himmel über einer Station: Zwei Stationen lang ist Nacht, hinter der zweiten dämmert es, am Tor steht das volle Licht */
type Tageszeit = 'nacht' | 'daemmerung' | 'morgen' | 'tag';
function himmelUeber(i: number, letzte: number): Tageszeit {
  if (i === letzte) return 'tag';
  return letzte < 2 || i === 1 ? 'daemmerung' : i === 0 ? 'nacht' : i === 2 ? 'morgen' : 'tag';
}

/**
 * Gemalte Himmel übereinander, jeder so groß wie die Bühne. `ab` bis `voll`: wo er sich über den vorigen legt, `weg`: ab wo ihn der
 * nächste ganz deckt (Anteile des Wegs). Die Dämmerung ist links durchsichtig; dort steht noch die Schrift der dunklen Station
 * vor der Nacht, rechts kommt schon die nächste ins Helle. `schmal`: Am Telefon füllt eine Station die ganze Breite, darum zieht
 * die Dämmerung dort mit den Stationen durch (`zieht`), und der Morgen kommt erst, wenn die dunkle Station hinaus ist (`reise.css`).
 */
function himmelsfolge(n: number): { zeit: Tageszeit; style: CSSProperties }[] {
  const letzte = n - 1;
  const zeiten = Array.from({ length: n }, (_, i) => himmelUeber(i, letzte));
  const d = zeiten.lastIndexOf('daemmerung');
  const anteil = (i: number) => `${((i / Math.max(1, letzte)) * 100).toFixed(2)}%`;
  const folge: { zeit: Tageszeit; breit: [number, number]; schmal: [number, number] }[] = [
    { zeit: 'nacht', breit: [-2, -1], schmal: [-2, -1] },
  ];
  if (d >= 0) folge.push({ zeit: 'daemmerung', breit: [d - 0.42, d - 0.22], schmal: [d - 1.2, d + 1] });
  for (const zeit of ['morgen', 'tag'] as const) {
    const i = zeiten.indexOf(zeit);
    if (i === d + 1) folge.push({ zeit, breit: [d + 0.2, d + 0.42], schmal: [d + 1, d + 1.3] });
    else if (i > 0) folge.push({ zeit, breit: [i - 0.7, i - 0.25], schmal: [i - 0.6, i - 0.1] });
  }
  return folge.map(({ zeit, breit, schmal }, k) => {
    // Nacht und Dämmerung gehen zusammen, sobald der Morgen steht
    const deckt = folge.slice(k + 1).find((f) => f.zeit !== 'daemmerung');
    return {
      zeit,
      style: {
        '--ab': anteil(breit[0]),
        '--voll': anteil(breit[1]),
        '--weg': deckt ? anteil(deckt.breit[1]) : '200%',
        '--schmal-ab': anteil(schmal[0]),
        '--schmal-voll': anteil(schmal[1]),
        '--schmal-weg': deckt ? anteil(deckt.schmal[1]) : '200%',
      } as CSSProperties,
    };
  });
}

/**
 * „Weg der Gemeinde“ (ADR 0055): eine Straße, an der man beim Rollen entlanggeht – jede Station ein gezeichnetes Bild auf
 * derselben Bodenlinie, von Station zu Station größer, der Himmel darüber geht von der Nacht in den Tag. Die Geschichte
 * „begann im Keller eines Hauses“: Darum geht unter dem Boden zuerst eine Lampe an. Ihr Licht steigt auf die Straße, läuft beim Rollen
 * mit, zündet an jeder Station den Stern und die Fenster an und wird am Ende die Lampe im offenen Tor (`reise-lichtlauf`). Hinterlegt
 * die Gemeinde ein Foto, steht es im Bogen statt der Zeichnung (`Reisebilder`). Ohne Rollsteuerung oder mit reduzierter
 * Bewegung stehen die Stationen untereinander (`reise.css`). Platzhalter der Gemeinde „[…]“ erscheinen nicht: Eine Marke oder ein Ort, die noch Platzhalter sind,
 * entfallen; Stationen ohne Titel gibt die Seite nicht herein (`stationsTitel`).
 */
export function Zeitleiste({ eintraege, sprache }: { eintraege: Eintrag[]; sprache: Sprache }) {
  const letzte = eintraege.length - 1;
  return (
    <div className="arkade" style={{ '--n': eintraege.length } as CSSProperties}>
      <div className="arkade-buehne">
        <span aria-hidden className="arkade-himmel">
          {himmelsfolge(eintraege.length).map(({ zeit, style }) => (
            <span key={zeit} data-himmel={zeit} className="reise-himmel" style={style}>
              {zeit === 'nacht' ? <Nachtsterne /> : null}
            </span>
          ))}
        </span>
        <Dachlinie />
        <Hecke />
        <span aria-hidden className="arkade-boden bg-gruen-950">
          {[1, 2, 3].map((reihe) => (
            <span key={reihe} data-reihe={reihe} className="reise-pflaster" />
          ))}
          <span className="reise-spur" />
        </span>
        <ol className="arkade-weg">
          {eintraege.map((e, i) => {
            const Icon = SYMBOL[e.symbol];
            const marke = textMitSprache(e.kennzeichnung, sprache, { platzhalter: true });
            const station = stationsTitel(e, sprache);
            const titel = teileTitel(station.text, marke.text);
            const ort = textMitSprache(e.ort, sprache, { platzhalter: true });
            const ziel = i === letzte;
            const keller = i === 0 && !ziel;
            const jahr = /^\d{4}$/.test(marke.text);
            const b = ziel ? 0.88 : keller ? HOEHE.von : HOEHE.von + ((HOEHE.bis - HOEHE.von) * i) / Math.max(1, letzte - 1);
            const himmel = himmelUeber(i, letzte);
            const dunkel = i < 2 && !ziel;
            const wievielte = eintraege.slice(0, i).filter((v) => v.symbol === e.symbol).length;
            return (
              <li
                key={i}
                data-art={ziel ? 'ziel' : keller ? 'keller' : undefined}
                data-himmel={himmel}
                data-dunkel={dunkel ? '' : undefined}
                className={cn('arkade-joch relative', dunkel && 'text-weiss')}
                style={{ '--b': b.toFixed(3), '--i': i } as CSSProperties}
              >
                <div className="arkade-text flex min-w-0 flex-col gap-2 md:gap-3">
                  {/* Das Jahr steht groß im Boden unter der Station; der Titel nennt es für Hilfstechnik noch einmal */}
                  {marke.text ? (
                    <p
                      aria-hidden={titel.vorne ? true : undefined}
                      lang={marke.lang}
                      className={cn('arkade-marke zeit leading-none! font-bold', jahr ? 'text-buehne' : 'text-36 md:text-48')}
                    >
                      {marke.text}
                    </p>
                  ) : null}
                  <h3
                    lang={station.lang}
                    className={cn('font-bold text-balance', ziel ? 'text-display-1' : 'text-30 leading-tight md:text-36')}
                  >
                    {titel.vorne ? (
                      <span className="inline-block h-0 w-0 overflow-hidden align-bottom whitespace-pre">{titel.vorne}</span>
                    ) : null}
                    {ziel ? zusammen(titel.titel) : titel.titel}
                  </h3>
                  {ort.text ? (
                    <p className={cn('inline-flex items-center gap-2 text-18 md:text-20', dunkel ? 'text-minze' : 'text-tinte-2')}>
                      <MapPin aria-hidden className="size-5 shrink-0" />
                      <Text feld={e.ort} sprache={sprache} platzhalter />
                    </p>
                  ) : null}
                </div>
                <div className="arkade-platz relative shrink-0">
                  {ziel ? (
                    <>
                      <Zuweg mitte={50} breite={100 / 1.444} />
                      <Torrahmen />
                    </>
                  ) : null}
                  {ziel || e.bild ? (
                    <div className="arkade-bogen relative bg-gruen-950 tor-kiel">
                      {ziel || !e.bild ? (
                        <OffenesTor />
                      ) : (
                        <Bild
                          src={e.bild}
                          alt={ohneFotoVermerk(textMitSprache(e.bildbeschreibung, sprache).text)}
                          fill
                          sizes="(min-width: 1024px) 24rem, 60vw"
                          className="object-cover"
                        />
                      )}
                    </div>
                  ) : (
                    <Reisebild symbol={e.symbol} wievielte={wievielte} keller={keller} />
                  )}
                  {/* Licht fällt über die Schwelle */}
                  {ziel ? <span aria-hidden className="arkade-schein bg-lampe" /> : null}
                </div>
                {/* Stern auf der Bodenlinie, am Fuß der Station */}
                <span aria-hidden className="arkade-stern flex size-12 items-center justify-center md:size-16">
                  <Achtstern
                    viewBox="3.5 3.5 17 17"
                    className={cn('absolute inset-0 size-full', ziel ? 'fill-koralle' : 'fill-gold-tief')}
                  />
                  {ziel ? null : <Achtstern viewBox="3.5 3.5 17 17" className="reise-stern-an absolute inset-0 size-full fill-gold" />}
                  <Icon className={cn('relative size-5 md:size-7', ziel ? 'stroke-weiss' : 'stroke-tinte')} />
                </span>
              </li>
            );
          })}
        </ol>
        {/* Das Licht aus dem Keller: läuft auf der Bodenlinie mit und wird am Ende die Lampe im Tor */}
        <span aria-hidden className="reise-lichtlauf">
          <Achtstern viewBox="3.5 3.5 17 17" />
        </span>
        <Wegrand />
      </div>
    </div>
  );
}

/** Offenes Tor: zwei aufgeschlagene Holzflügel, dahinter der Raum, erst dunkel, dann im Licht (`reise-tor-an`) */
function OffenesTor() {
  return (
    <span aria-hidden className="absolute inset-0 block">
      <Torblick dunkel />
      <span className="reise-tor-an absolute inset-0 block bg-lampe">
        <Torblick />
      </span>
      {(['links', 'rechts'] as const).map((seite) => (
        <span key={seite} data-seite={seite} className="arkade-fluegel absolute inset-y-0 block w-1/2 bg-gruen-950">
          <Holzfeld id={`arkade-${seite}`} groesse={190} className="size-full" />
        </span>
      ))}
    </span>
  );
}
