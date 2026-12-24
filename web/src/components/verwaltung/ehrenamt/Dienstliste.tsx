import '@/app/gestaltung/dienstwand.css';
import { getTranslations } from 'next-intl/server';
import { Geraet } from '@/components/ehrenamt/Geraete';
import { ListenKarte, Listenreihe } from '@/components/verwaltung/TabellenRahmen';
import { datumKurz, zeitspanne } from '@/lib/i18n/format';
import type { DienstZeile, TafelZeile } from '@/server/queries/verwaltung/ehrenamt';
import { Tafelzeile } from './Tafelzeile';

const EINE_WOCHE = 7 * 86_400_000;
/** In den nächsten sieben Tagen fehlt noch etwas */
const eilig = (d: { beginn: Date; abgesagt: boolean }, offen: number, jetzt: Date) =>
  offen > 0 && !d.abgesagt && d.beginn > jetzt && d.beginn.getTime() - jetzt.getTime() < EINE_WOCHE;

/**
 * Zeilen der Verwaltung „Ehrenamt“: das Gerät mit Füllstand, Titel, wann, wie viele. Die Zahlen stehen immer auch als Wort da. Eine
 * gemeinsame Tafel ist eine Zeile zwischen den Diensten (`Tafelzeile`).
 */
export async function Dienstliste({ eintraege, jetzt }: { eintraege: readonly (DienstZeile | TafelZeile)[]; jetzt: Date }) {
  const t = await getTranslations('verwaltung.ehrenamt');
  return (
    <Listenreihe>
      {eintraege.map((d) => {
        if ('teller' in d)
          return (
            <Tafelzeile key={`${d.veranstaltungId} ${d.datum}`} tafel={d} jetzt={jetzt} eilt={eilig(d, d.teller - d.vergeben, jetzt)} />
          );
        const offen = d.plaetze - d.belegt;
        const kommt = d.beginn > jetzt && !d.abgesagt && !d.entwurf;
        const tag = datumKurz(d.beginn, 'de');
        const wann = (
          <>
            {tag}, <span className="whitespace-nowrap">{zeitspanne(d.beginn, d.ende, 'de')}</span>
          </>
        );
        const eilt = !d.entwurf && eilig(d, offen, jetzt);
        return (
          <ListenKarte
            key={d.id}
            anker={`dienst-${d.id}`}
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
