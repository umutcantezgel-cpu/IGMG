'use client';

import { CalendarCheck, CalendarX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Rueckfrage } from '@/components/verwaltung/lernen/Rueckfrage';
import { Meldung } from '@/components/verwaltung/Meldung';
import { schalteTafel } from '@/server/actions/tafel';

/**
 * Die Tafel fällt aus oder findet doch statt, wie beim einzelnen Dienst; danach steht da, wie viele Menschen Bescheid bekommen. Wer
 * mündlich zugesagt hat, bekommt keine E-Mail: Das steht vorher in der Rückfrage und danach, solange die Tafel ausfällt.
 */
export function Tafelausfall({
  veranstaltungId,
  faelltAus,
  personen,
  muendlich,
}: {
  veranstaltungId: string;
  faelltAus: boolean;
  /** Menschen mit Konto, die etwas mitbringen */
  personen: number;
  /** mündlich vergebene Teller */
  muendlich: number;
}) {
  const t = useTranslations('verwaltung.tafel');
  const te = useTranslations('verwaltung.ehrenamt');
  const [zustand, schalte] = useActionState(schalteTafel, {});
  return (
    <section aria-labelledby="tafel-ausfall" className="flex flex-col items-start gap-4 border-t-2 border-tinte pt-5">
      <h2 id="tafel-ausfall" tabIndex={-1} className="text-24 font-bold">
        {t(faelltAus ? 'ausfall.titelDoch' : 'ausfall.titel')}
      </h2>
      {zustand.fehler ? <Meldung art="fehler">{t(`fehler.${zustand.fehler}`)}</Meldung> : null}
      {zustand.bescheid ? (
        <Meldung art="erfolg">
          {te(zustand.bescheid.vorfuehrung ? 'bescheidVorfuehrung' : 'bescheid', { n: zustand.bescheid.personen })}
        </Meldung>
      ) : null}
      {muendlich && (faelltAus || zustand.gespeichert) ? <Meldung art="info">{t('ausfall.muendlich', { n: muendlich })}</Meldung> : null}
      <p className="max-w-text text-18">{t(faelltAus ? 'ausfall.textDoch' : 'ausfall.text')}</p>
      {faelltAus ? (
        <form action={schalte}>
          <input type="hidden" name="veranstaltungId" value={veranstaltungId} />
          <input type="hidden" name="stand" value="an" />
          <Button type="submit">
            <CalendarCheck aria-hidden />
            {t('ausfall.doch')}
          </Button>
        </form>
      ) : (
        <Rueckfrage
          aktion={async (fd) => schalte(fd)}
          felder={{ veranstaltungId, stand: 'aus' }}
          texte={{
            ausloeser: t('ausfall.aus'),
            titel: t('ausfall.frage'),
            text:
              [personen ? t('ausfall.mitKonto', { n: personen }) : '', muendlich ? t('ausfall.muendlich', { n: muendlich }) : '']
                .filter(Boolean)
                .join(' ') || t('ausfall.niemand'),
            bestaetigen: te('ausfall.ja'),
            abbrechen: te('abbrechen'),
          }}
          icon={<CalendarX aria-hidden />}
          gefaehrlich
          danach="tafel-ausfall"
        />
      )}
    </section>
  );
}
