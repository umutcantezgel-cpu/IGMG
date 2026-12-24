import { ArrowLeft, ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Speisenvorrat } from '@/components/ehrenamt/Speisen';
import { Button } from '@/components/ui/button';
import { Tafelbild, ZEILENSPEISEN } from '@/components/verwaltung/ehrenamt/Tafelzeile';
import { monatKurz } from '@/components/verwaltung/register/datum';
import { ListenKarte, ListenLeer, Listenreihe } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { funktionAn } from '@/lib/funktionen';
import { datumKurz, zeitspanne } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { lokaleTeile } from '@/lib/termine';
import { ladeTafelTermine } from '@/server/queries/verwaltung/ehrenamt';

const TAGE = 60 * 86_400_000;

/** Verwaltung › Tafel decken: Zu welchem Termin? Die nächsten 60 Tage; wo schon eine Tafel steht, sagt es die Zeile. */
export default async function TafelWaehlen() {
  await verlangeSeitenRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) notFound();
  const jetzt = new Date();
  const [t, te, tg, termine] = await Promise.all([
    getTranslations('verwaltung.tafel'),
    getTranslations('verwaltung.ehrenamt'),
    getTranslations('verwaltung.shell'),
    ladeTafelTermine(jetzt, new Date(jetzt.getTime() + TAGE)),
  ]);
  return (
    <>
      <NextLink
        href="/verwaltung/ehrenamt"
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {te('zurueck')}
      </NextLink>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.betrieb')} einleitung={termine.length ? t('wahl.frage') : undefined} />
      {termine.some((x) => x.tafel) ? <Speisenvorrat speisen={ZEILENSPEISEN} /> : null}
      {termine.length ? (
        <Listenreihe>
          {termine.map((x) => {
            const tag = datumKurz(x.beginn, 'de');
            return (
              <ListenKarte
                key={x.id}
                titel={x.titel}
                href={`/verwaltung/ehrenamt/tafel/${x.id}`}
                oeffnen={x.tafel ? t('liste.oeffnen', { titel: x.titel, tag }) : t('wahl.oeffnen', { titel: x.titel, tag })}
                bild={
                  x.tafel ? (
                    <Tafelbild {...x.tafel} />
                  ) : (
                    <span aria-hidden className="listentag bg-gruen-100 text-gruen-950">
                      <span className="zeit text-30 leading-none">{lokaleTeile(x.beginn).tag}</span>
                      <span className="text-16 leading-none font-bold">{monatKurz(x.beginn)}</span>
                    </span>
                  )
                }
                angaben={[
                  { label: t('wahl.wann'), wert: x.ganztaegig ? tag : `${tag}, ${zeitspanne(x.beginn, x.ende, 'de')}`, zahl: true },
                  ...(x.tafel
                    ? [
                        {
                          label: t('wahl.stand'),
                          wert: (
                            <strong className="text-tinte">
                              {x.tafel.abgesagt ? t('faelltAus') : t('stand', { vergeben: x.tafel.vergeben, teller: x.tafel.teller })}
                            </strong>
                          ),
                          zahl: true,
                        },
                      ]
                    : []),
                ]}
              />
            );
          })}
        </Listenreihe>
      ) : (
        <ListenLeer
          text={t('wahl.leer')}
          aktion={
            <Button asChild variant="outline">
              <NextLink href="/verwaltung/veranstaltungen">
                {t('wahl.termine')}
                <ArrowRight aria-hidden />
              </NextLink>
            </Button>
          }
        />
      )}
    </>
  );
}
