import { desc } from 'drizzle-orm';
import { Pencil } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { LoeschenBestaetigen } from '@/components/verwaltung/veranstaltungen/LoeschenBestaetigen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Schild, Trittsteine } from '@/components/verwaltung/weiterleitungen/Wegweiser';
import { WeiterleitungsFormular } from '@/components/verwaltung/weiterleitungen/WeiterleitungsFormular';
import { db, schema } from '@/lib/db';
import { datumLang } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { loescheWeiterleitung, speichereWeiterleitung } from '@/server/actions/weiterleitungen';

/**
 * Verwaltung › Weiterleitungen (ADR 0032): alte Adresse → neue Adresse. Oben das Formular (neu oder – mit `?id=` –
 * ändern), darunter die Wegweiser: altes Schild, Trittsteine, neues Schild (ADR 0055); Löschen nach Rückfrage. Recht `weiterleitung.bearbeiten`.
 */
export default async function Weiterleitungen({ searchParams }: PageProps<'/[locale]/verwaltung/weiterleitungen'>) {
  await verlangeSeitenRecht('weiterleitung.bearbeiten');
  const sp = await searchParams;
  const [t, tg, liste] = await Promise.all([
    getTranslations('verwaltung.weiterleitungen'),
    getTranslations('verwaltung.shell'),
    db.select().from(schema.weiterleitung).orderBy(desc(schema.weiterleitung.erstelltAm)),
  ]);
  const bearbeiten = typeof sp.id === 'string' ? liste.find((w) => w.id === sp.id) : undefined;
  const angelegt = (w: (typeof liste)[number]) => t('seit', { datum: datumLang(w.erstelltAm, 'de'), code: w.code });
  const aktionen = (w: (typeof liste)[number]) => (
    <>
      <Button asChild variant="outline" size="icon">
        <NextLink href={`/verwaltung/weiterleitungen?id=${w.id}`}>
          <Pencil aria-hidden />
          <span className="sr-only">{t('aktionBearbeiten', { von: w.von })}</span>
        </NextLink>
      </Button>
      <LoeschenBestaetigen
        id={w.id}
        aktion={loescheWeiterleitung}
        texte={{
          ausloeser: t('aktionLoeschen', { von: w.von }),
          titel: t('loeschenTitel'),
          text: t('loeschenText', { von: w.von }),
          bestaetigen: t('loeschen'),
          abbrechen: t('abbrechen'),
        }}
      />
    </>
  );
  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={t('einleitung')} />
      {sp.gespeichert ? <Meldung art="erfolg">{t('gespeichert')}</Meldung> : null}
      <WeiterleitungsFormular
        key={bearbeiten?.id ?? 'neu'}
        aktion={speichereWeiterleitung}
        modus={bearbeiten ? 'bearbeiten' : 'neu'}
        startwerte={{
          id: bearbeiten?.id ?? '',
          von: bearbeiten?.von ?? '',
          nach: bearbeiten?.nach ?? '',
          code: String(bearbeiten?.code ?? 308),
        }}
      />
      <section aria-labelledby="weiterleitungen-liste" className="flex flex-col gap-4">
        <h2 id="weiterleitungen-liste" className="text-30 font-bold">
          {t('liste')}
        </h2>
        {liste.length === 0 ? (
          <ListenLeer text={t('leer')} />
        ) : (
          <ul className="flex flex-col border-b-2 border-tinte">
            {liste.map((w) => (
              <li
                key={w.id}
                className="grid items-center gap-x-6 gap-y-3 border-t-2 border-tinte py-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:py-5"
              >
                <div className="grid items-center gap-2 lg:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] lg:gap-0">
                  <Schild art="alt">
                    <span className="block text-20 leading-tight font-bold wrap-anywhere">{w.von}</span>
                  </Schild>
                  <Trittsteine className="max-lg:flex-row max-lg:justify-start" />
                  <Schild art="neu">
                    <span className="sr-only">{t('fuehrtZu')} </span>
                    <span className="block text-20 leading-tight font-bold wrap-anywhere">{w.nach}</span>
                  </Schild>
                </div>
                <div className="flex items-center justify-between gap-4 lg:row-span-2">
                  <p className="text-16 text-tinte-2 lg:hidden">{angelegt(w)}</p>
                  <div className="flex gap-2">{aktionen(w)}</div>
                </div>
                <p className="text-16 text-tinte-2 max-lg:hidden">{angelegt(w)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
