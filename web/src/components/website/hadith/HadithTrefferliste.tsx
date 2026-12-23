import { getTranslations } from 'next-intl/server';
import { Pfeil, TITEL, TITEL_LINK, TrefferGruppe, ZEILE } from '@/components/website/suche/TrefferGruppe';
import { Link } from '@/i18n/link';
import { buchTeilZiel, hadithAnker, stelle } from '@/lib/hadith/anzeige';
import type { HadithTreffer } from '@/server/queries/suche';

/**
 * Gruppe „Hadith“ der Suche (Muster Trefferliste): Bezug als Link zur Stelle im Buch oder Buchteil (`#h-<nummer>`), darunter der
 * Ausschnitt aus dem unveränderten arabischen Text mit markierten Trefferwörtern (ohne Datenbank nur Bezug und Stelle aus dem
 * Titel-Index). Die ganze Zeile führt zur Stelle (Register wie die übrigen Treffer, ADR 0055).
 */
export async function HadithTrefferliste({ treffer }: { treffer: HadithTreffer[] }) {
  const [t, ts, tb] = await Promise.all([getTranslations('hadith'), getTranslations('suche'), getTranslations('hadith.buch')]);
  const name = t('bukhari.titel');
  return (
    <TrefferGruppe
      id="suche-gruppe-hadith"
      titel={t('suche.gruppe')}
      anzahl={treffer.length}
      anzahlText={ts('gruppe', { anzahl: treffer.length })}
    >
      {treffer.map((z) => {
        const s = stelle(z.buchNr, z.imBuchNr);
        return (
          <li key={z.nummer}>
            <article className={ZEILE}>
              <div className="flex min-w-0 flex-col items-stretch gap-2">
                <h4 className={TITEL}>
                  <Link href={buchTeilZiel(z.buchNr, z.teil, hadithAnker(z.nummer))} className={TITEL_LINK}>
                    {name} {z.nummer}
                  </Link>
                </h4>
                <p className="text-18 text-tinte-2">
                  {s.hadith === null ? tb('stelleBuch', { buch: s.buch }) : tb('stelle', { buch: s.buch, hadith: s.hadith })}
                </p>
                {/* Ohne Datenbank kennt die Nummernsuche nur Buch und Stelle (Titel-Index) – dann ohne Ausschnitt */}
                {z.ausschnitt.teile.length ? (
                  <p lang="ar" dir="rtl" className="text-24 leading-loose text-tinte">
                    {z.ausschnitt.vorn ? '… ' : null}
                    {z.ausschnitt.teile.map((teil, i) =>
                      teil.treffer ? (
                        <mark key={i} className="rounded-sm bg-gold px-1 text-tinte">
                          {teil.text}
                        </mark>
                      ) : (
                        teil.text
                      ),
                    )}
                    {z.ausschnitt.hinten ? ' …' : null}
                  </p>
                ) : null}
              </div>
              <Pfeil />
            </article>
          </li>
        );
      })}
    </TrefferGruppe>
  );
}
