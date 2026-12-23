import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Druckwerkstatt } from '@/components/verwaltung/druckwerkstatt/Druckwerkstatt';
import type { Absender } from '@/components/verwaltung/druckwerkstatt/Briefbogen';
import type { Texte } from '@/components/verwaltung/druckwerkstatt/texte';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { VORLAGEN, type Zustand } from '@/lib/druckwerkstatt/angaben';
import { type Falttexte, kontaktVorgabe, mitteVorgabe, type Zunge } from '@/lib/druckwerkstatt/faltblatt';
import { angabe } from '@/lib/inhalt/platzhalter';
import { darf, verlangeSitzung } from '@/lib/rechte/pruefe';
import { spendenAnsicht } from '@/lib/spenden/ansicht';
import { oeffentlicheAdresse } from '@/lib/umgebung';
import { ladeEinstellung } from '@/server/queries/einstellungen';
import { ladeKurse } from '@/server/queries/kurse';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { ladeVeranstaltungen } from '@/server/queries/veranstaltungen';
import { ladeGruppe } from '@/server/queries/verwaltung/gruppen';

/**
 * Verwaltung › Druckwerkstatt (ADR 0055): Faltblatt, Türschilder, Namensschilder, Regalnummern, Tischkarten, Briefbogen, Listen,
 * Girlanden und QR-Schilder in der Gestaltung der Website. Die Seite liefert nur die eigenen, öffentlichen Angaben der
 * Gemeinde für Briefbogen und Faltblatt; Eingaben bleiben im Browser. Recht wie „Aushänge & Bilder“, dazu die Bildungsarbeit; `?gruppe=` füllt die Namen einer Gruppe ein.
 */
export default async function DruckwerkstattSeite({ searchParams }: PageProps<'/[locale]/verwaltung/druckwerkstatt'>) {
  const a = await verlangeSitzung();
  if (!darf(a.rollen, 'veranstaltung.lesen') && !darf(a.rollen, 'gruppe.lesen')) redirect('/verwaltung/kein-zugriff');
  const [{ vorlage, gruppe: gruppeId }, tv, kontakt, impressum, spenden, kurse, termine] = await Promise.all([
    searchParams,
    getTranslations('verwaltung'),
    ladeSeiteninhalt('kontakt'),
    ladeSeiteninhalt('impressum'),
    ladeEinstellung('spenden'),
    ladeKurse(),
    ladeVeranstaltungen(),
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
  // Aus einer Unterrichtsgruppe geöffnet: Die Namen stehen schon in den Feldern (nur mit Leserecht „Lernende“)
  const gruppe = typeof gruppeId === 'string' && darf(a.rollen, 'lernende.lesen') ? await ladeGruppe(gruppeId) : null;
  const namen = gruppe?.mitglieder.map((m) => m.anzeigename).join('\n') ?? '';
  const [kueche] = t.liste.muster;
  const raum = t.tuerschild.raeume[4]!;
  const { titel, zweit, text, textZweit, zeichen } = t.urkunde.anlaesse[0]!;
  const anlass = { titel, zweit, text, textZweit, zeichen };
  const faltmitte = mitteVorgabe({ angebote: kontakt.angebote, kurse, termine }, t.faltblatt.mitte);
  const { de: deZeiten, tr: trZeiten, ...anschrift } = kontaktVorgabe(kontakt);
  const falttexte = (z: Zunge, zeiten: { zeiten: string }): Falttexte => ({
    ...t.faltblatt[z],
    erst: t.faltblatt[z].erst.join('\n'),
    ...(faltmitte.length ? faltmitte[0]![z] : { mitteTitel: '', mitte: '' }),
    ...zeiten,
  });
  const start: Zustand = {
    faltblatt: {
      sprache: 'de',
      glasur: 'koralle',
      tor: 'zu',
      papier: 'a4',
      name: t.marke,
      ...anschrift,
      qr: 'website',
      de: falttexte('de', deZeiten),
      tr: falttexte('tr', trZeiten),
    },
    tuerschild: { schilder: [{ ...raum, pfeil: 'keiner' }], format: 'a4', glasur: 'zypresse', linien: false },
    namensschild: { namen, farbe: 'bunt', auffuellen: true },
    regalnummer: { von: '1', bis: '48', mass: 'm', wort: '', farbe: 'bunt' },
    tischkarte: { gruss: t.tischkarte.gruesse[0]!, art: 'nummern', anzahl: '8', namen: '', format: 'klein', glasur: 'koralle' },
    briefbogen: { mitText: false, glasur: 'salbei', empfaenger: '', datum: '', betreff: '', text: '', marken: true },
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
      namen,
      ...anlass,
      ort: t.urkunde.ortStandard,
      datum: '',
      felder: [t.urkunde.felder[0]!, t.urkunde.felder[1]!],
      glasur: 'zypresse',
    },
    lesezeichen: { namen, spruch: t.lesezeichen.sprueche[0]!, farbe: 'bunt' },
    umschlag: { namen, gruss: t.umschlag.gruesse[0]!, von: '', glasur: 'koralle' },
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
        gruppe={gruppe ? { id: gruppe.id, name: gruppe.name.de } : null}
        faltmitte={faltmitte}
        texte={t}
      />
    </div>
  );
}
