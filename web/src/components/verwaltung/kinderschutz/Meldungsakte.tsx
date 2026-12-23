import { useTranslations } from 'next-intl';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { datumKurz, uhrzeit } from '@/lib/i18n/format';
import { lokaleTeile } from '@/lib/termine';
import { cn } from '@/lib/utils';
import { kanalPauseSetzen, meldungStatusSetzen } from '@/server/actions/kinderschutz';
import type { MeldungDetail } from '@/server/queries/verwaltung/kinderschutz';
import { GrundFormular } from './GrundFormular';
import { KontextAnsicht } from './KontextAnsicht';

const KARTE = 'flex flex-col gap-4 border-t-2 border-tinte pt-5';
const STATUS_TON: Record<MeldungDetail['status'], string> = {
  offen: 'bg-fehler text-weiss',
  in_bearbeitung: 'bg-gold text-tinte',
  erledigt: 'bg-gruen-700 text-weiss',
};

/**
 * Akte einer Meldung (ADR 0055): oben die Angaben ohne Inhalt, darunter der versiegelte Umschlag mit dem Kontext und die
 * Handlungen. Reine Darstellung; Sitzung und Rechte prüft die Seite.
 */
export function Meldungsakte({ meldung: m, darfBearbeiten }: { meldung: MeldungDetail; darfBearbeiten: boolean }) {
  const t = useTranslations('verwaltung.kinderschutz');
  const datum = (d: Date) => `${datumKurz(d, 'de')} ${lokaleTeile(d).jahr}, ${uhrzeit(d, 'de')}`;
  const pausiert = m.kanalStatus === 'pausiert';
  return (
    <>
      <VerwaltungsKopf kennung={t('kennung')} titel={t('detail.titel', { datum: datum(m.erstelltAm) })} />
      <section aria-labelledby="ks-angaben" className="bg-weiss shadow-s2 max-md:-mx-4">
        <h2 id="ks-angaben" className="sr-only">
          {t('detail.angaben')}
        </h2>
        <dl className="grid grid-cols-2 gap-px bg-linie xl:grid-cols-4">
          <div className="flex flex-col gap-1 bg-weiss p-4 md:p-5">
            <dt className="text-16 text-tinte-2">{t('spalte.grund')}</dt>
            <dd className="text-20 leading-tight font-bold md:text-24">{t(`grundArt.${m.grund}`)}</dd>
          </div>
          <div className={cn('flex flex-col gap-1 p-4 md:p-5', STATUS_TON[m.status])}>
            <dt className="text-16">{t('spalte.status')}</dt>
            <dd className="text-20 leading-tight font-bold md:text-24">{t(`status.${m.status}`)}</dd>
          </div>
          <div className="flex flex-col gap-1 bg-weiss p-4 md:p-5">
            <dt className="text-16 text-tinte-2">{t('detail.kanal')}</dt>
            <dd className="font-bold">
              {m.kanalArt ? `${t(`kanalArt.${m.kanalArt}`)}${m.gruppe ? ` · ${m.gruppe}` : ''}` : t('kanalArt.ohne')}
              {pausiert ? <span className="text-fehler"> · {t('detail.kanalPausiert')}</span> : null}
            </dd>
          </div>
          <div className="flex flex-col gap-1 bg-weiss p-4 md:p-5">
            <dt className="text-16 text-tinte-2">{t('detail.bearbeitet')}</dt>
            <dd className="font-bold">
              {m.bearbeitetAm
                ? t('detail.bearbeitetVon', { datum: datum(m.bearbeitetAm), name: m.bearbeitetVon ?? '–' })
                : t('detail.nieBearbeitet')}
            </dd>
          </div>
        </dl>
      </section>
      <div className={cn('grid items-start gap-x-8 gap-y-8', darfBearbeiten && 'lg:grid-cols-3')}>
        <section aria-labelledby="ks-kontext" className={cn(KARTE, 'min-w-0 lg:col-span-2')}>
          <h2 id="ks-kontext" className="text-24 font-bold">
            {t('detail.kontextTitel')}
          </h2>
          <KontextAnsicht meldungId={m.id} darfBearbeiten={darfBearbeiten} />
        </section>
        {darfBearbeiten ? (
          <div className="flex min-w-0 flex-col gap-8">
            <section aria-labelledby="ks-status" className={KARTE}>
              <h2 id="ks-status" className="text-24 font-bold">
                {t('detail.statusTitel')}
              </h2>
              <GrundFormular
                aktion={meldungStatusSetzen}
                felder={{ id: m.id }}
                knopf={t('aktion.statusKnopf')}
                auswahl={{
                  name: 'status',
                  label: t('aktion.status'),
                  optionen: (m.status === 'offen'
                    ? (['in_bearbeitung', 'erledigt'] as const)
                    : (['erledigt', 'in_bearbeitung'] as const)
                  ).map((s) => ({
                    wert: s,
                    label: t(`status.${s}`),
                  })),
                }}
              />
            </section>
            {m.kanalId ? (
              <section aria-labelledby="ks-kanal" className={KARTE}>
                <h2 id="ks-kanal" className="text-24 font-bold">
                  {t('detail.kanalTitel')}
                </h2>
                <GrundFormular
                  aktion={kanalPauseSetzen}
                  felder={{ kanalId: m.kanalId, pause: pausiert ? '0' : '1' }}
                  knopf={pausiert ? t('aktion.fortsetzen') : t('aktion.pausieren')}
                  gefahr={!pausiert}
                />
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
