import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Locale } from '@/i18n/routing';
import { hijriDatum } from '@/lib/gebetszeiten/hijri';
import { uhrzeit } from '@/lib/i18n/format';
import { text } from '@/lib/i18n/inhalt';
import { deckt, type KalenderTag } from '@/lib/kalender/abgleich';
import { monatText, monatsRaster, wochentagNamen } from '@/lib/kalender/raster';
import { klassen } from '@/lib/klassen';
import type { KalenderTermin } from '@/server/queries/kalender';
import { SternMarke, TerminMarke } from './Marken';
import { datumVon, LOCALE, tagTitel } from './MonatsKalender';

/** So viele Veranstaltungen passen auf das Blatt; die übrigen stehen auf der Website. */
const TERMINE = 6;

/**
 * Jahresblatt zum Aufhängen: die zwölf Monate der Kalenderseite auf einer Seite A4, nur im Druck. Besondere Tage stehen im
 * Achtstern (Umriss = vorläufig, gefüllt = bestätigt), der Ramadan ist getönt, darunter die Liste der Tage. Auf dem
 * Bildschirm fehlt das Blatt (`hidden`), Vorlesehilfen lesen die Monatstabellen der Seite.
 */
export async function Jahresblatt({
  monate,
  sprache,
  tage,
  termine,
}: {
  monate: string[];
  sprache: Locale;
  tage: KalenderTag[];
  termine: KalenderTermin[];
}) {
  const t = await getTranslations('kalender');
  const tv = (k: string) => t(k);
  const locale = LOCALE[sprache];
  const wochentage = wochentagNamen(locale);
  const hijriMonat = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, { month: 'long', timeZone: 'UTC' });
  const kurz = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'Europe/Berlin' });
  const erster = monate[0];
  const letzter = monate[monate.length - 1];
  const [jahrVon, jahrBis] = [hijriDatum(`${erster}-01`).jahr, hijriDatum(`${letzter}-28`).jahr];
  const jahre = erster.slice(0, 4) === letzter.slice(0, 4) ? erster.slice(0, 4) : `${erster.slice(0, 4)}/${letzter.slice(2, 4)}`;
  return (
    <div data-druckbild="jahresblatt" className="hidden flex-col gap-4 print:flex">
      <header className="flex flex-col gap-2">
        <div className="flex items-end justify-between">
          <p className="font-display text-[3.25rem] leading-none font-extrabold">
            {t('titel')} <span className="zeit text-gruen-700">{jahre}</span>
          </p>
          <p className="text-18 font-bold">
            {t('hijriSpanne', { monate: jahrVon === jahrBis ? `${jahrVon}` : `${jahrVon} – ${jahrBis}` })}
          </p>
        </div>
        {/* Bordüre wie am Rand eines Teppichs */}
        <div className="relative h-10 overflow-clip border-y-2 border-tinte">
          <Gitter art="acht" winkel={67.5} groesse={40} strich={1.25} className="absolute inset-0 size-full text-gruen-700" />
        </div>
      </header>
      <div className="grid grid-cols-3 gap-x-7 gap-y-2.5">
        {monate.map((monat) => {
          const raster = monatsRaster(monat);
          return (
            <div key={monat} className="break-inside-avoid">
              <p className="font-display text-24 leading-tight font-bold">{monatText(monat, locale)}</p>
              <p className="truncate text-16 text-tinte-2">
                {raster.hijriMonate.map((h) => hijriMonat.format(datumVon(h.ab))).join(' – ')}
              </p>
              <div className="mt-1 grid grid-cols-7 border-t border-tinte text-center text-16">
                {wochentage.map((w) => (
                  <span key={w.lang} className="py-0.5 font-bold">
                    {w.kurz.replace('.', '')}
                  </span>
                ))}
                {raster.wochen.flat().map((tag) => {
                  if (!tag.imMonat) return <span key={tag.datum} />;
                  const besondere = tage.filter((b) => deckt(b, tag.datum));
                  const vorlaeufig = besondere.every((b) => b.vorlaeufig);
                  return (
                    <span
                      key={tag.datum}
                      className={klassen(
                        'relative isolate flex h-6 items-center justify-center tabular-nums',
                        tag.hijri.monat === 9 && 'bg-zypresse/12',
                        besondere.length > 0 && 'font-bold',
                        besondere.length > 0 && !vorlaeufig && 'text-papier',
                      )}
                    >
                      {besondere.length ? (
                        <SternMarke vorlaeufig={vorlaeufig} className="absolute -z-10 size-11 text-gruen-700 [&_path]:stroke-1" />
                      ) : null}
                      {tag.tag}
                      {termine.some((x) => x.datum === tag.datum) ? (
                        <span aria-hidden className="absolute bottom-0 w-4 border-b-2 border-koralle" />
                      ) : null}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <ul className="grid grid-cols-3 gap-x-7 gap-y-1.5 border-t-4 border-tinte pt-3 text-16 leading-snug">
        {tage.map((b) => (
          <li key={b.id} className="flex gap-2">
            <SternMarke vorlaeufig={b.vorlaeufig} className="size-5 text-gruen-700" />
            <span>
              <strong className="tabular-nums">{kurz.format(datumVon(b.datum))}</strong> {tagTitel(b, sprache, tv)}
            </span>
          </li>
        ))}
        {termine.slice(0, TERMINE).map((x) => (
          <li key={`${x.id}-${x.beginn}`} className="flex gap-2">
            <TerminMarke className="mx-1 mt-1 size-3 text-koralle" />
            <span>
              <strong className="tabular-nums">{kurz.format(new Date(x.beginn))}</strong> {text(x.titel, sprache)}
              {x.ganztaegig ? '' : `, ${uhrzeit(new Date(x.beginn), sprache)}`}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-16 leading-snug text-tinte-2">
        {/* Der ausgedruckte Bogen hängt monatelang: Er sagt selbst, was der leere Stern heißt */}
        {tage.some((b) => b.vorlaeufig) ? (
          <>
            <SternMarke vorlaeufig className="inline-block size-4 align-[-0.125em] text-gruen-700" /> {t('vorlaeufigLang')}{' '}
          </>
        ) : null}
        {t('hinweis')} {t('nachtHinweis')}
      </p>
    </div>
  );
}
