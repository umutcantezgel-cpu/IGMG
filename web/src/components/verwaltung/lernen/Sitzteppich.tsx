'use client';

import { ChevronDown, IdCard, Plus, Search, Undo2, UserMinus } from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { startTransition, useOptimistic, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sternmarke, Sternumriss } from '@/components/mein-bereich/Sternmarke';
import { gleite } from '@/lib/gestaltung/gleiten';
import { cn } from '@/lib/utils';
import { mitgliedHinzufuegen, setzeMitglied } from '@/server/actions/gruppen';
import '@/app/gestaltung/sitzteppich.css';

export type Sitzkind = {
  id: string;
  name: string;
  /** „9 Jahre“ */
  alter: string;
  /** Hinweis am Platz, z. B. „Chat erst ab 13“ */
  hinweis?: string;
  /** „seit Do., 19. November 2026“, nur wer schon Mitglied ist */
  seit?: string;
  /** Namen anderer Gruppen, in denen das Kind sitzt */
  gruppen: string[];
};

/** Ohne Akzente und Großschreibung: „Omer“ findet „Ömer“ */
const falte = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').toLocaleLowerCase('de');
/** So viele Wartende stehen da, bevor die Suche weiterhilft */
const REIHE = 30;
/** Am Rechner liegt der Teppich mindestens so viele Reihen lang neben den Wartenden */
const REIHEN = 3;

/**
 * Die Gruppe nimmt Platz (ADR 0055): Jedes Kind sitzt in einer Nische des Teppichs. Wer noch nicht dabei ist, wartet daneben, zuerst
 * alle ohne Gruppe; ein Tipp, und das Kind gleitet auf den nächsten freien Platz. So füllt sich eine Klasse ohne Neuladen, ein Tipp je
 * Kind. Am Platz öffnet ein Tipp die Wege: Karteikarte oder aus der Gruppe nehmen (mit „Rückgängig“). Gespeichert wird sofort
 * (`setzeMitglied`); ohne JavaScript setzt jeder Knopf über das gewöhnliche Formular.
 */
export function Sitzteppich({ gruppeId, kinder, drin, setzen }: { gruppeId: string; kinder: Sitzkind[]; drin: string[]; setzen: boolean }) {
  const t = useTranslations('verwaltung.gruppen.mitglieder');
  const flaeche = useRef<HTMLDivElement>(null);
  const zurueckKnopf = useRef<HTMLButtonElement>(null);
  const [sitzend, setze] = useOptimistic(drin, (ids, z: { id: string; an: boolean }) =>
    z.an ? [...ids.filter((i) => i !== z.id), z.id] : ids.filter((i) => i !== z.id),
  );
  // Wer eben Platz genommen hat, bleibt hinten sitzen; nach dem Alphabet sortiert erst der nächste Besuch
  const [eben, setEben] = useState<string[]>([]);
  const [stand, setStand] = useState<{ id: string; an: boolean; fehler?: boolean } | null>(null);
  const [suche, setSuche] = useState('');
  const [alle, setAlle] = useState(false);

  const kind = new Map(kinder.map((k) => [k.id, k]));
  const plaetze = [...sitzend.filter((id) => !eben.includes(id)), ...eben.filter((id) => sitzend.includes(id))].flatMap(
    (id) => kind.get(id) ?? [],
  );
  const wort = falte(suche.trim());
  const wartend = kinder
    .filter((k) => !sitzend.includes(k.id))
    .sort((a, b) => Number(a.gruppen.length > 0) - Number(b.gruppen.length > 0) || a.name.localeCompare(b.name, 'de'));
  const treffer = wartend.filter((k) => !wort || falte(k.name).includes(wort));
  const gezeigt = alle ? treffer : treffer.slice(0, REIHE);

  const wechsle = (id: string, an: boolean) => {
    const reihe = gezeigt.findIndex((k) => k.id === id);
    gleite(
      flaeche.current,
      () =>
        flushSync(() => {
          setEben((e) => (an ? [...e.filter((i) => i !== id), id] : e.filter((i) => i !== id)));
          setStand({ id, an });
          startTransition(async () => {
            setze({ id, an });
            const r = await setzeMitglied(gruppeId, id, an).catch(() => null);
            if (!r || 'fehler' in r) startTransition(() => setStand({ id, an, fehler: true }));
          });
        }),
      { abbild: false },
    );
    // Der Knopf ist mit dem Kind gewandert: Weiter geht es beim nächsten in der Reihe
    if (an) {
      const knoepfe = flaeche.current?.querySelectorAll<HTMLElement>('[data-wartet]');
      knoepfe?.[Math.min(reihe, knoepfe.length - 1)]?.focus({ preventScroll: true });
    } else requestAnimationFrame(() => zurueckKnopf.current?.focus({ preventScroll: true }));
  };
  const sucheNach = (wert: string) => gleite(flaeche.current, () => flushSync(() => setSuche(wert)), { abbild: false });

  const frei = (spalten: number) => spalten - (plaetze.length % spalten);
  const letztes = stand ? kind.get(stand.id) : undefined;

  return (
    <>
      <h2 id="gruppe-mitglieder" className="text-24">
        {t('anzahl', { anzahl: plaetze.length })}
      </h2>
      <div ref={flaeche} className={cn('grid gap-6', setzen && 'xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8')}>
        <div className="sitzteppich">
          <ul aria-label={t('plaetze')} className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-6 sm:gap-x-3">
            {plaetze.map((k) => (
              <li key={k.id} data-gleitet={k.id} data-neu={eben.includes(k.id) ? '' : undefined} className="sitz">
                <Platz k={k} setzen={setzen} nimm={() => wechsle(k.id, false)} />
              </li>
            ))}
            {Array.from({ length: setzen ? Math.max(frei(6), REIHEN * 6 - plaetze.length) : 0 }, (_, i) => (
              <li key={`frei-${i}`} aria-hidden className={cn('sitz', i >= frei(3) && 'max-sm:hidden', i >= frei(6) && 'max-xl:hidden')}>
                <span className="sitz-nische bogenform" data-frei />
              </li>
            ))}
          </ul>
          {!plaetze.length && !setzen ? <p className="text-18">{t('leer')}</p> : null}
        </div>
        {setzen ? (
          <div className="flex min-w-0 flex-col gap-3">
            {/* Unten in einer langen Reihe bleibt die Rückmeldung mit „Rückgängig“ im Blick */}
            <div className="flex flex-col gap-1 bg-papier max-xl:sticky max-xl:top-0 max-xl:z-2 max-xl:py-2">
              <h3 className="flex items-baseline justify-between gap-3 text-24">
                {t('warten')}
                <span className="zeit text-20">{wartend.length}</span>
              </h3>
              <div role="status" className="flex min-h-12 items-center justify-between gap-3 text-18">
                {stand && letztes ? (
                  <>
                    <span className={cn('min-w-0 text-pretty', stand.fehler && 'font-bold text-fehler')}>
                      {t(stand.fehler ? 'fehler' : stand.an ? 'gesetzt' : 'genommen', { name: letztes.name })}
                    </span>
                    {stand.fehler ? null : (
                      <Button ref={zurueckKnopf} type="button" variant="link" size="sm" onClick={() => wechsle(stand.id, !stand.an)}>
                        <Undo2 aria-hidden />
                        {t('zurueck')}
                      </Button>
                    )}
                  </>
                ) : (
                  <span className="text-pretty text-tinte-2">{t(wartend.length ? 'hinweis' : 'keineAuswahl')}</span>
                )}
              </div>
            </div>
            {wartend.length > 8 || suche ? (
              <label className="relative block">
                <span className="sr-only">{t('suche')}</span>
                <Search aria-hidden className="pointer-events-none absolute inset-y-0 left-3 my-auto size-5 text-tinte-2" />
                <input
                  type="search"
                  autoComplete="off"
                  value={suche}
                  placeholder={t('suche')}
                  onChange={(e) => sucheNach(e.target.value)}
                  className="min-h-12 w-full rounded-md border border-rand bg-weiss pr-3 pl-10 text-18 placeholder:text-tinte-2"
                />
              </label>
            ) : null}
            <ul className="wartereihe">
              {gezeigt.map((k, i) => (
                <li key={k.id} data-gleitet={k.id}>
                  {/* Die Grenze zwischen „ohne Gruppe“ und „schon woanders“ steht am ersten Kind */}
                  {k.gruppen.length && (i === 0 || !gezeigt[i - 1].gruppen.length) ? (
                    <p className="pt-4 pb-1 text-16 font-bold text-tinte-2">{t('andere')}</p>
                  ) : null}
                  <form
                    action={mitgliedHinzufuegen}
                    onSubmit={(e) => {
                      e.preventDefault();
                      wechsle(k.id, true);
                    }}
                  >
                    <input type="hidden" name="gruppeId" value={gruppeId} />
                    <input type="hidden" name="lernendeId" value={k.id} />
                    <button type="submit" data-wartet className="wartend">
                      <Sternumriss name={k.name} className="size-11 text-18 text-rand" />
                      <span className="flex min-w-0 flex-1 flex-col leading-snug">
                        <span>
                          <span className="font-bold">{k.name}</span>
                          <span className="text-16 text-tinte-2"> · {k.alter}</span>
                        </span>
                        {k.gruppen.length ? <span className="text-16 text-pretty text-tinte-2">{k.gruppen.join(', ')}</span> : null}
                      </span>
                      <span className="sr-only">: {t('platzGeben')}</span>
                      <Plus aria-hidden className="size-6 shrink-0" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            {wort && !treffer.length ? <p className="text-18">{t('nichts')}</p> : null}
            {treffer.length > gezeigt.length ? (
              <Button type="button" variant="outline" className="self-start" onClick={() => setAlle(true)}>
                {t('alleZeigen', { anzahl: treffer.length })}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}

function Platz({ k, setzen, nimm }: { k: Sitzkind; setzen: boolean; nimm: () => void }) {
  const t = useTranslations('verwaltung.gruppen.mitglieder');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="sitz-knopf">
        <span aria-hidden className="sitz-nische bogenform">
          <Sternmarke name={k.name} className="sitz-stern" />
        </span>
        <span className="sitz-name">
          {k.name}
          <ChevronDown aria-hidden className="ml-0.5 inline size-4 align-[-0.1em]" />
        </span>
        <span className="sitz-alter">{k.alter}</span>
        {k.hinweis ? <span className="sitz-alter font-bold text-balance text-lampe!">{k.hinweis}</span> : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-72">
        {k.seit ? <p className="px-3 pt-2 pb-1 text-16 text-tinte-2">{k.seit}</p> : null}
        <DropdownMenuItem asChild className="min-h-12 cursor-pointer gap-3 px-3 text-18 font-bold text-tinte no-underline">
          <NextLink href={`/verwaltung/lernende/${k.id}`}>
            <IdCard aria-hidden />
            {t('karte')}
          </NextLink>
        </DropdownMenuItem>
        {setzen ? (
          <DropdownMenuItem
            onSelect={nimm}
            aria-describedby={`folge-${k.id}`}
            className="min-h-12 cursor-pointer gap-3 px-3 text-18 font-bold"
          >
            <UserMinus aria-hidden />
            {t('nehmen')}
          </DropdownMenuItem>
        ) : null}
        {setzen ? (
          <p id={`folge-${k.id}`} className="px-3 pt-1 pb-2 text-16 text-pretty text-tinte-2">
            {t('folgen')}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
