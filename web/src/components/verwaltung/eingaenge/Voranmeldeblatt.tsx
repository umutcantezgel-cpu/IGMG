import { Mail, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { datumOhneWochentag } from '@/lib/i18n/format';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { alterAm, ibanMaskiert } from '@/lib/lernen/schueler';
import { cn } from '@/lib/utils';
import { EingangGesundheit } from './EingangGesundheit';

const FELDER = [
  ...['klasse', 'geschlecht', 'vorname', 'nachname', 'geburtsdatum', 'strasse', 'plz', 'ort'],
  ...[1, 2].flatMap((n) => ['Rolle', 'Name', 'Telefon', 'Email'].map((k) => `eltern${n}${k}`)),
  ...['gesundheit', 'kontoinhaber', 'bank', 'iban', 'geschwister', 'ausgefuelltVon'],
] as const;
/** Einwilligungen stehen als Stempel darunter (`Zustimmungen`), nicht noch einmal als „ja“ in den Angaben */
export const istZustimmung = (k: string) => /^einwilligung/.test(k) || k === 'datenschutz' || k === 'dataProtection';

/** `not-print:` – der Druck blendet jedes 48-px-Ziel aus; Nummer und Adresse müssen auf dem Papier aber stehen */
const GRIFF =
  'inline-flex not-print:min-h-12 druck max-w-full items-center gap-3 rounded-pill border-2 border-tinte px-5 py-1.5 text-tinte no-underline hover:bg-tinte hover:text-weiss';

/** „Anrufen“ und „Schreiben“ mit der Nummer oder Adresse darauf: Ein Tipp genügt, abschreiben muss niemand. */
export async function Kontaktgriffe({ name, telefon, email }: { name?: string; telefon?: string; email?: string }) {
  const t = await getTranslations('verwaltung.eingaenge.blatt');
  if (!telefon && !email) return null;
  const griff = (art: 'anrufen' | 'schreiben', href: string, wert: string, zeichen: ReactNode) => (
    <a href={href} className={GRIFF}>
      {zeichen}
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="text-18 font-bold">
          {t(art)}
          {name ? <span className="sr-only">: {name},</span> : null}
        </span>
        <span className={cn('text-16 wrap-anywhere', art === 'anrufen' && 'tabular-nums')}>{wert}</span>
      </span>
    </a>
  );
  return (
    <p className="flex flex-wrap gap-2">
      {telefon
        ? griff('anrufen', `tel:${telefon.replace(/[^\d+]/g, '')}`, telefon, <Phone aria-hidden className="size-5 shrink-0" />)
        : null}
      {email ? griff('schreiben', `mailto:${email}`, email, <Mail aria-hidden className="size-5 shrink-0" />) : null}
    </p>
  );
}

function Angabe({ label, breit, children }: { label: string; breit?: boolean; children: ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col border-b border-rand pb-1', breit && 'sm:col-span-full')}>
      <dt className="text-16 leading-snug text-tinte-2">{label}</dt>
      <dd className="min-w-0 text-20 leading-snug font-bold wrap-anywhere whitespace-pre-line text-gruen-800">{children}</dd>
    </div>
  );
}

/**
 * Voranmeldung als ausgefülltes Blatt (Welle 20): Wer sie bearbeitet, will zuerst wissen, um welches Kind es geht und wen man
 * anruft. Das Kind steht groß da, die Eltern mit ihren Griffen, der Rest klein in Gruppen wie auf dem Papier. Die
 * Gesundheitsangabe steht nicht im Dokument, sondern hinter dem Gitter. `rest` nimmt Felder auf, die hier niemand kennt.
 */
export async function Voranmeldeblatt({
  id,
  daten,
  kurs,
  jetzt,
  rest,
}: {
  id: string;
  daten: Record<string, unknown>;
  kurs: string | null;
  jetzt: Date;
  rest: (unbekannt: [string, unknown][]) => ReactNode;
}) {
  const t = await getTranslations('verwaltung.eingaenge');
  const w = (k: string) => (typeof daten[k] === 'string' ? (daten[k] as string).trim() : '');
  const wahl = (k: string) => (w(k) && t.has(`werte.${k}.${w(k)}` as never) ? t(`werte.${k}.${w(k)}` as never) : w(k));
  const feld = (k: string) => t(`felder.voranmeldung.${k}` as never);
  const alter = alterAm(w('geburtsdatum'), berlinerDatum(jetzt));
  const geboren = /^\d{4}-\d{2}-\d{2}$/.test(w('geburtsdatum'))
    ? datumOhneWochentag(new Date(`${w('geburtsdatum')}T12:00:00Z`), 'de')
    : w('geburtsdatum');
  const eltern = ([1, 2] as const)
    .map((n) => ({
      n,
      rolle: wahl(`eltern${n}Rolle`),
      name: w(`eltern${n}Name`),
      telefon: w(`eltern${n}Telefon`),
      email: w(`eltern${n}Email`),
    }))
    .filter((e) => e.name || e.telefon || e.email);
  const kopfzeile = [alter === null ? '' : t('blatt.jahre', { alter }), wahl('geschlecht')].filter(Boolean).join(' · ');
  const unbekannt = Object.entries(daten).filter(
    ([k, v]) => k !== 'sprache' && !istZustimmung(k) && !(FELDER as readonly string[]).includes(k) && v !== '' && v != null,
  );
  const ort = [w('plz'), w('ort')].filter(Boolean).join(' ');
  return (
    <>
      <section aria-labelledby="eingang-angaben" className="flex flex-col gap-3">
        <h2 id="eingang-angaben" className="font-display text-48 leading-none font-bold text-balance wrap-anywhere md:text-anzeige-64">
          {[w('vorname'), w('nachname')].filter(Boolean).join(' ') || t('detail.angaben')}
        </h2>
        {kopfzeile ? <p className="text-24 leading-tight font-bold text-gruen-800">{kopfzeile}</p> : null}
        <p className="text-18">
          {[wahl('klasse'), kurs].filter(Boolean).join(' · ')}
          {geboren ? <span className="block text-16 text-tinte-2">{t('blatt.geboren', { datum: geboren })}</span> : null}
        </p>
      </section>
      {eltern.length ? (
        <section aria-labelledby="eingang-eltern" className="flex flex-col gap-4 border-t-2 border-tinte pt-4">
          <h2 id="eingang-eltern" className="text-24">
            {t('blatt.eltern')}
          </h2>
          <ul className="grid gap-x-8 gap-y-6 xl:grid-cols-2">
            {eltern.map((e) => (
              <li key={e.n} className="flex min-w-0 flex-col items-start gap-3">
                <p className="flex flex-col">
                  <span className="text-16 text-tinte-2">{e.rolle}</span>
                  <span className="text-24 leading-tight font-bold wrap-anywhere">{e.name}</span>
                </p>
                <Kontaktgriffe name={e.name} telefon={e.telefon} email={e.email} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="eingang-familie" className="flex flex-col gap-4 border-t-2 border-tinte pt-4">
        <h2 id="eingang-familie" className="text-24">
          {t('blatt.familie')}
        </h2>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {w('strasse') || ort ? <Angabe label={t('blatt.adresse')}>{[w('strasse'), ort].filter(Boolean).join('\n')}</Angabe> : null}
          {w('geschwister') ? <Angabe label={feld('geschwister')}>{w('geschwister')}</Angabe> : null}
          {w('ausgefuelltVon') ? <Angabe label={feld('ausgefuelltVon')}>{w('ausgefuelltVon')}</Angabe> : null}
        </dl>
      </section>
      {w('iban') || w('kontoinhaber') ? (
        <section aria-labelledby="eingang-beitrag" className="flex flex-col gap-4 border-t-2 border-tinte pt-4">
          <h2 id="eingang-beitrag" className="text-24">
            {t('blatt.beitrag')}
          </h2>
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {w('kontoinhaber') ? <Angabe label={feld('kontoinhaber')}>{w('kontoinhaber')}</Angabe> : null}
            {w('bank') ? <Angabe label={feld('bank')}>{w('bank')}</Angabe> : null}
            {w('iban') ? (
              <Angabe label={feld('iban')} breit>
                <span className="tabular-nums">{ibanMaskiert(w('iban'))}</span>
              </Angabe>
            ) : null}
          </dl>
          {w('iban') ? <p className="text-16 text-tinte-2">{t('detail.ibanGekuerzt')}</p> : null}
        </section>
      ) : null}
      {'gesundheit' in daten ? (
        <section aria-labelledby="eingang-gesundheit" className="flex flex-col gap-3 border-t-2 border-tinte pt-4">
          <h2 id="eingang-gesundheit" className="text-24">
            {feld('gesundheit')}
          </h2>
          {w('gesundheit') ? <EingangGesundheit id={id} /> : <p className="text-18 text-tinte-2">{t('blatt.gesundheitLeer')}</p>}
        </section>
      ) : null}
      {unbekannt.length ? rest(unbekannt) : null}
    </>
  );
}
