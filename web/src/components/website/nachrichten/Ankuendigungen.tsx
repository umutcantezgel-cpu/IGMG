import { ArrowRight, Megaphone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { hatPlatzhalter } from '@/components/website/Platzhalter';
import { textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import { istErlaubterLink } from '@/lib/inhalt/links';
import { ladeAnkuendigungen } from '@/server/queries/ankuendigungen';
import { KategorieMarke } from './KategorieMarke';

/**
 * Block „Ankündigungen“ oberhalb der Nachrichtenliste (E-033): aktive Ankündigungen nach Priorität, auf
 * Goldglasur über die ganze Breite, als Register (ADR 0055). Server-Komponente ohne Client-JS; leer = nichts rendern.
 * Platzhalter der Gemeinde „[…]“ erscheinen nicht: Im Text entfallen die Sätze damit, eine Ankündigung mit Platzhalter
 * im Titel entfällt ganz.
 */
export async function Ankuendigungen({ sprache }: { sprache: Sprache }) {
  const liste = (await ladeAnkuendigungen()).filter((a) => !hatPlatzhalter(textMitSprache(a.titel, sprache).text));
  if (liste.length === 0) return null;
  const t = await getTranslations('nachrichten.ankuendigungen');
  return (
    <section aria-labelledby="ankuendigungen-titel" className="goldbuehne text-tinte">
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-12 gap-y-6 px-4 py-10 md:px-8 md:py-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <h2 id="ankuendigungen-titel" className="flex items-center gap-4 self-start text-display-2 font-bold">
          <Megaphone aria-hidden className="size-9 shrink-0" />
          {t('titel')}
        </h2>
        <ul className="border-b-2 border-tinte">
          {liste.map((a) => {
            const titel = textMitSprache(a.titel, sprache);
            const inhalt = textMitSprache(a.inhalt, sprache, { platzhalter: true });
            // Erneut prüfen, bevor ein Link ausgegeben wird (ADR 0006): gespeicherte Werte sind nicht vertrauenswürdig
            const link = a.link && istErlaubterLink(a.link) ? a.link : null;
            return (
              <li key={a.id} className="flex flex-col gap-3 border-t-2 border-tinte py-6">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-pill bg-tinte px-3.5 py-1 text-16 leading-normal font-bold text-weiss">
                    <KategorieMarke kategorie="ankuendigung" />
                    {t('kategorie')}
                  </span>
                  {a.prioritaet === 'hoch' ? (
                    <span className="inline-flex rounded-pill bg-fehler px-3.5 py-1 text-16 leading-normal font-bold text-weiss">
                      {t('wichtig')}
                    </span>
                  ) : null}
                </div>
                <h3 lang={titel.lang} className="text-24 leading-tight font-bold text-balance md:text-36">
                  {titel.text}
                </h3>
                {inhalt.text ? (
                  <p lang={inhalt.lang} className="max-w-text text-20 leading-einleitung text-pretty">
                    {inhalt.text}
                  </p>
                ) : null}
                {link ? (
                  <a
                    href={link}
                    {...(link.startsWith('https://') ? { rel: 'noopener noreferrer' } : {})}
                    aria-label={`${t('mehrErfahren')}: ${titel.text}`}
                    className="inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold text-tinte underline decoration-2 underline-offset-6 hover:text-tinte hover:decoration-4"
                  >
                    <span>{t('mehrErfahren')}</span>
                    <ArrowRight aria-hidden className="size-5" />
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
