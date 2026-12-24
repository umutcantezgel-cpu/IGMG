import '@/app/gestaltung/karte.css';
import type { CSSProperties, ReactNode } from 'react';
import { Handwerk } from '@/components/website/organisation/handwerk/Handwerk';
import type { Kuerzel } from '@/components/website/organisation/stil';
import { Dingnische, type DingName } from '@/components/website/ornament/Dinge';
import { Gitter } from '@/components/website/ornament/Gitter';
import { mitStrich } from '@/components/website/umbruch';
import { cn } from '@/lib/utils';

/** Fläche des Abrisses in der Farbe der Organisation (weiße Schrift ≥ 5:1), wie die Felder im Wochenteppich */
const GLASUR: Record<Kuerzel, string> = { at: 'bg-org-at-text', kt: 'bg-org-kt', gt: 'bg-org-gt-text', kgt: 'bg-org-kgt' };

/**
 * Kopf eines Termins als Eintrittskarte (ADR 0055): Links die Karte mit Titel und Ort auf Papier, rechts der Abriss in der
 * Farbe der Organisation mit Tag und Uhrzeit, riesig; dazwischen die gelochte Naht. Sie liegt auf dem Handwerk der
 * Organisation (Holztür, Papierschnitt, Kilim, Ebru) oder auf dem Foto des Termins. Ohne Foto steht die Zeichnung des Termins in
 * ihrer Nische auf der Linie der Karte, am Telefon sitzt sie auf der Oberkante.
 *
 * Unter 64rem steht die Karte hochkant: Titel, darunter der Abriss mit Tag, Uhrzeit und Kalenderknopf, dann die Knöpfe; Ort und
 * Zielgruppe folgen darunter (am Telefon stehen sie auf dem Abriss: Wer den Link aus einem Chat öffnet, liest wann, wo und für
 * wen im ersten Bild). Ab 64rem liegen Ort und Zielgruppe mit auf der Karte. Drückt jemand den Kalenderknopf
 * (`karte-merken`), löst sich der Abriss an der Naht und federt zurück (`gestaltung/karte.css`).
 */
export function Eintrittskarte({
  oben,
  org,
  bild,
  ding,
  bildStil,
  feldStil,
  kennung,
  titel,
  titelLang,
  angaben,
  abriss,
  knoepfe,
}: {
  /** Rückweg zur Liste */
  oben: ReactNode;
  org: Kuerzel | null;
  /** Foto des Termins; ohne Foto trägt das Handwerk die Wand */
  bild?: ReactNode;
  /** Zeichnung des Termins (`bildwahl.ts`), nur ohne Foto */
  ding?: DingName | null;
  /** Übergangsname: Das Bild wandert aus der Liste in die Nische, ohne Zeichnung auf die ganze Wand */
  bildStil?: CSSProperties;
  /** Übergangsname des Abrisses: Das angetippte Feld im Wochenteppich oder in der Liste fliegt hierher (`gestaltung/karte.css`) */
  feldStil?: CSSProperties;
  kennung: ReactNode;
  titel: string;
  titelLang?: string;
  /** Ort und Zielgruppe (`dl`) */
  angaben: ReactNode;
  /** Tag, Uhrzeit (`dl`) und der Kalenderknopf */
  abriss: ReactNode;
  knoepfe: ReactNode;
}) {
  const nische = bild ? null : ding;
  return (
    <section aria-labelledby="ev-titel" className="relative isolate overflow-clip bg-papier">
      <div className="bg-licht-1 text-licht-text">
        <div className="mx-auto flex max-w-(--container-inhalt) px-4 py-1 md:px-8 md:py-3">{oben}</div>
      </div>
      <div className="relative">
        <div
          aria-hidden={bild ? undefined : true}
          style={nische ? undefined : bildStil}
          className="absolute inset-x-0 top-0 -z-10 h-3/5 overflow-clip bg-gruen-950 lg:h-3/4"
        >
          {bild ??
            (org ? (
              <Handwerk org={org} id="karte" wand sofort />
            ) : (
              <Gitter art="acht" groesse={190} winkel={67.5} strich={2} className="size-full text-gold" />
            ))}
        </div>
        <div className={cn('mx-auto max-w-(--container-inhalt) px-4 pb-10 md:px-8 md:pt-20 md:pb-14', nische ? 'pt-19' : 'pt-16')}>
          <div className="detail-karte karte-raster relative grid lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:grid-rows-[1fr_auto_auto]">
            {nische ? (
              <div
                style={bildStil}
                className="karte-nische absolute end-5 top-0 z-1 w-15 -translate-y-full bg-weiss bogenform p-0.5 pb-0 md:hidden"
              >
                <Dingnische name={nische} />
              </div>
            ) : null}
            {/* Das Papier der Karte: am Telefon unter dem Titel, ab 64rem unter Titel und Ort */}
            <span aria-hidden className="karte-haupt col-start-1 row-start-1 block bg-weiss lg:row-end-3" />
            <div className="karte-schrift relative col-start-1 row-start-1 flex min-w-0 items-end gap-x-8 px-6 pt-6 text-tinte md:px-12 md:pt-12 lg:min-h-72">
              <div className="flex min-w-0 flex-1 flex-col gap-4 self-stretch pb-7 md:gap-8 md:pb-10">
                {kennung}
                <h1
                  id="ev-titel"
                  lang={titelLang}
                  className={cn(
                    'min-w-0 font-bold text-balance wrap-break-word hyphens-auto',
                    nische ? 'text-[clamp(2.5rem,1.6rem+3vw,4.75rem)]' : 'text-[clamp(2.5rem,1.6rem+4vw,5.5rem)]',
                    'leading-none',
                  )}
                >
                  {mitStrich(titel)}
                </h1>
              </div>
              {/* Die Nische steht auf der Linie wie auf einem Brett */}
              {nische ? (
                <div style={bildStil} className="w-40 shrink-0 max-md:hidden xl:w-52">
                  <Dingnische name={nische} />
                </div>
              ) : null}
            </div>
            <div
              style={feldStil}
              className={cn(
                'karte-abriss karte-naht row-start-2 flex min-w-0 flex-col justify-center border-10 border-t-0 border-(--background-color-weiss) p-4 pt-6 text-weiss md:p-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-t-10 lg:border-l-0',
                org ? GLASUR[org] : 'bg-gruen-800',
              )}
            >
              {abriss}
            </div>
            <div className="row-start-3 mt-6 flex flex-wrap items-center gap-3 md:mt-10 lg:col-span-2 lg:mt-12">{knoepfe}</div>
            <div className="karte-ort relative row-start-4 mt-8 text-tinte max-md:hidden md:mt-10 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:px-12 lg:pb-12">
              <div className="border-t-4 border-tinte pt-5 md:pt-6">{angaben}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
