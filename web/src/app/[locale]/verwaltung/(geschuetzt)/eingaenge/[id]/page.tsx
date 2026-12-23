import { ArrowLeft, Download, Stamp } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Button } from '@/components/ui/button';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { Briefbogen, BriefZeile } from '@/components/verwaltung/brief/Briefbogen';
import { ART_FARBE } from '@/components/verwaltung/brief/Umschlag';
import { AufnahmeKarte } from '@/components/verwaltung/lernen/AufnahmeKarte';
import { funktionAn } from '@/lib/funktionen';
import { ABGESCHLOSSEN, bearbeitungsRecht, EINGANG_STATUS } from '@/lib/eingaenge/arten';
import { datumKurz, datumLang, uhrzeit } from '@/lib/i18n/format';
import { ibanMaskiert } from '@/lib/lernen/schueler';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { lokaleTeile } from '@/lib/termine';
import { endgueltigLoeschen, notizHinzufuegen, setzeStatus } from '@/server/actions/eingaenge';
import { ladeEingangDetail } from '@/server/queries/verwaltung/eingaenge';

/** Randspalte neben dem Brief: Abschnitte unter einer kräftigen Linie statt weiterer Kästen */
const karte = 'flex flex-col gap-4 border-t-2 border-tinte pt-4';
const feld = 'min-h-12 rounded-md border border-rand bg-weiss px-3 text-18';

const zeitpunkt = (d: Date) => `${datumKurz(d, 'de')} ${lokaleTeile(d).jahr}, ${uhrzeit(d, 'de')}`;

/**
 * Verwaltung › Eingang (C08, Blatt V08): entschlüsselte Angaben – jeder Abruf steht im Audit-Log (G-07) –,
 * Einwilligungen mit Zeitpunkt und Textfassung, Status, interne Notizen, Export und endgültiges Löschen.
 * Anmeldung mit Beitrag (ADR 0054): IBAN nur gekürzt, Gesundheitsangaben sichtbar (sie stehen nur mit Einwilligung da).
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
  const angaben = Object.entries(d.daten).filter(([k]) => k !== 'sprache');
  const tg = await getTranslations('verwaltung.shell');
  // Aufnahme aus der Voranmeldung (O-L01): nur mit Bearbeitungsrecht, Recht „lernende.aufnehmen“ und Schalter
  const aufnahme = d.art === 'voranmeldung' && bearbeiten && darf(a.rollen, 'lernende.aufnehmen') && (await funktionAn('lernplattform'));
  const kontenAn = aufnahme ? await funktionAn('konten') : false;
  return (
    <>
      <NextLink href="/verwaltung/eingaenge" className="inline-flex min-h-12 items-center gap-2 self-start font-bold">
        <ArrowLeft aria-hidden className="size-5" />
        {t('detail.zurueckZurListe')}
      </NextLink>
      <VerwaltungsKopf titel={t('detail.titel', { datum: zeitpunkt(d.erstelltAm) })} kennung={tg('gruppe.kommunikation')} />
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Briefbogen
            kopf={t(`art.${d.art}`)}
            zusatz={
              <>
                {d.bezugTitel ? `${d.bezugTitel} · ` : ''}
                {t(`status.${d.status}`)} · {t(`sprachen.${d.sprache}` as never)}
              </>
            }
            datum={d.erstelltAm}
            flaeche={ART_FARBE[d.art].flaeche}
          >
            <section aria-labelledby="eingang-angaben" className="flex flex-col gap-2">
              <h2 id="eingang-angaben" className="text-24">
                {t('detail.angaben')}
              </h2>
              <dl className="flex flex-col">
                {/* Voranmeldung über „Für diesen Kurs voranmelden“ (F-44): der Kurs steht als Bezug, nicht in den Formulardaten */}
                {d.kursId && d.bezugTitel ? <BriefZeile frage={t('detail.kurs')}>{d.bezugTitel}</BriefZeile> : null}
                {angaben.map(([k, w]) => (
                  <BriefZeile key={k} frage={beschriftung(k)}>
                    {anzeige(k, w)}
                  </BriefZeile>
                ))}
              </dl>
              {'iban' in d.daten ? <p className="text-16 text-tinte-2">{t('detail.ibanGekuerzt')}</p> : null}
            </section>
            <section aria-labelledby="eingang-einwilligungen" className="flex flex-col gap-3">
              <h2 id="eingang-einwilligungen" className="text-24">
                {t('detail.einwilligungen')}
              </h2>
              {d.einwilligungen.length ? (
                <ul className="flex flex-col gap-3">
                  {d.einwilligungen.map((e) => (
                    <li key={e.textSchluessel} className="flex items-start gap-3 text-16">
                      <Stamp aria-hidden className="mt-0.5 size-5 shrink-0 text-gruen-700" />
                      <span className="min-w-0 break-words">
                        {t('detail.einwilligungZeile', {
                          text: e.textSchluessel,
                          datum: zeitpunkt(e.erteiltAm),
                          version: e.textVersion.slice(0, 12),
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-tinte-2">{t('detail.keineEinwilligung')}</p>
              )}
            </section>
            <p className="text-16 text-tinte-2">
              {/* Offene Eingänge tragen die Höchstfrist (Tor B/C SP-B B4), abgeschlossene die Frist der Art */}
              {!d.loeschenAb
                ? t('detail.keineFrist')
                : ABGESCHLOSSEN.has(d.status)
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
              daten={d.daten}
              meldung={typeof sp.aufnahme === 'string' ? sp.aufnahme : undefined}
              einladungen={typeof sp.einladungen === 'string' ? sp.einladungen : undefined}
              kontenAn={kontenAn}
              lernendeSehen={darf(a.rollen, 'lernende.lesen')}
              kurs={d.kursId && d.bezugTitel ? { id: d.kursId, titel: d.bezugTitel } : null}
            />
          ) : null}
          {bearbeiten ? (
            <section aria-labelledby="eingang-status" className={karte}>
              <h2 id="eingang-status" className="text-24">
                {t('detail.status')}
              </h2>
              <form action={setzeStatus} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={d.id} />
                <label className="flex flex-col gap-1 font-bold">
                  {t('spalte.status')}
                  <select name="status" defaultValue={d.status} className={feld}>
                    {EINGANG_STATUS.map((s) => (
                      <option key={s} value={s}>
                        {t(`status.${s}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-16 text-tinte-2">{t('detail.statusHinweis')}</p>
                <Button type="submit" className="self-start">
                  {t('detail.statusSpeichern')}
                </Button>
              </form>
            </section>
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
    </>
  );
}
