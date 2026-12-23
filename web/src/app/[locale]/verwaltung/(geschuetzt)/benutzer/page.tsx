import { Pencil, UserPlus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Button } from '@/components/ui/button';
import { Schluesselbrett } from '@/components/verwaltung/benutzer/Schluesselbrett';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenKarte, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { datumLang, datumOhneWochentag, uhrzeit } from '@/lib/i18n/format';
import { istKinderAdresse } from '@/lib/konto/regeln';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { cn } from '@/lib/utils';
import type { RollenZuweisung } from '@/lib/rechte/matrix';
import { einladungWiderrufen } from '@/server/actions/benutzer';
import { ladeBenutzerListe, ladeOffeneEinladungen } from '@/server/queries/verwaltung/benutzer';

const pille = 'inline-flex items-center rounded-pill px-3 py-0.5 text-16 font-bold whitespace-nowrap';
/** Ohne Wochentag, damit die Angabe am Telefon in eine Zeile passt */
const zeitpunktKurz = (d: Date) => `${datumOhneWochentag(d, 'de')}, ${uhrzeit(d, 'de')}`;
const zeitpunkt = (d: Date) => `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;

/** Verwaltung › Benutzer und Rollen (C12, Blatt V12): Konten, Zwei-Faktor-Status, offene Einladungen. */
export default async function BenutzerVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/benutzer'>) {
  const a = await verlangeSeitenRecht('benutzer.lesen');
  const [t, tr, sp, konten, einladungen] = await Promise.all([
    getTranslations('verwaltung.benutzer'),
    getTranslations('verwaltung.rollen'),
    searchParams,
    ladeBenutzerListe(a),
    ladeOffeneEinladungen(),
  ]);
  const rollenText = (rollen: RollenZuweisung[]) =>
    rollen.map((r) => (r.organisation ? `${tr(r.rolle)} (${t(`organisationen.${r.organisation}`)})` : tr(r.rolle))).join(', ');
  const meldung = typeof sp.meldung === 'string' && ['widerrufen', 'geloescht'].includes(sp.meldung) ? sp.meldung : null;
  const tg = await getTranslations('verwaltung.shell');
  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.betrieb')}
        einleitung={t('untertitel')}
        aktion={
          darf(a.rollen, 'benutzer.einladen') ? (
            <Button asChild>
              <NextLink href="/verwaltung/benutzer/einladen">
                <UserPlus aria-hidden />
                {t('einladen')}
              </NextLink>
            </Button>
          ) : null
        }
      />
      {meldung ? <Meldung art="erfolg">{t(`meldung.${meldung}` as never)}</Meldung> : null}
      {konten.length ? <Schluesselbrett konten={konten} /> : null}
      <section aria-labelledby="benutzer-konten" className="flex flex-col gap-3">
        <h2 id="benutzer-konten" className="text-24 font-bold md:text-36">
          {t('listeTitel')}
        </h2>
        <p className="text-16 text-tinte-2" role="status">
          {t('anzahl', { anzahl: konten.length })}
        </p>
        {konten.length === 0 ? (
          <p className="border-t-2 border-tinte py-5 text-tinte-2">{t('leer')}</p>
        ) : (
          <TabellenRahmen
            beschriftung={t('listeTitel')}
            mobil={
              <Listenreihe>
                {konten.map((k) => (
                  <ListenKarte
                    key={k.id}
                    id={k.id}
                    ebene={3}
                    bild={
                      <span className="grid size-full place-items-center">
                        <Sternmarke name={k.name} className={cn('size-14 text-20 md:size-16', k.gesperrtAm && 'grayscale')} />
                      </span>
                    }
                    titel={
                      <>
                        {k.name}
                        {k.id === a.benutzerId ? (
                          <span className="font-text text-16 font-normal tracking-normal text-tinte-2"> {t('du')}</span>
                        ) : null}
                      </>
                    }
                    href={`/verwaltung/benutzer/${k.id}`}
                    oeffnen={[t('bearbeiten', { name: k.name }), k.id === a.benutzerId && t('du')].filter(Boolean).join(' ')}
                    angaben={[
                      {
                        label: t('spalte.rollen'),
                        wert: k.rollen.length ? <strong className="text-tinte">{rollenText(k.rollen)}</strong> : t('ohneRolle'),
                      },
                      {
                        label: t('spalte.email'),
                        wert: <span className="wrap-anywhere">{istKinderAdresse(k.email) ? t('kinderzugang') : k.email}</span>,
                      },
                      // Nur was Aufmerksamkeit braucht: Eingerichtet und aktiv ist der Normalfall
                      ...(k.gesperrtAm
                        ? [{ label: t('spalte.status'), wert: <strong className="text-fehler">{t('status.gesperrt')}</strong> }]
                        : []),
                      ...(k.zweiFaktor
                        ? []
                        : [
                            {
                              label: t('spalte.zweiFaktor'),
                              zeigen: true,
                              // Pflicht ist sie nur für Rollen der Verwaltung
                              wert: (
                                <strong className={k.rollen.length ? 'text-warnung' : 'font-normal'}>
                                  {t('zweiFaktorStatus.ausstehend')}
                                </strong>
                              ),
                            },
                          ]),
                      {
                        label: t('spalte.letzteAnmeldung'),
                        zeigen: true,
                        zahl: true,
                        wert: k.letzteAnmeldung ? zeitpunktKurz(k.letzteAnmeldung) : t('nie'),
                      },
                    ]}
                  />
                ))}
              </Listenreihe>
            }
          >
            <table className="w-full min-w-224 border-collapse text-left">
              <thead className="tabellenkopf">
                <tr>
                  {(['name', 'rollen', 'zweiFaktor', 'status', 'letzteAnmeldung', 'aktion'] as const).map((s) => (
                    <th key={s} scope="col" className="px-3 py-3 text-16 font-bold">
                      {t(`spalte.${s}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {konten.map((k) => (
                  <tr key={k.id} className="border-t border-linie align-middle">
                    <th scope="row" className="px-3 py-3">
                      <span className="flex items-center gap-3">
                        <Sternmarke name={k.name} className={cn('size-12 text-18', k.gesperrtAm && 'grayscale')} />
                        <span className="font-display text-20 leading-tight font-bold">
                          {k.name}
                          {k.id === a.benutzerId ? (
                            <span className="font-text text-16 font-normal tracking-normal text-tinte-2"> {t('du')}</span>
                          ) : null}
                          <span className="block font-text text-16 font-normal tracking-normal wrap-anywhere text-tinte-2">
                            {istKinderAdresse(k.email) ? t('kinderzugang') : k.email}
                          </span>
                        </span>
                      </span>
                    </th>
                    <td className="px-3 py-3">{rollenText(k.rollen) || '–'}</td>
                    <td className="px-3 py-3">
                      <span className={k.zweiFaktor ? `${pille} bg-gruen-50 text-gruen-800` : `${pille} bg-warnung-toenung text-warnung`}>
                        {t(k.zweiFaktor ? 'zweiFaktorStatus.eingerichtet' : 'zweiFaktorStatus.ausstehend')}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={k.gesperrtAm ? `${pille} bg-fehler-toenung text-fehler` : `${pille} bg-gruen-50 text-gruen-800`}>
                        {t(k.gesperrtAm ? 'status.gesperrt' : 'status.aktiv')}
                      </span>
                    </td>
                    <td className="px-3 py-3">{k.letzteAnmeldung ? zeitpunkt(k.letzteAnmeldung) : t('nie')}</td>
                    <td className="px-3 py-3">
                      <Button asChild variant="outline" size="icon">
                        <NextLink href={`/verwaltung/benutzer/${k.id}`}>
                          <Pencil aria-hidden />
                          <span className="sr-only">{t('bearbeiten', { name: k.name })}</span>
                        </NextLink>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabellenRahmen>
        )}
      </section>
      <section aria-labelledby="benutzer-einladungen" className="flex flex-col gap-3">
        <h2 id="benutzer-einladungen" className="text-24 font-bold md:text-36">
          {t('einladungen.titel')}
        </h2>
        {einladungen.length === 0 ? (
          <p className="text-tinte-2">{t('einladungen.leer')}</p>
        ) : (
          <TabellenRahmen
            beschriftung={t('einladungen.titel')}
            mobil={
              <Listenreihe>
                {einladungen.map((e) => (
                  <ListenKarte
                    key={e.id}
                    ebene={3}
                    bild={
                      <span className="grid size-full place-items-center">
                        <Sternmarke name={e.name} className={cn('size-14 text-20 md:size-16', e.abgelaufen && 'grayscale')} />
                      </span>
                    }
                    titel={e.name}
                    angaben={[
                      { label: t('spalte.rollen'), wert: <strong className="text-tinte">{rollenText(e.rollen)}</strong> },
                      { label: t('spalte.email'), wert: <span className="wrap-anywhere">{e.email}</span> },
                      {
                        label: t('spalte.gueltigBis'),
                        zeigen: true,
                        zahl: true,
                        wert: (
                          <>
                            {zeitpunktKurz(e.laeuftAb)}
                            {e.abgelaufen ? <strong className="text-fehler"> {t('einladungen.abgelaufen')}</strong> : null}
                          </>
                        ),
                      },
                    ]}
                    aktionen={
                      darf(a.rollen, 'benutzer.einladen') ? (
                        <form action={einladungWiderrufen}>
                          <input type="hidden" name="id" value={e.id} />
                          <Button type="submit" variant="outline" aria-label={t('einladungen.widerrufenLabel', { name: e.name })}>
                            {t('einladungen.widerrufen')}
                          </Button>
                        </form>
                      ) : undefined
                    }
                  />
                ))}
              </Listenreihe>
            }
          >
            <table className="w-full min-w-192 border-collapse text-left">
              <thead className="tabellenkopf">
                <tr>
                  {(['name', 'email', 'rollen', 'gueltigBis', 'aktion'] as const).map((s) => (
                    <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                      {t(`spalte.${s}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {einladungen.map((e) => (
                  <tr key={e.id} className="border-t border-linie align-middle">
                    <th scope="row" className="px-4 py-3 font-bold">
                      {e.name}
                    </th>
                    <td className="px-4 py-3 break-words">{e.email}</td>
                    <td className="px-4 py-3">{rollenText(e.rollen)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {zeitpunkt(e.laeuftAb)}
                      {e.abgelaufen ? <span className="block text-16 font-bold text-fehler">{t('einladungen.abgelaufen')}</span> : null}
                    </td>
                    <td className="px-4 py-3">
                      {darf(a.rollen, 'benutzer.einladen') ? (
                        <form action={einladungWiderrufen}>
                          <input type="hidden" name="id" value={e.id} />
                          <Button type="submit" variant="outline" aria-label={t('einladungen.widerrufenLabel', { name: e.name })}>
                            {t('einladungen.widerrufen')}
                          </Button>
                        </form>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabellenRahmen>
        )}
      </section>
    </>
  );
}
