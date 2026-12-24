import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { TEXTLINK } from '@/components/mein-bereich/Bausteine';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { tagText } from '@/components/website/hatim/HatimKarte';
import { HatimWandLinks } from '@/components/website/hatim/HatimWand';
import { type Kastenworte, MeinKasten } from '@/components/website/hatim/MeinKasten';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { verlangeKontenSeite, verlangeMeinBereich } from '@/lib/konto/zugang';
import { ladeKonto } from '@/lib/rechte/gemeinde';
import { ladeMeineHatims, type MeineHatim } from '@/server/queries/mein-bereich/hatim';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  if (!(await funktionAn('hatim'))) notFound();
  const [t, k] = await Promise.all([getTranslations('hatim'), ladeKonto()]);
  return { title: t(k?.istKind ? 'titel' : 'bereich.titel') };
}

const LEERER_KASTEN = Array.from({ length: 30 }, () => 'frei' as const);

/**
 * Cüz übernehmen (B-19, Welle 26): das Ziel von „Cüz übernehmen“ auf den öffentlichen Seiten. Derselbe Kasten wie dort, hier zum
 * Antippen. Wer noch nicht angemeldet ist, kommt nach der Anmeldung hierher zurück. Kinder können nicht übernehmen (Sperre in
 * `hatim-cuz.ts`): Sie erfahren das und lesen von hier aus. Schalter aus heißt 404.
 */
export default async function MeineHatimSeite() {
  await connection();
  const sprache = (await getLocale()) as Locale;
  await verlangeKontenSeite();
  if (!(await funktionAn('hatim'))) notFound();
  if (!(await ladeKonto()))
    redirect(pfadFuer({ pathname: '/anmelden', query: { weiter: pfadFuer('/mein-bereich/hatim', sprache) } }, sprache));
  const k = await verlangeMeinBereich(sprache);
  const t = await getTranslations('hatim');
  if (k.istKind)
    return (
      <MeinBereichRahmen konto={k} aktuell="hatim" titel={t('titel')} sprachZiel="/mein-bereich/hatim">
        <p className="-mb-4 max-w-text text-20 leading-snug text-pretty md:text-24">{t('kind.text')}</p>
        <HatimWandLinks kennung="cuz-kind" teile={LEERER_KASTEN} ohneStand />
        <Link href="/hatim" prefetch={false} className={`${TEXTLINK} self-start`}>
          {t('kind.weiter')}
          <ArrowRight aria-hidden className="size-5 shrink-0" />
        </Link>
      </MeinBereichRahmen>
    );
  const hatims = await ladeMeineHatims(k.benutzerId, new Date());
  const nr = '{nr}';
  const anzahl = '{anzahl}';
  // Vorlagen mit Platzhalter: Nummer und Zahlen setzt der Kasten im Browser ein
  const worte: Kastenworte = {
    uebernehmen: t('bereich.uebernehmen', { nr }),
    lesen: t('bereich.lesen', { nr }),
    gelesen: t('bereich.gelesen'),
    zurueckgeben: t('bereich.zurueckgeben'),
    ihre: t('bereich.ihre'),
    platz: t('bereich.platz'),
    zeichen: t('bereich.zeichen'),
    rueckgaengig: t('bereich.rueckgaengig'),
    uebernommen: t('bereich.uebernommen', { nr }),
    gemeldet: t('bereich.gemeldet', { nr }),
    zurueckgegeben: t('bereich.zurueckgegeben', { nr }),
    vergeben: t('bereich.vergeben'),
    grenze: t('bereich.grenze'),
    geschlossen: t('bereich.geschlossen'),
    weg: t('bereich.weg'),
    fehler: t('bereich.fehler'),
    zahlGelesen: t('zahl.gelesen', { anzahl }),
    zahlVergeben: t('zahl.vergeben', { anzahl }),
    zahlFrei: t('zahl.frei', { anzahl }),
    standVergeben: t('stand.vergeben'),
    standGelesen: t('stand.gelesen'),
    cuz: t('cuz', { nr }),
    vonDreissig: t('ringMitte'),
  };
  const kasten = (h: MeineHatim) => {
    const titel = textMitSprache(h.titel, sprache);
    return (
      <section key={h.id} aria-labelledby={`hatim-${h.id}`} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={`hatim-${h.id}`} lang={titel.lang} className="text-24 leading-tight font-bold text-balance md:text-36">
            {titel.text}
          </h2>
          {h.offen && h.ziel ? <p className="text-18 max-md:hidden">{t('ziel', { datum: tagText(h.ziel, sprache) })}</p> : null}
          {h.offen ? null : <p className="max-w-text text-20">{t('vollendetText')}</p>}
        </div>
        <MeinKasten
          hatimId={h.id}
          offen={h.offen}
          stand={{ teile: h.teile, eigene: h.eigene, geschafft: h.geschafft }}
          zeichen={h.zeichen}
          titelId={`hatim-${h.id}`}
          leseweg={pfadFuer({ pathname: '/quran/cuz/[nr]', params: { nr: '__NR__' } }, sprache)}
          worte={worte}
        />
      </section>
    );
  };
  return (
    <MeinBereichRahmen konto={k} aktuell="hatim" titel={t('bereich.titel')} sprachZiel="/mein-bereich/hatim">
      {hatims.some((h) => h.offen) ? (
        <p className="-mb-4 max-w-text text-20 leading-snug text-balance md:text-24">{t('bereich.text')}</p>
      ) : (
        // Es läuft keine: Der Kasten steht leer bereit, seine Betten führen zu den 30 Cüz im Koran-Leser
        <section aria-labelledby="hatim-leer" className="flex flex-col gap-6">
          <div className="flex max-w-text flex-col gap-2">
            <h2 id="hatim-leer" className="text-24 leading-tight font-bold text-balance md:text-36">
              {t('leerTitel')}
            </h2>
            <p className="text-20 text-pretty">{t('leerLesen')}</p>
          </div>
          <HatimWandLinks kennung="cuz-leer" teile={LEERER_KASTEN} ohneStand />
        </section>
      )}
      {hatims.map(kasten)}
      <p className="max-w-text text-18 text-pretty text-tinte-2">{t('datenschutz')}</p>
    </MeinBereichRahmen>
  );
}
