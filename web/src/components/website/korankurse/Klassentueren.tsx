import '@/app/gestaltung/klassentueren.css';
import { ArrowRight } from 'lucide-react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { euro, KLASSEN, KURSBEITRAG_CENT } from '@/lib/lernen/schueler';
import { Altersregler } from './Altersregler';
import { Klassending, Klassenfluegel } from './Klassenbild';

/**
 * „Wie alt ist Ihr Kind?“ (Welle 20, A1): der Flur mit den drei Klassentüren unter dem Kopf von `/bildung/korankurse`. Namen und
 * Kurztexte wie im Anmeldeformular; der Beitrag steht nur da, wenn das Formular ihn erhebt (Schalter `anmeldung_beitrag`, beim Bau
 * ausgewertet). „Für diese Klasse voranmelden“ nimmt die Klasse mit (`?klasse=`, gelesen von `KlassenWahl`).
 */
export async function Klassentueren() {
  const sprache = (await getLocale()) as Locale;
  const [t, tv, beitrag] = await Promise.all([
    getTranslations('korankurse.alter'),
    getTranslations('voranmeldung'),
    funktionAn('anmeldung_beitrag'),
  ]);
  const ziel = pfadFuer('/bildung/voranmeldung', sprache);
  const tueren = KLASSEN.map((klasse) => {
    // „Vorbereitungsklasse – Islamunterricht“: der Name groß, das Fach darunter
    const name = tv(`beitrag.klasseKurz.${klasse}`);
    const [titel, fach] = name.split(' – ');
    return {
      klasse,
      name,
      schild: t(`schild.${klasse}`),
      ...(klasse === 'kindergarten' && { schildAnfang: t('abHalb') }),
      fluegel: <Klassenfluegel klasse={klasse} />,
      raum: (
        <>
          <p className="flex flex-col font-display leading-tight font-bold">
            <span className="text-20 md:text-24 2xl:text-30 gross:text-18">{titel}</span>
            {fach ? <span className="text-18 text-gruen-800 md:text-20">{fach}</span> : null}
          </p>
          <p className="text-18 leading-snug text-pretty md:text-20">{tv(`klasse.${klasse}Text`)}</p>
          <div className="mt-auto flex w-full items-end justify-between gap-3">
            {beitrag ? (
              <p className="font-display text-24 leading-tight font-bold text-balance 2xl:text-30">
                {tv('beitrag.proMonat', { betrag: euro(KURSBEITRAG_CENT[klasse]) })}
              </p>
            ) : (
              <span />
            )}
            <Klassending klasse={klasse} className="h-24 w-auto shrink-0 max-md:hidden" />
          </div>
          <NextLink href={`${ziel}?klasse=${klasse}`} prefetch={false} className="klassentuer-weiter druck">
            {t('voranmelden')}
            <ArrowRight aria-hidden className="size-5 shrink-0" />
          </NextLink>
        </>
      ),
    };
  });
  return (
    <section aria-labelledby="kinderalter" className="klassenflur minzbuehne text-tinte">
      <Gitter art="acht" groesse={150} winkel={67.5} strich={1.6} className="klassenflur-gitter" />
      <Altersregler frage={t('frage')} text={t('text')} jahre={t('jahre')} wert={t.raw('wert') as string} tueren={tueren} />
    </section>
  );
}
