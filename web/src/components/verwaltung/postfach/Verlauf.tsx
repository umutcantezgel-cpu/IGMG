import { getTranslations } from 'next-intl/server';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Meldung } from '@/components/verwaltung/Meldung';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { cn } from '@/lib/utils';
import type { PostfachZustand } from '@/server/actions/postfach';
import type { UnterhaltungDetail } from '@/server/queries/verwaltung/postfach';
import { AntwortFormular } from './AntwortFormular';

type Aktion = (vorher: PostfachZustand, fd: FormData) => Promise<PostfachZustand>;

/**
 * Verlauf einer Unterhaltung (rechte Spalte): Betreff, Teilnehmende, alle Nachrichten in zeitlicher Reihenfolge und
 * das Antwortformular. Jede Nachricht ist ein Blatt: eigene rechts auf Grün, fremde
 * links auf Weiß mit dem Stern der Person. Text als Klartext
 * (React escaped), Zeilenumbrüche bleiben erhalten (whitespace-pre-line).
 */
export async function Verlauf({
  unterhaltung: u,
  gesendet,
  aktion,
}: {
  unterhaltung: UnterhaltungDetail;
  gesendet: boolean;
  aktion: Aktion;
}) {
  const t = await getTranslations('verwaltung.postfach');
  return (
    <>
      <header className="flex flex-col gap-1 border-b-2 border-tinte pb-4">
        <h2 className="text-24 break-words md:text-36">{u.betreff}</h2>
        <p className="text-18 text-tinte-2">{u.mit.length ? t('mit', { namen: u.mit.join(', ') }) : t('ohneTeilnehmende')}</p>
      </header>
      <div className="flex flex-1 flex-col gap-6 pt-6">
        {gesendet ? <Meldung art="erfolg">{t('gesendet')}</Meldung> : null}
        <ol aria-label={t('nachrichtenLabel')} className="flex flex-col gap-5">
          {u.nachrichten.map((m) => (
            <li
              key={m.id}
              className={cn(
                'flex w-full max-w-6/7 flex-col gap-3 p-5 md:p-6',
                m.eigene ? 'self-end bg-gruen-100' : 'self-start bg-weiss shadow-s1',
              )}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-16 text-tinte-2">
                {m.eigene ? null : <Sternmarke name={m.absenderName ?? '?'} className="size-10 text-18" />}
                <span className="text-18 font-bold text-tinte">
                  {m.eigene ? t('ichAbsender') : (m.absenderName ?? t('absenderUnbekannt'))}
                </span>
                <time dateTime={m.erstelltAm.toISOString()} className="sm:ml-auto">
                  {datumLang(m.erstelltAm, 'de')}, {uhrzeit(m.erstelltAm, 'de')}
                </time>
              </div>
              <p className="max-w-text text-20 break-words whitespace-pre-line">{m.text}</p>
            </li>
          ))}
        </ol>
        <AntwortFormular unterhaltungId={u.id} aktion={aktion} />
      </div>
    </>
  );
}
