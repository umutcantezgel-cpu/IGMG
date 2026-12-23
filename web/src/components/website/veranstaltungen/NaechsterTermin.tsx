import { ArrowRight, MapPin, Repeat2, Users } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { terminRhythmus } from '@/components/website/veranstaltungen/terminText';
import { MedienBild } from '@/components/website/MedienBild';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { datumLang, uhrzeitNackt } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { mitStrich } from '@/components/website/umbruch';

const SIZES = '(min-width: 1024px) 42vw, 100vw';

/**
 * Der nächste Termin (ADR 0055): Uhrzeit als Bild, Titel groß, daneben die Fliese (oder das Foto) randlos bis zur Kante.
 * Steht vor dem Register der übrigen Termine, solange kein Filter gewählt ist.
 */
export async function NaechsterTermin({ v, sprache }: { v: VeranstaltungsDaten; sprache: Sprache }) {
  const [t, tv, te] = await Promise.all([getTranslations('karten'), getTranslations('veranstaltung'), getTranslations('termine')]);
  const titel = textMitSprache(v.titel, sprache);
  const kurz = textMitSprache(v.kurztext, sprache, { platzhalter: true });
  const ort = textMitSprache(v.ort, sprache, { platzhalter: true });
  const zielgruppe = textMitSprache(v.zielgruppe, sprache, { platzhalter: true });
  const rhythmus = await terminRhythmus(v, sprache);
  const beginn = new Date(v.beginn);
  const ziel = { pathname: '/veranstaltungen/[slug]' as const, params: { slug: v.slug } };
  const angaben = [
    rhythmus ? { Zeichen: Repeat2, name: te('wiederkehrend'), text: rhythmus, lang: undefined } : null,
    ort.text ? { Zeichen: MapPin, name: t('ort'), text: ort.text, lang: ort.lang } : null,
    zielgruppe.text ? { Zeichen: Users, name: t('zielgruppe'), text: zielgruppe.text, lang: zielgruppe.lang } : null,
  ].filter((a) => a !== null);
  return (
    <article data-morph-karte={`v-${v.slug}`} className="group relative flex flex-col lg:min-h-160 lg:justify-center">
      <div className="mx-auto w-full max-w-(--container-inhalt) px-4 py-10 md:px-8 md:py-14">
        <div className="flex flex-col gap-7 lg:w-7/12 lg:pr-14">
          <p className="zeit text-24 leading-tight text-balance text-koralle md:text-30">
            {/* Das Datum bleibt in einer Zeile */}
            {tv('naechster', { datum: datumLang(beginn, sprache).replace(/ /g, '\u00a0') })}
          </p>
          <div className="@container">
            {v.ganztaegig ? (
              <p className="font-display text-buehne font-extrabold">{t('ganztaegig')}</p>
            ) : (
              <p className="uhr-mass">
                <time dateTime={v.beginn}>{uhrzeitNackt(beginn, sprache)}</time>
              </p>
            )}
          </div>
          <div className="flex flex-col gap-3 border-t-4 border-tinte pt-5">
            <h3 lang={titel.lang} data-morph="titel" className="text-display-2 font-bold text-balance">
              <Link
                href={ziel}
                aria-label={`${t('details')}: ${titel.text}`}
                className="text-tinte no-underline after:absolute after:inset-0 hover:text-gruen-800"
              >
                {mitStrich(titel.text)}
              </Link>
            </h3>
            {kurz.text ? (
              <p lang={kurz.lang} className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">
                {kurz.text}
              </p>
            ) : null}
            <ul className="flex flex-wrap gap-x-7 gap-y-2 text-18 font-bold">
              {angaben.map(({ Zeichen, name, text, lang }) => (
                <li key={name} className="flex items-center gap-2">
                  <Zeichen aria-hidden className="size-5 shrink-0 text-koralle" />
                  <span className="sr-only">{name}: </span>
                  <span lang={lang}>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <span
              aria-hidden
              className="inline-flex min-h-14 items-center gap-3 rounded-pill bg-tinte px-6 text-20 font-bold text-weiss transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-gruen-950 max-md:w-full max-md:justify-center"
            >
              {t('details')}
              <ArrowRight className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1" />
            </span>
            {v.anmeldungAktiv ? (
              <Link
                href={{ ...ziel, hash: 'anmeldung' }}
                aria-label={`${t('anmelden')}: ${titel.text}`}
                className="relative z-10 inline-flex min-h-14 druck items-center rounded-pill border-2 border-tinte px-6 text-20 font-bold text-tinte no-underline hover:bg-weiss hover:text-tinte"
              >
                {t('anmelden')}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
      <div className="relative overflow-clip max-lg:order-first max-lg:h-56 max-md:h-44 lg:absolute lg:inset-y-0 lg:right-0 lg:w-5/12">
        <div className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-105">
          {v.bild ? (
            <MedienBild bild={v.bild} sprache={sprache} sizes={SIZES} className="size-full" morph="bild" />
          ) : (
            <Bildplatzhalter
              beschriftung={titel.text}
              kennung={v.slug}
              ton={v.organisation === 'at' ? 'gruen' : (v.organisation ?? 'bunt')}
              morph="bild"
              className="size-full"
            />
          )}
        </div>
      </div>
    </article>
  );
}
