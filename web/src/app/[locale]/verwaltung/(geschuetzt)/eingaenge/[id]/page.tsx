import { ArrowLeft, Download, UserCheck } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { Briefbogen, BriefZeile } from '@/components/verwaltung/brief/Briefbogen';
import { NaechsterBrief } from '@/components/verwaltung/brief/NaechsterBrief';
import { ART_FARBE } from '@/components/verwaltung/brief/Umschlag';
import { eingangWann, eingangZeitpunkt as zeitpunkt } from '@/components/verwaltung/brief/wann';
import { istZustimmung, Kontaktgriffe, Voranmeldeblatt } from '@/components/verwaltung/eingaenge/Voranmeldeblatt';
import { Zustimmungen } from '@/components/verwaltung/eingaenge/Zustimmungen';
import { Statusbalken } from '@/components/verwaltung/freigaben/Statusbalken';
import { AufnahmeKarte } from '@/components/verwaltung/lernen/AufnahmeKarte';
import { datumKnapp } from '@/components/verwaltung/register/datum';
import { funktionAn } from '@/lib/funktionen';
import { ABGESCHLOSSEN, bearbeitungsRecht, type EingangArt } from '@/lib/eingaenge/arten';
import { datumLang } from '@/lib/i18n/format';
import { ibanMaskiert } from '@/lib/lernen/schueler';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { endgueltigLoeschen, notizHinzufuegen } from '@/server/actions/eingaenge';
import { ladeEingangDetail, ladeNaechstenEingang } from '@/server/queries/verwaltung/eingaenge';
import { ladeAufnahme } from '@/server/queries/verwaltung/lernende';

/** Randspalte neben dem Brief: Abschnitte unter einer kräftigen Linie statt weiterer Kästen */
const karte = 'flex flex-col gap-4 border-t-2 border-tinte pt-4';

/** Was die Person geschrieben hat – das steht zuerst da (Voranmeldungen haben ihr eigenes Blatt) */
const NACHRICHT: Partial<Record<EingangArt, string>> = {
  kontakt: 'nachricht',
  mitgliedsantrag: 'motivation',
  moschee_anfrage: 'additionalInfo',
};

/**
 * Verwaltung › Eingang (C08, Blatt V08): entschlüsselte Angaben – jeder Abruf steht im Audit-Log (G-07) –,
 * Einwilligungen mit Zeitpunkt und Textfassung, interne Notizen, Export und endgültiges Löschen. Auf dem Brief steht der Name, dann
 * die Nachricht und wie man antwortet, erst danach die übrigen Angaben (Welle 21). „Antworten“ und „Erledigt“ liegen im Balken am
 * unteren Rand, bei offenen Voranmeldungen mit dem Sprung zur Karte „Aufnehmen“.
 * Eine Voranmeldung liegt als ausgefülltes Blatt da (`Voranmeldeblatt`, Welle 20). Anmeldung mit Beitrag (ADR 0054): IBAN nur
 * gekürzt, Gesundheitsangaben hinter dem Gitter (sie stehen nur mit Einwilligung da).
 */
export default async function EingangDetail({ params, searchParams }: PageProps<'/[locale]/verwaltung/eingaenge/[id]'>) {
  const a = await verlangeSeitenRecht('verwaltung.betreten');
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const d = await ladeEingangDetail(id, a);
  if (!d) notFound();
  const t = await getTranslations('verwaltung.eingaenge');
  const bearbeiten = darf(a.rollen, bearbeitungsRecht(d.art), { organisation: d.organisation });
  const beschriftung = (k: string) => (t.has(`felder.${d.art}.${k}`) ? t(`felder.${d.art}.${k}` as never) : k);
  const anzeige = (k: string, w: unknown): string => {
    if (w === null || w === undefined || w === '') return t('detail.leer');
    // Bankverbindung der Anmeldung (ADR 0054): hier nur gekürzt – die volle IBAN braucht `lernende.bankdaten.lesen`
    if (k === 'iban') return ibanMaskiert(String(w));
    if (w === true || w === 'ja') return t('detail.ja');
    if (w === false) return t('detail.nein');
    if (Array.isArray(w)) return w.map((x) => anzeige(k, x)).join(', ');
    if (typeof w === 'string' && t.has(`werte.${k}.${w}`)) return t(`werte.${k}.${w}` as never);
    return String(w);
  };
  const zeile = ([k, w]: [string, unknown]) => (
    <BriefZeile key={k} frage={beschriftung(k)}>
      {anzeige(k, w)}
    </BriefZeile>
  );
  /** Das erste belegte Feld unter diesen Namen (die Formulare heißen nicht alle gleich) */
  const feld = (...namen: (string | undefined)[]) =>
    namen.find((n): n is string => n !== undefined && typeof d.daten[n] === 'string' && d.daten[n].trim() !== '');
  const wert = (k: string | undefined) => (k ? (d.daten[k] as string).trim() : undefined);
  const nameFeld = feld('name', 'contactPerson');
  const telefonFeld = feld('telefon', 'phone');
  const emailFeld = feld('email', 'eltern1Email', 'eltern2Email');
  const betreffFeld = feld('betreff');
  const nachrichtFeld = feld(NACHRICHT[d.art]);
  const name = wert(nameFeld) ?? ([wert(feld('vorname')), wert(feld('nachname'))].filter(Boolean).join(' ') || undefined);
  const betreff = wert(betreffFeld);
  const email = wert(emailFeld);
  // Jede Angabe steht einmal: Name im Briefkopf, Betreff und Nachricht als Brief, Nummer und Adresse auf den Griffen
  const gezeigt = [nameFeld, 'vorname', 'nachname', telefonFeld, emailFeld, nachrichtFeld && betreffFeld, nachrichtFeld];
  const angaben = Object.entries(d.daten).filter(
    ([k]) => k !== 'sprache' && k !== 'veranstaltungId' && !istZustimmung(k) && !gezeigt.includes(k),
  );
  const istLeer = (w: unknown) => w === null || w === undefined || w === '' || (Array.isArray(w) && w.length === 0);
  const belegt = angaben.filter(([, w]) => !istLeer(w));
  const leer = angaben.filter(([, w]) => istLeer(w)).map(([k]) => beschriftung(k));
  const tg = await getTranslations('verwaltung.shell');
  // Aufnahme aus der Voranmeldung (O-L01): nur mit Bearbeitungsrecht, Recht „lernende.aufnehmen“ und Schalter
  const aufnahme = d.art === 'voranmeldung' && bearbeiten && darf(a.rollen, 'lernende.aufnehmen') && (await funktionAn('lernplattform'));
  const [kontenAn, aufgenommen] = aufnahme ? await Promise.all([funktionAn('konten'), ladeAufnahme(d.id)]) : [false, null];
  const fertig = ABGESCHLOSSEN.has(d.status);
  const naechster = bearbeiten && fertig ? await ladeNaechstenEingang(d, a) : null;
  return (
    <>
      <NextLink href="/verwaltung/eingaenge" className="inline-flex min-h-12 items-center gap-2 self-start font-bold">
        <ArrowLeft aria-hidden className="size-5" />
        {t('detail.zurueckZurListe')}
      </NextLink>
      <VerwaltungsKopf
        titel={t('detail.titel', {
          art: t(`detail.titelArt.${d.art}`),
          bezug: d.bezugTitel ? 'ja' : 'keiner',
          titel: d.bezugTitel ?? '',
        })}
        kennung={tg('gruppe.kommunikation')}
      />
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Briefbogen
            kopf={d.art === 'voranmeldung' ? t(`art.${d.art}`) : (name ?? t(`art.${d.art}`))}
            zusatz={
              <>
                <time dateTime={d.erstelltAm.toISOString()}>{zeitpunkt(d.erstelltAm)}</time> · {t(`sprachen.${d.sprache}` as never)}
                {/* Sonst steht der Stand unten im Balken */}
                {bearbeiten ? null : ` · ${t(`status.${d.status}`)}`}
              </>
            }
            datum={d.erstelltAm}
            flaeche={ART_FARBE[d.art].flaeche}
          >
            {d.art === 'voranmeldung' ? (
              <Voranmeldeblatt
                id={d.id}
                daten={d.daten}
                kurs={d.kursId ? d.bezugTitel : null}
                jetzt={new Date()}
                rest={(unbekannt) => <dl className="flex flex-col">{unbekannt.map(zeile)}</dl>}
              />
            ) : (
              <>
                <div className="flex flex-col gap-8">
                  {nachrichtFeld ? (
                    <section aria-labelledby="eingang-nachricht" className="flex flex-col gap-3">
                      <h2
                        id="eingang-nachricht"
                        className="font-display text-30 leading-tight font-bold text-balance wrap-anywhere md:text-36"
                      >
                        {betreff ?? beschriftung(nachrichtFeld)}
                      </h2>
                      <p className="max-w-text text-20 leading-relaxed wrap-anywhere whitespace-pre-line md:text-24">
                        {wert(nachrichtFeld)}
                      </p>
                    </section>
                  ) : null}
                  <Kontaktgriffe name={name} telefon={wert(telefonFeld)} email={email} />
                </div>
                {belegt.length ? (
                  <section aria-labelledby="eingang-angaben" className="flex flex-col gap-2 border-t-2 border-tinte pt-4">
                    <h2 id="eingang-angaben" className="text-24">
                      {t('detail.angaben')}
                    </h2>
                    <dl className="flex flex-col">{belegt.map(zeile)}</dl>
                  </section>
                ) : null}
                {leer.length ? <p className="text-16 text-tinte-2">{t('detail.nichtAngegeben', { felder: leer.join(', ') })}</p> : null}
              </>
            )}
            <section aria-labelledby="eingang-einwilligungen" className="flex flex-col gap-4 border-t-2 border-tinte pt-4">
              <h2 id="eingang-einwilligungen" className="text-24">
                {t('detail.einwilligungen')}
              </h2>
              <Zustimmungen liste={d.einwilligungen} zeitpunkt={zeitpunkt} />
            </section>
            <p id="eingang-frist" className="text-16 text-tinte-2">
              {/* Offene Eingänge tragen die Höchstfrist (Tor B/C SP-B B4), abgeschlossene die Frist der Art */}
              {!d.loeschenAb
                ? t('detail.keineFrist')
                : fertig
                  ? t('detail.loeschenAb', { datum: datumLang(d.loeschenAb, 'de') })
                  : t('detail.hoechstfrist', { datum: datumLang(d.loeschenAb, 'de') })}
            </p>
          </Briefbogen>
        </div>
        <div className="flex flex-col gap-8">
          {!bearbeiten ? <p className="text-18 font-bold">{t('detail.nurLesen')}</p> : null}
          {aufnahme ? (
            <AufnahmeKarte
              eingangId={d.id}
              stand={aufgenommen}
              daten={d.daten}
              meldung={typeof sp.aufnahme === 'string' ? sp.aufnahme : undefined}
              einladungen={typeof sp.einladungen === 'string' ? sp.einladungen : undefined}
              kontenAn={kontenAn}
              lernendeSehen={darf(a.rollen, 'lernende.lesen')}
              kurs={d.kursId && d.bezugTitel ? { id: d.kursId, titel: d.bezugTitel } : null}
            />
          ) : null}
          <section aria-labelledby="eingang-notizen" className={karte}>
            <h2 id="eingang-notizen" className="text-24">
              {t('detail.notizen')}
            </h2>
            {d.notizen.length ? (
              <ul className="flex flex-col gap-3">
                {d.notizen.map((n) => (
                  <li key={n.id} className="flex flex-col gap-1 border-l-6 border-gold bg-lampe p-4">
                    <span className="text-16 text-tinte-2">
                      {t('detail.notizVon', { name: n.autorName ?? t('detail.unbekannt'), datum: zeitpunkt(n.erstelltAm) })}
                    </span>
                    <p className="whitespace-pre-line">{n.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-tinte-2">{t('detail.keineNotizen')}</p>
            )}
            {bearbeiten ? (
              <form action={notizHinzufuegen} className="flex flex-col gap-2">
                <input type="hidden" name="id" value={d.id} />
                <label htmlFor="eingang-notiz" className="font-bold">
                  {t('detail.notizNeu')}
                </label>
                <p id="eingang-notiz-hinweis" className="text-16 text-tinte-2">
                  {t('detail.notizHinweis')}
                </p>
                <textarea
                  id="eingang-notiz"
                  name="text"
                  rows={3}
                  maxLength={2000}
                  required
                  aria-describedby="eingang-notiz-hinweis"
                  className="rounded-md border border-rand bg-weiss px-3 py-2 text-18"
                />
                <Button type="submit" variant="outline" className="self-start">
                  {t('detail.notizSpeichern')}
                </Button>
              </form>
            ) : null}
          </section>
          <section aria-label={t('detail.export')} className={karte}>
            <Button asChild variant="outline" className="self-start py-2 text-left whitespace-normal">
              <a href={`/verwaltung/eingaenge/export?format=json&id=${d.id}`}>
                <Download aria-hidden />
                {t('detail.export')}
              </a>
            </Button>
            <p className="text-16 text-tinte-2">{t('exportHinweis')}</p>
            {bearbeiten ? (
              <LoeschenBestaetigen
                id={d.id}
                aktion={endgueltigLoeschen}
                texte={{
                  ausloeser: t('detail.loeschen'),
                  titel: t('detail.loeschenTitel'),
                  text: t('detail.loeschenText'),
                  bestaetigen: t('detail.loeschenBestaetigen'),
                  abbrechen: t('detail.abbrechen'),
                }}
              />
            ) : null}
          </section>
        </div>
      </div>
      {bearbeiten ? (
        <Statusbalken
          id={d.id}
          status={d.status}
          antworten={email ? `mailto:${email}${betreff ? `?subject=${encodeURIComponent(`Re: ${betreff}`)}` : ''}` : undefined}
          loeschenAb={d.loeschenAb ? datumKnapp(d.loeschenAb) : undefined}
          hinweis="eingang-frist"
          danach={
            fertig ? (
              <NaechsterBrief
                von={d.art}
                brief={
                  naechster && {
                    id: naechster.id,
                    art: naechster.art,
                    zusatz: `${t(`detail.titelArt.${naechster.art}`)}, ${eingangWann(naechster.erstelltAm, new Date(), t)}`,
                    noch: naechster.anzahl > 1 ? t('detail.naechsterNoch', { anzahl: naechster.anzahl }) : null,
                  }
                }
                texte={{ naechster: t('detail.naechster'), leer: t('detail.allesGelesen'), leerWeg: t('detail.allesGelesenWeg') }}
              />
            ) : undefined
          }
        >
          {aufnahme && !aufgenommen ? (
            <Button asChild variant="outline" className="statusbalken-sprung">
              <a href="#aufnahme">
                <UserCheck aria-hidden />
                {t('detail.zurAufnahme')}
              </a>
            </Button>
          ) : null}
        </Statusbalken>
      ) : null}
    </>
  );
}
