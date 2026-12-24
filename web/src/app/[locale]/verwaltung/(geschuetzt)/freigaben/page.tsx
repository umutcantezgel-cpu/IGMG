import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FreigabeEntscheidung } from '@/components/verwaltung/freigaben/FreigabeEntscheidung';
import { blattSchluessel, Pruefblatt, Pruefstapel } from '@/components/verwaltung/freigaben/Pruefpult';
import { Meldung } from '@/components/verwaltung/Meldung';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { PILLE } from '@/components/verwaltung/seiten/Ansichten';
import { ListenLeer, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { ohneAktenzeichen } from '@/lib/inhalt/aktenzeichen';
import { darf, verlangeSeitenRecht, type Angemeldet } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import { entscheideFreigabe } from '@/server/actions/freigaben';
import { ladeVerlauf, ladeWarteschlangeMitUeberlauf, type FreigabeEintrag } from '@/server/queries/verwaltung/freigaben';

const STATUS_FARBE = {
  entwurf: 'bg-sand text-tinte-2',
  zur_pruefung: 'bg-info-toenung text-info',
  geprueft: 'bg-gruen-50 text-gruen-800',
} as const;

function darfEntscheiden(a: Angemeldet, e: FreigabeEintrag): boolean {
  // Lern-App: zwei Freigaben nur mit der Rolle „Religiöse Prüfung“ (nie per Administration, ADR 0040 Nr. 5)
  if (e.zweiPruefer) return darf(a.rollen, 'lernapp.religioes.pruefen');
  if (e.art === 'religioes') return darf(a.rollen, 'religioes.freigeben');
  return darf(a.rollen, 'seite.veroeffentlichen', { organisation: e.organisation });
}

/**
 * Verwaltung › Freigaben (ADR 0030, ADR 0032): Warteschlange „zur Prüfung“ getrennt nach religiös und redaktionell,
 * als Stapel (`?blatt=typ:id`): ein Inhalt liegt zum Lesen offen, darunter die Entscheidung mit Kommentar; danach liegt das
 * nächste Blatt oben. Der Verlauf zeigt die letzten 50 Schritte (Schritte der
 * Lern-App ohne prüfende Person und Kommentar, `ladeVerlauf`).
 */
export default async function Freigaben({ searchParams }: PageProps<'/[locale]/verwaltung/freigaben'>) {
  const a = await verlangeSeitenRecht('freigabe.lesen');
  const sp = await searchParams;
  const verlauf = sp.ansicht === 'verlauf';
  const erledigt = sp.erledigt === 'freigeben' || sp.erledigt === 'zurueckweisen' ? sp.erledigt : null;
  const [t, tg, { eintraege: offen, lernappWeitere }] = await Promise.all([
    getTranslations('verwaltung.freigaben'),
    getTranslations('verwaltung.shell'),
    ladeWarteschlangeMitUeberlauf(a.benutzerId),
  ]);
  const zeit = (d: Date) => `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;
  const ansichten = (
    <StandReiter
      titel={t('ansichten')}
      reiter={[
        {
          schluessel: 'offen',
          label: t('offen', { anzahl: offen.length }),
          href: '/verwaltung/freigaben',
          aktiv: !verlauf,
        },
        { schluessel: 'verlauf', label: t('verlauf'), href: '/verwaltung/freigaben?ansicht=verlauf', aktiv: verlauf },
      ]}
    />
  );

  if (verlauf) {
    const zeilen = await ladeVerlauf();
    return (
      <>
        <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={t('einleitung')} />
        {ansichten}
        {zeilen.length === 0 ? (
          <ListenLeer text={t('leerVerlauf')} />
        ) : (
          <TabellenRahmen folge={zeilen.map((z) => z.id).join('|')} beschriftung={t('verlauf')}>
            <table className="w-full min-w-192 border-collapse text-left">
              <thead className="tabellenkopf">
                <tr>
                  {(['am', 'inhalt', 'art', 'status', 'von', 'kommentar'] as const).map((s) => (
                    <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                      {t(`spalte.${s}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z) => (
                  <tr key={z.id} data-wandert={z.id} className="border-t border-linie align-top">
                    <th scope="row" className="px-4 py-3 font-normal tabular-nums">
                      {zeit(z.am)}
                    </th>
                    <td className="px-4 py-3">
                      <span className="block font-bold">{t(`typ.${z.inhaltTyp}`)}</span>
                      <span className="text-16 text-tinte-2">{z.titel ?? z.inhaltId}</span>
                    </td>
                    <td className="px-4 py-3">{t(`gruppe.${z.art}`)}</td>
                    <td className="px-4 py-3">
                      <span className={cn(PILLE, STATUS_FARBE[z.status])}>{t(`status.${z.status}`)}</span>
                    </td>
                    <td className="px-4 py-3">{z.verdeckt ? t('verdeckt') : (z.von ?? t('unbekannt'))}</td>
                    <td className="px-4 py-3 text-16">{z.kommentar ? ohneAktenzeichen(z.kommentar) : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabellenRahmen>
        )}
      </>
    );
  }

  const nr = Math.max(
    0,
    offen.findIndex((e) => blattSchluessel(e) === sp.blatt),
  );
  const eintrag = offen[nr];
  const darfEs = eintrag ? darfEntscheiden(a, eintrag) : false;
  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={t('einleitung')} />
      {ansichten}
      {erledigt ? <Meldung art="erfolg">{t(`erledigt.${erledigt}`)}</Meldung> : null}
      {eintrag ? (
        <div className="grid items-start gap-x-10 gap-y-8 xl:grid-cols-[19rem_minmax(0,1fr)]">
          <Pruefstapel
            eintraege={offen}
            aktiv={nr}
            fuss={
              lernappWeitere > 0 ? (
                // Überlauf der Grenze (200): die Lern-App-Bausteine stehen vollständig in ihrer eigenen Prüfoberfläche
                <Meldung art="info">
                  <span className="flex flex-col gap-2">
                    <span>{t('lernappUeberlauf', { anzahl: lernappWeitere })}</span>
                    <NextLink
                      href="/verwaltung/lernapp/religioes"
                      className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
                    >
                      {t('lernappUeberlaufLink')}
                      <ArrowRight aria-hidden className="size-4" />
                    </NextLink>
                  </span>
                </Meldung>
              ) : null
            }
          />
          <Pruefblatt
            eintrag={eintrag}
            nr={nr}
            anzahl={offen.length}
            zurueck={offen[nr - 1]}
            weiter={offen[nr + 1]}
            darfEntscheiden={darfEs}
          >
            {eintrag.zweiPruefer ? (
              darfEs ? (
                <NextLink
                  href={eintrag.zweiPruefer.href}
                  aria-label={t('zweiPrueferPruefenName', { titel: eintrag.titel })}
                  className="inline-flex min-h-14 items-center gap-3 self-start rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline hover:text-weiss"
                >
                  {t('zweiPrueferPruefen')}
                  <ArrowRight aria-hidden className="size-5" />
                </NextLink>
              ) : (
                <Meldung art="info">{t('nurLernappReligioes')}</Meldung>
              )
            ) : darfEs ? (
              <FreigabeEntscheidung
                key={blattSchluessel(eintrag)}
                aktion={entscheideFreigabe}
                inhaltTyp={eintrag.inhaltTyp}
                inhaltId={eintrag.inhaltId}
                stand={eintrag.stand}
                titel={eintrag.titel}
                weiter={offen[nr + 1] ? blattSchluessel(offen[nr + 1]!) : undefined}
              />
            ) : (
              <Meldung art="info">{eintrag.art === 'religioes' ? t('nurReligioes') : t('nurVeroeffentlichen')}</Meldung>
            )}
          </Pruefblatt>
        </div>
      ) : (
        <ListenLeer text={t('leer')} />
      )}
    </>
  );
}
