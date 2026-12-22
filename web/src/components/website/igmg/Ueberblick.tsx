import { getTranslations } from 'next-intl/server';
import { Verweisliste } from '@/components/website/dachverband/Verweisliste';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Text } from '@/components/website/Text';
import { formatKennzahl, formatStand } from '@/lib/dachverband/kennzahl';
import type { Mehrsprachig } from '@/lib/db/schema/typen';
import { waehle, type Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { IgmgInhalt, Kennzahl, ZahlArt } from '@/lib/validierung/seiteninhalte/igmg';

import { SPIEGEL } from './spiegel';

type Kachel = { schluessel: string; label: string; wert: string; zusatz?: Mehrsprachig };

/** „rund 2.500“ → kleines Wort davor, die Zahl als Bild; Texte ohne Zahl am Ende bleiben ganz. */
function teile(wert: string): [vor: string, zahl: string] {
  const treffer = /^(\D*\s)(\d[\d.,\s]*\+?)$/u.exec(wert);
  return treffer ? [treffer[1], treffer[2]] : ['', wert];
}

/**
 * Reiter „Überblick“ (design/IGMGInfo.dc.html Z. 28–44; Plan Marktstart P1): Was die IGMG ist, darunter die Kennzahlen
 * mit Stand und Quelle (Broschüre), darunter das Leitbild. ADR 0055: die Zahlen auf Tiefgrün sind das Bild der Seite.
 * Kennzahlen ohne Angabe entfallen; alte Texte erscheinen
 * unverändert (`formatKennzahl`). IGMG-Zahlen stehen nur hier, nie neben Zahlen der Gemeinde (Plan, Grundsätze).
 */
export async function Ueberblick({ inhalt, sprache }: { inhalt: IgmgInhalt; sprache: Sprache }) {
  const [t, td] = await Promise.all([getTranslations('igmg'), getTranslations('dachverband')]);
  const z = inhalt.zahlen;
  const vorlage = (art: ZahlArt, zahl: string) => t(`zahlArt.${art}`, { zahl });

  const kacheln: Kachel[] = (
    [
      { schluessel: 'moscheen', label: t('moscheen'), k: z.moscheen },
      { schluessel: 'zweigstellen', label: t('zweigstellen'), k: z.zweigstellen },
      { schluessel: 'regionen', label: t('regionen'), k: z.regionen },
      { schluessel: 'mitglieder', label: t('mitglieder'), k: z.mitglieder },
      { schluessel: 'mitwirkende', label: t('mitwirkende'), k: z.mitwirkende },
      ...(z.region ? [{ schluessel: 'region', label: t('regionHessen', { name: z.region.name }), k: z.region.zweigstellen }] : []),
      { schluessel: 'menschenErreicht', label: t('menschenErreicht'), k: z.menschenErreicht },
    ] satisfies { schluessel: string; label: string; k: Kennzahl | null }[]
  ).flatMap(({ schluessel, label, k }) => {
    const wert = formatKennzahl(k, sprache, vorlage);
    if (!wert) return [];
    return [{ schluessel, label, wert, ...(typeof k === 'object' && k?.zusatz ? { zusatz: k.zusatz } : {}) }];
  });

  const stand = formatStand(z.stand, sprache);
  const quelle = z.quelle ? waehle(z.quelle.titel, sprache) : null;
  const quelleHref = z.quelle ? (z.quelle.url[sprache] ?? z.quelle.url.de) : null;

  return (
    <>
      <section aria-labelledby="igmg-ueberblick" className={cn(SPIEGEL, 'py-abschnitt')}>
        <h2 id="igmg-ueberblick" className="text-display-2 font-bold text-balance">
          {t('ueberblickTitel')}
        </h2>
        <div className="flex max-w-einleitung flex-col gap-8">
          <Text feld={inhalt.ueberblick.text} sprache={sprache} als="p" className="text-20 leading-einleitung text-pretty md:text-24" />
          <Text feld={inhalt.ueberblick.auftrag} sprache={sprache} als="p" className="fuge max-w-text text-18 text-pretty text-tinte-2" />
        </div>
      </section>
      {/* Die große Geste der Seite: Zahlen auf tiefer Glasur */}
      <section aria-labelledby="igmg-zahlen" className="relative isolate overflow-clip bg-gruen-950 text-weiss">
        <Gitter
          art="zwoelf"
          groesse={320}
          winkel={60}
          strich={1.5}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold opacity-25"
        />
        <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-14 md:px-8">
          <div className="flex flex-col gap-4">
            <h2 id="igmg-zahlen" className="text-display-2 font-bold text-balance">
              {t('zahlenTitel')}
            </h2>
            {stand || quelle ? (
              // Stand und Beleg der Zahlen (E-044 Nr. 1); helle Schrift auf dunklem Grund statt der Quellenzeile der Seite
              <p className="flex flex-col gap-1 text-18 text-gruen-100">
                {stand ? <span>{t('stand', { datum: stand })}</span> : null}
                {quelle && quelleHref ? (
                  <span>
                    {t('quelle')}:{' '}
                    <a
                      href={quelleHref}
                      rel="noopener noreferrer"
                      lang={quelle.rueckfall ? 'de' : undefined}
                      aria-label={`${quelle.text}: ${td('externeSeite')}`}
                      className="inline-flex min-h-12 items-center font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
                    >
                      {quelle.text}
                    </a>
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
          {/* Die erste Zahl (der ganze Verband) und die letzte (unsere Region) nehmen die volle Breite, die übrigen stehen zu zweit */}
          <dl className="grid border-b-2 border-gold md:grid-cols-2 md:gap-x-16">
            {kacheln.map((kachel, i) => {
              const breit = i === 0 || (i === kacheln.length - 1 && kacheln.length % 2 === 0);
              const [vor, zahl] = teile(kachel.wert);
              return (
                <div
                  key={kachel.schluessel}
                  className={cn(
                    'flex flex-col-reverse justify-end gap-x-16 gap-y-2 border-t-2 border-gold py-6 md:py-9',
                    breit && 'md:col-span-2 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end',
                  )}
                >
                  <dt
                    className={cn(
                      'text-20 leading-snug font-medium text-pretty md:text-24',
                      breit && 'lg:col-start-2 lg:row-start-1 lg:pb-2 lg:text-30',
                    )}
                  >
                    {kachel.label}
                  </dt>
                  {/* In der Gruppe einer <dl> sind nur dt und dd erlaubt (axe „definition-list“) – der Zusatz ist ein zweites dd */}
                  {kachel.zusatz ? (
                    <dd className={cn('-order-1 text-18 text-gruen-100', breit && 'lg:order-none lg:col-start-2')}>
                      <Text feld={kachel.zusatz} sprache={sprache} />
                    </dd>
                  ) : null}
                  <dd
                    className={cn(
                      'zeit leading-none! font-bold break-words',
                      /\d/.test(zahl)
                        ? breit
                          ? 'text-[clamp(4.5rem,2rem+10vw,11rem)]'
                          : 'text-ziffer md:max-lg:text-[3.75rem]'
                        : 'text-display-2',
                    )}
                  >
                    {vor ? <span className="text-24 font-medium text-gold md:text-30">{vor}</span> : null}
                    {zahl}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>
      {inhalt.leitbild.punkte.length ? (
        <section aria-labelledby="igmg-leitbild" className={cn(SPIEGEL, 'py-abschnitt')}>
          <h2 id="igmg-leitbild" className="text-display-2 font-bold text-balance lg:sticky lg:top-10 lg:self-start">
            {t('leitbildTitel')}
          </h2>
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col border-b-2 border-tinte">
              {inhalt.leitbild.punkte.map((punkt, i) => (
                <li key={i} className="border-t-2 border-tinte py-5 text-20 leading-snug font-medium text-pretty md:py-7 md:text-30">
                  <Text feld={punkt} sprache={sprache} />
                </li>
              ))}
            </ul>
            {inhalt.leitbild.quelle ? <Verweisliste eintraege={[inhalt.leitbild.quelle]} mitBeschreibung={false} /> : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
