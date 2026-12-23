import { Eye, Pencil, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { ListenKarte, ListenLeer, Listenreihe, TabellenRahmen } from '@/components/verwaltung/TabellenRahmen';
import { Registerabschnitt } from '@/components/verwaltung/register/Registerabschnitt';
import { Zeilenfliese } from '@/components/verwaltung/register/Zeilenfliese';
import { BeitragsTitel } from '@/components/verwaltung/schaufenster/BeitragsTitel';
import { Briefmarke, THEMENTON } from '@/components/verwaltung/newsletter/Briefmarke';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { THEMEN } from '@/lib/validierung/formulare/newsletter';
import { empfaengerUebersicht, ladeAusgaben, type Ausgabe } from '@/server/queries/verwaltung/newsletter';

/**
 * Verwaltung › Newsletter (AUFTRAG 3.10, K-B): Empfängerzahlen je Thema (nie Adressen) und die Ausgaben mit Stand.
 * Lesen mit `newsletter.lesen` (auch Leitung), Schreiben und Versenden mit `newsletter.senden`.
 */
export default async function NewsletterVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/newsletter'>) {
  const a = await verlangeSeitenRecht('newsletter.lesen');
  const [t, tg, ausgaben, zahlen, suche] = await Promise.all([
    getTranslations('verwaltung.newsletter'),
    getTranslations('verwaltung.shell'),
    ladeAusgaben(),
    empfaengerUebersicht(),
    searchParams,
  ]);
  const darfSenden = darf(a.rollen, 'newsletter.senden');
  const themen = (x: Ausgabe) => (x.themen.length ? x.themen.map((th) => t(`themen.${th}`)).join(', ') : t('themen.alle'));
  const stand = (x: Ausgabe) =>
    x.versendetAm ? (
      <Statusstern ton="gut">{t('stand.versendet', { datum: datumOhneWochentag(x.versendetAm, 'de'), anzahl: x.empfaenger })}</Statusstern>
    ) : (
      <Statusstern ton="offen">{t('stand.entwurf')}</Statusstern>
    );
  /** Motiv der ersten Marke auf dem Brief; ohne Thema geht er an alle und trägt das allgemeine */
  const motiv = (x: Ausgabe) => {
    const thema = THEMEN.find((th) => x.themen.includes(th)) ?? 'allgemein';
    return { kennung: `newsletter-${thema}`, ton: THEMENTON[thema], blass: !x.versendetAm };
  };
  const darfBearbeiten = (x: Ausgabe) => darfSenden && !x.versendetAm;
  const aktion = (x: Ausgabe) => {
    const bearbeiten = darfBearbeiten(x);
    return (
      <Button asChild variant="outline" size="icon">
        <NextLink href={`/verwaltung/newsletter/${x.id}`}>
          {bearbeiten ? <Pencil aria-hidden /> : <Eye aria-hidden />}
          <span className="sr-only">
            {bearbeiten ? t('aktionBearbeiten', { betreff: x.betreff.de }) : t('aktionAnsehen', { betreff: x.betreff.de })}
          </span>
        </NextLink>
      </Button>
    );
  };
  const anlegen = darfSenden ? (
    <Button asChild>
      <NextLink href="/verwaltung/newsletter/neu">
        <Plus aria-hidden />
        {t('neu')}
      </NextLink>
    </Button>
  ) : null;

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.kommunikation')}
        einleitung={t('einleitung')}
        aktion={ausgaben.length ? anlegen : null}
      />
      {suche.geloescht ? <Meldung art="erfolg">{t('geloescht')}</Meldung> : null}
      <Registerabschnitt
        id="newsletter-empfaenger"
        titel={t('empfaenger.titel')}
        einleitung={<p className="text-16 text-tinte-2">{t('empfaenger.hinweis')}</p>}
      >
        <p className="font-display text-30 leading-tight font-bold tabular-nums">{t('empfaenger.gesamt', { anzahl: zahlen.gesamt })}</p>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {THEMEN.map((thema) => (
            <li key={thema} className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]">
              <Briefmarke thema={thema}>
                <span className="text-16 leading-tight font-bold">{t(`themen.${thema}`)}</span>
                <span className="mt-auto text-16 leading-tight text-tinte-2 tabular-nums">
                  {t('empfaenger.thema', { anzahl: zahlen.je[thema] })}
                </span>
              </Briefmarke>
            </li>
          ))}
        </ul>
      </Registerabschnitt>
      <h2 className="font-display text-24 font-semibold">{t('ausgaben')}</h2>
      {ausgaben.length === 0 ? (
        <ListenLeer text={t('leer')} aktion={anlegen ?? undefined} />
      ) : (
        <TabellenRahmen
          beschriftung={t('tabelle')}
          mobil={
            <Listenreihe>
              {ausgaben.map((x) => (
                <ListenKarte
                  key={x.id}
                  ebene={3}
                  titel={x.betreff.de}
                  bild={<Zeilenfliese {...motiv(x)} />}
                  href={`/verwaltung/newsletter/${x.id}`}
                  oeffnen={t(darfBearbeiten(x) ? 'aktionBearbeiten' : 'aktionAnsehen', { betreff: x.betreff.de })}
                  angaben={[
                    { label: t('spalte.themen'), wert: themen(x) },
                    {
                      label: t('spalte.stand'),
                      wert: stand(x),
                    },
                  ]}
                />
              ))}
            </Listenreihe>
          }
        >
          <table className="w-full min-w-192 border-collapse text-left">
            <caption className="sr-only">{t('tabelle')}</caption>
            <thead className="tabellenkopf">
              <tr>
                {(['betreff', 'themen', 'stand', 'aktionen'] as const).map((s) => (
                  <th key={s} scope="col" className="px-4 py-3 text-16 font-bold">
                    {t(`spalte.${s}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ausgaben.map((x) => (
                <tr key={x.id} className="border-t border-linie align-middle">
                  <th scope="row" className="py-2 pr-4 pl-2">
                    <BeitragsTitel {...motiv(x)}>{x.betreff.de}</BeitragsTitel>
                  </th>
                  <td className="px-4 py-3">{themen(x)}</td>
                  <td className="px-4 py-3">{stand(x)}</td>
                  <td className="px-4 py-3">{aktion(x)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabellenRahmen>
      )}
    </>
  );
}
