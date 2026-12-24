import { CirclePlay, ShieldCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { NachKlick } from '@/components/website/einbettung/NachKlick';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Locale } from '@/i18n/routing';
import { youtubeEinbettung, youtubeLink } from '@/lib/einbettung/youtube';
import { waehle } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { HadschUmraInhalt } from '@/lib/validierung/seiteninhalte/hadsch-umra';

/** Platten der Videoflächen: je Video eine eigene Glasur mit eigenem Gitter. */
const PLATTEN = [
  { flaeche: 'bg-zypresse', art: 'acht', groesse: 210, winkel: 56 },
  { flaeche: 'bg-koralle', art: 'acht', groesse: 130, winkel: 67.5 },
  { flaeche: 'bg-gruen-950', art: 'feld54', groesse: 200, winkel: 60 },
  { flaeche: 'bg-salbei', art: 'quadrat10', groesse: 240, winkel: 54 },
] as const;

/**
 * Videos von IGMG Reisen (Plan Marktstart P4, K-14): je Video eine Fläche `NachKlick` – vor dem Klick nur eine eigene
 * Platte in Glasur mit Symbol, Titel und Jahr (kein Vorschaubild von YouTube), der Ladeknopf und ein kurzer Hinweis zur
 * Datenübertragung, der ganze steht einmal davor; erst nach dem Klick die Einbettung über youtube-nocookie mit `strict-origin-when-cross-origin`
 * (YouTube verlangt eine Herkunftsangabe). Daneben der reine Link „Auf YouTube ansehen“. Die Texte kommen vom Server.
 */
export async function Videos({ videos, sprache }: { videos: HadschUmraInhalt['videos']; sprache: Locale }) {
  const [t, te] = await Promise.all([
    getTranslations({ locale: sprache, namespace: 'hadschUmra.videos' }),
    getTranslations({ locale: sprache, namespace: 'einbettung.video' }),
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-10 max-md:gap-6">
      {/* Der volle Hinweis zur Datenübertragung steht einmal groß vor den Videos, an jedem Knopf der kurze (gestufte Information) */}
      <p className="grid max-w-einleitung grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-18 text-pretty md:text-20">
        <ShieldCheck aria-hidden className="mt-0.5 size-8 text-gruen-700" />
        {te('hinweis')}
      </p>
      <ul className={cn('haus-wisch grid gap-x-8 gap-y-10 md:grid-cols-2', videos.length % 3 === 2 && 'lg:grid-cols-6')}>
        {videos.map((v, i) => {
          const p = PLATTEN[i % PLATTEN.length];
          const titel = waehle(v.titel, sprache);
          return (
            <li
              key={v.youtubeId}
              className={cn(
                'flex min-w-0 flex-col [&_button:hover]:bg-gold [&_button:hover]:text-(--tag-tinte)',
                // Fünf Videos: zwei große über drei kleineren (ab lg)
                i === 0 && videos.length % 2 === 1 && 'md:max-lg:col-span-2',
                videos.length % 3 === 2 && (i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'),
              )}
            >
              <NachKlick
                flaeche={p.flaeche}
                einbettung={youtubeEinbettung(v.youtubeId)}
                verhaeltnis="video"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture"
                vollbild
                linkZiel={youtubeLink(v.youtubeId)}
                kontext={titel.text}
                texte={{
                  laden: te('laden'),
                  hinweis: t('hinweisKurz'),
                  iframeTitel: te('iframeTitel', { titel: titel.text }),
                  link: te('aufYoutube'),
                }}
                platzhalter={
                  <div className="flex flex-col items-center gap-2 text-weiss">
                    <Gitter
                      art={p.art}
                      groesse={p.groesse}
                      winkel={p.winkel}
                      strich={1.5}
                      className="pointer-events-none absolute inset-0 -z-10 size-full opacity-20"
                    />
                    <CirclePlay aria-hidden className={cn('size-12 max-lg:hidden', i > 1 && 'lg:hidden')} />
                    <p
                      lang={titel.rueckfall ? 'de' : undefined}
                      className={cn('font-display text-24 leading-tight font-bold text-balance', i < 2 && 'lg:text-36')}
                    >
                      {titel.text}
                    </p>
                    {v.jahr ? <p className="text-18">{t('jahr', { jahr: v.jahr })}</p> : null}
                  </div>
                }
              />
            </li>
          );
        })}
      </ul>
      <span aria-hidden className="wisch-schnur -mt-4" />
    </div>
  );
}
