import { getLocale, getTranslations } from 'next-intl/server';
import { Fliese } from '@/components/website/ornament/Fliese';
import { WissenErklaerung } from '@/components/website/wissen/WissenErklaerung';
import type { Locale } from '@/i18n/routing';
import { text } from '@/lib/i18n/inhalt';
import type { SpendenAnsicht, SpendenZweckAnsicht } from '@/lib/spenden/ansicht';
import { ladeWissensThema } from '@/server/queries/wissen';
import { AufAnfrage } from './AufAnfrage';
import { Bankverbindung } from './Bankverbindung';
import { HaseneKasten } from './HaseneKasten';
import { Spendenstein } from './Spendenstein';
import { Zwecke } from './Zwecke';

/** Erklärung aus „Islamisches Wissen“; fehlt das Thema, entfällt auch die Fliese daneben. */
const THEMA = 'zakat-fitra-qurban';

/** Inhalt unter dem Seitenkopf: mit Bankverbindung IBAN, Zwecke und Schritte, sonst der Weg zur Gemeinde; dazu der Spendenstein, darunter Hasene. */
export async function SpendenInhalt({ ansicht }: { ansicht: SpendenAnsicht | null }) {
  const sprache = (await getLocale()) as Locale;
  const [t, thema] = await Promise.all([getTranslations('spenden'), ladeWissensThema(THEMA)]);
  const zweckTitel = (z: SpendenZweckAnsicht) => (z.titel ? text(z.titel, sprache) : t('allgemeinTitel'));
  return (
    <>
      {ansicht ? (
        <>
          <Bankverbindung ansicht={ansicht} zweckTitel={zweckTitel(ansicht.zwecke[0])} />
          <Spendenstein />
        </>
      ) : (
        <Spendenstein>
          <AufAnfrage />
        </Spendenstein>
      )}
      {ansicht ? (
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt px-4 py-abschnitt md:px-8">
          <Zwecke zwecke={ansicht.zwecke} zweckTitel={zweckTitel} sprache={sprache} />
          <section aria-labelledby="spenden-schritte" className="flex flex-col gap-8">
            <h2 id="spenden-schritte" className="text-display-2 font-bold text-balance">
              {t('schritte.titel')}
            </h2>
            <ol className="grid gap-x-10 gap-y-8 md:grid-cols-3">
              {(['eins', 'zwei', 'drei'] as const).map((s, i) => (
                <li key={s} className="flex items-start gap-6 border-t-2 border-tinte pt-5 text-20 leading-normal md:flex-col md:gap-4">
                  <span aria-hidden="true" className="w-14 shrink-0 zeit text-ziffer leading-none font-bold text-gruen-700 md:w-auto">
                    {i + 1}
                  </span>
                  {t(`schritte.${s}`)}
                </li>
              ))}
            </ol>
          </section>
          {/* Hinweis zur Zuwendungsbestätigung: erscheint, sobald der Vorstand ihn liefert (Schlüssel spenden.quittung.text) */}
          {t.has('quittung.text') ? (
            <section aria-labelledby="spenden-quittung" className="flex flex-col gap-4">
              <h2 id="spenden-quittung" className="text-30 leading-tight font-bold">
                {t('quittung.titel')}
              </h2>
              <p className="max-w-text text-20 leading-normal text-tinte-2">{t('quittung.text')}</p>
            </section>
          ) : null}
        </div>
      ) : null}
      <HaseneKasten />
      {thema ? (
        <div className="overflow-x-clip">
          <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-8 px-4 py-abschnitt md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:px-8 lg:gap-x-16">
            <WissenErklaerung slug={THEMA} />
            {/* Kobalt für Religiöses; die Fliese läuft bis an die Fensterkante */}
            <div
              aria-hidden
              className="relative -mr-4 min-h-48 overflow-clip rounded-l-lg max-md:ml-16 md:-mr-8 lg:-mr-[max(2rem,(100vw-var(--container-inhalt))/2+2rem)]"
            >
              <Fliese kennung={THEMA} ton="zypresse" className="absolute inset-0 size-full" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
