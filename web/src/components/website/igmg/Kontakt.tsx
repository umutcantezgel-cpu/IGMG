import { getTranslations } from 'next-intl/server';
import { telefonHref } from '@/lib/telefon';
import { HTTPS_URL } from '@/lib/validierung/url';
import type { IgmgInhalt } from '@/lib/validierung/seiteninhalte/igmg';

const LINK =
  'inline-flex min-h-12 items-center wrap-anywhere text-current underline decoration-2 underline-offset-8 outline-current hover:text-current hover:decoration-4';

/** Sichtbarer Text einer Webadresse ohne Protokoll und Schrägstrich am Ende („www.igmg.org“). */
function anzeigeAdresse(adresse: string): string {
  const url = new URL(adresse);
  return `${url.host}${url.pathname.replace(/\/$/, '')}`;
}

/**
 * Reiter „Kontakt“ (design/IGMGInfo.dc.html Z. 97–107; Plan Marktstart P1): IGMG-Zentralverwaltung mit Adresse, Telefon,
 * E-Mail, Website und Vereinsregister (laut Impressum von igmg.org). Telefon, E-Mail und Website werden nur zu Links,
 * wenn sie keine Platzhalter sind; die Website nur als https-Adresse (sonst Text wie im Bestand, Blatt S12). Das Register
 * entfällt, solange es leer ist. Darstellung (ADR 0055): jede Angabe eine große Zeile auf Gold.
 */
export async function Kontakt({ inhalt }: { inhalt: IgmgInhalt }) {
  const [t, td] = await Promise.all([getTranslations('igmg'), getTranslations('dachverband')]);
  const k = inhalt.kontakt;
  const telefon = telefonHref(k.telefon);
  const website = HTTPS_URL.safeParse(k.website).success ? k.website : null;
  const felder = [
    { label: t('adresse'), wert: <span className="whitespace-pre-line">{k.adresse}</span> },
    {
      label: t('telefon'),
      wert: telefon ? (
        <a href={telefon} className={LINK}>
          {k.telefon}
        </a>
      ) : (
        <span>{k.telefon}</span>
      ),
    },
    {
      label: t('email'),
      // Link nur für eine Adresse – Platzhalter und leerer Wert bleiben Text (kein „mailto:“ ohne Ziel, R-BC-S3)
      wert:
        !k.email.includes('@') || k.email.startsWith('[') ? (
          <span>{k.email}</span>
        ) : (
          <a href={`mailto:${k.email}`} aria-label={`${k.email}: ${t('email')}`} className={LINK}>
            {k.email}
          </a>
        ),
    },
    {
      label: t('website'),
      wert: website ? (
        // Externe Seite: nur ein Link, keine Vorschau und keine Anfrage beim Aufruf (K-14)
        <a
          href={website}
          rel="noopener noreferrer"
          aria-label={`${anzeigeAdresse(website)}: ${t('website')}, ${td('externeSeite')}`}
          className={LINK}
        >
          {anzeigeAdresse(website)}
        </a>
      ) : (
        <span>{k.website}</span>
      ),
    },
    ...(k.register ? [{ label: t('register'), wert: <span>{k.register}</span> }] : []),
  ];
  return (
    <section aria-labelledby="igmg-kontakt" className="goldbuehne text-tinte">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-10 px-4 py-abschnitt md:gap-14 md:px-8">
        <h2 id="igmg-kontakt" className="text-display-2 font-bold text-balance">
          {t('kontaktTitel')}
        </h2>
        <dl className="flex flex-col border-b-2 border-current">
          {felder.map(({ label, wert }) => (
            <div
              key={label}
              className="grid items-baseline gap-x-16 gap-y-1 border-t-2 border-current py-5 md:py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
            >
              <dt className="text-20 font-bold">{label}</dt>
              <dd className="m-0 font-display text-24 leading-snug font-bold wrap-anywhere md:text-36">{wert}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
