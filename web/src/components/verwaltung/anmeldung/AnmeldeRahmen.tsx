import { getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { Tuerszene } from '@/components/konto/Tuerszene';
import { Marke } from './Marke';

/**
 * Rahmen der Anmeldeseiten der Verwaltung (K-003, K-009, ADR 0055): links auf dem Papier Name der Gemeinde, Formular und der
 * Weg zur Website, rechts die Haustür in der Fliesenwand der Tageszeit. Sie antwortet auf das Formular wie bei „Mein
 * Bereich“ (`Tuerszene`); am Telefon steht sie als Band darüber.
 */
export async function AnmeldeRahmen({ titel, untertitel, children }: { titel: string; untertitel?: string; children: ReactNode }) {
  const t = await getTranslations('verwaltung');
  return (
    <div className="tuerszene min-h-dvh max-lg:content-start" data-voll>
      <main id="inhalt" className="tuerszene-formular flex min-w-0 flex-col">
        <Marke bereich={t('titel')} />
        <div className="max-w-140 py-10 lg:my-auto">
          <h1 className="text-display-1 font-bold text-balance">{titel}</h1>
          {untertitel ? <p className="mt-4 text-20 leading-einleitung text-pretty text-tinte-2">{untertitel}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
        <NextLink href="/" prefetch={false} className="inline-flex min-h-12 items-center self-start text-18 font-bold">
          {t('shell.zurWebsite')}
        </NextLink>
      </main>
      <Tuerszene />
    </div>
  );
}
