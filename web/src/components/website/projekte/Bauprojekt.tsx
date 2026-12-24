import { CircleCheck, Clock, Hammer, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Leitsatz } from '@/components/website/Leitsatz';
import { textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { ProjektStatus, ProjekteInhalt } from '@/lib/validierung/seiteninhalte/projekte';
import { brauchtRueckfall, zahl } from './hilfen';
import { Ziegelwand } from './Ziegelwand';

const STATUS_STIL: Record<ProjektStatus, { Icon: LucideIcon; klasse: string }> = {
  in_planung: { Icon: Clock, klasse: 'border-dashed border-tinte text-tinte' },
  im_bau: { Icon: Hammer, klasse: 'border-tinte text-tinte' },
  fertiggestellt: { Icon: CircleCheck, klasse: 'border-gruen-950 bg-gruen-950 text-weiss' },
};

/** Stand des Projekts („Fertiggestellt“) als Pille; steht einmal je Seite */
export function StatusPille({ status, text }: { status: ProjektStatus; text: string }) {
  const { Icon, klasse } = STATUS_STIL[status];
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-pill border-2 px-4 py-1 text-18 font-bold', klasse)}>
      <Icon aria-hidden className="size-5 shrink-0" />
      {text}
    </span>
  );
}

/**
 * Das Projekt (ADR 0055): links die Beschreibung als Leitsatz, rechts die Kennzahlen als große Schrift statt als Kacheln,
 * darunter das Jahr der Fertigstellung als Ziegelwand, solange sie nicht schon der Seitenkopf ist (`jahrImKopf`).
 * Trägt der Kopf schon Namen und Stand und gibt es keine Kennzahlen, bleibt nur der eine Satz, die Überschrift wird vorgelesen.
 * Der Stand („Fertiggestellt“) steht einmal: im Seitenkopf (`statusImKopf`), sonst hier als Erstes (PR-4, PF-6). Bei
 * „fertiggestellt“ trägt der Seitenkopf den Namen, der Abschnitt heißt dann „Das Projekt“. Platzhalter der Gemeinde „[…]“
 * erscheinen nicht (`src/lib/inhalt/platzhalter.ts`): Ort, Kennzahlen und Einrichtungen gibt es nur mit Wert; nichts wird
 * ersetzt.
 */
export async function Bauprojekt({
  inhalt,
  sprache,
  statusImKopf = false,
  jahrImKopf = false,
}: {
  inhalt: ProjekteInhalt;
  sprache: Sprache;
  statusImKopf?: boolean;
  /** Das Jahr steht schon als Mauer im Seitenkopf (`Mauerkopf`) */
  jahrImKopf?: boolean;
}) {
  const t = await getTranslations('projekte');
  const tAllg = await getTranslations('allgemein');
  const tStart = await getTranslations('start');
  const p = inhalt.projekt;
  const name = textMitSprache(p.name, sprache, { platzhalter: true });
  const ort = textMitSprache(p.ort, sprache, { platzhalter: true });
  const beschreibung = textMitSprache(p.beschreibung, sprache, { platzhalter: true });
  const einheit = textMitSprache(p.kapazitaet.einheit, sprache, { platzhalter: true });
  const einrichtungen = p.einrichtungen.map((e) => textMitSprache(e, sprache, { platzhalter: true })).filter((e) => e.text);
  const rueckfall = brauchtRueckfall(sprache, [p.name, p.ort, p.beschreibung, p.kapazitaet.einheit, ...p.einrichtungen]);
  const fertig = p.status === 'fertiggestellt';
  // Kennzahlen nur mit Wert: Was die Gemeinde noch nicht genannt hat, fehlt
  const fakten: { label: string; wert: ReactNode; einheit?: ReactNode }[] = [];
  if (p.beginn !== null) fakten.push({ label: t('bezeichnungen.beginn'), wert: String(p.beginn) });
  if (p.kapazitaet.wert !== null) {
    fakten.push({
      label: t('bezeichnungen.kapazitaet'),
      wert: zahl(p.kapazitaet.wert, sprache),
      einheit: einheit.text ? <span lang={einheit.lang}>{einheit.text}</span> : null,
    });
  }
  if (p.flaecheM2 !== null) {
    fakten.push({ label: t('bezeichnungen.flaeche'), wert: zahl(p.flaecheM2, sprache), einheit: t('einheiten.m2') });
  }
  const nurSatz = statusImKopf && fakten.length === 0;
  return (
    <section aria-labelledby="projekt-beschreibung">
      <div
        className={cn(
          'mx-auto grid max-w-(--container-inhalt) items-start gap-x-16 gap-y-12 px-4 pb-abschnitt-klein md:gap-x-10 md:px-8 lg:gap-x-16',
          nurSatz ? 'pt-6' : 'pt-12 md:pt-16',
          fakten.length > 0 && 'md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
        )}
      >
        <div className="flex min-w-0 flex-col items-start gap-6">
          {statusImKopf && !ort.text ? null : (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-18">
              {statusImKopf ? null : <StatusPille status={p.status} text={t(`status.${p.status}`)} />}
              {ort.text ? <span lang={ort.lang}>{ort.text}</span> : null}
            </p>
          )}
          {/* Ohne Namen (noch Platzhalter) heißt der Abschnitt wie bei „fertiggestellt“: „Das Projekt“ */}
          <h2 id="projekt-beschreibung" className={nurSatz ? 'sr-only' : 'text-24 leading-tight font-bold text-balance md:text-30'}>
            {fertig || !name.text ? t('bezeichnungen.dasProjekt') : <span lang={name.lang}>{name.text}</span>}
          </h2>
          {beschreibung.text ? (
            <Leitsatz lang={beschreibung.lang}>{beschreibung.text}</Leitsatz>
          ) : fertig ? (
            // Beschreibung der Gemeinde noch ohne fertigen Satz: derselbe allgemeine Satz wie auf der Startseite
            <Leitsatz>{tStart('moschee.text')}</Leitsatz>
          ) : null}
          {rueckfall ? <p className="text-18 text-tinte-2">{tAllg('nurDeutsch')}</p> : null}
          {einrichtungen.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              <h3 className="text-24 leading-tight font-bold">{t('bezeichnungen.einrichtungen')}</h3>
              <ul className="flex flex-wrap gap-2">
                {einrichtungen.map((e, i) => (
                  <li
                    key={i}
                    lang={e.lang}
                    className="inline-flex items-center rounded-pill bg-sand px-4 py-1.5 text-18 font-bold text-tinte"
                  >
                    {e.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {fakten.length > 0 ? (
          <dl className={cn('grid w-full gap-x-8 gap-y-8', fakten.length > 1 && 'grid-cols-2 md:max-lg:grid-cols-1')}>
            {fakten.map((f) => (
              <div key={f.label} className="flex min-w-0 flex-col gap-2 border-t-4 border-tinte pt-4">
                <dt className="text-18">{f.label}</dt>
                <dd className="min-w-0 font-bold wrap-anywhere hyphens-none">
                  <span className={cn('zeit', fakten.length > 1 ? 'text-display-2' : 'text-ziffer md:max-lg:text-display-1')}>
                    {f.wert}
                  </span>
                  {f.einheit ? <span className="text-20 leading-tight md:text-24"> {f.einheit}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {/* Das Jahr der Fertigstellung als Inschrift in der Mauer, randlos */}
      {p.fertigstellung === null || jahrImKopf ? null : (
        <dl>
          <dt className="mx-auto max-w-(--container-inhalt) px-4 pb-3 text-20 font-bold md:px-8 md:text-24">
            {t('bezeichnungen.fertigstellung')}
          </dt>
          <dd>
            <span className="sr-only">{p.fertigstellung}</span>
            <Ziegelwand jahr={String(p.fertigstellung)} />
          </dd>
        </dl>
      )}
    </section>
  );
}
