import 'server-only';
import { and, asc, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';
import { cacheLife, cacheTag } from 'next/cache';
import { encode } from 'uqr';
import { leseAnzeigeEinstellung, ANZEIGE_EINSTELLUNG } from '@/lib/anzeige/einstellung';
import { kachelzeichnung, netzbild } from '@/lib/anzeige/kachelzeichnung';
import { glasurFuer, RELIGIOESE_FOLIEN, type AnzeigeDaten, type AnzeigeFolie, type FolienInhalt } from '@/lib/anzeige/folien';
import type { AnzeigeEinstellungen } from '@/lib/anzeige/plan';
import type { AnzeigeProgramm, Vorkommen } from '@/lib/anzeige/programm';
import { TAG } from '@/lib/cache/tags';
import { db, schema } from '@/lib/db';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import { angabe, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { tagPlus } from '@/lib/kalender/raster';
import { ladeBilder } from '@/lib/medien/bild';
import { lokalesDatum, vorkommen } from '@/lib/termine';
import { oeffentlicheAdresse } from '@/lib/umgebung';
import { ladeGebetszeitenKennung } from './gebetszeiten';
import { ladeBesondereTage } from './kalender';
import { loeseHadithe, loeseVerse, versSchluessel, type VersVerweis } from './religioese-verweise';
import { ladeVeranstaltungen } from './veranstaltungen';

/**
 * Folien und Einstellung der Bildschirm-Anzeige (AUFTRAG 3.10, B-25) für `/gebetszeiten/anzeige` und `/api/anzeige`.
 * Öffentlich nur Folien mit Status „veroeffentlicht“, die noch nicht abgelaufen sind; Vers- und Hadith-Folien nur mit
 * religiöser Freigabe „geprueft“. Den Zeitplan (von/bis, Wochentage) wertet der Browser aus – so läuft die Anzeige
 * ohne Netz weiter. Gecacht mit Tag `anzeige` (plus `quran`, `hadith`, `medien` für die aufgelösten Verweise).
 * Dazu die Kennung der Gebetszeiten (Tags `gebetszeiten`, `einstellungen`, ADR 0048): ändert sie sich, lädt die Anzeige neu.
 * Beispielmodus ohne Datenbank (ADR 0019): keine gepflegten Folien, Standard-Einstellung – nie ein Absturz.
 * `programm`: Stoff der automatischen Folien (Termine, besondere Tage, QR-Code; Tags `veranstaltungen`, `kalender`).
 */
export async function ladeAnzeige(): Promise<AnzeigeDaten> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(TAG.anzeige, TAG.quran, TAG.hadith, TAG.medien, TAG.gebetszeiten, TAG.einstellungen, TAG.veranstaltungen, TAG.kalender);
  const gebetszeitenStand = await ladeGebetszeitenKennung();
  if (!datenbankVerfuegbar()) {
    const einstellung = leseAnzeigeEinstellung({});
    return { folien: [], einstellung, programm: await ladeProgramm(einstellung.programm), gebetszeitenStand };
  }
  const f = schema.anzeigeFolie;
  const [[einstellung], zeilen] = await Promise.all([
    db
      .select({ wert: schema.einstellung.wert })
      .from(schema.einstellung)
      .where(eq(schema.einstellung.schluessel, ANZEIGE_EINSTELLUNG))
      .limit(1),
    db
      .select({
        id: f.id,
        art: f.art,
        inhalt: f.inhalt,
        mediumId: f.mediumId,
        von: f.von,
        bis: f.bis,
        wochentage: f.wochentage,
        reihenfolge: f.reihenfolge,
        freigabe: f.freigabe,
      })
      .from(f)
      .where(
        and(
          eq(f.status, 'veroeffentlicht'),
          or(isNull(f.bis), gt(f.bis, sql`now()`)),
          or(
            inArray(f.art, ['text', 'bild']),
            and(inArray(f.art, [...RELIGIOESE_FOLIEN] as ('vers' | 'hadith')[]), eq(f.freigabe, 'geprueft')),
          ),
        ),
      )
      .orderBy(asc(f.reihenfolge), asc(f.erstelltAm)),
  ]);
  const gelesen = leseAnzeigeEinstellung(einstellung?.wert);
  const [folien, programm] = await Promise.all([loeseFolien(zeilen), ladeProgramm(gelesen.programm)]);
  return { folien, einstellung: gelesen, programm, gebetszeitenStand };
}

/** So weit reicht das Programm ohne Netz – wie der Vorrat der Gebetszeiten */
const PROGRAMM_TAGE = 45;

/**
 * Stoff der automatischen Folien: nur veröffentlichte Termine und freigegebene bzw. berechnete besondere Tage, wie sie auch
 * auf der Website stehen. Was in der Einstellung abgeschaltet ist, verlässt den Server nicht. Titel mit Platzhalter „[…]“
 * entfallen, ein Ort mit Platzhalter auch (die Zeile fehlt dann). Fliesen und QR-Code sind fertig gezeichnet.
 */
async function ladeProgramm(e: AnzeigeEinstellungen['programm']): Promise<AnzeigeProgramm> {
  const jetzt = new Date();
  const heute = lokalesDatum(jetzt);
  const programm: AnzeigeProgramm = {
    veranstaltungen: {},
    vorkommen: [],
    tage: [],
    code: null,
    netz: netzbild('zwoelf34', 330, 2.2),
  };
  const [termine, tage] = await Promise.all([
    e.termine ? ladeVeranstaltungen() : [],
    e.besondereTage ? ladeBesondereTage(tagPlus(heute, -5), tagPlus(heute, 400)) : [],
  ]);
  // Ein Termin, der seit dem Vormittag läuft, gehört noch dazu; was vorbei ist, lässt der Bildschirm selbst weg
  const anfang = new Date(jetzt.getTime() - 12 * 3_600_000);
  const schluss = new Date(jetzt.getTime() + PROGRAMM_TAGE * 86_400_000);
  const alle: Vorkommen[] = [];
  for (const v of termine) {
    const titel = ohneLuecken(v.titel);
    if (!titel) continue;
    const beginn = new Date(v.regel ? v.ersterBeginn : v.beginn);
    const dauer = v.ende ? Date.parse(v.ende) - Date.parse(v.beginn) : null;
    const gefunden = vorkommen(
      { beginn, ende: dauer === null ? null : new Date(beginn.getTime() + dauer), wiederholung: v.regel, ausnahmen: v.ausnahmen },
      anfang,
      schluss,
      PROGRAMM_TAGE + 1,
    );
    if (!gefunden.length) continue;
    const ton = v.organisation === 'at' ? 'gruen' : (v.organisation ?? 'bunt');
    programm.veranstaltungen[v.slug] = {
      titel,
      ort: ohneLuecken(v.ort),
      ton,
      serie: v.wiederholung.art === 'woechentlich' || v.wiederholung.art === 'taeglich',
      bild: v.bild ? { url: v.bild.url, breite: v.bild.breite, hoehe: v.bild.hoehe } : null,
      fliese: kachelzeichnung(v.slug, ton),
    };
    for (const g of gefunden)
      alle.push({
        kennung: v.slug,
        beginn: g.beginn.toISOString(),
        ende: g.ende?.toISOString() ?? null,
        ganztaegig: v.ganztaegig,
      });
  }
  programm.vorkommen = alle.sort((a, b) => a.beginn.localeCompare(b.beginn) || a.kennung.localeCompare(b.kennung));
  programm.tage = tage.slice(0, 8).flatMap((t) => {
    const titel = ohneLuecken(t.titel);
    return t.schluessel || titel
      ? [{ schluessel: t.schluessel, titel, datum: t.datum, tage: t.tage, abend: t.art === 'kandil', vorlaeufig: t.vorlaeufig }]
      : [];
  });
  if (e.code) {
    const adresse = oeffentlicheAdresse(process.env);
    const { data, size } = encode(adresse, { ecc: 'M', border: 0 });
    programm.code = {
      adresse: adresse.replace(/^https?:\/\//, ''),
      pfad: data.flatMap((zeile, y) => zeile.flatMap((voll, x) => (voll ? [`M${x} ${y}h1v1h-1z`] : []))).join(''),
      groesse: size,
      fliese: kachelzeichnung('telefon', 'tuerkis'),
    };
  }
  return programm;
}

/** Mehrsprachiger Text ohne Fassungen mit Platzhalter; ohne deutsche Fassung `null` */
function ohneLuecken(m: Mehrsprachig | null): Mehrsprachig | null {
  const de = angabe(m?.de);
  if (!m || !de) return null;
  const tr = angabe(m.tr && ohnePlatzhalter(m.tr));
  const en = angabe(m.en && ohnePlatzhalter(m.en));
  return { de, ...(tr ? { tr } : {}), ...(en ? { en } : {}) };
}

type FolienZeile = {
  id: string;
  art: string;
  inhalt: unknown;
  mediumId: string | null;
  von: Date | null;
  bis: Date | null;
  wochentage: number[];
  reihenfolge: number;
};

/** Verweise der Folien auflösen; Folien mit fehlendem Bild, Vers oder Hadith entfallen (nie eine leere Folie). */
export async function loeseFolien(zeilen: readonly FolienZeile[]): Promise<AnzeigeFolie[]> {
  const inhalt = (z: FolienZeile) => z.inhalt as FolienInhalt;
  const verse: VersVerweis[] = zeilen.filter((z) => z.art === 'vers').map((z) => inhalt(z) as VersVerweis);
  const nummern = zeilen.filter((z) => z.art === 'hadith').map((z) => (inhalt(z) as { nummer: string }).nummer);
  const [bilder, versKarte, hadithKarte] = await Promise.all([
    ladeBilder(zeilen.filter((z) => z.art === 'bild').map((z) => z.mediumId)),
    loeseVerse(verse),
    loeseHadithe(nummern),
  ]);
  const folien: AnzeigeFolie[] = [];
  for (const z of zeilen) {
    const plan = {
      id: z.id,
      von: z.von?.toISOString() ?? null,
      bis: z.bis?.toISOString() ?? null,
      wochentage: z.wochentage,
      reihenfolge: z.reihenfolge,
    };
    const i = inhalt(z);
    if (i.art === 'text' && z.art === 'text' && i.titel?.de)
      folien.push({ ...plan, art: 'text', titel: i.titel, text: i.text ?? null, fliese: kachelzeichnung(z.id, glasurFuer(z.id)) });
    else if (i.art === 'bild' && z.art === 'bild' && z.mediumId && bilder[z.mediumId]) {
      const b = bilder[z.mediumId];
      folien.push({ ...plan, art: 'bild', titel: i.titel ?? null, bild: { url: b.url, breite: b.breite, hoehe: b.hoehe, alt: b.alt } });
    } else if (i.art === 'vers' && z.art === 'vers') {
      const v = versKarte.get(versSchluessel(i));
      if (v) folien.push({ ...plan, art: 'vers', sure: v.sure, sureName: v.sureName, verse: v.verse, uebersetzung: v.uebersetzung });
    } else if (i.art === 'hadith' && z.art === 'hadith') {
      const h = hadithKarte.get(i.nummer);
      if (h) folien.push({ ...plan, art: 'hadith', nummer: h.nummer, textAr: h.textAr, uebersetzung: h.uebersetzung });
    }
  }
  return folien;
}
