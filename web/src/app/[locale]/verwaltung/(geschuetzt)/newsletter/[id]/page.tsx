import type { JSONContent } from '@tiptap/core';
import { ArrowLeft, Trash2 } from 'lucide-react';
import NextLink from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { AusgabeFormular, VersandFormular } from '@/components/verwaltung/newsletter/AusgabeFormular';
import { Briefmarke, Markenbild } from '@/components/verwaltung/newsletter/Briefmarke';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { RichText } from '@/components/website/RichText';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { THEMEN } from '@/lib/validierung/formulare/newsletter';
import { loescheAusgabe, speichereAusgabe, versendeAusgabe } from '@/server/actions/newsletter';
import { empfaengerFuer, ladeAusgabe } from '@/server/queries/verwaltung/newsletter';

/**
 * Verwaltung › Newsletter-Ausgabe: Entwurf schreiben (`neu` legt an), Versand mit Bestätigung; versendete Ausgaben nur
 * lesen (Vorschau). Ohne `newsletter.senden` nur lesen.
 */
export default async function AusgabeSeite({ params, searchParams }: PageProps<'/[locale]/verwaltung/newsletter/[id]'>) {
  const a = await verlangeSeitenRecht('newsletter.lesen');
  const [{ id }, suche] = await Promise.all([params, searchParams]);
  const darfSenden = darf(a.rollen, 'newsletter.senden');
  const neu = id === 'neu';
  if (neu && !darfSenden) redirect('/verwaltung/kein-zugriff');
  const x = neu ? null : await ladeAusgabe(id);
  if (!neu && !x) notFound();
  const [t, tg, empfaenger] = await Promise.all([
    getTranslations('verwaltung.newsletter'),
    getTranslations('verwaltung.shell'),
    x && !x.versendetAm ? empfaengerFuer(x.themen) : Promise.resolve(0),
  ]);
  const marken = Object.fromEntries(THEMEN.map((thema) => [thema, <Markenbild key={thema} thema={thema} />])) as Record<
    (typeof THEMEN)[number],
    ReactNode
  >;
  const zurueck = (
    <NextLink
      href="/verwaltung/newsletter"
      className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {t('zurueck')}
    </NextLink>
  );
  if (!x)
    return (
      <>
        {zurueck}
        <VerwaltungsKopf titel={t('neuTitel')} kennung={tg('gruppe.kommunikation')} />
        <AusgabeFormular
          aktion={speichereAusgabe}
          startwerte={{ themen: [] }}
          texte={{ De: null, Tr: null, En: null }}
          modus="neu"
          marken={marken}
        />
      </>
    );
  const texte = {
    De: (x.inhalt.de as JSONContent | undefined) ?? null,
    Tr: (x.inhalt.tr as JSONContent | undefined) ?? null,
    En: (x.inhalt.en as JSONContent | undefined) ?? null,
  };
  const bearbeitbar = darfSenden && !x.versendetAm;
  return (
    <>
      {zurueck}
      <VerwaltungsKopf titel={x.betreff.de} kennung={tg('gruppe.kommunikation')} />
      {suche.angelegt ? <Meldung art="erfolg">{t('angelegt')}</Meldung> : null}
      {x.versendetAm ? (
        <Meldung art="info">{t('versand.versendet', { datum: datumOhneWochentag(x.versendetAm, 'de'), anzahl: x.empfaenger })}</Meldung>
      ) : null}
      {bearbeitbar ? (
        <>
          <AusgabeFormular
            aktion={speichereAusgabe}
            startwerte={{
              id: x.id,
              betreffDe: x.betreff.de,
              betreffTr: x.betreff.tr ?? '',
              betreffEn: x.betreff.en ?? '',
              themen: x.themen,
            }}
            texte={texte}
            modus="bearbeiten"
            marken={marken}
          />
          <section
            aria-labelledby="newsletter-versand"
            className="relative isolate grid items-center gap-x-10 gap-y-6 overflow-clip bg-gruen-950 p-5 pt-24 text-weiss max-md:-mx-4 md:grid-cols-[auto_minmax(0,1fr)] md:p-10 md:pt-36"
          >
            {/* Der zugeklebte Umschlag: Klappe, darauf das Siegel mit der Zahl der Empfänger */}
            <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 top-0 -z-10 h-20 w-full md:h-30">
              <path d="M0 0h100L50 20Z" className="fill-gruen-800" />
            </svg>
            <p aria-hidden className="grid size-28 place-items-center bg-gold text-gruen-950 sternform md:size-40">
              <span className="zeit text-36 leading-none md:text-anzeige-64">{empfaenger}</span>
            </p>
            <div className="flex min-w-0 flex-col gap-3">
              <h2 id="newsletter-versand" className="text-30 font-bold md:text-36">
                {t('versand.titel')}
              </h2>
              <VersandFormular aktion={versendeAusgabe} id={x.id} empfaenger={empfaenger} />
            </div>
          </section>
          <form action={loescheAusgabe}>
            <input type="hidden" name="id" value={x.id} />
            <Button type="submit" variant="outline" className="hover:border-fehler hover:bg-fehler-toenung hover:text-fehler">
              <Trash2 aria-hidden />
              {t('loeschen')}
            </Button>
          </form>
        </>
      ) : (
        <section aria-labelledby="newsletter-vorschau" className="schreibblatt flex flex-col gap-5 max-md:-mx-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2 id="newsletter-vorschau" className="text-18 font-bold text-tinte-2">
              {t('vorschau')}
            </h2>
            <ul className="flex flex-wrap gap-3">
              {THEMEN.filter((thema) => x.themen.includes(thema)).map((thema) => (
                <li key={thema} className="w-32 drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]">
                  <Briefmarke thema={thema}>
                    <span className="text-16 leading-tight font-bold">{t(`themen.${thema}`)}</span>
                  </Briefmarke>
                </li>
              ))}
            </ul>
          </div>
          <RichText doc={texte.De} />
          {!darfSenden && !x.versendetAm ? <p className="text-16 text-tinte-2">{t('versand.keinRecht')}</p> : null}
        </section>
      )}
    </>
  );
}
