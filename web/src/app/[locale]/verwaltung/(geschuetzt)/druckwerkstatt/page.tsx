import { getTranslations } from 'next-intl/server';
import { Druckwerkstatt } from '@/components/verwaltung/druckwerkstatt/Druckwerkstatt';
import type { Absender } from '@/components/verwaltung/druckwerkstatt/Briefbogen';
import type { Texte } from '@/components/verwaltung/druckwerkstatt/texte';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { VORLAGEN, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { angabe } from '@/lib/inhalt/platzhalter';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { spendenAnsicht } from '@/lib/spenden/ansicht';
import { oeffentlicheAdresse } from '@/lib/umgebung';
import { ladeEinstellung } from '@/server/queries/einstellungen';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

/**
 * Verwaltung › Druckwerkstatt (ADR 0055): Türschilder, Namensschilder, Regalnummern, Tischkarten, Briefbogen, Listen,
 * Girlanden und QR-Schilder in der Gestaltung der Website. Die Seite liefert nur die eigenen, öffentlichen Angaben der
 * Gemeinde für den Briefbogen; Eingaben bleiben im Browser. Recht wie „Aushänge & Bilder“.
 */
export default async function DruckwerkstattSeite({ searchParams }: PageProps<'/[locale]/verwaltung/druckwerkstatt'>) {
  await verlangeSeitenRecht('veranstaltung.lesen');
  const [{ vorlage }, tv, kontakt, impressum, spenden] = await Promise.all([
    searchParams,
    getTranslations('verwaltung'),
    ladeSeiteninhalt('kontakt'),
    ladeSeiteninhalt('impressum'),
    ladeEinstellung('spenden'),
  ]);
  const t = tv.raw('druckwerkstatt') as Texte;
  const v = impressum.verantwortlich;
  const bank = spendenAnsicht(spenden, '');
  const absender: Absender = {
    name: angabe(v.name) ?? t.marke,
    adresse: angabe(kontakt.adresse) ?? angabe(v.anschrift),
    telefon: angabe(kontakt.telefon) ?? angabe(v.telefon),
    email: angabe(kontakt.email),
    website: angabe(kontakt.website),
    register: angabe(v.register),
    vertretung: angabe(v.vertretung),
    bank: bank ? { empfaenger: bank.empfaenger, iban: bank.ibanAnzeige, bic: bank.bic } : null,
  };
  const [kueche] = t.liste.muster;
  const raum = t.tuerschild.raeume[4]!;
  const { titel, zweit, text, textZweit, zeichen } = t.urkunde.anlaesse[0]!;
  const anlass = { titel, zweit, text, textZweit, zeichen };
  const start: Zustand = {
    tuerschild: { schilder: [{ ...raum, pfeil: 'keiner' }], format: 'a4', glasur: 'kobalt', linien: false },
    namensschild: { namen: '', farbe: 'bunt', auffuellen: true },
    regalnummer: { von: '1', bis: '48', mass: 'm', wort: '', farbe: 'bunt' },
    tischkarte: { gruss: t.tischkarte.gruesse[0]!, art: 'nummern', anzahl: '8', namen: '', format: 'klein', glasur: 'koralle' },
    briefbogen: { mitText: false, glasur: 'tuerkis', empfaenger: '', datum: '', betreff: '', text: '', marken: true },
    liste: {
      titel: kueche!.titel,
      hinweis: '',
      spalten: kueche!.spalten,
      zeilen: kueche!.zeilen,
      erste: 'wochen',
      ab: '',
      lage: 'hoch',
      glasur: 'koralle',
    },
    girlande: { text: t.girlande.worte[0]!, format: 'klein', farbe: 'bunt', linien: false },
    qrschild: { ziel: 'gebetszeiten', adresse: '', netz: '', passwort: '', titel: '', zusatz: '', format: 'a4', glasur: 'nacht' },
    urkunde: {
      namen: '',
      ...anlass,
      ort: t.urkunde.ortStandard,
      datum: '',
      felder: [t.urkunde.felder[0]!, t.urkunde.felder[1]!],
      glasur: 'kobalt',
    },
    lesezeichen: { namen: '', spruch: t.lesezeichen.sprueche[0]!, farbe: 'bunt' },
    umschlag: { namen: '', gruss: t.umschlag.gruesse[0]!, von: '', glasur: 'koralle' },
    laterne: { glasur: 'nacht', linien: false },
  };
  return (
    <div className="flex flex-col gap-8">
      <VerwaltungsKopf titel={t.titel} kennung={tv('shell.gruppe.inhalte')} einleitung={t.einleitung} />
      <Druckwerkstatt
        vorlage={VORLAGEN.find((x) => x === vorlage) ?? 'tuerschild'}
        start={start}
        absender={absender}
        website={oeffentlicheAdresse(process.env)}
        texte={t}
      />
    </div>
  );
}
