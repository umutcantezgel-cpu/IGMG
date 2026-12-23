'use client';

import { ArrowRight, Megaphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { laufzeit } from '@/components/verwaltung/ankuendigungen/laufzeit';
import { KategorieMarke } from '@/components/website/nachrichten/KategorieMarke';
import { istErlaubterLink } from '@/lib/inhalt/links';
import { hatPlatzhalter, ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { useJetzt } from '@/lib/zeit/useJetzt';
import { Sprachblick } from './Blicksprache';
import { BLICKSPRACHEN, FELDENDUNG, type Blicksprache, type Sprachfuellung } from './blicksprachen';
import { useFormwerte, type Feldwerte, type Formstand } from './useFormstand';

/** Wörter des Blocks auf der Website (`nachrichten.ankuendigungen`), je Sprache vom Server geholt */
export type BlockWoerter = Record<Blicksprache, { titel: string; kategorie: string; wichtig: string; mehrErfahren: string }>;

function Wegstern({ voll }: { voll: boolean }) {
  return (
    <span
      aria-hidden
      data-hohl={!voll || undefined}
      className="statusstern relative mt-0.5 size-4.5 shrink-0 text-gruen-700 [--kern:var(--color-papier)]"
    />
  );
}

/**
 * Die Ankündigung im goldenen Block über den Nachrichten, wie `website/nachrichten/Ankuendigungen` ihn am Telefon zeigt. Darunter in
 * zwei Zeilen, von wann bis wann sie dort steht, und was sie noch zurückhält (Entwurf, Zeit, Platzhalter).
 */
export function AnkuendigungVorschau({
  formstand,
  anfang,
  woerter,
  sprache,
  setze,
}: {
  formstand: Formstand;
  anfang: Feldwerte;
  woerter: BlockWoerter;
  sprache: Blicksprache;
  setze: (sprache: Blicksprache) => void;
}) {
  const t = useTranslations('verwaltung.ankuendigungen.vorschau');
  const ts = useTranslations('verwaltung.editor.stand');
  const w = useFormwerte(formstand, anfang);
  const jetzt = useJetzt();
  const wort = woerter[sprache];
  const lies = (feld: 'titel' | 'inhalt', s: Blicksprache) => w[`${feld}${FELDENDUNG[s]}`]?.trim() ?? '';
  // Wie auf der Website: Jeder fehlende Text fällt für sich auf Deutsch zurück
  const text = (feld: 'titel' | 'inhalt') => lies(feld, sprache) || lies(feld, 'de');
  const fuellung = Object.fromEntries(
    BLICKSPRACHEN.map((s) => {
      const da = [lies('titel', s), lies('inhalt', s)].filter(Boolean).length;
      return [s, da === 2 ? 'voll' : da ? 'teils' : 'leer'];
    }),
  ) as Sprachfuellung;
  const titel = text('titel');
  const inhalt = ohnePlatzhalter(text('inhalt'));
  const link = w.link?.trim();
  const zeit = laufzeit(w, jetzt);
  const hinweis =
    zeit.lage === 'verkehrt'
      ? t('verkehrt')
      : zeit.lage === 'vorbei'
        ? t('vorbei')
        : hatPlatzhalter(titel)
          ? t('klammern')
          : w.status !== 'veroeffentlicht'
            ? t('entwurf')
            : null;
  const warnt = zeit.lage === 'verkehrt' || zeit.lage === 'vorbei' || hatPlatzhalter(titel);
  return (
    <div className="flex flex-col gap-4">
      <Sprachblick sprache={sprache} setze={setze} fuellung={fuellung} />
      <div className="goldbuehne flex flex-col gap-4 p-4 pb-5 text-tinte">
        <p lang={sprache} className="flex items-center gap-2 font-display text-30 leading-tight font-bold">
          <Megaphone aria-hidden className="size-6 shrink-0" />
          {wort.titel}
        </p>
        <div className="flex flex-col gap-3 border-y-2 border-tinte py-5">
          <p lang={sprache} className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-tinte px-3.5 py-1 text-16 leading-normal font-bold text-weiss">
              <KategorieMarke kategorie="ankuendigung" />
              {wort.kategorie}
            </span>
            {w.prioritaet === 'hoch' ? (
              <span className="inline-flex rounded-pill bg-fehler px-3.5 py-1 text-16 leading-normal font-bold text-weiss">
                {wort.wichtig}
              </span>
            ) : null}
          </p>
          <p
            lang={lies('titel', sprache) ? sprache : 'de'}
            className="font-display text-24 leading-tight font-bold text-balance break-words hyphens-auto"
          >
            {titel || <span className="opacity-70">{ts('titelFehlt')}</span>}
          </p>
          {inhalt ? (
            <p lang={lies('inhalt', sprache) ? sprache : 'de'} className="text-18 leading-einleitung text-pretty break-words">
              {inhalt}
            </p>
          ) : null}
          {link && istErlaubterLink(link) ? (
            <p lang={sprache} className="flex items-center gap-2 text-18 font-bold underline decoration-2 underline-offset-6">
              {wort.mehrErfahren}
              <ArrowRight aria-hidden className="size-5" />
            </p>
          ) : null}
        </div>
      </div>
      {sprache !== 'de' && fuellung[sprache] !== 'voll' ? (
        <p className="text-16 text-tinte-2">{t('uebersetzungFehlt', { sprache: t(`auf.${sprache}`) })}</p>
      ) : null}
      <div className="flex flex-col gap-2 border-t-2 border-tinte pt-3">
        <p className="text-18 font-bold">{t('zuSehen')}</p>
        {/* Von Stern zu Stern: der Weg der Ankündigung. Der erste ist voll, solange sie gerade auf der Website steht */}
        <ul className="relative flex flex-col gap-2 text-16 leading-snug tabular-nums before:absolute before:inset-y-3 before:left-2 before:w-0.5 before:bg-rand">
          <li className="flex items-start gap-3">
            <Wegstern voll={w.status === 'veroeffentlicht' && zeit.lage === 'offen'} />
            {zeit.von ? t('von', { zeit: zeit.von }) : t('sofort')}
          </li>
          <li className="flex items-start gap-3">
            <Wegstern voll={zeit.lage === 'vorbei'} />
            {zeit.bis ? t('bis', { zeit: zeit.bis }) : t('ohneEnde')}
          </li>
        </ul>
        {hinweis ? <p className={warnt ? 'text-16 font-bold text-fehler' : 'text-16 text-tinte-2'}>{hinweis}</p> : null}
      </div>
    </div>
  );
}
