import '@/app/gestaltung/tafeldecken.css';
import { getTranslations } from 'next-intl/server';
import { Teller } from '@/components/ehrenamt/Tafelteile';
import { ListenKarte } from '@/components/verwaltung/TabellenRahmen';
import { datumKurz, zeitspanne } from '@/lib/i18n/format';
import type { Speise } from '@/lib/ehrenamt/symbole';
import type { TafelZeile } from '@/server/queries/verwaltung/ehrenamt';

/** Zeichnungen, die das kleine Bild braucht (`Speisenvorrat` auf derselben Seite) */
export const ZEILENSPEISEN: Speise[] = ['suppe', 'suesses'];

/** Ein Stück vom Tuch mit zwei Tellern: beide leer, einer voll oder beide voll, je nachdem, wie weit gedeckt ist */
export function Tafelbild({ teller, vergeben, abgesagt, eilt }: Pick<TafelZeile, 'teller' | 'vergeben' | 'abgesagt'> & { eilt?: boolean }) {
  return (
    <span aria-hidden className="deck-zeilenbild" data-eilt={eilt || undefined} data-aus={abgesagt || undefined}>
      <Teller speise="suppe" stand={vergeben ? 'voll' : 'leer'} />
      <Teller speise="suesses" stand={vergeben >= teller ? 'voll' : 'leer'} />
    </span>
  );
}

/** Eine gemeinsame Tafel in der Liste „Ehrenamt“: eine Zeile für alle Speisen zusammen */
export async function Tafelzeile({ tafel: x, jetzt, eilt }: { tafel: TafelZeile; jetzt: Date; eilt: boolean }) {
  const [t, te] = await Promise.all([getTranslations('verwaltung.tafel'), getTranslations('verwaltung.ehrenamt')]);
  const tag = datumKurz(x.beginn, 'de');
  const wann = x.ganztaegig ? (
    tag
  ) : (
    <>
      {tag}, <span className="whitespace-nowrap">{zeitspanne(x.beginn, x.bis, 'de')}</span>
    </>
  );
  const kommt = x.beginn > jetzt;
  const stand = t('stand', { vergeben: x.vergeben, teller: x.teller });
  return (
    <ListenKarte
      ebene={3}
      titel={t('liste.zeile', { titel: x.titel })}
      // Eine vergangene Tafel lässt sich nicht mehr decken; ihre Seite gibt es dann nicht
      href={kommt ? `/verwaltung/ehrenamt/tafel/${x.veranstaltungId}` : undefined}
      oeffnen={t('liste.oeffnen', { titel: x.titel, tag })}
      bild={<Tafelbild {...x} eilt={eilt} />}
      angaben={[
        { label: te('angabe.zeit'), wert: x.abgesagt ? <s>{wann}</s> : wann, zahl: true },
        x.abgesagt
          ? { label: te('angabe.sichtbar'), wert: <strong className="text-tinte">{t('faelltAus')}</strong> }
          : {
              label: te('angabe.stand'),
              wert: <span className={kommt && x.vergeben < x.teller ? 'font-bold text-tinte' : undefined}>{stand}</span>,
              zahl: true,
            },
      ]}
    />
  );
}
