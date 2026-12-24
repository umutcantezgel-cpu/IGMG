import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';

/** {8/2}-Stern wie `sternform`, um (0,0) */
const S = (r: number) => stern(8, r, r * 0.7654);

/**
 * Gegenstände für die Wandnischen in „Mein Bereich“ (ADR 0055), wie sie in den Nischen osmanischer Wohnräume standen:
 * Rahle mit Buch, Tintenfass mit Schreibrohr, Laterne, Teegläser, Uhr, Schatulle … Flach in Glasurfarben gezeichnet;
 * Zeichenfläche 120 × 120, alle stehen auf der Unterkante.
 */
export const GEGENSTAND: Record<string, ReactNode> = {
  // Bauklötze und Kreisel
  kinder: (
    <>
      <path d="M14 82h38v38H14z" className="fill-kobalt" />
      <path d={S(13)} transform="translate(33 101)" className="fill-weiss" />
      <path d="M56 82h38v38H56z" className="fill-koralle" />
      <circle cx="75" cy="101" r="11" className="fill-lampe" />
      <path d="M34 44h38v38H34z" className="fill-gruen-700" />
      <path d="M43 73l10-20 10 20z" className="fill-weiss" />
      <path d="M98 74h4v12h-4z" className="fill-tinte" />
      <path d="M86 86h28c2 12-6 22-14 34-8-12-16-22-14-34z" className="fill-salbei" />
      <path d="M86.500 94h27l-2 7h-23z" className="fill-weiss" />
    </>
  ),
  // Umschlag in der Leiste neben der Haustür, wie im Samstagsbrett
  nachrichten: (
    <>
      <path d="M18 34h84v76H18z" className="fill-lampe" />
      <path d="M18 34h84L60 74z" className="fill-gold" />
      <path d={S(15)} transform="translate(60 72)" className="fill-koralle" />
      <path d="M2 94h116v26H2z" className="fill-gruen-950" />
      <path d="M2 94h116v5H2z" className="fill-gold" />
    </>
  ),
  // Tintenfass (hokka) mit Schreibrohren
  unterricht: (
    <>
      <path d="M50 74 30 10l7-4 24 68z" className="fill-koralle" />
      <path d="M30 10l3-9 4 5z" className="fill-tinte" />
      <path d="M62 74 74 4l8 1-9 69z" className="fill-weiss" />
      <path d="M74 4l5-6 3 7z" className="fill-tinte" />
      <path d="M42 66h42v10H42z" className="fill-tinte" />
      <path d="M46 76h34c18 8 24 22 22 44H24c-2-22 4-36 22-44z" className="fill-kobalt" />
      <path d={S(14)} transform="translate(63 100)" className="fill-weiss" />
    </>
  ),
  // Laterne für den Weg
  lernweg: (
    <>
      <circle cx="60" cy="13" r="9" className="fill-none stroke-tinte" strokeWidth="5" />
      <path d="M60 18 92 44H28z" className="fill-gruen-950" />
      <path d="M34 44h52l6 62H28z" className="fill-lampe" />
      <path d={S(17)} transform="translate(60 76)" className="fill-koralle" />
      <path d={S(8)} transform="translate(60 76)" className="fill-weiss" />
      <path d="M34 44 28 106M86 44l6 62" className="fill-none stroke-gruen-950" strokeWidth="6" />
      <path d="M22 106h76v14H22z" className="fill-gruen-950" />
    </>
  ),
  // Schreibtafel im Holzrahmen: drei Sterne einer Übungsrunde, zwei schon golden, davor das Schreibrohr
  ueben: (
    <>
      <path d="M12 14h84v106H12z" className="fill-gruen-950" />
      <path d="M20 22h68v84H20z" className="fill-weiss" />
      <path d="M28 88h36" className="fill-none stroke-salbei" strokeWidth="5" strokeLinecap="round" />
      <path d={S(13)} transform="translate(38 44)" className="fill-gold" />
      <path d={S(13)} transform="translate(70 44)" className="fill-gold" />
      <path d={S(11)} transform="translate(54 69)" className="fill-none stroke-tinte" strokeWidth="3" />
      <path d="m66 88 40-52 8 6-40 52z" className="fill-koralle" />
      <path d="m66 88 8 6-11 5z" className="fill-tinte" />
    </>
  ),
  // Buchstabensteine: ß, ğ und Ḍād stehen für die drei Sprachen, wie in der Kurswahl der Lern-App
  sprachen: (
    <>
      <path d="M8 66h52v54H8z" className="fill-gruen-950" />
      <path d="M62 66h52v54H62z" className="fill-weiss" />
      <path d="M35 10h52v54H35z" className="fill-gold" />
      <g textAnchor="middle" className="font-display font-bold" fontSize="42">
        <text x="34" y="108" lang="de" className="fill-gold">
          ß
        </text>
        <text x="88" y="104" lang="tr" className="fill-gruen-800">
          ğ
        </text>
        <text x="61" y="46" lang="ar" className="fill-gruen-950 font-arabic">
          ض
        </text>
      </g>
    </>
  ),
  // Teegläser (ince belli) auf dem Tablett
  gruppe: (
    <>
      {[4, 42, 80].map((x) => (
        <g key={x} transform={`translate(${x} 48)`}>
          <path d="M3 0h30c-1 12-7 16-7 26s6 14 5 26H5C4 40 10 36 10 26S4 12 3 0z" className="fill-weiss" />
          <path d="M5.500 9h25c-2 8-6 10-6 17s5 13 4.500 22h-22C6.500 39 11.500 33 11.500 26s-4-9-6-17z" className="fill-gold" />
          <path d="M0 52h36v5H0z" className="fill-weiss" />
        </g>
      ))}
      <path d="M0 108h120l-8 12H8z" className="fill-gruen-950" />
    </>
  ),
  // Cüz-Kasten: dreißig Hefte im Holz, eines steigt heraus
  hatim: (
    <>
      <path d="M14 40h17v50H14zM70 40h17v50H70z" className="fill-gruen-700" />
      <path d="M33 34h16v56H33zM89 34h17v56H89z" className="fill-minze" />
      <path d="M51 8h17v82H51z" className="fill-koralle" />
      <path d="M14 48h17v5H14zM70 48h17v5H70zM33 42h16v5H33zM89 42h17v5H89zM51 16h17v5H51z" className="fill-gold" />
      <path d="M4 66h112v54H4z" className="fill-gold-tief" />
      <path d="M4 66h112v6H4z" className="fill-gold" />
      <path d={S(19)} transform="translate(60 97)" className="fill-gold" />
      <path d={S(14)} transform="translate(60 97)" className="fill-weiss" />
      <path d={S(8)} transform="translate(24 97)" className="fill-lampe" />
      <path d={S(8)} transform="translate(96 97)" className="fill-lampe" />
    </>
  ),
  // Besen und Eimer: mithelfen
  ehrenamt: (
    <>
      <path d="M81 2h8l-3 72h-6z" className="fill-gold" transform="rotate(8 84 60)" />
      <path d="M62 78c4-10 28-8 31 2l13 40H56z" className="fill-lampe" />
      <path d="M66 94l-4 26M76 92l-1 28M87 92l5 28" className="fill-none stroke-gold" strokeWidth="3" />
      <path d="M61 78c8-8 24-7 32 2l3 8c-10-7-27-8-38-1z" className="fill-koralle" />
      <path d="M12 66c0-34 40-34 40 0" className="fill-none stroke-tinte" strokeWidth="4" />
      <path d="M4 64h56l-7 56H11z" className="fill-gruen-950" />
      <path d="M4 64h56l-1.500 11H5.500z" className="fill-gold" />
      <path d={S(13)} transform="translate(32 97)" className="fill-weiss" />
    </>
  ),
  // Bücherstapel mit Leseband
  lesezeichen: (
    <>
      <path d="M10 94h94v26H10z" className="fill-koralle" />
      <path d="M16 99h88v16H16z" className="fill-weiss" />
      <path d="M22 66h88v28H22z" className="fill-minze" />
      <path d="M22 71h82v18H22z" className="fill-weiss" />
      <path d="M14 36h84v30H14z" className="fill-gold" />
      <path d="M20 41h78v20H20z" className="fill-weiss" />
      <path d="M70 41h13v62l-6.500-8-6.500 8z" className="fill-koralle" />
    </>
  ),
  // Rahle mit aufgeschlagenem Buch
  quran: (
    <>
      <path d="M60 40C46 28 26 26 8 32v34c18-5 38-3 52 9 14-12 34-14 52-9V32c-18-6-38-4-52 8z" className="fill-weiss" />
      <path d="M60 40v35" className="fill-none stroke-gold" strokeWidth="3" />
      <path
        d="M18 42c12-2 24 0 34 6M18 53c12-2 24 0 34 6M102 42c-12-2-24 0-34 6M102 53c-12-2-24 0-34 6"
        className="fill-none stroke-gruen-700"
        strokeWidth="3"
      />
      <path d="M6 72 14 66l92 54H84z" className="fill-gold" />
      <path d="m114 72-8-6-92 54h22z" className="fill-koralle" />
      <path d={S(9)} transform="translate(60 97)" className="fill-gruen-950" />
    </>
  ),
  // Tischuhr
  gebetszeiten: (
    <>
      <path d="M24 108c0-10 10-12 12-22h48c2 10 12 12 12 22v12H24z" className="fill-gruen-950" />
      <circle cx="60" cy="52" r="44" className="fill-gruen-950" />
      <circle cx="60" cy="52" r="35" className="fill-weiss" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M60 21v7" transform={`rotate(${i * 30} 60 52)`} className="fill-none stroke-tinte" strokeWidth={i % 3 ? 2.5 : 5} />
      ))}
      <path d="M60 52V32M60 52l15 9" className="fill-none stroke-koralle" strokeWidth="5" />
      <path d={S(6)} transform="translate(60 52)" className="fill-koralle" />
    </>
  ),
  // Abreißkalender
  veranstaltungen: (
    <>
      <path d="M20 18h80v102H20z" className="fill-gruen-950" />
      <path d="M26 24h68v90H26z" className="fill-lampe" />
      <path d="M26 24h68v24H26z" className="fill-gold" />
      <path d="M38 14h8v20h-8zM74 14h8v20h-8z" className="fill-weiss" />
      {[60, 77, 94].flatMap((y) =>
        [36, 53, 70].map((x) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}h12v11H${x}z`} className={x === 53 && y === 77 ? 'fill-koralle' : 'fill-tinte/25'} />
        )),
      )}
    </>
  ),
  // Briefe mit Siegel
  benachrichtigungen: (
    <>
      <path d="m20 44 74-20 14 56-74 20z" className="fill-gold" />
      <path d="M10 54h92v66H10z" className="fill-weiss" />
      <path d="M10 54l46 38 46-38" className="fill-none stroke-salbei" strokeWidth="4" />
      <path d={S(15)} transform="translate(56 92)" className="fill-koralle" />
    </>
  ),
  // Schatulle mit Schloss und Schlüssel
  konto: (
    <>
      <path d="M14 62C14 36 30 26 60 26s46 10 46 36z" className="fill-gold" />
      <path d="M14 66h92v54H14z" className="fill-gold" />
      <path d="M14 60h92v8H14z" className="fill-gruen-950" />
      <path d={S(19)} transform="translate(60 82)" className="fill-gruen-950" />
      <path d="M60 74a6 6 0 0 1 3 11l3 10H54l3-10a6 6 0 0 1 3-11z" className="fill-lampe" />
      <path d="M22 76h12v36H22zM86 76h12v36H86z" className="fill-koralle" />
    </>
  ),
  // Liegende Bände wie im Regal des Handbuchs, aus dem mittleren hängt das Stoffband
  hilfe: (
    <>
      <path d="M8 92h104v28H8z" className="fill-gruen-800" />
      <path d="M16 98h96v16H16z" className="fill-weiss" />
      <path d="M20 58h92v34H20z" className="fill-gold" />
      <path d="M20 64h84v22H20z" className="fill-weiss" />
      <path d="M12 32h88v26H12z" className="fill-koralle" />
      <path d="M20 37h80v16H20z" className="fill-weiss" />
      <path d="M28 71h34M28 79h22M28 45h40M24 106h46" className="fill-none stroke-salbei" strokeWidth="3" strokeLinecap="round" />
      <path d="M76 64h18v46l-9-8-9 8z" className="fill-gruen-950" />
      <path d="M79 64v38M91 64v38" className="fill-none stroke-gold" strokeWidth="1.500" />
    </>
  ),
  // Ordner der Verwaltung
  verwaltung: (
    <>
      <path d="M10 20h26v100H10z" className="fill-gold" />
      <path d="M40 30h24v90H40z" className="fill-minze" />
      <path d="m70 32 24-6 22 88-24 6z" className="fill-koralle" />
      <path d="M15 34h16v28H15zM44 44h16v24H44z" className="fill-weiss" />
      <circle cx="23" cy="100" r="7" className="fill-gruen-950" />
      <circle cx="52" cy="102" r="6" className="fill-gruen-950" />
    </>
  ),
};

/** Glasur der Nische je Gegenstand – so gewählt, dass alle seine Farben darauf stehen */
export const NISCHENGLASUR: Record<string, string> = {
  kinder: 'bg-gold text-gold-tief',
  nachrichten: 'bg-salbei text-weiss',
  unterricht: 'bg-gold text-gold-tief',
  lernweg: 'bg-gold text-gold-tief',
  ueben: 'bg-gold text-gold-tief',
  sprachen: 'bg-salbei text-weiss',
  gruppe: 'bg-salbei text-weiss',
  hatim: 'bg-zypresse text-minze',
  ehrenamt: 'bg-minze text-gruen-800',
  lesezeichen: 'bg-zypresse text-minze',
  quran: 'bg-gruen-700 text-gold',
  gebetszeiten: 'bg-minze text-gruen-800',
  veranstaltungen: 'bg-koralle text-gold',
  benachrichtigungen: 'bg-gruen-950 text-gold',
  konto: 'bg-zypresse text-minze',
  hilfe: 'bg-minze text-gruen-800',
};
