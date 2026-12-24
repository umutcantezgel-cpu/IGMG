import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { MODULE } from '@/components/verwaltung/shell/module';
import { Kennzahlen } from '@/components/verwaltung/uebersicht/Kennzahlen';
import { ImLot } from '@/components/verwaltung/uebersicht/ImLot';
import { Startwand } from '@/components/verwaltung/uebersicht/Startwand';
import { Listen } from '@/components/verwaltung/uebersicht/Listen';
import { sichtbareKacheln } from '@/components/verwaltung/uebersicht/sichtbarkeit';
import { Tagesbuehne } from '@/components/verwaltung/uebersicht/Tagesbuehne';
import { Unterrichtszeile } from '@/components/verwaltung/uebersicht/Unterrichtszeile';
import { LeerBild } from '@/components/verwaltung/leer/LeerBild';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { darf, verlangeSeitenRecht, verlangeSitzung } from '@/lib/rechte/pruefe';
import { ladeGebetszeitenAbHeute } from '@/server/queries/gebetszeiten';
import { ladeBetriebslage } from '@/server/queries/verwaltung/betriebslage';
import { sichtbarkeit } from '@/server/queries/verwaltung/eingaenge';
import { ladeSchalter, ladeUebersicht, ladeUnterrichtstag, ladeZaehler } from '@/server/queries/verwaltung/uebersicht';

/**
 * Verwaltung › Übersicht (Blatt V01, Paket C01, ADR 0055): der heutige Tag mit dem, was wartet, die häufigsten Handgriffe, die
 * nächsten Termine und die letzten Neuigkeiten; für die Administration dazu, ob der Betrieb im Lot ist (`ImLot`).
 * Nur lesen. Die Kacheln folgen `MODULE` (gebaut und Leserecht), damit später freigeschaltete Module ohne Änderung
 * hier erscheinen.
 */
export default async function Uebersicht() {
  // Datum des Tages je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  // Die Rolle „Sprachprüfung“ hat keine Übersicht: ihr Einstieg ist die Prüfoberfläche (ADR 0041, Fortschreibung S-L1)
  const sitzung = await verlangeSitzung();
  if (!darf(sitzung.rollen, 'uebersicht.lesen') && darf(sitzung.rollen, 'lernapp.sprache.pruefen') && (await ladeSchalter()).lernapp)
    redirect('/verwaltung/lernapp/sprachpruefung');
  const a = await verlangeSeitenRecht('uebersicht.lesen');
  const [t, tv] = await Promise.all([getTranslations('verwaltung.uebersicht'), getTranslations('verwaltung')]);
  const schalter = await ladeSchalter();
  const jetzt = new Date();
  const heute = berlinerDatum(jetzt);
  const [zaehler, daten, unterricht, fenster] = await Promise.all([
    // dieselben Zahlen wie in der Seitenleiste
    ladeZaehler(a),
    ladeUebersicht(a, new Set(), jetzt),
    ladeUnterrichtstag(a, heute),
    ladeGebetszeitenAbHeute(),
  ]);
  const zeiten = fenster.tage.find((tag) => tag.datum === heute) ?? null;
  const lage = await ladeBetriebslage(a, { heute, jetzt, zeitenHeute: zeiten !== null, termine: daten.kommend?.length ?? null });
  // Wer nur Voranmeldungen liest (Bildung), bekommt sie beim Namen genannt
  const nurVoranmeldungen = sichtbarkeit(a).arten.join() === 'voranmeldung';
  const kacheln = sichtbareKacheln(MODULE, a.rollen, schalter).flatMap((k) => {
    const wert = zaehler[k.schluessel];
    if (wert === undefined) return [];
    const label = k.schluessel === 'eingaenge' && nurVoranmeldungen ? t('voranmeldungen') : tv(`module.${k.schluessel}`);
    return [{ schluessel: k.schluessel, pfad: k.pfad, label, wert, hinweis: t(`hinweis.${k.schluessel}`) }];
  });
  const leer = kacheln.length === 0 && !unterricht && daten.kommend === null && daten.neuigkeiten === null;
  return (
    <>
      <Tagesbuehne name={a.name} jetzt={jetzt} zeiten={zeiten}>
        {kacheln.length ? <Kennzahlen kacheln={kacheln} titel={t('kennzahlen')} /> : null}
      </Tagesbuehne>
      {lage?.klemmt.length ? <ImLot lage={lage} /> : null}
      <Startwand rollen={a.rollen} lernplattform={schalter.lernplattform} />
      {unterricht ? <Unterrichtszeile tag={unterricht} heute={heute} /> : null}
      <Listen
        neuigkeiten={daten.neuigkeiten}
        kommend={daten.kommend}
        jetzt={jetzt}
        texte={{
          neuigkeiten: t('neuigkeiten'),
          neuigkeitenLeer: t('neuigkeitenLeer'),
          veranstaltungen: t('veranstaltungen'),
          veranstaltungenLeer: t('veranstaltungenLeer'),
          ganztaegig: t('ganztaegig'),
          status: { entwurf: t('status.entwurf'), veroeffentlicht: t('status.veroeffentlicht') },
        }}
      />
      {lage && !lage.klemmt.length ? <ImLot lage={lage} /> : null}
      {leer ? (
        <div className="flex flex-wrap items-center gap-8 border-t-2 border-tinte pt-8">
          <LeerBild />
          <p className="text-20 text-tinte-2">{t('leer')}</p>
        </div>
      ) : null}
    </>
  );
}
