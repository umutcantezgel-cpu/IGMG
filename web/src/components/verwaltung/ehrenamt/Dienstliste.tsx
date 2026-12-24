import '@/app/gestaltung/dienstwand.css';
import { getTranslations } from 'next-intl/server';
import { Geraet } from '@/components/ehrenamt/Geraete';
import { ListenKarte, Listenreihe } from '@/components/verwaltung/TabellenRahmen';
import { datumKurz, zeitspanne } from '@/lib/i18n/format';
import type { DienstZeile } from '@/server/queries/verwaltung/ehrenamt';

const EINE_WOCHE = 7 * 86_400_000;

/** Zeilen der Verwaltung „Ehrenamt“: das Gerät mit Füllstand, Titel, wann, wie viele. Die Zahlen stehen immer auch als Wort da. */
export async function Dienstliste({ dienste, jetzt }: { dienste: readonly DienstZeile[]; jetzt: Date }) {
  const t = await getTranslations('verwaltung.ehrenamt');
  return (
    <Listenreihe>
      {dienste.map((d) => {
        const offen = d.plaetze - d.belegt;
        const kommt = d.beginn > jetzt && !d.abgesagt && !d.entwurf;
        const tag = datumKurz(d.beginn, 'de');
        const wann = (
          <>
            {tag}, <span className="whitespace-nowrap">{zeitspanne(d.beginn, d.ende, 'de')}</span>
          </>
        );
        const eilt = kommt && offen > 0 && d.beginn.getTime() - jetzt.getTime() < EINE_WOCHE;
        return (
          <ListenKarte
            key={d.id}
            ebene={3}
            titel={d.titel}
            href={`/verwaltung/ehrenamt/${d.id}`}
            oeffnen={t('bearbeiten', { titel: d.titel, tag })}
            bild={
              <span
                className={`dienst-zeilenbild ${kommt ? 'dienst-wand' : 'bg-sand'}`}
                data-eilt={eilt || undefined}
                data-aus={d.abgesagt || undefined}
              >
                <Geraet symbol={d.symbol} stand={d.belegt / d.plaetze} />
              </span>
            }
            angaben={[
              {
                label: t('angabe.zeit'),
                wert: d.abgesagt ? <s>{wann}</s> : wann,
                zahl: true,
              },
              ...(d.abgesagt ? [{ label: t('angabe.sichtbar'), wert: <strong className="text-tinte">{t('faelltAus')}</strong> }] : []),
              ...(d.entwurf ? [{ label: t('angabe.sichtbar'), wert: <strong className="text-tinte">{t('entwurf')}</strong> }] : []),
              ...(d.abgesagt
                ? []
                : [
                    {
                      label: t('angabe.stand'),
                      wert: kommt ? (
                        <span className={offen ? 'font-bold text-tinte' : undefined}>
                          {t('stand', { belegt: d.belegt, plaetze: d.plaetze, offen })}
                        </span>
                      ) : (
                        t('standKurz', { belegt: d.belegt, plaetze: d.plaetze })
                      ),
                      zahl: true,
                    },
                  ]),
              ...(d.termin ? [{ label: t('angabe.termin'), wert: d.termin.titel }] : []),
            ]}
          />
        );
      })}
    </Listenreihe>
  );
}
